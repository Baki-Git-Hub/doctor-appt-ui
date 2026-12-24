import { useState } from 'react'
import {
  getCurrentDateKey,
  saveDoctorAvailability,
} from './availability'

const locations = ['T. Nagar', 'West Mambalam']

const timeOptions = Array.from({ length: 48 }, (_, index) => {
  const totalMinutes = index * 30
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  const period = hours < 12 ? 'AM' : 'PM'
  const displayHours = hours % 12 || 12

  return {
    value: `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`,
    label: `${displayHours}:${String(minutes).padStart(2, '0')} ${period}`,
  }
})

const createAvailability = () => ({
  id: crypto.randomUUID(),
  location: '',
  startTime: '',
  endTime: '',
})

function DoctorAvailability() {
  const [available, setAvailable] = useState('no')
  const [availabilities, setAvailabilities] = useState([createAvailability()])
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleAvailabilityChange = (event) => {
    setAvailable(event.target.value)
    setMessage('')
  }

  const updateAvailability = (id, field, value) => {
    setAvailabilities((current) =>
      current.map((item) =>
        item.id === id ? { ...item, [field]: value } : item,
      ),
    )
    setMessage('')
  }

  const addAvailability = () => {
    setAvailabilities((current) => [...current, createAvailability()])
    setMessage('')
  }

  const removeAvailability = (id) => {
    if (!window.confirm('Delete this availability row?')) {
      return
    }

    setAvailabilities((current) =>
      current.length === 1
        ? current
        : current.filter((item) => item.id !== id),
    )
    setMessage('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (available === 'yes') {
      const incompleteEntry = availabilities.some(
        ({ location, startTime, endTime }) =>
          !location || !startTime || !endTime,
      )

      if (incompleteEntry) {
        setMessage('Please complete every location and time range.')
        return
      }

      const invalidRange = availabilities.some(
        ({ startTime, endTime }) => endTime <= startTime,
      )

      if (invalidRange) {
        setMessage('Each end time must be after its start time.')
        return
      }
    }

    const availabilityData = {
      date: getCurrentDateKey(),
      available: available === 'yes',
      availabilities:
        available === 'yes'
          ? availabilities.map(({ location, startTime, endTime }) => ({
              location,
              startTime,
              endTime,
            }))
          : [],
      savedAt: new Date().toISOString(),
    }

    setIsSubmitting(true)
    try {
      await saveDoctorAvailability(availabilityData)
      setMessage('Your availability has been saved.')
    } catch (requestError) {
      setMessage(
        requestError.message ||
          'Unable to save your availability. Please try again.',
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <div className="card-header">
        <h1 id="page-title">Set your availability</h1>
        <p>Let patients know when you are available to visit today.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <fieldset>
          <legend>Available Today?</legend>
          <div className="radio-options">
            <label className="radio-card">
              <input
                type="radio"
                name="availability"
                value="yes"
                checked={available === 'yes'}
                onChange={handleAvailabilityChange}
              />
              <span className="radio-mark" aria-hidden="true"></span>
              <span>
                <strong>Yes, I am available</strong>
                <small>Add one or more locations and times</small>
              </span>
            </label>

            <label className="radio-card">
              <input
                type="radio"
                name="availability"
                value="no"
                checked={available === 'no'}
                onChange={handleAvailabilityChange}
              />
              <span className="radio-mark" aria-hidden="true"></span>
              <span>
                <strong>No, I am unavailable</strong>
                <small>Patients will see you as unavailable</small>
              </span>
            </label>
          </div>
        </fieldset>

        {available === 'yes' && (
          <div className="availability-details">
            {availabilities.map((item, index) => (
              <div className="availability-entry" key={item.id}>
                <div className="entry-heading">
                  <strong>Availability {index + 1}</strong>
                  {availabilities.length > 1 && (
                    <button
                      type="button"
                      className="remove-entry"
                      onClick={() => removeAvailability(item.id)}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <label htmlFor={`location-${item.id}`}>Location</label>
                <select
                  id={`location-${item.id}`}
                  value={item.location}
                  onChange={(event) =>
                    updateAvailability(item.id, 'location', event.target.value)
                  }
                >
                  <option value="">Select a location</option>
                  {locations.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>

                <div className="time-range">
                  <div>
                    <label htmlFor={`start-time-${item.id}`}>Start time</label>
                    <select
                      id={`start-time-${item.id}`}
                      value={item.startTime}
                      onChange={(event) =>
                        updateAvailability(
                          item.id,
                          'startTime',
                          event.target.value,
                        )
                      }
                    >
                      <option value="">Select start time</option>
                      {timeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor={`end-time-${item.id}`}>End time</label>
                    <select
                      id={`end-time-${item.id}`}
                      value={item.endTime}
                      onChange={(event) =>
                        updateAvailability(
                          item.id,
                          'endTime',
                          event.target.value,
                        )
                      }
                    >
                      <option value="">Select end time</option>
                      {timeOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}

            <button type="button" className="add-entry" onClick={addAvailability}>
              + Add another availability
            </button>
          </div>
        )}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : 'Submit availability'}
        </button>

        {message && (
          <p
            className={`form-message ${
              message.includes('saved') ? 'success' : 'error'
            }`}
            role="status"
          >
            {message}
          </p>
        )}
      </form>
    </>
  )
}

export default DoctorAvailability
