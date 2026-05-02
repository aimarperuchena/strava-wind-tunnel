import { getAuthUrl } from '../services/strava'

export default function LoginPage() {
  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-icon">🚴</div>
        <h1>Strava Wind Tunnel</h1>
        <p>Analiza el viento en tus rutas en bici.<br />Descubre cuándo ibas con el viento a favor y en contra.</p>
        <a href={getAuthUrl()} className="btn-strava">
          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Strava_Logo.svg/1200px-Strava_Logo.svg.png" alt="Strava" />
          Conectar con Strava
        </a>
      </div>
    </div>
  )
}
