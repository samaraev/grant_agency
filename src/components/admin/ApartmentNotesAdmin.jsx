import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { base44 } from '@/api/base44Client';
import { t } from '@/lib/i18n';

const FIELD =
  'h-[38px] w-full border border-white/10 bg-[#1f272b] px-3 text-[13px] text-white focus:border-[#c8102e] focus:outline-none';
const EMPTY = {
  building_id: '',
  layout_type: '',
  area_range: '',
  typical_issues: '',
  liquidity_note: '',
};

export default function ApartmentNotesAdmin() {
  const copy = t.admin.buildings.notesAdmin;
  const [notes, setNotes] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [notePage, buildingPage] = await Promise.all([
        base44.entities.ApartmentNote.list({ sort: '-updated_at', limit: 1000 }),
        base44.entities.Building.list({ sort: 'address', limit: 1000 }),
      ]);
      setNotes(notePage?.items || []);
      setBuildings(buildingPage?.items || []);
    } catch (cause) {
      setError(cause?.message || t.admin.common.error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openForm = (note = null) => {
    setDraft(note ? { ...EMPTY, ...note } : { ...EMPTY });
    setEditing(note || {});
  };

  const save = async () => {
    if (!draft.building_id) {
      setError(copy.buildingRequired);
      return;
    }
    setSaving(true);
    setError('');
    try {
      const payload = {
        building_id: draft.building_id,
        layout_type: draft.layout_type,
        area_range: draft.area_range,
        typical_issues: draft.typical_issues,
        liquidity_note: draft.liquidity_note,
      };
      if (draft.id) await base44.entities.ApartmentNote.update(draft.id, payload);
      else await base44.entities.ApartmentNote.create(payload);
      setEditing(null);
      await load();
    } catch (cause) {
      setError(cause?.message || t.admin.common.error);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!draft.id || !window.confirm(copy.deleteConfirm)) return;
    setSaving(true);
    setError('');
    try {
      await base44.entities.ApartmentNote.delete(draft.id);
      setEditing(null);
      await load();
    } catch (cause) {
      setError(cause?.message || t.admin.common.error);
    } finally {
      setSaving(false);
    }
  };

  const buildingById = new Map(buildings.map((building) => [building.id, building]));

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-bold text-white">{copy.title}</h2>
          <p className="mt-2 max-w-2xl text-[12.5px] text-[#8f9a9f]">{copy.subtitle}</p>
          <p className="mt-2 border border-[#c9b28c]/25 bg-[#c9b28c]/5 px-3 py-2 text-[11px] text-[#c9b28c]">
            {t.admin.buildings.propertyAdmin.internalNote}
          </p>
        </div>
        <button type="button" onClick={() => openForm()} className="flex min-h-[40px] items-center gap-2 bg-[#c8102e] px-4 text-[12.5px] font-semibold text-white">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />{copy.add}
        </button>
      </div>

      {error ? <p role="alert" className="mt-4 border border-[#c8102e]/40 bg-[#c8102e]/10 p-3 text-[12px] text-white">{error}</p> : null}
      <div className="mt-4 overflow-x-auto border border-white/10">
        <table className="w-full min-w-[620px] text-left text-[12px]">
          <thead className="bg-[#1f272b] uppercase tracking-[0.12em] text-[#778287]">
            <tr>
              <th className="px-4 py-3 font-medium">{copy.building}</th>
              <th className="px-4 py-3 font-medium">{copy.layoutType}</th>
              <th className="px-4 py-3 font-medium">{copy.areaRange}</th>
              <th className="px-4 py-3 font-medium">{copy.typicalIssues}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8">
            {loading ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-[#8f9a9f]">{t.admin.common.loading}</td></tr>
            ) : notes.length ? notes.map((note) => (
              <tr key={note.id} onClick={() => openForm(note)} className="cursor-pointer bg-[#1a2025] text-[#d7dcde] hover:bg-white/[0.03]">
                <td className="px-4 py-3 text-white">{buildingById.get(note.building_id)?.address || '—'}</td>
                <td className="px-4 py-3">{note.layout_type || '—'}</td>
                <td className="px-4 py-3">{note.area_range || '—'}</td>
                <td className="max-w-[360px] truncate px-4 py-3">{note.typical_issues || '—'}</td>
              </tr>
            )) : (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-[#8f9a9f]">{copy.empty}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="max-h-[92vh] w-[calc(100%-1.5rem)] max-w-[640px] overflow-y-auto border-white/10 bg-[#263033]">
          <DialogTitle className="text-[18px] font-bold text-white">{draft.id ? copy.titleEdit : copy.titleCreate}</DialogTitle>
          <div className="space-y-4">
            <label className="block">
              <span className="eyebrow mb-2 block">{copy.building}</span>
              <select value={draft.building_id} onChange={(event) => setDraft({ ...draft, building_id: event.target.value })} className={FIELD}>
                <option value="" className="bg-[#1f272b]">{t.admin.buildings.propertyAdmin.selectBuilding}</option>
                {buildings.map((building) => <option key={building.id} value={building.id} className="bg-[#1f272b]">{building.address}</option>)}
              </select>
            </label>
            {[
              ['layout_type', copy.layoutType],
              ['area_range', copy.areaRange],
            ].map(([key, label]) => (
              <label key={key} className="block">
                <span className="eyebrow mb-2 block">{label}</span>
                <input value={draft[key] || ''} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} className={FIELD} />
              </label>
            ))}
            <label className="block">
              <span className="eyebrow mb-2 block">{copy.typicalIssues}</span>
              <textarea rows={4} value={draft.typical_issues || ''} onChange={(event) => setDraft({ ...draft, typical_issues: event.target.value })} className="w-full border border-white/10 bg-[#1f272b] p-3 text-[13px] text-white focus:border-[#c8102e] focus:outline-none" />
            </label>
            <label className="block">
              <span className="eyebrow mb-2 block">{copy.liquidity}</span>
              <textarea rows={4} value={draft.liquidity_note || ''} onChange={(event) => setDraft({ ...draft, liquidity_note: event.target.value })} className="w-full border border-white/10 bg-[#1f272b] p-3 text-[13px] text-white focus:border-[#c8102e] focus:outline-none" />
            </label>
            {error ? <p role="alert" className="text-[12px] text-[#c9b28c]">{error}</p> : null}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button type="button" onClick={save} disabled={saving} className="min-h-[42px] bg-[#c8102e] px-5 text-[13px] font-semibold text-white disabled:opacity-60">
                {saving ? t.admin.common.loading : copy.save}
              </button>
              <button type="button" onClick={() => setEditing(null)} className="min-h-[42px] border border-white/15 px-4 text-[13px] text-[#d7dcde]">{t.admin.buildings.form.cancel}</button>
              {draft.id ? (
                <button type="button" onClick={remove} disabled={saving} className="ml-auto flex min-h-[42px] items-center gap-2 border border-white/10 px-4 text-[12.5px] text-[#8f9a9f] hover:border-[#c8102e] hover:text-[#c9b28c]">
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />{copy.delete}
                </button>
              ) : null}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
