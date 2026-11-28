import type { NearbyPlace } from '../types/health';

export interface NearbySearchResult {
  source: string;
  retrievedAt: string;
  places: NearbyPlace[];
}

export async function fetchNearbyHealthcare(lat: number, lon: number, radiusMeters = 5000): Promise<NearbySearchResult> {
  const res = await fetch('/api/nearby', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lat, lon, radiusMeters }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to fetch nearby healthcare facilities.');
  }

  return await res.json();
}
