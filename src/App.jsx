import { useState } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import LoginPage from './components/LoginPage'
import CallbackPage from './components/CallbackPage'
import ActivityList from './components/ActivityList'
import WindMap from './components/WindMap'
import RouteList from './components/RouteList'
import RouteWindMap from './components/RouteWindMap'
import './App.css'

function Dashboard({ token, athlete, logout }) {
  const [view, setView] = useState('activities')
  const [selectedActivity, setSelectedActivity] = useState(null)
  const [selectedRoute, setSelectedRoute] = useState(null)

  const inDetail = selectedActivity || selectedRoute

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <span className="logo">🚴 Wind Tunnel</span>
        </div>
        <div className="header-right">
          {athlete && (
            <span className="athlete-name">
              {athlete.firstname} {athlete.lastname}
            </span>
          )}
          <button className="btn-logout" onClick={logout}>Salir</button>
        </div>
      </header>

      {!inDetail && (
        <nav className="tab-nav">
          <button
            className={`tab-btn${view === 'activities' ? ' active' : ''}`}
            onClick={() => setView('activities')}
          >
            Actividades
          </button>
          <button
            className={`tab-btn${view === 'routes' ? ' active' : ''}`}
            onClick={() => setView('routes')}
          >
            Rutas planificadas
          </button>
        </nav>
      )}

      <main className="app-main">
        {view === 'activities' ? (
          selectedActivity ? (
            <div className="map-view">
              <button className="btn-back" onClick={() => setSelectedActivity(null)}>
                ← Volver a actividades
              </button>
              <WindMap activity={selectedActivity} />
            </div>
          ) : (
            <ActivityList token={token} onSelect={setSelectedActivity} />
          )
        ) : (
          selectedRoute ? (
            <div className="map-view">
              <button className="btn-back" onClick={() => setSelectedRoute(null)}>
                ← Volver a rutas
              </button>
              <RouteWindMap route={selectedRoute} />
            </div>
          ) : (
            <RouteList token={token} athlete={athlete} onSelect={setSelectedRoute} />
          )
        )}
      </main>
    </div>
  )
}

export default function App() {
  const { isLoggedIn, token, athlete, login, logout } = useAuth()

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/callback" element={<CallbackPage login={login} />} />
        <Route
          path="/"
          element={
            isLoggedIn
              ? <Dashboard token={token} athlete={athlete} logout={logout} />
              : <LoginPage />
          }
        />
      </Routes>
    </BrowserRouter>
  )
}
