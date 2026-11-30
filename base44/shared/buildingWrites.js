import { normalizeBuildingAddress } from './publicCatalog.js';

export function prepareBuildingWriteArgs(method, args, existingBuildings = []) {
  let writes = [];
  if (method === 'create') {
    writes = [{ id: null, payload: args[0] }];
  } else if (method === 'update') {
    writes = [{ id: args[0], payload: args[1] }];
  } else if (method === 'bulkCreate' || method === 'bulkUpdate') {
    if (!Array.isArray(args[0])) return { error: 'invalid_payload' };
    writes = args[0].map((payload) => ({ id: payload?.id || null, payload }));
  } else {
    return { args };
  }

  if (writes.some(({ payload }) => !payload || typeof payload !== 'object' || Array.isArray(payload))) {
    return { error: 'invalid_payload' };
  }

  const existingById = new Map(existingBuildings.map((record) => [record.id, record]));
  const updateIds = new Set(writes.map(({ id }) => id).filter(Boolean));
  const existingOwners = new Map();
  for (const record of existingBuildings) {
    if (updateIds.has(record.id)) continue;
    const key = normalizeBuildingAddress(record.address);
    if (key && !existingOwners.has(key)) existingOwners.set(key, record.id);
  }

  const incomingKeys = new Set();
  for (const write of writes) {
    const existing = write.id ? existingById.get(write.id) : null;
    const address = write.payload.address ?? existing?.address;
    const key = normalizeBuildingAddress(address || '');
    if (!key) return { error: 'address_required' };
    if (existingOwners.has(key) || incomingKeys.has(key)) return { error: 'duplicate_address' };
    incomingKeys.add(key);
    write.payload.address_key = key;
  }

  if (method === 'create') return { args: [writes[0].payload] };
  if (method === 'update') return { args: [args[0], writes[0].payload] };
  return { args: [writes.map(({ payload }) => payload), ...args.slice(1)] };
}
