import { useEffect, useRef, useState } from 'react'
import {
  getMedicineRequests,
  isActiveMedicineRequest,
  updateMedicineRequestStatus,
} from './medicineRequestApi'

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5000'
).replace(/\/$/, '')

const emptyForm = {
  cardNumber: '',
  patientName: '',
  lastVisited: '',
}

const getTodayDateKey = () => {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const apiRequest = async (path, options = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (!response.ok) {
    let message = 'The patient service request failed.'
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

const normalizePatient = (patient) => ({
  ...patient,
  id: patient.id || patient._id,
})

const formatDate = (date) => {
  if (!date) {
    return '-'
  }

  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString()
}

const formatDateTime = (value) => {
  if (!value) {
    return '-'
  }

  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '-' : date.toLocaleString()
}

function ActionIcon({ type }) {
  if (type === 'add') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 5v14M5 12h14" />
      </svg>
    )
  }

  if (type === 'edit') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 20h4l11-11-4-4L4 16v4ZM13 7l4 4" />
      </svg>
    )
  }

  if (type === 'delete') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5" />
      </svg>
    )
  }

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3h10l3 3v15H6V3ZM16 3v4h4M9 11h7M9 15h7M9 19h4" />
    </svg>
  )
}

function PatientManagement({ userId }) {
  const [patientData, setPatientData] = useState({
    patients: [],
    error: '',
  })
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [formMode, setFormMode] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isBusy, setIsBusy] = useState(false)
  const [activeTab, setActiveTab] = useState('patients')
  const [medicineRequests, setMedicineRequests] = useState([])
  const [requestsError, setRequestsError] = useState('')
  const [isRequestsLoading, setIsRequestsLoading] = useState(true)
  const [pendingCancel, setPendingCancel] = useState(null)
  const [isCancelling, setIsCancelling] = useState(false)
  const selectAllRef = useRef(null)
  const { patients, error } = patientData

  const allSelected =
    patients.length > 0 && selectedIds.size === patients.length

  useEffect(() => {
    let cancelled = false

    const loadPatients = async () => {
      try {
        const records = await apiRequest('/api/patients')
        if (!cancelled) {
          setPatientData({
            patients: records.map(normalizePatient),
            error: '',
          })
        }
      } catch (requestError) {
        if (!cancelled) {
          setPatientData({
            patients: [],
            error:
              requestError.message ||
              'Unable to load patient records from the service.',
          })
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadPatients()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    const loadMedicineRequests = async () => {
      try {
        const records = await getMedicineRequests(userId)
        if (!cancelled) {
          setMedicineRequests(records)
          setRequestsError('')
        }
      } catch (requestError) {
        if (!cancelled) {
          setRequestsError(
            requestError.message ||
              'Unable to load your medicine requests.',
          )
        }
      } finally {
        if (!cancelled) {
          setIsRequestsLoading(false)
        }
      }
    }

    loadMedicineRequests()
    return () => {
      cancelled = true
    }
  }, [userId])

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate =
        selectedIds.size > 0 && !allSelected
    }
  }, [allSelected, selectedIds])

  const toggleAll = () => {
    setSelectedIds(
      allSelected ? new Set() : new Set(patients.map(({ id }) => id)),
    )
  }

  const togglePatient = (id) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const openAddForm = () => {
    setForm({ ...emptyForm, lastVisited: getTodayDateKey() })
    setFormMode('add')
    setMessage('')
  }

  const openEditForm = () => {
    if (selectedIds.size !== 1) {
      return
    }

    const selectedId = [...selectedIds][0]
    const patient = patients.find(({ id }) => id === selectedId)
    if (!patient) {
      return
    }

    setForm({
      cardNumber: patient.cardNumber,
      patientName: patient.patientName,
      lastVisited: patient.lastVisited,
    })
    setFormMode('edit')
    setMessage('')
  }

  const closeForm = () => {
    setFormMode(null)
    setForm(emptyForm)
  }

  const updateForm = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!form.cardNumber.trim() || !form.patientName.trim()) {
      setMessage('Reference number and patient name are required.')
      return
    }

    if (form.lastVisited > getTodayDateKey()) {
      setMessage('Last visited date cannot be in the future.')
      return
    }

    const patient = {
      cardNumber: form.cardNumber.trim(),
      patientName: form.patientName.trim(),
      lastVisited: form.lastVisited,
    }

    setIsBusy(true)
    try {
      if (formMode === 'add') {
        const createdPatient = await apiRequest('/api/patients', {
          method: 'POST',
          body: JSON.stringify(patient),
        })
        const normalizedPatient = normalizePatient(createdPatient)
        setPatientData((current) => ({
          patients: [normalizedPatient, ...current.patients],
          error: '',
        }))
        setMessage('Patient record added.')
        closeForm()
      } else {
        const selectedId = [...selectedIds][0]
        const updatedPatient = await apiRequest(
          `/api/patients/${selectedId}`,
          {
            method: 'PUT',
            body: JSON.stringify(patient),
          },
        )
        const normalizedPatient = normalizePatient(updatedPatient)
        setPatientData((current) => ({
          patients: current.patients.map((record) =>
            record.id === selectedId ? normalizedPatient : record,
          ),
          error: '',
        }))
        setMessage('Patient record updated.')
        closeForm()
      }
    } catch (requestError) {
      setMessage(requestError.message || 'Unable to save the patient record.')
    } finally {
      setIsBusy(false)
    }
  }

  const deleteSelected = async () => {
    if (selectedIds.size === 0) {
      return
    }

    setIsBusy(true)
    try {
      await Promise.all(
        [...selectedIds].map((id) =>
          apiRequest(`/api/patients/${id}`, { method: 'DELETE' }),
        ),
      )
      setPatientData((current) => ({
        patients: current.patients.filter(
          ({ id }) => !selectedIds.has(id),
        ),
        error: '',
      }))
      setSelectedIds(new Set())
      setMessage(
        `${selectedIds.size} patient record${selectedIds.size > 1 ? 's' : ''} deleted.`,
      )
    } catch (requestError) {
      setMessage(requestError.message || 'Unable to delete patient records.')
    } finally {
      setIsBusy(false)
    }
  }

  const requestMedicine = async () => {
    if (selectedIds.size === 0) {
      return
    }

    if (!userId) {
      setMessage('Unable to identify the logged-in user.')
      return
    }

    setIsBusy(true)
    try {
      const selectedPatients = patients.filter(({ id }) =>
        selectedIds.has(id),
      )
      await apiRequest('/api/patients/medicine-request', {
        method: 'POST',
        body: JSON.stringify({
          userId,
          patientIds: [...selectedIds],
          patients: selectedPatients.map(
            ({ id, patientName, cardNumber }) => ({
              patientId: id,
              patientName,
              cardNumber,
            }),
          ),
        }),
      })
      try {
        const updatedRequests = await getMedicineRequests(userId)
        setMedicineRequests(updatedRequests)
        setRequestsError('')
      } catch {
        setRequestsError(
          'Medicine request created, but the request list could not be refreshed.',
        )
      }
      setMessage(
        `Medicine request created for ${selectedIds.size} selected patient${selectedIds.size > 1 ? 's' : ''}.`,
      )
    } catch (requestError) {
      setMessage(requestError.message || 'Unable to create the medicine request.')
    } finally {
      setIsBusy(false)
    }
  }

  const cancelMedicineRequest = async () => {
    if (!pendingCancel) {
      return
    }

    setIsCancelling(true)
    setRequestsError('')
    try {
      await updateMedicineRequestStatus(
        pendingCancel.id,
        'Cancelled',
        userId,
      )
      setMedicineRequests((current) =>
        current.map((request) =>
          request.id === pendingCancel.id
            ? { ...request, status: 'Cancelled', active: false }
            : request,
        ),
      )
      setPendingCancel(null)
    } catch (requestError) {
      setRequestsError(
        requestError.message ||
          'Unable to cancel the medicine request.',
      )
    } finally {
      setIsCancelling(false)
    }
  }

  const selectedCount = selectedIds.size

  return (
    <>
      <div className="card-header">
        <span className="eyebrow">Patient management</span>
        <h1 id="page-title">
          {activeTab === 'patients'
            ? 'Patient records'
            : 'Medicine requests'}
        </h1>
        <p>
          {activeTab === 'patients'
            ? 'Manage patient cards and request medicine for selected patients.'
            : 'View and cancel your medicine requests.'}
        </p>
      </div>

      <div className="medicine-request-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'patients'}
          className={activeTab === 'patients' ? 'active' : ''}
          onClick={() => setActiveTab('patients')}
        >
          Patient Records
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'requests'}
          className={activeTab === 'requests' ? 'active' : ''}
          onClick={() => setActiveTab('requests')}
        >
          Medicine Requests
        </button>
      </div>

      {activeTab === 'patients' && error && (
        <p className="form-message error" role="status">
          {error}
        </p>
      )}

      {activeTab === 'patients' && (
        <div className="patient-toolbar" aria-label="Patient record actions">
        <button
          type="button"
          className="patient-action"
          onClick={openAddForm}
          disabled={isLoading || isBusy}
          title="Add record"
          aria-label="Add record"
        >
          <ActionIcon type="add" />
        </button>
        <button
          type="button"
          className="patient-action"
          onClick={openEditForm}
          disabled={selectedCount !== 1 || isBusy}
          title="Edit selected record"
          aria-label="Edit selected record"
        >
          <ActionIcon type="edit" />
        </button>
        <button
          type="button"
          className="patient-action danger"
          onClick={deleteSelected}
          disabled={selectedCount === 0 || isBusy}
          title="Delete selected records"
          aria-label="Delete selected records"
        >
          <ActionIcon type="delete" />
        </button>
        <button
          type="button"
          className="patient-action"
          onClick={requestMedicine}
          disabled={selectedCount === 0 || isBusy}
          title="Request medicine for selected record"
          aria-label="Request medicine for selected record"
        >
          <ActionIcon type="medicine" />
        </button>
        </div>
      )}

      {activeTab === 'patients' && formMode && (
        <form className="patient-form" onSubmit={handleSubmit} noValidate>
          <strong>{formMode === 'add' ? 'Add Record' : 'Edit Record'}</strong>
          <div className="patient-form-grid">
            <label>
              Reference number
              <input
                name="cardNumber"
                value={form.cardNumber}
                onChange={updateForm}
              />
            </label>
            <label>
              Patient name
              <input
                name="patientName"
                value={form.patientName}
                onChange={updateForm}
              />
            </label>
            <label>
              Last visited
              <input
                name="lastVisited"
                type="date"
                value={form.lastVisited}
                max={getTodayDateKey()}
                onChange={updateForm}
              />
            </label>
          </div>
          <div className="patient-form-actions">
            <button type="submit" disabled={isBusy}>
              {formMode === 'add' ? 'Add Record' : 'Save changes'}
            </button>
            <button type="button" onClick={closeForm} disabled={isBusy}>
              Cancel
            </button>
          </div>
        </form>
      )}

      {activeTab === 'patients' && message && (
        <p
          className={`form-message ${message.includes('Unable') ? 'error' : 'success'}`}
          role="status"
        >
          {message}
        </p>
      )}

      {activeTab === 'patients' && (
        <div className="patient-table-wrapper">
        <table className="patient-table">
          <thead>
            <tr>
              <th className="checkbox-column">
                <input
                  ref={selectAllRef}
                  type="checkbox"
                  checked={allSelected}
                  disabled={patients.length === 0}
                  onChange={toggleAll}
                  aria-label="Select all patient records"
                />
              </th>
              <th>Reference number</th>
              <th>Patient name</th>
              <th>Last visited</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan="4" className="empty-table">
                  Loading patient records...
                </td>
              </tr>
            ) : patients.length === 0 ? (
              <tr>
                <td colSpan="4" className="empty-table">
                  No patient records yet. Use Add to create one.
                </td>
              </tr>
            ) : (
              patients.map((patient) => (
                <tr key={patient.id}>
                  <td className="checkbox-column">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(patient.id)}
                      onChange={() => togglePatient(patient.id)}
                      aria-label={`Select ${patient.patientName}`}
                    />
                  </td>
                  <td>{patient.cardNumber}</td>
                  <td>{patient.patientName}</td>
                  <td>{formatDate(patient.lastVisited)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      )}

      {activeTab === 'requests' && requestsError && (
        <p className="form-message error" role="status">
          {requestsError}
        </p>
      )}

      {activeTab === 'requests' && isRequestsLoading && (
        <p className="medicine-request-empty">
          Loading your medicine requests...
        </p>
      )}

      {activeTab === 'requests' &&
        !isRequestsLoading &&
        !requestsError &&
        medicineRequests.length === 0 && (
          <p className="medicine-request-empty">
            No medicine requests found.
          </p>
        )}

      {activeTab === 'requests' &&
        !isRequestsLoading &&
        medicineRequests.length > 0 && (
          <div className="medicine-request-table-wrapper">
            <table className="medicine-request-table">
              <thead>
                <tr>
                  <th>S. No</th>
                  <th>Reference number</th>
                  <th>Patient name</th>
                  <th>Requested on</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {medicineRequests.map((request, index) => (
                  <tr key={request.id || request.requestNumber || index}>
                    <td>{index + 1}</td>
                    <td>
                      {request.cardNumber ||
                        request.patient?.cardNumber ||
                        '-'}
                    </td>
                    <td>
                      {request.patientName ||
                        request.patient?.patientName ||
                        '-'}
                    </td>
                    <td>
                      {formatDateTime(
                        request.requestedAt ||
                          request.createdAt ||
                          request.date,
                      )}
                    </td>
                    <td>
                      {isActiveMedicineRequest(request) ? (
                        <button
                          type="button"
                          className="request-action cancel"
                          onClick={() => {
                            setPendingCancel(request)
                            setRequestsError('')
                          }}
                          aria-label={`Cancel request ${index + 1}`}
                          title="Cancel request"
                        >
                          <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 6l12 12M18 6L6 18" />
                          </svg>
                        </button>
                      ) : (
                        <span className="request-status">
                          {request.status || 'Cancelled'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      {pendingCancel && (
        <div className="confirmation-overlay" role="presentation">
          <div
            className="confirmation-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-request-title"
          >
            <h2 id="cancel-request-title">Cancel medicine request?</h2>
            <p>This request will be marked as Cancelled.</p>
            {requestsError && (
              <p className="form-message error" role="status">
                {requestsError}
              </p>
            )}
            <div className="confirmation-actions">
              <button
                type="button"
                onClick={() => {
                  if (!isCancelling) {
                    setPendingCancel(null)
                    setRequestsError('')
                  }
                }}
                disabled={isCancelling}
              >
                No
              </button>
              <button
                type="button"
                onClick={cancelMedicineRequest}
                disabled={isCancelling}
              >
                {isCancelling ? 'Cancelling...' : 'Yes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default PatientManagement
