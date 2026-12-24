import { useState } from 'react'
import { authenticateAccount } from './auth'

function DoctorLogin({ onLogin, onShowRegister }) {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!identifier.trim()) {
      setMessage('Please enter your mobile number or user name.')
      return
    }

    if (!password) {
      setMessage('Please enter your password.')
      return
    }

    setIsSubmitting(true)
    try {
      const account = await authenticateAccount(identifier.trim(), password)
      onLogin(account)
    } catch (error) {
      setMessage(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <div className="card-header">
        <span className="eyebrow">Account login</span>
        <h1 id="page-title">Login</h1>
        <p>Use your registered mobile number or user name and password.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="login-identifier" className="login-label">
          Mobile number or user name
        </label>
        <input
          id="login-identifier"
          className="mobile-input"
          type="text"
          autoComplete="username"
          value={identifier}
          onChange={(event) => {
            setIdentifier(event.target.value)
            setMessage('')
          }}
        />

        <label htmlFor="login-password" className="login-label">
          Password
        </label>
        <input
          id="login-password"
          className="mobile-input"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            setMessage('')
          }}
        />

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Logging in...' : 'Login'}
        </button>

        {message && (
          <p className="form-message error" role="status">
            {message}
          </p>
        )}
      </form>

      <button type="button" className="text-button" onClick={onShowRegister}>
        New here? Register
      </button>
    </>
  )
}

export default DoctorLogin
