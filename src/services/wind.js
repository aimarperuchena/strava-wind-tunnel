import axios from 'axios'

const BASE_URL = 'https://archive-api.open-meteo.com/v1/archive'
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'

/**
 * Fetch hourly wind data for a bounding box around the route.
 * We use the centroid of the route and the activity start time.
 */
export async function fetchWindData(lat, lng, date) {
  const dateStr = date.toISOString().split('T')[0]
  const res = await axios.get(BASE_URL, {
    params: {
      latitude: lat.toFixed(4),
      longitude: lng.toFixed(4),
      start_date: dateStr,
      end_date: dateStr,
      hourly: 'wind_speed_10m,wind_direction_10m',
      wind_speed_unit: 'kmh',
      timezone: 'auto',
    },
  })
  return res.data
}

/**
 * Extract wind speed and direction for the closest hour to `date`.
 */
export function getWindAtTime(windData, date) {
  const times = windData.hourly.time
  const speeds = windData.hourly.wind_speed_10m
  const directions = windData.hourly.wind_direction_10m

  const target = date.getTime()
  let closest = 0
  let minDiff = Infinity

  times.forEach((t, i) => {
    const diff = Math.abs(new Date(t).getTime() - target)
    if (diff < minDiff) {
      minDiff = diff
      closest = i
    }
  })

  return {
    speed: speeds[closest],
    direction: directions[closest], // meteorological: 0=N, 90=E, 180=S, 270=W
  }
}

/**
 * Calculate bearing between two GPS points (degrees, 0=N clockwise).
 */
export function calcBearing(lat1, lon1, lat2, lon2) {
  const toRad = d => (d * Math.PI) / 180
  const dLon = toRad(lon2 - lon1)
  const y = Math.sin(dLon) * Math.cos(toRad(lat2))
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon)
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360
}

/**
 * Classify wind relative to direction of travel.
 * Returns 'tailwind' | 'headwind' | 'crosswind'
 *
 * Wind direction (meteorological) is where wind comes FROM.
 * We compare against the direction the cyclist is going.
 */
export function classifyWind(bearingDeg, windDirectionDeg) {
  // Convert meteorological wind direction to where wind is going TO
  const windTo = (windDirectionDeg + 180) % 360
  let angle = Math.abs(bearingDeg - windTo) % 360
  if (angle > 180) angle = 360 - angle

  if (angle <= 45) return 'tailwind'
  if (angle >= 135) return 'headwind'
  return 'crosswind'
}

/**
 * Fetch current wind forecast for a location (used for planned routes).
 */
export async function fetchWindForecast(lat, lng) {
  const res = await axios.get(FORECAST_URL, {
    params: {
      latitude: lat.toFixed(4),
      longitude: lng.toFixed(4),
      hourly: 'wind_speed_10m,wind_direction_10m',
      wind_speed_unit: 'kmh',
      timezone: 'auto',
      forecast_days: 1,
    },
  })
  return getWindAtTime(res.data, new Date())
}

/**
 * Calculate headwind/tailwind/crosswind percentages and estimated times.
 * estimatedMovingTime in seconds (optional, from Strava route data).
 */
export function calcWindStats(segments, estimatedMovingTime = null) {
  const counts = { headwind: 0, tailwind: 0, crosswind: 0 }
  segments.forEach(s => counts[s.type]++)
  const total = segments.length || 1

  const pct = {
    headwind: Math.round((counts.headwind / total) * 100),
    tailwind: Math.round((counts.tailwind / total) * 100),
    crosswind: Math.round((counts.crosswind / total) * 100),
  }

  const avgSpeed = Math.round(
    segments.reduce((sum, seg) => sum + seg.wind.speed, 0) / total
  )

  const times = estimatedMovingTime
    ? {
        headwind: Math.round((counts.headwind / total) * estimatedMovingTime),
        tailwind: Math.round((counts.tailwind / total) * estimatedMovingTime),
        crosswind: Math.round((counts.crosswind / total) * estimatedMovingTime),
      }
    : null

  return { ...pct, avgSpeed, times }
}

/**
 * Sample every Nth point from a decoded polyline array [[lat,lng], ...]
 * and annotate each segment with wind classification.
 */
export function annotateRoute(points, wind, sampleEvery = 1) {
  const segments = []
  for (let i = 0; i < points.length - sampleEvery; i += sampleEvery) {
    const [lat1, lng1] = points[i]
    const [lat2, lng2] = points[i + sampleEvery] || points[points.length - 1]
    const bearing = calcBearing(lat1, lng1, lat2, lng2)
    const type = classifyWind(bearing, wind.direction)
    segments.push({ start: [lat1, lng1], end: [lat2, lng2], type, bearing, wind })
  }
  return segments
}
