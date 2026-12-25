import { useEffect, useState } from 'react'
import {
  getMedicineRequests,
  isActiveMedicineRequest,
  isClosedMedicineRequest,
  updateMedicineRequestStatus,
} from './medicineRequestApi'

const getCardNumber = (request) =>
  request.cardNumber ||
  request.patientCardNumber ||
  request.patient?.cardNumber ||
  request.patient?.card?.number ||
  '-'

const getPatientName = (request) =>
  request.patientName ||
  request.patient?.patientName ||
  request.patient?.name ||
  request.name ||
  '-'

const getStatusLabel = (request) => {
  const status = request.status?.toLowerCase()
  if (status === 'completed' || status === 'closed') {
    return 'Completed'
  }
  if (status === 'cancelled' || status === 'canceled') {
    return 'Cancelled'
  }
  return request.status || 'Active'
}

function ActionIcon({ type }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {type === 'complete' ? (
        <path d="M5 12l4 4L19 6" />
      ) : (
        <path d="M6 6l12 12M18 6L6 18" />
      )}
    </svg>
  )
}

function MedicineRequests({ onBack, userId, onRequestUpdated }) {
  const [requests, setRequests] = useState([])
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('active')
  const [searchTerm, setSearchTerm] = useState('')
  const [pendingAction, setPendingAction] = useState(null)
  const [isUpdating, setIsUpdating] = useState(false)

  useEffect(() => {
    let cancelled = false

    const loadRequests = async () => {
      try {
        const records = await getMedicineRequests()
        if (!cancelled) {
          setRequests(records)
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(
            requestError.message ||
              'Unable to load active medicine requests.',
          )
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    loadRequests()
    return () => {
      cancelled = true
    }
  }, [])

  const activeRequests = requests.filter(isActiveMedicineRequest)
  const closedRequests = requests.filter(isClosedMedicineRequest)
  const displayedRequests =
    activeTab === 'active' ? activeRequests : closedRequests
  const normalizedSearch = searchTerm.trim().toLowerCase()
  const filteredRequests = displayedRequests.filter((request, index) => {
    const actionText =
      activeTab === 'active'
        ? 'complete cancel'
        : getStatusLabel(request)
    const searchableText = [
      index + 1,
      getCardNumber(request),
      getPatientName(request),
      actionText,
    ]
      .join(' ')
      .toLowerCase()

    return searchableText.includes(normalizedSearch)
  })

  const openConfirmation = (request, status) => {
    setPendingAction({ request, status })
    setError('')
  }

  const closeConfirmation = () => {
    if (!isUpdating) {
      setPendingAction(null)
      setError('')
    }
  }

  const confirmAction = async () => {
    if (!pendingAction) {
      return
    }

    setIsUpdating(true)
    setError('')
    try {
      const updatedRequest = await updateMedicineRequestStatus(
        pendingAction.request.id,
        pendingAction.status,
        userId,
      )
      setRequests((current) =>
        current.map((request) =>
          request.id === pendingAction.request.id
            ? {
                ...request,
                ...updatedRequest,
                status: pendingAction.status,
                active: false,
              }
            : request,
        ),
      )
      setPendingAction(null)
      onRequestUpdated?.()
    } catch (requestError) {
      setError(
        requestError.message ||
          'Unable to update the medicine request.',
      )
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <>
      <div className="card-header">
        <h1 id="page-title">Medicine requests</h1>
        <p>Review and update medicine requests submitted by users.</p>
      </div>

      <div className="medicine-request-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'active'}
          className={activeTab === 'active' ? 'active' : ''}
          onClick={() => setActiveTab('active')}
        >
          Active ({activeRequests.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'closed'}
          className={activeTab === 'closed' ? 'active' : ''}
          onClick={() => setActiveTab('closed')}
        >
          Completed ({closedRequests.length})
        </button>
      </div>

      <div className="medicine-request-search">
        <label htmlFor="medicine-request-search">Search requests</label>
        <input
          id="medicine-request-search"
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search by S. No, card number, patient name, or action"
        />
      </div>

      {error && (
        <p className="form-message error" role="status">
          {error}
        </p>
      )}

      {isLoading && (
        <p className="medicine-request-empty">Loading medicine requests...</p>
      )}

      {!isLoading && !error && filteredRequests.length === 0 && (
        <p className="medicine-request-empty">
          {normalizedSearch
            ? 'No medicine requests match your search.'
            : `No ${activeTab === 'active' ? 'active' : 'cancelled or closed'} medicine requests.`}
        </p>
      )}

      {!isLoading && filteredRequests.length > 0 && (
        <div className="medicine-request-table-wrapper">
          <table className="medicine-request-table">
            <thead>
              <tr>
                <th>S. No</th>
                <th>Reference number</th>
                <th>Patient name</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.map((request, index) => (
                <tr key={request.id || request.requestNumber}>
                  <td>{index + 1}</td>
                  <td>{getCardNumber(request)}</td>
                  <td>{getPatientName(request)}</td>
                  <td>
                    {activeTab === 'active' ? (
                      <div className="request-actions">
                        <button
                          type="button"
                          className="request-action complete"
                          onClick={() =>
                            openConfirmation(request, 'Completed')
                          }
                          aria-label={`Complete request ${index + 1}`}
                          title="Complete request"
                        >
                          <ActionIcon type="complete" />
                        </button>
                        <button
                          type="button"
                          className="request-action cancel"
                          onClick={() =>
                            openConfirmation(request, 'Cancelled')
                          }
                          aria-label={`Cancel request ${index + 1}`}
                          title="Cancel request"
                        >
                          <ActionIcon type="cancel" />
                        </button>
                      </div>
                    ) : (
                      <span className="request-status">
                        {getStatusLabel(request)}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <button type="button" className="back-button" onClick={onBack}>
        Back to availability
      </button>

      {pendingAction && (
        <div className="confirmation-overlay" role="presentation">
          <div
            className="confirmation-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
          >
            <h2 id="confirmation-title">
              {pendingAction.status === 'Completed'
                ? 'Complete medicine request?'
                : 'Cancel medicine request?'}
            </h2>
            <p>
              {pendingAction.status === 'Completed'
                ? 'This request will be marked as Completed.'
                : 'This request will be marked as Cancelled.'}
            </p>
            {error && (
              <p className="form-message error" role="status">
                {error}
              </p>
            )}
            <div className="confirmation-actions">
              <button
                type="button"
                onClick={closeConfirmation}
                disabled={isUpdating}
              >
                No
              </button>
              <button
                type="button"
                onClick={confirmAction}
                disabled={isUpdating}
              >
                {isUpdating ? 'Updating...' : 'Yes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default MedicineRequests
