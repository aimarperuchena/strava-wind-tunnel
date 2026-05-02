import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

export default function CallbackPage({ login }) {
  const navigate = useNavigate()

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    const error = params.get('error')

    if (error || !code) {
      navigate('/')
      return
    }

    login(code).then(() => navigate('/'))
  }, [])

  return <div className="loading">Autenticando con Strava...</div>
}
