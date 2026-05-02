import { useState, useEffect } from 'react'
import { getActivities } from '../services/strava'

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('es-ES', {
    day: '2-digit', month: 'short', year: 'numeric',
  })
}

function formatDistance(meters) {
  return (meters / 1000).toFixed(1) + ' km'
}

function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

export default function ActivityList({ token, onSelect }) {
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    getActivities(token)
      .then(setActivities)
      .catch(() => setError('No se pudieron cargar las actividades'))
      .finally(() => setLoading(false))
  }, [token])

  if (loading) return <div className="loading">Cargando actividades...</div>
  if (error) return <div className="error">{error}</div>
  if (!activities.length) return <div className="empty">No se encontraron rutas en bici con recorrido.</div>

  return (
    <div className="activity-list">
      <h2>Tus rutas en bici</h2>
      <div className="activity-grid">
        {activities.map(a => (
          <button key={a.id} className="activity-card" onClick={() => onSelect(a)}>
            <div className="activity-name">{a.name}</div>
            <div className="activity-meta">
              <span>{formatDate(a.start_date)}</span>
              <span>{formatDistance(a.distance)}</span>
              <span>{formatDuration(a.moving_time)}</span>
            </div>
            {a.total_elevation_gain > 0 && (
              <div className="activity-elev">↑ {Math.round(a.total_elevation_gain)} m</div>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
