import { useState } from 'react';
import { ExternalLink, Hospital, Loader2, MapPin, Navigation, Phone, Pill, ShieldCheck } from 'lucide-react';
import { fetchNearbyHealthcare } from '../services/nearbyService';
import type { NearbyPlace } from '../types/health';

export function NearbyHelpPanel() {
  const [consentGranted, setConsentGranted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [meta, setMeta] = useState<{ source: string; retrievedAt: string } | null>(null);
  const [filter, setFilter] = useState<'all' | 'hospital' | 'emergency' | 'pharmacy'>('all');

  const requestAndFetch = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser.');
      return;
    }
    setConsentGranted(true);
    setLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const result = await fetchNearbyHealthcare(pos.coords.latitude, pos.coords.longitude, 6000);
          setPlaces(result.places);
          setMeta({ source: result.source, retrievedAt: result.retrievedAt });
        } catch (err) {
          setError(err instanceof Error ? err.message : 'Could not load nearby facilities.');
        } finally {
          setLoading(false);
        }
      },
      (geoErr) => {
        setLoading(false);
        setError(geoErr.message || 'Location permission was denied.');
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const filtered = places.filter((p) => {
    if (filter === 'hospital') return p.type === 'hospital' || p.type === 'clinic';
    if (filter === 'emergency') return p.emergency;
    if (filter === 'pharmacy') return p.type === 'pharmacy';
    return true;
  });

  return (
    <div className="bg-white/90 backdrop-blur rounded-2xl border border-violet-100 shadow-sm p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Nearby Hospitals &amp; Pharmacies</h2>
          <p className="text-xs text-slate-500">
            Uses your live location only with explicit consent via OpenStreetMap. Bed availability and medicine stock are not guaranteed.
          </p>
        </div>
        <button
          type="button"
          onClick={requestAndFetch}
          disabled={loading}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-60"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Navigation className="w-4 h-4" />}
          {consentGranted ? 'Refresh Nearby Help' : 'Grant Location & Search'}
        </button>
      </div>

      {!consentGranted && !loading && (
        <div className="p-5 rounded-xl bg-violet-50/70 border border-violet-200 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-violet-700 shrink-0 mt-0.5" />
          <div className="text-xs text-slate-700 space-y-1">
            <p className="font-semibold text-violet-950">Location Permission Required</p>
            <p>
              DocChat never accesses your location in the background. Click &ldquo;Grant Location &amp; Search&rdquo; to query nearby hospitals, emergency departments, and pharmacies within 6 km.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">{error}</div>
      )}

      {meta && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'hospital', 'emergency', 'pharmacy'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition ${
                  filter === tab
                    ? 'bg-violet-600 text-white'
                    : 'bg-violet-50 text-violet-800 hover:bg-violet-100'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-slate-500">
            Source: {meta.source} • Retrieved {new Date(meta.retrievedAt).toLocaleTimeString()}
          </span>
        </div>
      )}

      {filtered.length > 0 && (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((place) => (
            <div key={place.id} className="p-4 rounded-xl border border-violet-100 bg-white hover:border-violet-300 transition">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {place.type === 'pharmacy' ? (
                    <Pill className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Hospital className="w-4 h-4 text-violet-600 shrink-0" />
                  )}
                  <h3 className="text-sm font-bold text-slate-900">{place.name}</h3>
                </div>
                <span className="text-xs font-semibold text-violet-700 shrink-0">{place.distanceKm} km</span>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] capitalize">
                  {place.type}
                </span>
                {place.emergency && (
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 text-[11px] font-bold">
                    Emergency Dept Tagged
                  </span>
                )}
                {place.openingHours && (
                  <span className="text-[11px] text-slate-500">Hours: {place.openingHours}</span>
                )}
              </div>

              {place.address && (
                <p className="mt-2 text-xs text-slate-600 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {place.address}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
                {place.phone && (
                  <a href={`tel:${place.phone}`} className="inline-flex items-center gap-1 text-violet-700 font-semibold hover:underline">
                    <Phone className="w-3.5 h-3.5" />
                    {place.phone}
                  </a>
                )}
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-violet-700 font-semibold hover:underline"
                >
                  Directions
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {meta && filtered.length === 0 && !loading && (
        <p className="mt-4 text-xs text-slate-500">No matching facilities found in OpenStreetMap within 6 km for this filter.</p>
      )}
    </div>
  );
}
