const GOOGLE_MAPS_HOST_PATTERN =
  /^(https?:\/\/)?(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|goo\.gl\/maps|maps\.app\.goo\.gl)(\/|\?|#|$)/i;

export function normalizeGoogleMapsUrl(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function isGoogleMapsUrl(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return false;
  return GOOGLE_MAPS_HOST_PATTERN.test(trimmed);
}

/** Best-effort embed URL for standard Google Maps links (not all short links embed). */
export function buildGoogleMapsEmbedUrl(mapsUrl) {
  const url = normalizeGoogleMapsUrl(mapsUrl);
  if (!url || !isGoogleMapsUrl(mapsUrl)) return '';

  const coordMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (coordMatch) {
    return `https://www.google.com/maps?q=${coordMatch[1]},${coordMatch[2]}&z=16&output=embed`;
  }

  const placeMatch = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (placeMatch) {
    return `https://www.google.com/maps?q=${placeMatch[1]},${placeMatch[2]}&z=16&output=embed`;
  }

  if (/google\.[a-z.]+\/maps/i.test(url)) {
    try {
      const parsed = new URL(url);
      if (!parsed.searchParams.has('output')) {
        parsed.searchParams.set('output', 'embed');
      }
      return parsed.toString();
    } catch {
      return '';
    }
  }

  return '';
}

export async function resolveGoogleMapsEmbedUrl(mapsUrl) {
  const direct = buildGoogleMapsEmbedUrl(mapsUrl);
  if (direct) return direct;

  const url = normalizeGoogleMapsUrl(mapsUrl);
  if (!url || !isGoogleMapsUrl(mapsUrl)) return '';

  try {
    const response = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
      headers: { 'User-Agent': 'NightCollegeSite/1.0' },
    });
    const resolved = buildGoogleMapsEmbedUrl(response.url);
    if (resolved) return resolved;

    const coordMatch = response.url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (coordMatch) {
      return `https://www.google.com/maps?q=${coordMatch[1]},${coordMatch[2]}&z=16&output=embed`;
    }
  } catch {
    // ignore — page still shows “Open in Google Maps” link
  }

  return '';
}

export function getPublicContactInfoPayload(entry) {
  const data = entry?.ContactInfoData?.data || {};
  const googleLocation = String(data.googleLocation || '').trim();
  const contactInfo = String(data.contactInfo || '').trim();

  return {
    googleLocation,
    contactInfo,
    hasGoogleLocation: Boolean(googleLocation && isGoogleMapsUrl(googleLocation)),
    hasContactInfo: Boolean(contactInfo),
  };
}