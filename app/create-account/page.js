'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import DotField from '@/components/DotField'
import ThemeToggle from '@/components/ThemeToggle'

function getPasswordStrength(pw) {
  if (!pw) return 0
  let score = 0
  if (pw.length >= 8) score++
  if (/[A-Z]/.test(pw)) score++
  if (/[0-9]/.test(pw)) score++
  if (/[^A-Za-z0-9]/.test(pw)) score++
  return score
}

export default function CreateAccountPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const pwStrength = getPasswordStrength(form.password)

  // Automatically log out if user visits create account, ensuring they MUST sign in/register anew.
  useEffect(() => {
    localStorage.removeItem('ca-session')
  }, [])

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Full name is required'
    if (!form.email.includes('@')) e.email = 'Enter a valid email'
    if (form.password.length < 8) e.password = 'Password must be at least 8 characters'
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match'
    return e
  }

  const handleChange = (field) => (ev) => {
    setForm(f => ({ ...f, [field]: ev.target.value }))
    if (errors[field]) setErrors(e => ({ ...e, [field]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }

    setLoading(true)
    await new Promise(r => setTimeout(r, 800))

    const users = JSON.parse(localStorage.getItem('ca-users') || '[]')
    if (users.find(u => u.email === form.email)) {
      setErrors({ email: 'An account with this email already exists' })
      setLoading(false)
      return
    }

    users.push({ name: form.name, email: form.email, password: form.password })
    localStorage.setItem('ca-users', JSON.stringify(users))
    localStorage.setItem('ca-session', JSON.stringify({ name: form.name, email: form.email }))

    setLoading(false)
    setSuccess(true)

    setTimeout(() => router.push('/dashboard'), 1000)
  }

  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'][pwStrength] || ''
  const strengthColor = ['', '#F87171', '#FB923C', '#FACC15', '#4ADE80'][pwStrength] || ''

  return (
    <>
      <DotField
        dotRadius={1.5}
        dotSpacing={14}
        bulgeStrength={67}
        glowRadius={160}
        sparkle={false}
        waveAmplitude={0}
        cursorRadius={500}
        cursorForce={0.1}
        bulgeOnly
        gradientFrom="#333333"
        gradientTo="#888888"
        glowColor="#0A0A0A"
      />

      <ThemeToggle />

      <div className="auth-wrapper">
        <div className="auth-card">
          {/* Back */}
          <Link href="/signin" className="btn-back" style={{ display: 'inline-flex', textDecoration: 'none' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5M12 5l-7 7 7 7" />
            </svg>
            Back to Sign In
          </Link>

          {/* Logo */}
          <div className="auth-card-logo">
            <div className="auth-card-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            </div>
          </div>

          <h1 className="auth-title">Create account</h1>
          <p className="auth-subtitle">Start your career journey today</p>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label className="form-label" htmlFor="fullname">Full name</label>
              <input
                id="fullname"
                type="text"
                className="form-input"
                placeholder="Jane Doe"
                value={form.name}
                onChange={handleChange('name')}
                autoComplete="name"
              />
              {errors.name && <p className="form-error">{errors.name}</p>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">Email address</label>
              <input
                id="reg-email"
                type="email"
                className="form-input"
                placeholder="you@example.com"
                value={form.email}
                onChange={handleChange('email')}
                autoComplete="email"
              />
              {errors.email && <p className="form-error">{errors.email}</p>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">
                Password
                {form.password && (
                  <span style={{ marginLeft: 8, fontSize: 11, color: strengthColor, fontWeight: 600 }}>
                    {strengthLabel}
                  </span>
                )}
              </label>
              <input
                id="reg-password"
                type="password"
                className="form-input"
                placeholder="Min. 8 characters"
                value={form.password}
                onChange={handleChange('password')}
                autoComplete="new-password"
              />
              {form.password && (
                <div className="pw-strength" style={{ marginTop: 6 }}>
                  {[1,2,3,4].map(i => (
                    <div
                      key={i}
                      className="pw-bar"
                      style={{ background: i <= pwStrength ? strengthColor : undefined }}
                    />
                  ))}
                </div>
              )}
              {errors.password && <p className="form-error">{errors.password}</p>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="confirm-password">Confirm password</label>
              <input
                id="confirm-password"
                type="password"
                className="form-input"
                placeholder="Repeat your password"
                value={form.confirm}
                onChange={handleChange('confirm')}
                autoComplete="new-password"
              />
              {errors.confirm && <p className="form-error">{errors.confirm}</p>}
            </div>

            {success && (
              <div className="form-success">
                ✓ Account created! Redirecting to dashboard…
              </div>
            )}

            <button type="submit" className="btn-submit" id="create-account-btn" disabled={loading || success}>
              {loading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          <div className="auth-footer">
            Already have an account?{' '}
            <Link href="/signin" className="auth-link" id="back-to-signin-link">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </>
  )
}
