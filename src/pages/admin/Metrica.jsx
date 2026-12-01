import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { dateLocale, t } from '@/lib/i18n';
import MetricaStatCard from '@/components/admin/metrica/MetricaStatCard';
import MetricaJoinTable from '@/components/admin/metrica/MetricaJoinTable';
import MetricaQualifiedPages from '@/components/admin/metrica/MetricaQualifiedPages';
import MetricaRangeBar from '@/components/admin/metrica/MetricaRangeBar';

const iso = (date) => date.toISOString().slice(0, 10);
const isIsoDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};
const moscowDate = (date = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Europe/Moscow',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
const shift = (days) => {
  const [year, month, day] = moscowDate().split('-').map(Number);
  return iso(new Date(Date.UTC(year, month - 1, day - (days - 1))));
};
const number = (value) => Number(value || 0).toLocaleString(dateLocale());
const formatCount = (value) => Math.round(value).toLocaleString(dateLocale());
const PAGE_SIZE = 5000;

async function fetchAllFiltered(fetchPage) {
  const rows = [];
  for (let skip = 0; ; skip += PAGE_SIZE) {
    const page = await fetchPage(PAGE_SIZE, skip);
    if (!Array.isArray(page)) throw new Error('Unexpected entity response');
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}

/** Путь без параметров: Lead.page_path хранится с query. */
function pathOf(value) {
  const raw = String(value || '').trim();
  if (!raw) return '—';
  try {
    return new URL(raw, window.location.origin).pathname || '/';
  } catch {
    return raw.split(/[?#]/, 1)[0] || '—';
  }
}

export default function Metrica() {
  const c = t.admin.metrica;
  const [days, setDays] = useState(30);
  const [custom, setCustom] = useState({ from: shift(30), to: moscowDate() });
  const [stats, setStats] = useState(null);
  const [leads, setLeads] = useState([]);
  const [qualifiedRows, setQualifiedRows] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [metricaRequestError, setMetricaRequestError] = useState(false);
  const [crmRequestError, setCrmRequestError] = useState(false);

  const { from, to, start, end, validRange } = useMemo(() => {
    const from = days === 0 ? custom.from : shift(days);
    const to = days === 0 ? custom.to : moscowDate();
    const validRange = isIsoDate(from) && isIsoDate(to) && from <= to;
    return {
      from,
      to,
      start: validRange ? new Date(`${from}T00:00:00+03:00`).getTime() : null,
      end: validRange ? new Date(`${to}T23:59:59.999+03:00`).getTime() : null,
      validRange,
    };
  }, [days, custom]);

  useEffect(() => {
    if (!validRange) {
      setLoading(false);
      setStats(null);
      setLeads([]);
      setQualifiedRows([]);
      setHistory([]);
      setMetricaRequestError(false);
      setCrmRequestError(false);
      return undefined;
    }

    let alive = true;
    setLoading(true);
    setMetricaRequestError(false);
    setCrmRequestError(false);
    const fromIso = new Date(start).toISOString();
    const toIso = new Date(end).toISOString();
    Promise.allSettled([
      base44.functions.invoke('fetchMetricaStats', { date_from: from, date_to: to }).then((res) => res?.data),
      fetchAllFiltered((limit, skip) =>
        base44.entities.Lead.filter(
          { created_date: { $gte: fromIso, $lte: toIso } },
          '-created_date',
          limit,
          skip
        )
      ),
      fetchAllFiltered((limit, skip) =>
        base44.entities.Lead.filter(
          { qualified_at: { $gte: fromIso, $lte: toIso } },
          '-qualified_at',
          limit,
          skip
        )
      ),
      fetchAllFiltered((limit, skip) =>
        base44.entities.StatusHistory.filter(
          {
            to_status: { $in: ['contract_signed', 'deal_closed'] },
            created_date: { $gte: fromIso, $lte: toIso },
          },
          '-created_date',
          limit,
          skip
        )
      ),
    ]).then(([statsResult, leadResult, qualifiedResult, historyResult]) => {
      if (!alive) return;
      const statsData = statsResult.status === 'fulfilled' ? statsResult.value : null;
      setStats(statsData);
      setMetricaRequestError(
        statsResult.status === 'rejected' || !statsData || typeof statsData.ok !== 'boolean'
      );

      const crmFailed = [leadResult, qualifiedResult, historyResult].some(
        (result) => result.status === 'rejected'
      );
      setCrmRequestError(crmFailed);
      setLeads(leadResult.status === 'fulfilled' ? leadResult.value : []);
      setQualifiedRows(qualifiedResult.status === 'fulfilled' ? qualifiedResult.value : []);
      setHistory(historyResult.status === 'fulfilled' ? historyResult.value : []);
    }).finally(() => {
      if (alive) setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [from, to, start, end, validRange]);

  const model = useMemo(() => {
    const inRange = (value) => {
      if (!value) return false;
      const ts = new Date(value).getTime();
      return Number.isFinite(ts) && ts >= start && ts <= end;
    };

    const periodLeads = leads.filter((lead) => inRange(lead.created_date));
    const periodQualifiedLeads = qualifiedRows.filter((lead) => inRange(lead.qualified_at));

    const historyByLead = new Map();
    history.forEach((row) => {
      const set = historyByLead.get(row.lead_id) || new Set();
      set.add(row.to_status);
      historyByLead.set(row.lead_id, set);
    });
    const contracts = [...historyByLead.values()].filter((set) => set.has('contract_signed')).length;
    const deals = [...historyByLead.values()].filter((set) => set.has('deal_closed')).length;

    const metricaSources = stats?.ok ? stats.sources || [] : [];
    const rows = metricaSources.map((row) => ({
      source: row.source || '—',
      visits: row.visits,
      leads: 0,
      qualified: 0,
      contracts: 0,
      deals: 0,
    }));
    const byName = new Map(rows.map((row) => [row.source.toLowerCase(), row]));
    const other = { source: c.join.other, visits: null, leads: 0, qualified: 0, contracts: 0, deals: 0 };

    periodLeads.forEach((lead) => {
      const key = String(lead.utm_source || '').trim().toLowerCase();
      const row = (key && byName.get(key)) || other;
      row.leads += 1;
      if (inRange(lead.qualified_at)) row.qualified += 1;
      const set = historyByLead.get(lead.id);
      if (set?.has('contract_signed')) row.contracts += 1;
      if (set?.has('deal_closed')) row.deals += 1;
    });

    if (other.leads) rows.push(other);
    rows.sort((a, b) => (b.visits || 0) - (a.visits || 0) || b.leads - a.leads);

    const pages = new Map();
    periodQualifiedLeads.forEach((lead) => {
      const key = pathOf(lead.page_path);
      pages.set(key, (pages.get(key) || 0) + 1);
    });
    const pageRows = [...pages.entries()]
      .map(([page, qualified]) => ({ page, qualified }))
      .sort((a, b) => b.qualified - a.qualified)
      .slice(0, 10);

    return {
      visits: stats?.ok ? stats.totals?.visits || 0 : 0,
      users: stats?.ok ? stats.totals?.users || 0 : 0,
      leads: periodLeads.length,
      qualified: periodQualifiedLeads.length,
      contracts,
      deals,
      rows,
      pageRows,
    };
  }, [leads, qualifiedRows, history, stats, start, end, c.join.other]);

  const configured = stats?.ok === true;
  const showSetup = !loading && (!configured || metricaRequestError);
  const periodLabel = days === 0 ? `${custom.from} — ${custom.to}` : c.range[`d${days}`];
  const setupMessage =
    metricaRequestError || stats?.reason === 'metrica_error'
      ? c.apiError
      : stats?.reason === 'no_metrica_token'
        ? c.noToken
        : c.notConfigured;

  return (
    <div>
      <div className="eyebrow">{t.admin.marker}</div>
      <h1 className="mt-3 text-[26px] font-bold text-white">{c.title}</h1>
      <p className="mt-2 text-[13px] text-[#8f9a9f]">{c.subtitle}</p>

      <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
        <MetricaRangeBar
          days={days}
          from={days === 0 ? custom.from : shift(days)}
          to={days === 0 ? custom.to : moscowDate()}
          labels={c.range}
          onPreset={setDays}
          onFrom={(value) => {
            setDays(0);
            setCustom((prev) => ({ ...prev, from: value }));
          }}
          onTo={(value) => {
            setDays(0);
            setCustom((prev) => ({ ...prev, to: value }));
          }}
        />
        {stats?.generated_at ? (
          <span className="text-[11px] text-[#6f7a7f]">
            {c.updated} {new Date(stats.generated_at).toLocaleTimeString(dateLocale(), { hour: '2-digit', minute: '2-digit' })}
          </span>
        ) : null}
      </div>

      {showSetup ? (
        <div className="mt-6 border border-white/10 bg-[#263033] p-5">
          <div className="text-[13.5px] font-semibold text-white">
            {setupMessage.title}
          </div>
          <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-[#9aa4a8]">
            {setupMessage.text}
          </p>
          {setupMessage.cta ? (
            <Link
              to="/admin/integrations"
              className="mt-4 inline-flex min-h-[36px] items-center border border-white/15 px-3 text-[12px] text-white hover:bg-white/5"
            >
              {setupMessage.cta}
            </Link>
          ) : null}
        </div>
      ) : null}

      {!loading && !validRange ? (
        <p role="alert" className="mt-6 border border-[#ff8a96]/30 bg-[#263033] p-4 text-[13px] text-[#ffb0b8]">
          {c.invalidRange}
        </p>
      ) : null}

      {!loading && crmRequestError ? (
        <p role="alert" className="mt-6 border border-[#ff8a96]/30 bg-[#263033] p-4 text-[13px] text-[#ffb0b8]">
          {c.crmError}
        </p>
      ) : null}

      {loading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((key) => (
            <div key={key} className="h-[132px] animate-pulse border border-white/10 bg-[#263033]" />
          ))}
        </div>
      ) : !validRange ? null : (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {configured ? (
              <>
                <MetricaStatCard
                  label={c.summary.visits}
                  value={model.visits}
                  format={formatCount}
                  note={c.summary.metricaNote}
                  details={[{ label: c.cards.period, value: periodLabel }]}
                />
                <MetricaStatCard
                  label={c.summary.users}
                  value={model.users}
                  format={formatCount}
                  note={c.summary.metricaNote}
                  details={[{ label: c.cards.period, value: periodLabel }]}
                />
              </>
            ) : null}
            {!crmRequestError ? (
              <>
                <MetricaStatCard
                  label={c.summary.leads}
                  value={model.leads}
                  format={formatCount}
                  note={c.summary.crmNote}
                  details={[{ label: c.cards.period, value: periodLabel }]}
                />
                <MetricaStatCard
                  label={c.summary.qualified}
                  value={model.qualified}
                  format={formatCount}
                  note={c.summary.qualifiedNote}
                  details={[
                    { label: c.cards.crm, value: number(model.qualified) },
                    {
                      label: c.cards.conversion,
                      value: model.leads ? `${Math.round((model.qualified / model.leads) * 100)}%` : '—',
                    },
                  ]}
                />
                <MetricaStatCard
                  label={c.summary.contracts}
                  value={model.contracts}
                  format={formatCount}
                  note={c.summary.crmNote}
                  details={[{ label: c.cards.period, value: periodLabel }]}
                />
                <MetricaStatCard
                  label={c.summary.deals}
                  value={model.deals}
                  format={formatCount}
                  note={c.summary.crmNote}
                  details={[{ label: c.cards.period, value: periodLabel }]}
                />
              </>
            ) : null}
          </div>

          {configured ? (
            <section className="mt-4 border border-white/10 bg-[#263033] p-5">
              <div className="eyebrow">{c.goalsTitle}</div>
              {stats?.goals?.length ? (
                <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {stats?.goals?.map((goal) => (
                    <div key={goal.key} className="border border-white/10 bg-[#1f272b] p-3">
                      <dt className="text-[11px] uppercase tracking-[0.12em] text-[#8f9a9f]">
                        {t.admin.integrations.goalKeys[goal.key] || goal.key}
                      </dt>
                      <dd className="mt-1 text-[20px] font-semibold text-white">{number(goal.reaches)}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="mt-3 text-[12px] text-[#8f9a9f]">{c.goalsEmpty}</p>
              )}
            </section>
          ) : null}

          {configured && !crmRequestError ? (
            <div className="mt-4 border border-white/10 bg-[#263033] p-5">
              <div className="eyebrow">{c.join.title}</div>
              <p className="mt-2 max-w-3xl text-[11.5px] leading-relaxed text-[#6f7a7f]">{c.join.hint}</p>
              <div className="mt-4">
                <MetricaJoinTable rows={model.rows} labels={c.join} empty={c.join.empty} />
              </div>
            </div>
          ) : null}

          {!crmRequestError ? (
            <div className="mt-4 border border-white/10 bg-[#263033] p-5">
              <div className="eyebrow">{c.pages.title}</div>
              <p className="mt-2 text-[11.5px] text-[#6f7a7f]">{c.pages.hint}</p>
              <div className="mt-4">
                <MetricaQualifiedPages
                  rows={model.pageRows}
                  labels={c.pages.labels}
                  empty={c.pages.empty}
                />
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}