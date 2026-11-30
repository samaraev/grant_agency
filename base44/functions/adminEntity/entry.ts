import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { requireAdmin } from '../../shared/guards.ts';
import { prepareBuildingWriteArgs } from '../../shared/buildingWrites.js';

const ENTITIES = new Set([
  'AdminSettings',
  'ApartmentNote',
  'AuditLog',
  'Building',
  'Communication',
  'Document',
  'Events',
  'IntegrationSettings',
  'LaunchItem',
  'Lead',
  'Meeting',
  'MessageTemplate',
  'OwnerAnalysis',
  'Pipeline',
  'Property',
  'RejectionReason',
  'Report',
  'SequenceSetting',
  'Service',
  'SiteSettings',
  'StatusHistory',
  'Task',
  'TeamMember',
]);

async function prepareBuildingWrites(base44, method, args) {
  if (!['create', 'update', 'bulkCreate', 'bulkUpdate'].includes(method)) return { args };
  const page = await base44.asServiceRole.entities.Building.list({ limit: 5000 });
  const prepared = prepareBuildingWriteArgs(method, args, page?.items || []);
  if (prepared.error === 'invalid_payload') {
    return { error: Response.json({ error: 'Invalid building payload' }, { status: 400 }) };
  }
  if (prepared.error === 'address_required') {
    return { error: Response.json({ error: 'Building address is required' }, { status: 400 }) };
  }
  if (prepared.error === 'duplicate_address') {
    return { error: Response.json({ error: 'duplicate_building_address' }, { status: 409 }) };
  }
  return prepared;
}

const METHODS = new Set([
  'aggregate',
  'bulkCreate',
  'bulkUpdate',
  'count',
  'create',
  'delete',
  'filter',
  'get',
  'list',
  'update',
  'updateMany',
]);

export default async function (req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  try {
    const base44 = createClientFromRequest(req);
    const denied = await requireAdmin(base44, req);
    if (denied) return denied;

    const rawBody = await req.text();
    if (rawBody.length > 1_000_000) {
      return Response.json({ error: 'Request too large' }, { status: 413 });
    }
    let body;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return Response.json({ error: 'Invalid request' }, { status: 400 });
    }
    if (
      !body ||
      typeof body.entity !== 'string' ||
      !ENTITIES.has(body.entity) ||
      typeof body.method !== 'string' ||
      !METHODS.has(body.method) ||
      !Array.isArray(body.args) ||
      body.args.length > 3
    ) {
      return Response.json({ error: 'Invalid request' }, { status: 400 });
    }

    let args = body.args;
    if (
      body.entity === 'Property' &&
      ['create', 'update', 'bulkCreate', 'bulkUpdate'].includes(body.method)
    ) {
      const payloads = body.method === 'create'
        ? [body.args[0]]
        : body.method === 'update'
          ? [body.args[1]]
          : body.args[0];
      if (
        !Array.isArray(payloads) ||
        payloads.some((payload) =>
          payload?.is_published === true && payload?.publication_authorized !== true
        )
      ) {
        return Response.json(
          { error: 'publication_authorization_required' },
          { status: 400 }
        );
      }
    }
    if (
      body.entity === 'Building' &&
      ['create', 'update', 'bulkCreate', 'bulkUpdate'].includes(body.method)
    ) {
      const prepared = await prepareBuildingWrites(base44, body.method, args);
      if (prepared.error) return prepared.error;
      args = prepared.args;
    }

    const result = await base44.asServiceRole.entities[body.entity][body.method](...args);
    return Response.json({ result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    console.error('adminEntity request failed');
    return Response.json({ error: 'Administrative request failed' }, { status: 500 });
  }
}
