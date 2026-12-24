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
    let message = 'The medicine request service failed.'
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

const normalizeRequest = (request) => ({
  ...request,
  id: request.id || request._id,
})

export const getMedicineRequests = async (userId) => {
  const query = userId
    ? `?userId=${encodeURIComponent(userId)}`
    : ''
  const response = await apiRequest(
    `/api/patients/medicine-request${query}`,
  )
  const records = Array.isArray(response)
    ? response
    : response?.requests || response?.medicineRequests || response?.data || []

  return records
    .map(normalizeRequest)
    .filter((request) => {
      if (!userId) {
        return true
      }

      const requestUserId =
        request.userId ||
        request.user?.id ||
        request.user?._id ||
        request.accountId

      return !requestUserId || String(requestUserId) === String(userId)
    })
}

export const isActiveMedicineRequest = (request) => {
  if (typeof request.active === 'boolean') {
    return request.active
  }

  const status = request.status?.toLowerCase()
  return !status || status === 'active' || status === 'pending'
}

export const getActiveMedicineRequests = async () =>
  (await getMedicineRequests()).filter(isActiveMedicineRequest)

export const isClosedMedicineRequest = (request) => {
  const status = request.status?.toLowerCase()
  if (typeof request.active === 'boolean' && !request.active && !status) {
    return true
  }

  return (
    status === 'cancelled' ||
    status === 'canceled' ||
    status === 'completed' ||
    status === 'closed'
  )
}

export const updateMedicineRequestStatus = async (
  requestId,
  status,
  userId,
) => {
  if (!requestId) {
    throw new Error('The medicine request ID is missing.')
  }

  if (!userId) {
    throw new Error('The logged-in user ID is missing.')
  }

  const response = await apiRequest(
    `/api/patients/medicine-request/${encodeURIComponent(requestId)}`,
    {
      method: 'PUT',
      body: JSON.stringify({ status, userId }),
    },
  )

  const updatedRequest =
    response?.request ||
    response?.medicineRequest ||
    response?.data ||
    response

  return updatedRequest && typeof updatedRequest === 'object'
    ? normalizeRequest(updatedRequest)
    : null
}
