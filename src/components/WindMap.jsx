import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Polyline, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { decodePolyline } from '../utils/polyline'
import { fetchWindData, getWindAtTime, annotateRoute } from '../services/wind'

const SEGMENT_COLORS = {
  tailwind: '#22c55e',
  headwind: '#ef4444',
  crosswind: '#f59e0b',
}

const WIND_LABELS = {
  tailwind: 'Viento a favor',
  headwind: 'Viento en contra',
  crosswind: 'Viento lateral',
}

function FitBounds({ points }) {
  const map = useMap()
  useEffect(() => {
    if (points.length) map.fitBounds(points)
  }, [map, points])
  return null
}

function WindArrow({ direction, speed }) {
  const rotation = direction
  return (
    <div className="wind-arrow-container">
      <div className="wind-arrow" style={{ transform: `rotate(${rotation}deg)` }}>↑</div>
      <div className="wind-speed">{Math.round(speed)} km/h</div>
    </div>
  )
}

export default function WindMap({ activity }) {
  const [segments, setSegments] = useState([])
  const [wind, setWind] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const points = decodePolyline(activity.map.summary_polyline)

  // Centroid of route for weather query
  const centroidLat = points.reduce((s, p) => s + p[0], 0) / points.length
  const centroidLng = points.reduce((s, p) => s + p[1], 0) / points.length
  const startDate = new Date(activity.start_date)

  useEffect(() => {
    setLoading(true)
    setError(null)
    fetchWindData(centroidLat, centroidLng, startDate)
      .then(data => {
        const w = getWindAtTime(data, startDate)
        setWind(w)
        setSegments(annotateRoute(points, w))
      })
      .catch(() => setError('No se pudo obtener datos de viento'))
      .finally(() => setLoading(false))
  }, [activity.id])

  if (loading) return <div className="loading">Consultando datos de viento...</div>
  if (error) return <div className="error">{error}</div>

  return (
    <div className="wind-map-wrapper">
      <div className="wind-info-bar">
        <div className="wind-info-title">{activity.name}</div>
        <div className="wind-info-stats">
          {wind && <WindArrow direction={wind.direction} speed={wind.speed} />}
          <div className="legend">
            {Object.entries(WIND_LABELS).map(([k, v]) => (
              <div key={k} className="legend-item">
                <span className="legend-dot" style={{ background: SEGMENT_COLORS[k] }} />
                {v}
              </div>
            ))}
          </div>
        </div>
      </div>

      <MapContainer
        center={[centroidLat, centroidLng]}
        zoom={13}
        className="leaflet-map"
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />
        <FitBounds points={points} />
        {segments.map((seg, i) => (
          <Polyline
            key={i}
            positions={[seg.start, seg.end]}
            pathOptions={{ color: SEGMENT_COLORS[seg.type], weight: 5, opacity: 0.85 }}
          >
            <Tooltip sticky>
              <b>{WIND_LABELS[seg.type]}</b><br />
              Viento: {Math.round(seg.wind.speed)} km/h desde {Math.round(seg.wind.direction)}°
            </Tooltip>
          </Polyline>
        ))}
      </MapContainer>
    </div>
  )
}
