export const DOCTOR_MOBILE_NUMBER = '8122727341'

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/$/, '')

export const getAccountRole = (mobileNumber) =>
  mobileNumber === DOCTOR_MOBILE_NUMBER ? 'doctor' : 'user'

const apiRequest = async (path, options) => {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    let message = 'The account service request failed.'
    try {
      const body = await response.json()
      message = body.message || message
    } catch {
      // Keep the fallback message when the response has no JSON body.
    }
    throw new Error(message)
  }

  return response.json()
}

export const hashPassword = async (password) => {
  if (!window.crypto?.subtle) {
    throw new Error('Secure password hashing is unavailable in this browser.')
  }

  const bytes = new TextEncoder().encode(password)
  const digest = await window.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export const saveAccount = async (account) => {
  const normalizedUsername = account.username.toLowerCase()
  const normalizedEmail = account.email.toLowerCase()
  const passwordHash = await hashPassword(account.password)

  return apiRequest('/api/accounts/register', {
    method: 'POST',
    body: JSON.stringify({
      mobileNumber: account.mobileNumber,
      email: normalizedEmail,
      username: normalizedUsername,
      passwordHash,
    }),
  })
}

export const authenticateAccount = async (identifier, password) => {
  const passwordHash = await hashPassword(password)
  return apiRequest('/api/accounts/login', {
    method: 'POST',
    body: JSON.stringify({
      identifier,
      passwordHash,
    }),
  })
}
