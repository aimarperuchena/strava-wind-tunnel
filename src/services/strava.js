import axios from 'axios'

const STRAVA_API = 'https://www.strava.com/api/v3'
const CLIENT_ID = import.meta.env.VITE_STRAVA_CLIENT_ID
const CLIENT_SECRET = import.meta.env.VITE_STRAVA_CLIENT_SECRET
const REDIRECT_URI = import.meta.env.VITE_STRAVA_REDIRECT_URI

export function getAuthUrl() {
  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: 'read_all,activity:read_all',
  })
  return `https://www.strava.com/oauth/authorize?${params}`
}

export async function exchangeToken(code) {
  const res = await axios.post('https://www.strava.com/oauth/token', {
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    code,
    grant_type: 'authorization_code',
  })
  return res.data
}

export async function refreshToken(refresh_token) {
  const res = await axios.post('https://www.strava.com/oauth/token', {
    client_id: CLIENT_ID,
    client_secret: CLIENT_SECRET,
    refresh_token,
    grant_type: 'refresh_token',
  })
  return res.data
}

function getAuthHeaders(token) {
  return { Authorization: `Bearer ${token}` }
}

export async function getActivities(token, page = 1, perPage = 30) {
  const res = await axios.get(`${STRAVA_API}/athlete/activities`, {
    headers: getAuthHeaders(token),
    params: { page, per_page: perPage, type: 'Ride' },
  })
  // filter only bike rides with a route
  return res.data.filter(a => a.map?.summary_polyline)
}

export async function getActivityDetail(token, id) {
  const res = await axios.get(`${STRAVA_API}/activities/${id}`, {
    headers: getAuthHeaders(token),
  })
  return res.data
}

export async function getRoutes(token, athleteId) {
  const all = []
  let page = 1
  while (true) {
    const res = await axios.get(`${STRAVA_API}/athletes/${athleteId}/routes`, {
      headers: getAuthHeaders(token),
      params: { per_page: 30, page },
    })
    const batch = res.data
    all.push(...batch)
    if (batch.length < 30) break
    page++
  }
  return all.filter(r => r.map?.summary_polyline || r.map?.polyline)
}
