export const getCurrentDateKey = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/$/, '')

const apiRequest = async (path, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    let message = 'The availability service request failed.'
    try {
      const body = await response.json()
      message = body.message || message
    } catch {
      // Keep the fallback message when the response has no JSON body.
    }
    throw new Error(message)
  }

  return response.status === 204 ? null : response.json()
}

export const saveDoctorAvailability = (availability) =>
  apiRequest('/api/availability/today', {
    method: 'POST',
    body: JSON.stringify(availability),
  })

export const getDoctorAvailability = () =>
  apiRequest(`/api/availability/today`)
