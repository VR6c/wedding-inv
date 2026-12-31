import React from 'react'
import { EditorHeader, Field, SaveButton, SaveStatus } from '../formFields'
import { useSaveAction } from '../../../hooks/useSaveAction'
import { VenueMapPreview } from '../../VenueMapPreview'
import { getVenueMap } from '../../../lib/venueMap'
import { saveWeddingVenue } from '../../../lib/weddingApi'
import type { WeddingVenue } from '../../../types/wedding'
import { PANEL, useFormState } from './shared'
import type { OnRefresh } from './shared'

export const VenueEditor: React.FC<{
  venue: WeddingVenue
  onRefresh: OnRefresh
}> = ({ venue, onRefresh }) => {
  const { form, set } = useFormState(venue)
  const { saving, saved, error, run, clearSaved } = useSaveAction()
  const map = getVenueMap(form)

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    return run(async () => {
      await saveWeddingVenue(form)
      await onRefresh()
    })
  }

  const coordinate = (value: string) => (value ? Number(value) : null)

  return (
    <form onSubmit={handleSave} onChange={clearSaved} className={`space-y-4 ${PANEL}`}>
      <EditorHeader title="Wedding Venue &amp; Google Maps">
        <SaveButton saving={saving} label="Save Venue" />
      </EditorHeader>

      <SaveStatus saved={saved} error={error} successMessage="Venue information saved." />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field label="Venue Name (Khmer)" value={form.nameKm} onChange={set('nameKm')} />
        <Field label="Venue Name (English)" value={form.nameEn} onChange={set('nameEn')} />
        <Field label="Hall / Ballroom" value={form.hallName} onChange={set('hallName')} />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field
          label="Address (Khmer)"
          value={form.addressKm}
          onChange={set('addressKm')}
          placeholder="បញ្ចូលអាសយដ្ឋានពិតប្រាកដ..."
        />
        <Field
          label="Address (English)"
          value={form.addressEn}
          onChange={set('addressEn')}
          placeholder="Enter exact street address..."
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Field
          type="number"
          step="any"
          min={-90}
          max={90}
          required={form.longitude !== null}
          label="Latitude (Optional)"
          value={form.latitude ?? ''}
          onChange={(v) => set('latitude')(coordinate(v))}
          placeholder="e.g. 11.56..."
        />
        <Field
          type="number"
          step="any"
          min={-180}
          max={180}
          required={form.latitude !== null}
          label="Longitude (Optional)"
          value={form.longitude ?? ''}
          onChange={(v) => set('longitude')(coordinate(v))}
          placeholder="e.g. 104.93..."
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Field
          type="url"
          label="Google Maps Share URL"
          value={form.googleMapsUrl}
          onChange={set('googleMapsUrl')}
          placeholder="https://maps.google.com/..."
        />
        <Field
          type="url"
          label="Directions URL"
          value={form.directionsUrl}
          onChange={set('directionsUrl')}
          placeholder="https://www.google.com/maps/dir/..."
        />
        <Field
          type="url"
          label="Google Maps Embed URL (iframe src)"
          value={form.googleMapsEmbedUrl}
          onChange={set('googleMapsEmbedUrl')}
          placeholder="https://www.google.com/maps/embed?pb=..."
        />
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-royal-ink">Map preview</h3>
        <p className="text-xs text-royal-muted">
          {map.needsPin
            ? 'This link does not include a pin. Enter latitude and longitude to preview the exact location.'
            : 'The map uses coordinates, a Maps link, or the venue name and address. An embed URL overrides the preview.'}
        </p>
        {map.preview && (
          <div className="relative aspect-[4/3] min-h-72 w-full max-w-[39rem] overflow-hidden rounded-xl border border-royal-gold/40">
            <VenueMapPreview src={map.preview} />
          </div>
        )}
      </div>
    </form>
  )
}
