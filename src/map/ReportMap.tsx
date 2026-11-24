import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Crosshair, Minus, Plus } from 'lucide-react'
import { LANDMARKS, getLandmark, label, statusOf } from '../core'
import type { Report } from '../core'
const bounds = () =>
  L.latLngBounds(LANDMARKS.map((p) => [p.lat, p.lng] as [number, number]))
function element(tag: string, cls: string, text: string) {
  const node = document.createElement(tag)
  node.className = cls
  node.textContent = text
  return node
}
export function ReportMap({
  reports,
  now,
  route,
}: {
  reports: Report[]
  now: number
  route?: string[]
}) {
  const root = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null)
  const [offline, setOffline] = useState(false)
  function fit() {
    map.current?.fitBounds(bounds(), { padding: [50, 38], maxZoom: 14 })
  }
  useEffect(() => {
    if (!root.current) return
    const m = L.map(root.current, {
      zoomControl: false,
      scrollWheelZoom: false,
      attributionControl: true,
    })
    map.current = m
    fit()
    const tiles = L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      },
    ).addTo(m)
    tiles.on('tileerror', () => setOffline(true))
    tiles.on('tileload', () => setOffline(false))
    const observer = new ResizeObserver(() => {
      m.invalidateSize()
      fit()
    })
    observer.observe(root.current)
    return () => {
      observer.disconnect()
      m.remove()
      map.current = null
    }
  }, [])
  useEffect(() => {
    const m = map.current
    if (!m) return
    const group = L.layerGroup().addTo(m)
    if (route) {
      const ends = route.map(getLandmark)
      if (ends[0] && ends[1])
        L.polyline(
          [
            [ends[0].lat, ends[0].lng],
            [ends[1].lat, ends[1].lng],
          ],
          { color: '#246b65', dashArray: '6 7', weight: 3 },
        ).addTo(group)
    }
    for (const p of LANDMARKS) {
      const rows = reports.filter((r) => r.landmark === p.name)
      const sorted = rows.toSorted(
        (a, b) =>
          Math.max(b.lastConfirmedAt, b.clearedAt ?? 0) -
          Math.max(a.lastConfirmedAt, a.clearedAt ?? 0),
      )
      const r =
        sorted.find((row) => statusOf(row, now) !== 'expired') ?? sorted[0]
      const status = r ? statusOf(r, now) : 'unknown'
      const icon = element(
        'span',
        'pin ' + status,
        status === 'unknown' ? '?' : status === 'cleared' ? '✓' : '!',
      )
      const marker = L.marker([p.lat, p.lng], {
        icon: L.divIcon({
          html: icon,
          className: 'marker-box',
          iconSize: [25, 25],
          iconAnchor: [12, 12],
        }),
        title: p.name,
        alt: p.name,
      }).addTo(group)
      const pop = element('div', 'map-popup', p.name)
      const age = (row: Report) =>
        Math.max(
          0,
          Math.floor(
            (now - Math.max(row.lastConfirmedAt, row.clearedAt ?? 0)) / 60000,
          ),
        )
      for (const row of sorted)
        pop.append(
          element(
            'p',
            '',
            label(row.hazard) +
              ' · ' +
              statusOf(row, now) +
              ' · ' +
              age(row) +
              ' min ago',
          ),
        )
      if (!r) pop.append(element('p', '', 'No recent reports'))
      marker.bindPopup(pop)
      const tip = element('span', '', p.name)
      if (r) tip.append(element('small', '', age(r) + ' min ago'))
      marker.bindTooltip(tip, {
        permanent: !!r,
        direction: p.name === 'Athwa Gate' ? 'top' : 'bottom',
        offset: [0, p.name === 'Athwa Gate' ? -10 : 10],
        className: 'location-tag',
      })
    }
    return () => {
      group.remove()
    }
  }, [reports, now, route])
  return (
    <div className="map-shell">
      <div
        className="map-canvas"
        ref={root}
        aria-label="Map of sample flood reports in Surat"
      />
      {offline && (
        <span className="tile-note">
          Map tiles unavailable · marker positions shown
        </span>
      )}
      <div className="map-tools">
        <button aria-label="Zoom in" onClick={() => map.current?.zoomIn()}>
          <Plus />
        </button>
        <button aria-label="Zoom out" onClick={() => map.current?.zoomOut()}>
          <Minus />
        </button>
        <button aria-label="Fit Surat landmarks" onClick={fit}>
          <Crosshair />
        </button>
      </div>
    </div>
  )
}
