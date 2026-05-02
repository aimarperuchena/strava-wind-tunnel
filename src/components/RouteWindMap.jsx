import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, Polyline, Tooltip, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { decodePolyline } from '../utils/polyline'
import { fetchWindForecast, annotateRoute, calcWindStats } from '../services/wind'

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
  return (
    <div className="wind-arrow-container">
      <div className="wind-arrow" style={{ transform: `rotate(${direction}deg)` }}>↑</div>
      <div className="wind-speed">{Math.round(speed)} km/h</div>
    </div>
  )
}

function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

function WindStatBar({ label, pct, time, color }) {
  return (
    <div className="stat-bar-row">
      <span className="stat-bar-label">
        <span className="legend-dot" style={{ background: color }} />
        {label}
      </span>
      <div className="stat-bar-track">
        <div className="stat-bar-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="stat-bar-pct">{pct}%</span>
      {time != null && (
        <span className="stat-bar-time">{formatDuration(time)}</span>
      )}
    </div>
  )
}

export default function RouteWindMap({ route }) {
  const [segments, setSegments] = useState([])
  const [wind, setWind] = useState(null)
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const points = decodePolyline(route.map.summary_polyline || route.map.polyline)
  const centroidLat = points.reduce((s, p) => s + p[0], 0) / points.length
  const centroidLng = points.reduce((s, p) => s + p[1], 0) / points.length

  useEffect(() => {
    setLoading(true)
    setError(null)
    fetchWindForecast(centroidLat, centroidLng)
      .then(w => {
        const segs = annotateRoute(points, w)
        setWind(w)
        setSegments(segs)
        setStats(calcWindStats(segs, route.estimated_moving_time || null))
      })
      .catch(() => setError('No se pudo obtener la previsión de viento'))
      .finally(() => setLoading(false))
  }, [route.id])

  if (loading) return <div className="loading">Consultando previsión de viento...</div>
  if (error) return <div className="error">{error}</div>

  return (
    <div className="wind-map-wrapper">
      <div className="wind-info-bar">
        <div className="wind-info-title">{route.name}</div>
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

      {stats && (
        <div className="wind-stats-panel">
          <div className="wind-stats-header">
            <span className="wind-stats-title">Estadísticas de viento</span>
            <span className="wind-stats-avg">💨 {stats.avgSpeed} km/h promedio</span>
          </div>
          <WindStatBar
            label="A favor"
            pct={stats.tailwind}
            time={stats.times?.tailwind}
            color={SEGMENT_COLORS.tailwind}
          />
          <WindStatBar
            label="En contra"
            pct={stats.headwind}
            time={stats.times?.headwind}
            color={SEGMENT_COLORS.headwind}
          />
          <WindStatBar
            label="Lateral"
            pct={stats.crosswind}
            time={stats.times?.crosswind}
            color={SEGMENT_COLORS.crosswind}
          />
        </div>
      )}

      <MapContainer center={[centroidLat, centroidLng]} zoom={13} className="leaflet-map">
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
