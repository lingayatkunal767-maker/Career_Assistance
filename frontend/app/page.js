'use client'

import Link from 'next/link'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import DotField from '@/components/DotField'
import { Show, SignInButton, SignUpButton } from '@clerk/nextjs'
import ThemeToggle from '@/components/ThemeToggle'

export default function LandingPage() {
  const router = useRouter()

  // Removed auto-redirect here so users can always see the landing page and click "Get Started"
  // even if they have an active session in testing.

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

      {/* Brand top-left */}
      <Link className="brand" href="/">
        <div className="brand-logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
            <path d="M6 12v5c3 3 9 3 12 0v-5" />
          </svg>
        </div>
        <span className="brand-name">Career Assistance</span>
      </Link>

      {/* Hero */}
      <div className="page-wrapper">
        <div className="landing-hero">
          {/* Title */}
          <h1 className="landing-title">
            Accelerate Your<br />
            Career Journey
          </h1>

          {/* Subtitle */}
          <p className="landing-subtitle">
            Practice mock interviews, analyze your resume against job descriptions,
            and get instant AI feedback — all in one career assistance hub.
          </p>

          {/* CTA Buttons */}
          <div style={{ display: 'flex', gap: 16, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Show when="signed-out">
              <SignInButton mode="modal" forceRedirectUrl="/dashboard">
                <button className="btn-primary" id="get-started-btn">
                  Sign In
                </button>
              </SignInButton>
              <SignUpButton mode="modal" forceRedirectUrl="/dashboard">
                <button className="btn-secondary" style={{ padding: '0.75rem 1.5rem', borderRadius: '0.5rem', border: '1px solid var(--outline)', color: 'var(--on-surface)', background: 'var(--surface-container-low)', fontWeight: 500 }}>
                  Create Account
                </button>
              </SignUpButton>
            </Show>
            <Show when="signed-in">
              <Link href="/dashboard" className="btn-primary" id="get-started-btn">
                Go to Dashboard
              </Link>
            </Show>
          </div>
        </div>
      </div>
    </>
  )
}
