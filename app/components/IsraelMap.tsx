'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import L from 'leaflet'

// Fix Leaflet marker icons in Next.js
const markerIcon = new URL('leaflet/dist/images/marker-icon.png', import.meta.url).toString()
const markerIcon2x = new URL('leaflet/dist/images/marker-icon-2x.png', import.meta.url).toString()
const markerShadow = new URL('leaflet/dist/images/marker-shadow.png', import.meta.url).toString()

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
})

type LovedOne = {
  id: string
  name: string
  city: string
  coords: [number, number] // [lat, lon]
}

function FlyTo({ center, zoom }: { center: [number, number]; zoom: number }) {
  const map = useMap()

  useEffect(() => {
    // Smooth fly whenever center/zoom change
    map.flyTo(center, zoom, { duration: 1.0 })
  }, [center, zoom, map])

  return null
}

function looksLikeIsrael(city: string) {
  const s = city.toLowerCase()
  // very light heuristic (you can tweak later)
  return (
    s.includes('tel aviv') ||
    s.includes('jerusalem') ||
    s.includes('haifa') ||
    s.includes('beer sheva') ||
    s.includes('beersheba') ||
    s.includes('ramat gan') ||
    s.includes('givatayim') ||
    s.includes('petah tiqwa') ||
    s.includes('פתח') ||
    s.includes('רמת') ||
    s.includes('ירושלים') ||
    s.includes('תל אביב') ||
    s.includes('חיפה')
  )
}

export default function IsraelMap() {
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [isAdding, setIsAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Start in Israel
  const [mapCenter, setMapCenter] = useState<[number, number]>([31.5, 35])
  const [mapZoom, setMapZoom] = useState<number>(8)

  const storageKey = 'stay-safe-loved-ones'

  const [lovedOnes, setLovedOnes] = useState<LovedOne[]>([])

  // Load from localStorage once
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (!raw) return
      const parsed = JSON.parse(raw) as LovedOne[]
      if (Array.isArray(parsed)) setLovedOnes(parsed)
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Save to localStorage whenever list changes
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(lovedOnes))
    } catch {
      // ignore
    }
  }, [lovedOnes])

  async function geocodeCity(cityQuery: string): Promise<[number, number]> {
    // Nominatim (OpenStreetMap) geocoding
    // Note: for production you’ll probably want a server route/proxy + rate limiting.
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
      cityQuery
    )}`

    const res = await fetch(url)
    if (!res.ok) throw new Error('Geocoding request failed')

    const data = (await res.json()) as Array<{ lat: string; lon: string }>
    if (!data?.length) throw new Error('City not found')

    const lat = Number(data[0].lat)
    const lon = Number(data[0].lon)

    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      throw new Error('Invalid coordinates returned')
    }

    return [lat, lon]
  }

  async function addLovedOne() {
    setError(null)

    const trimmedName = name.trim()
    const trimmedCity = city.trim()

    if (!trimmedName || !trimmedCity) {
      setError('Please fill both Name and City.')
      return
    }

    setIsAdding(true)
    try {
      const coords = await geocodeCity(trimmedCity)

      const newPerson: LovedOne = {
        id: crypto.randomUUID(),
        name: trimmedName,
        city: trimmedCity,
        coords,
      }

      setLovedOnes((prev) => [newPerson, ...prev])

      // Fly to the new marker
      setMapCenter(coords)

      // Zoom logic: closer for Israel, a bit wider for abroad
      const z = looksLikeIsrael(trimmedCity) ? 10 : 6
      setMapZoom(z)

      // Clear inputs
      setName('')
      setCity('')
    } catch (e: any) {
      setError(e?.message || 'Something went wrong')
    } finally {
      setIsAdding(false)
    }
  }

  function removeLovedOne(id: string) {
    setLovedOnes((prev) => prev.filter((p) => p.id !== id))
  }

  const containerStyle = useMemo(
    () => ({
      height: '520px',
      width: '100%',
      borderRadius: '12px',
      overflow: 'hidden' as const,
      border: '1px solid rgba(255,255,255,0.15)',
      background: '#111',
    }),
    []
  )

  return (
    <div>
      {/* Form */}
      <div
        style={{
          display: 'flex',
          gap: '12px',
          alignItems: 'center',
          marginBottom: '14px',
          flexWrap: 'wrap',
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          style={{
            padding: '10px 12px',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'transparent',
            color: 'white',
            minWidth: '200px',
          }}
        />

        <input
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="City"
          style={{
            padding: '10px 12px',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.2)',
            background: 'transparent',
            color: 'white',
            minWidth: '200px',
          }}
        />

        <button
          onClick={addLovedOne}
          disabled={isAdding}
          style={{
            padding: '10px 16px',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.25)',
            background: isAdding ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.12)',
            color: 'white',
            cursor: isAdding ? 'not-allowed' : 'pointer',
          }}
        >
          {isAdding ? 'Adding…' : 'Add Loved One'}
        </button>

        {error && (
          <span style={{ color: '#ff6b6b', marginLeft: '6px' }}>
            {error}
          </span>
        )}
      </div>

      {/* Map */}
      <div style={containerStyle}>
        <MapContainer
          center={mapCenter}
          zoom={mapZoom}
          scrollWheelZoom
          style={{ height: '100%', width: '100%' }}
        >
          <FlyTo center={mapCenter} zoom={mapZoom} />

          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {lovedOnes.map((p) => (
            <Marker key={p.id} position={p.coords}>
              <Popup>
                <div style={{ minWidth: 160 }}>
                  <div style={{ fontWeight: 700 }}>{p.name}</div>
                  <div style={{ opacity: 0.85 }}>{p.city}</div>

                  <button
                    onClick={() => removeLovedOne(p.id)}
                    style={{
                      marginTop: 10,
                      padding: '6px 10px',
                      borderRadius: 8,
                      border: '1px solid rgba(0,0,0,0.15)',
                      cursor: 'pointer',
                    }}
                  >
                    Remove
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  )
}