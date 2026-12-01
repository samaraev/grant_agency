import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import AdminPhotoEditorDialog from '@/components/admin/AdminPhotoEditorDialog';
import { base44 } from '@/api/base44Client';
import { formatPrice } from '@/lib/price';
import { t } from '@/lib/i18n';
import { uploadEditedPhoto } from '@/lib/uploadEditedPhoto';

const FIELD =
  'h-[38px] w-full border border-white/10 bg-[#1f272b] px-3 text-[13px] text-white focus:border-[#c8102e] focus:outline-none';
const EMPTY = {
  building_id: '',
  property_type: 'apartment',
  deal_type: 'sale',
  rooms: '',
  price: '',
  area: '',
  floor: '',
  availability: 'unknown',
  description: '',
  features: [],
  photos: [],
  expert_verified: false,
  verified_at: '',
  is_published: false,
  publication_authorized: false,
};

const lines = (value) => String(value || '').split('\n').map((line) => line.trim()).filter(Boolean);

export default function PropertyCatalogAdmin() {
  const copy = t.admin.buildings.propertyAdmin;
  const [properties, setProperties] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState(EMPTY);
  const [featuresText, setFeaturesText] = useState('');
  const [photosText, setPhotosText] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [photoBeingEdited, setPhotoBeingEdited] = useState(null);
  const [photoEditorError, setPhotoEditorError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [propertyPage, buildingPage] = await Promise.all([
        base44.entities.Property.list({ sort: '-updated_at', limit: 1000 }),
        base44.entities.Building.list({ sort: 'address', limit: 1000 }),
      ]);
      setProperties(propertyPage?.items || []);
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

  const openForm = (property = null) => {
    setError('');
    const next = property ? { ...EMPTY, ...property } : { ...EMPTY };
    setDraft(next);
    setFeaturesText((next.features || []).join('\n'));
    setPhotosText((next.photos || []).join('\n'));
    setEditing(property || {});
  };

  const save = async () => {
    if (!draft.building_id) {
      setError(copy.buildingRequired);
      return;
    }
    if (draft.is_published && !draft.publication_authorized) {
      setError(copy.publicationAuthorizationRequired);
      return;
    }
    setSaving(true);
    setError('');
    const payload = {
      building_id: draft.building_id,
      property_type: draft.property_type,
      deal_type: draft.deal_type,
      rooms: draft.rooms === '' ? null : Number(draft.rooms),
      price: draft.price === '' ? null : Number(draft.price),
      area: draft.area === '' ? null : Number(draft.area),
      floor: draft.floor === '' ? null : Number(draft.floor),
      availability: draft.availability,
      description: draft.description.trim(),
      features: lines(featuresText),
      photos: lines(photosText),
      expert_verified: Boolean(draft.expert_verified),
      verified_at: draft.verified_at || '',
      publication_authorized: Boolean(draft.publication_authorized),
      is_published: Boolean(draft.is_published && draft.publication_authorized),
      updated_at: new Date().toISOString().slice(0, 10),
    };
    try {
      if (draft.id) await base44.entities.Property.update(draft.id, payload);
      else await base44.entities.Property.create(payload);
      setEditing(null);
      await load();
    } catch (cause) {
      setError(cause?.response?.data?.error || cause?.message || t.admin.common.error);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!draft.id || !window.confirm(copy.deleteConfirm)) return;
    setSaving(true);
    setError('');
    try {
      await base44.entities.Property.delete(draft.id);
      setEditing(null);
      await load();
    } catch (cause) {
      setError(cause?.message || t.admin.common.error);
    } finally {
      setSaving(false);
    }
  };

  const uploadPhotos = async (files) => {
    if (!files?.length) return;
    setUploading(true);
    setError('');
    try {
      const uploaded = [];
      for (const file of Array.from(files)) {
        const { data } = await base44.functions.invoke('adminUpload', {
          file,
          visibility: 'public',
        });
        if (!data?.file_url) throw new Error('upload_failed');
        uploaded.push(data.file_url);
      }
      setPhotosText((current) => [...lines(current), ...uploaded].join('\n'));
    } catch (cause) {
      setError(cause?.message || t.admin.common.error);
    } finally {
      setUploading(false);
    }
  };

  const saveEditedPhoto = async (editedImage) => {
    if (!photoBeingEdited) {
      setPhotoEditorError(t.admin.common.photoEditError);
      return;
    }

    setUploading(true);
    setPhotoEditorError('');
    try {
      const photoUrl = await uploadEditedPhoto(editedImage);
      setPhotosText((current) =>
        lines(current)
          .map((photo, index) => (index === photoBeingEdited.index ? photoUrl : photo))
          .join('\n'),
      );
      setPhotoBeingEdited(null);
    } catch {
      setPhotoEditorError(t.admin.common.photoEditError);
    } finally {
      setUploading(false);
    }
  };

  const buildingById = new Map(buildings.map((building) => [building.id, building]));

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[20px] font-bold text-white">{copy.title}</h2>
          <p className="mt-2 max-w-2xl text-[12.5px] text-[#8f9a9f]">{copy.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => openForm()}
          className="flex min-h-[40px] items-center gap-2 bg-[#c8102e] px-4 text-[12.5px] font-semibold text-white"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          {copy.add}
        </button>
      </div>

      {error ? <p role="alert" className="mt-4 border border-[#c8102e]/40 bg-[#c8102e]/10 p-3 text-[12px] text-white">{error}</p> : null}
      <div className="mt-4 overflow-x-auto border border-white/10">
        <table className="w-full min-w-[760px] text-left text-[12px]">
          <thead className="bg-[#1f272b] uppercase tracking-[0.12em] text-[#778287]">
            <tr>
              <th className="px-4 py-3 font-medium">{copy.address}</th>
              <th className="px-4 py-3 font-medium">{t.common.type}</th>
              <th className="px-4 py-3 font-medium">{t.common.deal}</th>
              <th className="px-4 py-3 font-medium">{copy.availability}</th>
              <th className="px-4 py-3 font-medium">{t.common.price}</th>
              <th className="px-4 py-3 font-medium">{copy.published}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/8">
            {loading ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-[#8f9a9f]">{t.admin.common.loading}</td></tr>
            ) : properties.length ? properties.map((property) => (
              <tr key={property.id} onClick={() => openForm(property)} className="cursor-pointer bg-[#1a2025] text-[#d7dcde] hover:bg-white/[0.03]">
                <td className="px-4 py-3 text-white">{buildingById.get(property.building_id)?.address || '—'}</td>
                <td className="px-4 py-3">{t.propertyTypes[property.property_type] || property.property_type}</td>
                <td className="px-4 py-3">{t.deals[property.deal_type] || property.deal_type}</td>
                <td className="px-4 py-3">{copy.availabilityValues[property.availability] || copy.availabilityValues.unknown}</td>
                <td className="px-4 py-3">{formatPrice(property)}</td>
                <td className="px-4 py-3">
                  {property.is_published && property.publication_authorized ? copy.published : t.admin.buildings.draft}
                </td>
              </tr>
            )) : (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-[#8f9a9f]">{copy.empty}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => {
        if (!open) {
          setEditing(null);
          setPhotoBeingEdited(null);
          setPhotoEditorError('');
        }
      }}>
        <DialogContent className="max-h-[92vh] w-[calc(100%-1.5rem)] max-w-[760px] overflow-y-auto border-white/10 bg-[#263033]">
          <DialogTitle className="text-[18px] font-bold text-white">
            {draft.id ? copy.titleEdit : copy.titleCreate}
          </DialogTitle>
          <div className="space-y-4">
            <label className="block">
              <span className="eyebrow mb-2 block">{copy.address}</span>
              <select value={draft.building_id} onChange={(event) => setDraft({ ...draft, building_id: event.target.value })} className={FIELD}>
                <option value="" className="bg-[#1f272b]">{copy.selectBuilding}</option>
                {buildings.map((building) => <option key={building.id} value={building.id} className="bg-[#1f272b]">{building.address}</option>)}
              </select>
            </label>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <label className="block">
                <span className="eyebrow mb-2 block">{t.common.type}</span>
                <select value={draft.property_type} onChange={(event) => setDraft({ ...draft, property_type: event.target.value })} className={FIELD}>
                  {Object.entries(t.propertyTypes).map(([value, label]) => <option key={value} value={value} className="bg-[#1f272b]">{label}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="eyebrow mb-2 block">{t.common.deal}</span>
                <select value={draft.deal_type} onChange={(event) => setDraft({ ...draft, deal_type: event.target.value })} className={FIELD}>
                  {Object.entries(t.deals).map(([value, label]) => <option key={value} value={value} className="bg-[#1f272b]">{label}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="eyebrow mb-2 block">{copy.availability}</span>
                <select value={draft.availability || 'unknown'} onChange={(event) => setDraft({ ...draft, availability: event.target.value })} className={FIELD}>
                  {Object.entries(copy.availabilityValues).map(([value, label]) => <option key={value} value={value} className="bg-[#1f272b]">{label}</option>)}
                </select>
              </label>
              {[
                ['rooms', copy.rooms],
                ['price', t.common.price],
                ['area', t.common.area],
                ['floor', copy.floor],
              ].map(([key, label]) => (
                <label key={key} className="block">
                  <span className="eyebrow mb-2 block">{label}</span>
                  <input type="number" min="0" value={draft[key] ?? ''} onChange={(event) => setDraft({ ...draft, [key]: event.target.value })} className={FIELD} />
                </label>
              ))}
            </div>

            <label className="block">
              <span className="eyebrow mb-2 block">{copy.description}</span>
              <textarea rows={3} value={draft.description || ''} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className="w-full border border-white/10 bg-[#1f272b] p-3 text-[13px] text-white focus:border-[#c8102e] focus:outline-none" />
            </label>
            <label className="block">
              <span className="eyebrow mb-2 block">{copy.features}</span>
              <textarea rows={3} value={featuresText} onChange={(event) => setFeaturesText(event.target.value)} className="w-full border border-white/10 bg-[#1f272b] p-3 text-[13px] text-white focus:border-[#c8102e] focus:outline-none" />
            </label>
            <div>
              <label htmlFor="property-photos" className="eyebrow mb-2 block">{copy.photos}</label>
              <textarea id="property-photos" rows={2} value={photosText} onChange={(event) => setPhotosText(event.target.value)} className="w-full border border-white/10 bg-[#1f272b] p-3 text-[13px] text-white focus:border-[#c8102e] focus:outline-none" />
              <label className="mt-2 inline-flex min-h-[38px] cursor-pointer items-center gap-2 border border-white/15 px-3 text-[11px] text-white">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {uploading ? t.admin.buildings.form.uploading : t.admin.buildings.form.upload}
                <input type="file" accept="image/*" multiple className="hidden" onChange={(event) => uploadPhotos(event.target.files)} />
              </label>
              <div className="mt-3 flex flex-wrap gap-2">
                {lines(photosText).map((photo, index) => (
                  <div key={`${photo}-${index}`} className="relative h-28 w-36 overflow-hidden border border-white/10">
                    <img src={photo} alt="" className="h-full w-full object-cover" loading="lazy" />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoEditorError('');
                        setPhotoBeingEdited({ index, source: photo });
                      }}
                      aria-label={t.admin.common.editPhoto}
                      className="absolute bottom-1 left-1 flex min-h-8 items-center gap-1 bg-[#1a2025]/90 px-2 text-[11px] font-medium text-white hover:bg-[#c8102e] focus:outline-none focus:ring-2 focus:ring-white"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      {t.admin.common.editPhotoButton}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="eyebrow mb-2 block">{t.admin.buildings.form.verifiedAt}</span>
              <input value={draft.verified_at || ''} onChange={(event) => setDraft({ ...draft, verified_at: event.target.value })} className={FIELD} />
            </label>
            <div className="space-y-3 border border-white/10 bg-[#1f272b]/50 p-4">
              <label className="flex items-start gap-3 text-[12px] text-[#d7dcde]">
                <input type="checkbox" checked={Boolean(draft.expert_verified)} onChange={(event) => setDraft({ ...draft, expert_verified: event.target.checked })} className="mt-0.5 h-4 w-4 accent-[#c8102e]" />
                {copy.verified}
              </label>
              <label className="flex items-start gap-3 text-[12px] text-[#d7dcde]">
                <input type="checkbox" checked={Boolean(draft.publication_authorized)} onChange={(event) => setDraft({ ...draft, publication_authorized: event.target.checked })} className="mt-0.5 h-4 w-4 accent-[#c8102e]" />
                {copy.publicationAuthorized}
              </label>
              <label className="flex items-start gap-3 text-[12px] text-[#d7dcde]">
                <input type="checkbox" checked={Boolean(draft.is_published)} onChange={(event) => setDraft({ ...draft, is_published: event.target.checked })} className="mt-0.5 h-4 w-4 accent-[#c8102e]" />
                {copy.published}
              </label>
            </div>

            {error ? <p role="alert" className="text-[12px] text-[#c9b28c]">{error}</p> : null}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button type="button" onClick={save} disabled={saving || uploading} className="min-h-[42px] bg-[#c8102e] px-5 text-[13px] font-semibold text-white disabled:opacity-60">
                {saving ? t.admin.common.loading : copy.save}
              </button>
              <button type="button" onClick={() => setEditing(null)} className="min-h-[42px] border border-white/15 px-4 text-[13px] text-[#d7dcde]">
                {t.admin.buildings.form.cancel}
              </button>
              {draft.id ? (
                <button type="button" onClick={remove} disabled={saving} className="ml-auto flex min-h-[42px] items-center gap-2 border border-white/10 px-4 text-[12.5px] text-[#8f9a9f] hover:border-[#c8102e] hover:text-[#c9b28c]">
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />{copy.delete}
                </button>
              ) : null}
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <AdminPhotoEditorDialog
        open={Boolean(photoBeingEdited)}
        source={photoBeingEdited?.source}
        error={photoEditorError}
        onOpenChange={(open) => {
          if (!open) {
            setPhotoBeingEdited(null);
            setPhotoEditorError('');
          }
        }}
        onSave={saveEditedPhoto}
      />
    </section>
  );
}
