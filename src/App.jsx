import { useEffect, useState } from 'react'
import DoctorAvailability from './DoctorAvailability'
import DoctorLogin from './DoctorLogin'
import MedicineRequests from './MedicineRequests.jsx'
import PatientManagement from './PatientManagement'
import Registration from './Registration'
import UserAvailability from './UserAvailability'
import { getActiveMedicineRequests } from './medicineRequestApi'
import './App.css'

function App() {
  const [currentUser, setCurrentUser] = useState(null)
  const [screen, setScreen] = useState('user')
  const [activeRequestCount, setActiveRequestCount] = useState(0)

  useEffect(() => {
    if (currentUser?.role !== 'doctor') {
      return
    }

    let cancelled = false

    const loadRequestCount = async () => {
      try {
        const requests = await getActiveMedicineRequests()
        if (!cancelled) {
          setActiveRequestCount(requests.length)
        }
      } catch {
        if (!cancelled) {
          setActiveRequestCount(0)
        }
      }
    }

    loadRequestCount()
    return () => {
      cancelled = true
    }
  }, [currentUser])

  const handleLogin = (account) => {
    setCurrentUser(account)
    setScreen(account.role === 'doctor' ? 'doctor' : 'patients')
  }

  const handleLogout = () => {
    setCurrentUser(null)
    setActiveRequestCount(0)
    setScreen('user')
  }

  return (
    <>
      <header className="clinic-header">
        <h1>Sakthi Homeo Clinic</h1>
        {currentUser ? (
          <div className="header-actions">
            {currentUser.role === 'doctor' && (
              <button
                type="button"
                className="notification-button"
                onClick={() => setScreen('medicineRequests')}
                aria-label={
                  activeRequestCount > 0
                    ? `View ${activeRequestCount} active medicine request${activeRequestCount > 1 ? 's' : ''}`
                    : 'View medicine requests'
                }
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" />
                </svg>
                {activeRequestCount > 0 && (
                  <span className="notification-badge">
                    {activeRequestCount}
                  </span>
                )}
              </button>
            )}
            <button type="button" onClick={handleLogout}>
              Logout
            </button>
          </div>
        ) : (
          <button type="button" onClick={() => setScreen('login')}>
            Login
          </button>
        )}
      </header>
      <main className="app-shell">
        <section
          className={`availability-card ${
            screen === 'patients' || screen === 'medicineRequests'
              ? 'patient-card'
              : ''
          }`}
          aria-labelledby="page-title"
        >
          {screen === 'user' && <UserAvailability />}
          {screen === 'patients' && currentUser?.role === 'user' && (
            <PatientManagement
              userId={
                currentUser.id ||
                currentUser._id ||
                currentUser.userId ||
                currentUser.account?.id ||
                currentUser.accountId
              }
            />
          )}
          {screen === 'login' && (
            <DoctorLogin
              onLogin={handleLogin}
              onShowRegister={() => setScreen('register')}
            />
          )}
          {screen === 'register' && (
            <Registration
              onRegistered={() => setScreen('login')}
              onShowLogin={() => setScreen('login')}
            />
          )}
          {screen === 'doctor' && currentUser?.role === 'doctor' && (
            <DoctorAvailability />
          )}
          {screen === 'medicineRequests' &&
            currentUser?.role === 'doctor' && (
              <MedicineRequests
                onBack={() => setScreen('doctor')}
                userId={
                  currentUser.id ||
                  currentUser._id ||
                  currentUser.userId ||
                  currentUser.account?.id
                }
                onRequestUpdated={() =>
                  setActiveRequestCount((current) =>
                    Math.max(0, current - 1),
                  )
                }
              />
            )}
        </section>
      </main>
    </>
  )
}

export default App
