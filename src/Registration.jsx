import { useState } from 'react'
import { saveAccount } from './auth'

const initialForm = {
  mobileNumber: '',
  email: '',
  username: '',
  password: '',
  confirmPassword: '',
}

function Registration({ onRegistered, onShowLogin }) {
  const [form, setForm] = useState(initialForm)
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const updateField = (event) => {
    const { name, value } = event.target
    setForm((current) => ({
      ...current,
      [name]: name === 'mobileNumber' ? value.replace(/\D/g, '') : value,
    }))
    setMessage('')
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!/^\d{10}$/.test(form.mobileNumber)) {
      setMessage('Please enter a valid 10-digit mobile number.')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      setMessage('Please enter a valid email address.')
      return
    }

    if (!/^[a-zA-Z0-9_]{3,30}$/.test(form.username)) {
      setMessage(
        'User name must be 3–30 characters and use only letters, numbers, or underscores.',
      )
      return
    }

    if (form.password.length < 8) {
      setMessage('Password must contain at least 8 characters.')
      return
    }

    if (form.password !== form.confirmPassword) {
      setMessage('Password and confirm password do not match.')
      return
    }

    setIsSubmitting(true)
    try {
      await saveAccount(form)
      onRegistered()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <div className="card-header">
        <span className="eyebrow">Create account</span>
        <h1 id="page-title">Registration</h1>
        <p>Create an account to access the clinic app.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <label htmlFor="register-mobile" className="login-label">
          Mobile number
        </label>
        <input
          id="register-mobile"
          className="mobile-input"
          name="mobileNumber"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          maxLength={10}
          value={form.mobileNumber}
          onChange={updateField}
        />

        <label htmlFor="register-email" className="login-label">
          Email id
        </label>
        <input
          id="register-email"
          className="mobile-input"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={updateField}
        />

        <label htmlFor="register-username" className="login-label">
          User name
        </label>
        <input
          id="register-username"
          className="mobile-input"
          name="username"
          type="text"
          autoComplete="username"
          value={form.username}
          onChange={updateField}
        />

        <label htmlFor="register-password" className="login-label">
          Password
        </label>
        <input
          id="register-password"
          className="mobile-input"
          name="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={updateField}
        />

        <label htmlFor="register-confirm-password" className="login-label">
          Confirm password
        </label>
        <input
          id="register-confirm-password"
          className="mobile-input"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          value={form.confirmPassword}
          onChange={updateField}
        />

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Registering...' : 'Register'}
        </button>
      </form>

      {message && (
        <p className="form-message error" role="status">
          {message}
        </p>
      )}

      <button type="button" className="text-button" onClick={onShowLogin}>
        Already registered? Login
      </button>
    </>
  )
}

export default Registration
