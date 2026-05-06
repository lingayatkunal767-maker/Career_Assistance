'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import DotField from '@/components/DotField'
import ThemeToggle from '@/components/ThemeToggle'

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState(null)

  useEffect(() => {
    const session = localStorage.getItem('ca-session')
    if (!session) {
      router.push('/signin')
      return
    }
    setUser(JSON.parse(session))
  }, [router])

  const handleSignOut = () => {
    localStorage.removeItem('ca-session')
    router.push('/')
  }

  if (!user) return null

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

      <div className="page-wrapper">
        <div className="dashboard-wrapper">
          <div className="auth-card-logo" style={{ justifyContent: 'center', marginBottom: 20 }}>
            <div className="auth-card-icon">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            </div>
          </div>
          <h1 className="dashboard-title">
            Welcome, {user.name.split(' ')[0]}! 👋
          </h1>
          <p className="dashboard-subtitle">
            You&apos;re signed in as <strong style={{ color: 'var(--accent)' }}>{user.email}</strong>
            <br />Your career journey begins here.
          </p>
          <button className="btn-signout" onClick={handleSignOut} id="sign-out-btn">
            Sign Out
          </button>
        </div>
      </div>
    </>
  )
}
