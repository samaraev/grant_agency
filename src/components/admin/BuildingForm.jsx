import { useEffect, useState } from 'react';
import { Pencil, Upload, X, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Image } from '@/components/ui/image';
import { base44 } from '@/api/base44Client';
import BuildingPlacementFields from '@/components/admin/BuildingPlacementFields';
import AdminPhotoEditorDialog from '@/components/admin/AdminPhotoEditorDialog';
import { t } from '@/lib/i18n';
import { uploadEditedPhoto } from '@/lib/uploadEditedPhoto';

const FIELD =
  'h-[38px] w-full border border-white/10 bg-[#1f272b] px-3 text-[13px] text-white focus:border-[#c8102e] focus:outline-none';

const EMPTY = {
  address: '',
  property_type: 'residential',
  city: 'Москва',
  district: '',
  street: '',
  house_number: '',
  year_built: '',
  series_or_type: '',
  architectural_style: '',
  amenities: [],
  parking_type: 'unknown',
  has_lift: '',
  floors: '',
  entrances: '',
  apartments_count: '',
  ceilings: '',
  description: '',
  features: [],
  photos: [],
  videos: [],
  latitude: '',
  longitude: '',
  is_published: true,
  is_priority: false,
  is_featured: false,
  featured_order: '',
  neighborhood_group: 'other',
  expert_verified: false,
  verified_at: '',
  verified_by: '',
};

export default function BuildingForm({ building, open, onOpenChange, onSaved, onDeleted }) {
  const [draft, setDraft] = useState({ ...EMPTY });
  const [featuresText, setFeaturesText] = useState('');
  const [amenitiesText, setAmenitiesText] = useState('');
  const [videosText, setVideosText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [photoBeingEdited, setPhotoBeingEdited] = useState(null);
  const [photoEditorError, setPhotoEditorError] = useState('');

  useEffect(() => {
    if (!building) return;
    setDraft({ ...EMPTY, ...building });
    setFeaturesText((building.features || []).join('\n'));
    setAmenitiesText((building.amenities || []).join('\n'));
    setVideosText((building.videos || []).join('\n'));
    setError('');
  }, [building]);

  const uploadPhotos = async (files) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      const uploaded = [];
      for (const file of Array.from(files)) {
        const { data } = await base44.functions.invoke('adminUpload', {
          file,
          visibility: 'public'
        });
        const file_url = data?.file_url;
        if (!file_url) throw new Error('upload_failed');
        uploaded.push(file_url);
      }
      setDraft((current) => ({ ...current, photos: [...(current.photos || []), ...uploaded] }));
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
      const fileUrl = await uploadEditedPhoto(editedImage);
      setDraft((current) => ({
        ...current,
        photos: (current.photos || []).map((photo, index) =>
          index === photoBeingEdited.index ? fileUrl : photo,
        ),
      }));
      setPhotoBeingEdited(null);
    } catch {
      setPhotoEditorError(t.admin.common.photoEditError);
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    if (!draft.address.trim()) {
      setError(t.admin.buildings.form.addressRequired);
      return;
    }
    setSaving(true);
    try {
      const payload = {
        address: draft.address.trim(),
        property_type: draft.property_type || 'residential',
        city: draft.city,
        district: draft.district,
        street: draft.street,
        house_number: draft.house_number,
        year_built: draft.year_built ? Number(draft.year_built) : null,
        series_or_type: draft.series_or_type,
        architectural_style: draft.architectural_style,
        amenities: amenitiesText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        parking_type: draft.parking_type || 'unknown',
        ...(typeof draft.has_lift === 'boolean' ? { has_lift: draft.has_lift } : {}),
        floors: draft.floors ? Number(draft.floors) : null,
        entrances: draft.entrances ? Number(draft.entrances) : null,
        apartments_count: draft.apartments_count ? Number(draft.apartments_count) : null,
        ceilings: draft.ceilings ? Number(draft.ceilings) : null,
        description: draft.description,
        features: featuresText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        photos: draft.photos || [],
        videos: videosText
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean),
        latitude: draft.latitude ? Number(draft.latitude) : null,
        longitude: draft.longitude ? Number(draft.longitude) : null,
        is_published: Boolean(draft.is_published),
        is_priority: Boolean(draft.is_priority),
        is_featured: Boolean(draft.is_featured),
        featured_order: draft.is_featured && draft.featured_order !== ''
          ? Number(draft.featured_order)
          : null,
        neighborhood_group: draft.neighborhood_group || 'other',
        expert_verified: Boolean(draft.expert_verified),
        verified_at: draft.verified_at || '',
        verified_by: draft.verified_by || '',
        updated_at: new Date().toISOString().slice(0, 10),
      };

      const saved = draft.id
        ? await base44.entities.Building.update(draft.id, payload)
        : await base44.entities.Building.create(payload);
      onSaved?.(saved);
      onOpenChange(false);
    } catch (err) {
      setError(err?.response?.data?.message || t.admin.common.error);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!draft.id) return;
    if (!window.confirm(t.admin.buildings.form.deleteConfirm)) return;
    await base44.entities.Building.delete(draft.id);
    onDeleted?.(draft.id);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setPhotoBeingEdited(null);
            setPhotoEditorError('');
          }
          onOpenChange?.(isOpen);
        }}
      >
        <DialogContent className="max-h-[92vh] w-[calc(100%-1.5rem)] max-w-[760px] overflow-y-auto border-white/10 bg-[#263033]">
        <DialogTitle className="text-[18px] font-bold text-white">
          {draft.id ? t.admin.buildings.form.editTitle : t.admin.buildings.form.createTitle}
        </DialogTitle>

        <div className="space-y-4">
          <div>
            <label htmlFor="b-address" className="eyebrow mb-2 block">
              {t.admin.buildings.form.address}
            </label>
            <input
              id="b-address"
              value={draft.address}
              onChange={(event) => setDraft({ ...draft, address: event.target.value })}
              className={FIELD}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="b-property-type" className="eyebrow mb-2 block">
                {t.common.type}
              </label>
              <select
                id="b-property-type"
                value={draft.property_type || 'residential'}
                onChange={(event) => setDraft({ ...draft, property_type: event.target.value })}
                className={FIELD}
              >
                {Object.entries(t.propertyTypes).map(([value, label]) => (
                  <option key={value} value={value} className="bg-[#1f272b]">
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="b-city" className="eyebrow mb-2 block">
                {t.admin.buildings.form.city}
              </label>
              <input
                id="b-city"
                value={draft.city}
                onChange={(event) => setDraft({ ...draft, city: event.target.value })}
                className={FIELD}
              />
            </div>
            <div>
              <label htmlFor="b-district" className="eyebrow mb-2 block">
                {t.admin.buildings.form.district}
              </label>
              <input
                id="b-district"
                value={draft.district}
                onChange={(event) => setDraft({ ...draft, district: event.target.value })}
                className={FIELD}
              />
            </div>
            <div>
              <label htmlFor="b-street" className="eyebrow mb-2 block">
                {t.admin.buildings.form.street}
              </label>
              <input
                id="b-street"
                value={draft.street}
                onChange={(event) => setDraft({ ...draft, street: event.target.value })}
                className={FIELD}
              />
            </div>
            <div>
              <label htmlFor="b-house" className="eyebrow mb-2 block">
                {t.admin.buildings.form.houseNumber}
              </label>
              <input
                id="b-house"
                value={draft.house_number}
                onChange={(event) => setDraft({ ...draft, house_number: event.target.value })}
                className={FIELD}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { key: 'year_built', label: 'year', type: 'number' },
              { key: 'floors', label: 'floors', type: 'number' },
              { key: 'entrances', label: 'entrances', type: 'number' },
              { key: 'apartments_count', label: 'apartments', type: 'number' },
              { key: 'ceilings', label: 'ceilings', type: 'number' },
              { key: 'series_or_type', label: 'series', type: 'text' },
              { key: 'architectural_style', label: 'architecturalStyle', type: 'text' },
            ].map((field) => (
              <div key={field.key}>
                <label htmlFor={`b-${field.key}`} className="eyebrow mb-2 block">
                  {t.admin.buildings.form[field.label]}
                </label>
                <input
                  id={`b-${field.key}`}
                  type={field.type}
                  value={draft[field.key] ?? ''}
                  onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })}
                  className={FIELD}
                />
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="b-parking-type" className="eyebrow mb-2 block">
                {t.admin.buildings.form.parkingType}
              </label>
              <select
                id="b-parking-type"
                value={draft.parking_type || 'unknown'}
                onChange={(event) => setDraft({ ...draft, parking_type: event.target.value })}
                className={FIELD}
              >
                {Object.entries(t.admin.buildings.form.parkingTypes).map(([value, label]) => (
                  <option key={value} value={value} className="bg-[#1f272b]">{label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="b-has-lift" className="eyebrow mb-2 block">
                {t.admin.buildings.form.lift}
              </label>
              <select
                id="b-has-lift"
                value={draft.has_lift === true ? 'yes' : draft.has_lift === false ? 'no' : 'unknown'}
                onChange={(event) =>
                  setDraft({
                    ...draft,
                    has_lift: event.target.value === 'unknown' ? '' : event.target.value === 'yes',
                  })
                }
                className={FIELD}
              >
                <option value="unknown" className="bg-[#1f272b]">{t.admin.buildings.form.liftUnknown}</option>
                <option value="yes" className="bg-[#1f272b]">{t.admin.buildings.form.liftYes}</option>
                <option value="no" className="bg-[#1f272b]">{t.admin.buildings.form.liftNo}</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="b-amenities" className="eyebrow mb-2 block">
              {t.admin.buildings.form.amenities}
            </label>
            <textarea
              id="b-amenities"
              value={amenitiesText}
              onChange={(event) => setAmenitiesText(event.target.value)}
              rows={3}
              className="w-full resize-none border border-white/10 bg-[#1f272b] p-3 text-[13px] text-white focus:border-[#c8102e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="b-description" className="eyebrow mb-2 block">
              {t.admin.buildings.form.description}
            </label>
            <textarea
              id="b-description"
              value={draft.description}
              onChange={(event) => setDraft({ ...draft, description: event.target.value })}
              rows={4}
              className="w-full resize-none border border-white/10 bg-[#1f272b] p-3 text-[13px] text-white focus:border-[#c8102e] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="b-features" className="eyebrow mb-2 block">
              {t.admin.buildings.form.features}
            </label>
            <textarea
              id="b-features"
              value={featuresText}
              onChange={(event) => setFeaturesText(event.target.value)}
              rows={4}
              className="w-full resize-none border border-white/10 bg-[#1f272b] p-3 text-[13px] text-white focus:border-[#c8102e] focus:outline-none"
            />
          </div>

          <div>
            <div className="eyebrow mb-2">{t.admin.buildings.form.photos}</div>
            <div className="flex flex-wrap gap-2">
              {(draft.photos || []).map((photo, index) => (
                <div key={`${photo}-${index}`} className="relative h-28 w-36 overflow-hidden border border-white/10">
                  <Image src={photo} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setDraft((current) => ({
                      ...current,
                      photos: (current.photos || []).filter((_, currentIndex) => currentIndex !== index),
                    }))}
                    aria-label={t.admin.common.delete}
                    className="absolute right-0 top-0 flex h-6 w-6 items-center justify-center bg-[#1a2025]/85 text-white"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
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
              <label className="flex h-28 w-36 cursor-pointer flex-col items-center justify-center gap-1 border border-dashed border-white/20 text-[10.5px] text-[#8f9a9f]">
                <Upload className="h-4 w-4" aria-hidden="true" />
                {uploading ? t.admin.buildings.form.uploading : t.admin.buildings.form.upload}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(event) => uploadPhotos(event.target.files)}
                />
              </label>
            </div>
          </div>

          <div>
            <label htmlFor="b-videos" className="eyebrow mb-2 block">
              {t.admin.buildings.form.videos}
            </label>
            <textarea
              id="b-videos"
              value={videosText}
              onChange={(event) => setVideosText(event.target.value)}
              rows={2}
              className="w-full resize-none border border-white/10 bg-[#1f272b] p-3 text-[13px] text-white focus:border-[#c8102e] focus:outline-none"
            />
          </div>

          <BuildingPlacementFields
            draft={draft}
            onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
          />

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex items-start gap-3 text-[13px] text-[#d7dcde]">
              <input
                type="checkbox"
                checked={Boolean(draft.expert_verified)}
                onChange={(event) => setDraft({ ...draft, expert_verified: event.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[#c8102e]"
              />
              {t.admin.buildings.form.expertVerified}
            </label>
            <div>
              <label htmlFor="b-verified-at" className="eyebrow mb-2 block">
                {t.admin.buildings.form.verifiedAt}
              </label>
              <input
                id="b-verified-at"
                value={draft.verified_at ?? ''}
                onChange={(event) => setDraft({ ...draft, verified_at: event.target.value })}
                placeholder="2026-01-31"
                className={FIELD}
              />
            </div>
            <div>
              <label htmlFor="b-verified-by" className="eyebrow mb-2 block">
                {t.admin.buildings.form.verifiedBy}
              </label>
              <input
                id="b-verified-by"
                value={draft.verified_by ?? ''}
                onChange={(event) => setDraft({ ...draft, verified_by: event.target.value })}
                className={FIELD}
              />
            </div>
          </div>

          {error ? <p className="text-[12px] text-[#c9b28c]">{error}</p> : null}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={save}
              disabled={saving || uploading}
              className="min-h-[42px] bg-[#c8102e] px-5 text-[13px] font-semibold text-white disabled:opacity-60"
            >
              {saving ? t.admin.common.loading : t.admin.buildings.form.save}
            </button>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="min-h-[42px] border border-white/15 px-4 text-[13px] text-[#d7dcde]"
            >
              {t.admin.buildings.form.cancel}
            </button>
            {draft.id ? (
              <button
                type="button"
                onClick={remove}
                className="ml-auto flex min-h-[42px] items-center gap-2 border border-white/10 px-4 text-[12.5px] text-[#8f9a9f] hover:border-[#c8102e] hover:text-[#c9b28c]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                {t.admin.buildings.form.delete}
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
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setPhotoBeingEdited(null);
            setPhotoEditorError('');
          }
        }}
        onSave={saveEditedPhoto}
      />
    </>
  );
}