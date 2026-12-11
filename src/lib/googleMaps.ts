const GOOGLE_MAPS_API_KEY =
  (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY || 'AIzaSyBpHfm0VC1gEzA2MpZrdK3TZRxX7cd2WG0'

let loadPromise: Promise<any> | null = null

export function loadGoogleMaps(): Promise<any> {
  if (typeof window !== 'undefined' && (window as any).google?.maps) {
    return Promise.resolve((window as any).google.maps)
  }
  if (loadPromise) return loadPromise

  loadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src*="maps.googleapis.com/maps/api/js"]')
    if (existing) {
      existing.addEventListener('load', () => resolve((window as any).google.maps))
      existing.addEventListener('error', reject)
      return
    }

    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,marker&v=weekly`
    script.async = true
    script.defer = true
    script.onload = () => {
      if ((window as any).google?.maps) {
        resolve((window as any).google.maps)
      } else {
        reject(new Error('Google Maps failed to initialize'))
      }
    }
    script.onerror = () => reject(new Error('Failed to load Google Maps script'))
    document.head.appendChild(script)
  })

  return loadPromise
}

const GOOGLE_GEOCODING_API_KEY =
  (import.meta as any).env?.VITE_GOOGLE_GEOCODING_API_KEY || 'AIzaSyAM7Wga0CUrRD6KDG5_m2wJANvOsbd-HWI'

export async function reverseGeocodeGoogle(lat: number, lng: number): Promise<string> {
  try {
    const res = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${GOOGLE_GEOCODING_API_KEY}`
    )
    if (res.ok) {
      const data = await res.json()
      if (data?.results?.[0]?.formatted_address) {
        return data.results[0].formatted_address
      }
    }
  } catch {}
  try {
    const maps = await loadGoogleMaps()
    const geocoder = new maps.Geocoder()
    const res = await geocoder.geocode({ location: { lat, lng } })
    if (res.results && res.results.length > 0) {
      return res.results[0].formatted_address
    }
  } catch {}
  return `Location (${lat.toFixed(5)}, ${lng.toFixed(5)})`
}
