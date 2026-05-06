'use client'

import { useRouter } from 'next/navigation'
import DotField from '@/components/DotField'
import ThemeToggle from '@/components/ThemeToggle'
import BlurText from '@/components/BlurText'

export default function LandingPage() {
  const router = useRouter()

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

      {/* Brand */}
      <div className="brand">
        <div className="brand-logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
            <path d="M6 12v5c3 3 9 3 12 0v-5" />
          </svg>
        </div>
        <span className="brand-name">Career Assistance</span>
      </div>

      {/* Hero */}
      <div className="page-wrapper">
        <div className="landing-hero">
          <h1 className="landing-title" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center' }}>
            <BlurText
              component="span"
              text="Your Career Assistance"
              delay={50}
              animateBy="words"
              direction="top"
            />
          </h1>

          <BlurText
            text="Unlock your potential with intelligent resume analysis, AI-driven mock interviews, and personalized career roadmaps — all in one place."
            delay={50}
            animateBy="words"
            direction="top"
            className="landing-subtitle"
          />

          <button
            className="btn-primary"
            onClick={() => router.push('/signin')}
            id="get-started-btn"
          >
            Get Started
          </button>
        </div>
      </div>
    </>
  )
}
