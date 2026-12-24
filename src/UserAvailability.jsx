import { useCallback, useEffect, useState } from 'react'
import {
  getCurrentDateKey,
  getDoctorAvailability,
} from './availability'

const formatTime = (time) => {
  const [hours, minutes] = time.split(':').map(Number)
  const period = hours < 12 ? 'AM' : 'PM'
  const displayHours = hours % 12 || 12
  return `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`
}

const normalizeAvailability = (response) => {
  const availability =
    response?.availability || (response?.date ? response : null)

  return availability?.date === getCurrentDateKey() ? availability : null
}

function UserAvailability() {
  const [availabilityData, setAvailabilityData] = useState({
    availability: null,
    error: '',
  })
  const [isLoading, setIsLoading] = useState(true)
  const { availability, error } = availabilityData

  const loadAvailability = useCallback(async () => {
    setIsLoading(true)
    try {
      const response = await getDoctorAvailability(getCurrentDateKey())
      setAvailabilityData({
        availability: normalizeAvailability(response),
        error: '',
      })
    } catch (requestError) {
      setAvailabilityData({
        availability: null,
        error:
          requestError.message ||
          'Unable to read the doctor’s availability.',
      })
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const loadInitialAvailability = async () => {
      try {
        const response = await getDoctorAvailability(getCurrentDateKey())
        if (!cancelled) {
          setAvailabilityData({
            availability: normalizeAvailability(response),
            error: '',
          })
        }
      } catch (requestError) {
        if (!cancelled) {
          setAvailabilityData({
            availability: null,
            error:
              requestError.message ||
              'Unable to read the doctor’s availability.',
          })
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadInitialAvailability()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <>
      <div className="card-header">
        <h1 id="page-title">Doctor availability</h1>
        <p>View today’s visiting location and available time range.</p>
      </div>

      {error && (
        <p className="form-message error" role="status">
          {error}
        </p>
      )}

      {!error && !isLoading && availability?.available && (
        <div className="availability-list">
          {availability.availabilities.map((item, index) => (
            <div className="availability-status available" key={index}>
              <span className="status-dot" aria-hidden="true"></span>
              <div>
                <strong>
                  {availability.availabilities.length > 1
                    ? `Availability ${index + 1}`
                    : 'Available today'}
                </strong>
                <p>
                  <span>Location</span>
                  {item.location}
                </p>
                <p>
                  <span>Visiting time</span>
                  {formatTime(item.startTime)} – {formatTime(item.endTime)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {!error && !isLoading && !availability && (
        <div className="availability-status empty">
          <strong>Availability not confirmed</strong>
          <p>The doctor is yet to confirm availability for today.</p>
        </div>
      )}

      {!error && !isLoading && availability && !availability.available && (
        <div className="availability-status unavailable">
          <span className="status-dot" aria-hidden="true"></span>
          <div>
            <strong>Unavailable today</strong>
            <p>The doctor is not available for visits today.</p>
          </div>
        </div>
      )}

      <button
        type="button"
        className="refresh-button"
        onClick={loadAvailability}
        disabled={isLoading}
      >
        {isLoading ? 'Loading availability...' : 'Refresh availability'}
      </button>
    </>
  )
}

export default UserAvailability
