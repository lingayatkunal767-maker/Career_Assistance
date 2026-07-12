'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import AppSidebar from '@/components/AppSidebar'
import { useUser, UserButton, SignOutButton } from '@clerk/nextjs'

export default function SettingsPage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user } = useUser()
  const [emailAlerts, setEmailAlerts] = useState(true)
  const [weeklyDigest, setWeeklyDigest] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    }
  }, [isLoaded, isSignedIn, router])

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return

    const load = async () => {
      setError('')
      try {
        const res = await fetch(`/api/settings?clerk_id=${encodeURIComponent(user.id)}`)
        const data = await res.json()
        if (!res.ok) {
          throw new Error(data?.detail || 'Failed to load settings')
        }
        setEmailAlerts(!!data.email_alerts)
        setWeeklyDigest(!!data.weekly_digest)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load settings')
      }
    }

    load()
  }, [isLoaded, isSignedIn, user])

  const persistSettings = async (nextEmailAlerts, nextWeeklyDigest) => {
    if (!user) return
    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clerk_id: user.id,
          email_alerts: nextEmailAlerts,
          weekly_digest: nextWeeklyDigest,
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data?.detail || 'Failed to save settings')
      }
      setSuccess('Settings saved')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings')
    } finally {
      setSaving(false)
      setTimeout(() => setSuccess(''), 2000)
    }
  }

  const toggleEmailAlerts = () => {
    const nextValue = !emailAlerts
    setEmailAlerts(nextValue)
    persistSettings(nextValue, weeklyDigest)
  }

  const toggleWeeklyDigest = () => {
    const nextValue = !weeklyDigest
    setWeeklyDigest(nextValue)
    persistSettings(emailAlerts, nextValue)
  }

  if (!isLoaded || !isSignedIn || !user) return null

  return (
    <div className="bg-surface text-on-surface min-h-screen flex">
      <AppSidebar />

      <div className="flex-1 flex flex-col lg:ml-60 min-h-screen">
        <header className="sticky top-0 z-50 flex items-center w-full px-6 h-14 bg-surface-container-lowest border-b border-outline-variant">
          <div className="lg:hidden">
            <span className="text-[16px] font-bold text-primary">Career Assistance</span>
          </div>
          <div className="flex items-center gap-2 ml-auto">
            <ThemeToggle isInline={true} />
            <div className="ml-1 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" userProfileMode="modal" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 pb-24 lg:pb-6 overflow-y-auto w-full max-w-3xl mx-auto space-y-5">
          <div className="pt-2 pb-1">
            <h1 className="text-[26px] font-bold text-on-surface tracking-tight">Settings</h1>
            <p className="text-[14px] text-on-surface-variant mt-1">Manage your notifications and preferences.</p>
            {(saving || success) && (
              <p className="text-[12px] text-on-surface-variant mt-1">{saving ? 'Saving...' : success}</p>
            )}
          </div>

          {error && (
            <div className="bg-surface-container border border-outline-variant text-on-surface font-medium rounded-xl p-4 flex items-center gap-3">
              <span className="material-symbols-outlined text-[18px]">error</span>
              {error}
            </div>
          )}

          <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-6 lg:p-8">
            <h3 className="text-headline-md font-headline-md text-primary mb-4">Quick Preferences</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-secondary text-[20px]">mail</span>
                  <span className="text-[14px] text-on-surface">Email Alerts</span>
                </div>
                <button
                  onClick={toggleEmailAlerts}
                  className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${emailAlerts ? 'bg-primary' : 'bg-surface-variant'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-on-primary shadow transition-transform duration-200 ${emailAlerts ? 'translate-x-5' : 'translate-x-0'}`}></span>
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-secondary text-[20px]">campaign</span>
                  <span className="text-[14px] text-on-surface">Weekly Digest</span>
                </div>
                <button
                  onClick={toggleWeeklyDigest}
                  className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${weeklyDigest ? 'bg-primary' : 'bg-surface-variant'}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-on-primary shadow transition-transform duration-200 ${weeklyDigest ? 'translate-x-5' : 'translate-x-0'}`}></span>
                </button>
              </div>
            </div>
          </section>
        </main>
      </div>

      <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface px-4 py-3 pb-safe border-t border-outline-variant shadow-lg lg:hidden rounded-t-xl">
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/dashboard">
          <span className="material-symbols-outlined">home</span>
          <span className="font-label-sm text-[10px]">Home</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/interview-coach">
          <span className="material-symbols-outlined">record_voice_over</span>
          <span className="font-label-sm text-[10px]">Coach</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-primary bg-secondary-container/20 rounded-full px-4 py-1 active:scale-90 transition-transform duration-150" href="/settings">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>settings</span>
          <span className="font-label-sm text-[10px]">Settings</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/resume-matcher">
          <span className="material-symbols-outlined">document_scanner</span>
          <span className="font-label-sm text-[10px]">Scanner</span>
        </Link>
      </nav>
    </div>
  )
}
