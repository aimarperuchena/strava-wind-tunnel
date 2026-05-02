import { useState, useEffect } from 'react'
import { getRoutes } from '../services/strava'

const ROUTE_TYPES = { 1: 'Carretera', 2: 'MTB', 3: 'Ciclocross' }

function formatDistance(meters) {
  return (meters / 1000).toFixed(1) + ' km'
}

function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

export default function RouteList({ token, athlete, onSelect }) {
  const [routes, setRoutes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!athlete?.id) return
    getRoutes(token, athlete.id)
      .then(setRoutes)
      .catch(() => setError('No se pudieron cargar las rutas'))
      .finally(() => setLoading(false))
  }, [token, athlete?.id])

  if (loading) return <div className="loading">Cargando rutas planificadas...</div>
  if (error) return <div className="error">{error}</div>
  if (!routes.length) return (
    <div className="empty">No tienes rutas planificadas guardadas en Strava</div>
  )

  return (
    <div className="activity-list">
      <h2>Rutas planificadas ({routes.length})</h2>
      <div className="activity-grid">
        {routes.map(r => (
          <button key={r.id} className="activity-card" onClick={() => onSelect(r)}>
            <div className="activity-name">{r.name}</div>
            <div className="activity-meta">
              <span>{formatDistance(r.distance)}</span>
              {r.estimated_moving_time > 0 && (
                <span>{formatDuration(r.estimated_moving_time)}</span>
              )}
              <span>{ROUTE_TYPES[r.type] || 'Bici'}</span>
            </div>
            {r.elevation_gain > 0 && (
              <div className="activity-elev">↑ {Math.round(r.elevation_gain)} m</div>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
