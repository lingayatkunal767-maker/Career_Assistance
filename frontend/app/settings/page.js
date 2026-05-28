'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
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
    <div className="bg-surface text-on-surface font-body-md text-body-md min-h-screen flex">
      <nav className="hidden lg:flex flex-col h-screen w-64 left-0 top-0 fixed bg-surface-container-low p-4 gap-stack-md shadow-sm z-40 border-r border-outline-variant">
        <div className="flex items-center gap-base mb-stack-md pt-2">
          <span className="material-symbols-outlined text-primary text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>support_agent</span>
          <div>
            <h1 className="text-headline-sm font-headline-md font-black text-primary leading-tight">Career Assistance</h1>
          </div>
        </div>

        <ul className="flex flex-col gap-base flex-1">
          <li>
            <Link className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300" href="/dashboard">
              <span className="material-symbols-outlined">dashboard</span>
              <span className="font-label-sm text-label-sm">Dashboard</span>
            </Link>
          </li>
          <li>
            <Link className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300" href="/interview-coach">
              <span className="material-symbols-outlined">psychology</span>
              <span className="font-label-sm text-label-sm">Interview Coach</span>
            </Link>
          </li>
          <li>
            <Link href="/resume-matcher" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">description</span>
              <span className="font-label-sm text-label-sm">Resume Matcher</span>
            </Link>
          </li>
          <li>
            <Link href="/activity" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">history</span>
              <span className="font-label-sm text-label-sm">Activity</span>
            </Link>
          </li>
          
          <li>
            <Link href="/settings" className="bg-secondary-container text-on-secondary-container rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-200">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>settings</span>
              <span className="font-label-sm text-label-sm">Settings</span>
            </Link>
          </li>
        </ul>

        <div className="mt-auto flex flex-col gap-stack-xs pb-2">
          <button className="bg-primary text-on-primary font-label-sm text-label-sm rounded-xl py-3 px-4 mb-2 hover:opacity-90 transition-opacity flex flex-col items-center justify-center gap-1">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[20px]">workspace_premium</span>
              Upgrade to Pro
            </div>
            <span className="text-[10px] bg-on-primary/20 px-2 py-0.5 rounded-full font-medium tracking-wider uppercase">Coming Soon</span>
          </button>
          <SignOutButton redirectUrl="/">
            <button className="text-on-surface-variant font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors hover:text-on-surface">
              <span className="material-symbols-outlined text-[20px]">logout</span>
              Logout
            </button>
          </SignOutButton>
        </div>
      </nav>

      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        <header className="sticky top-0 z-50 flex items-center w-full px-margin h-16 bg-surface border-b border-outline-variant">
          <div className="lg:hidden">
            <h1 className="text-headline-md font-headline-md font-bold text-primary">Career Assistance</h1>
          </div>

          <div className="hidden lg:flex flex-1 justify-center">
            <div className="relative w-full max-w-md">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-[20px]">search</span>
              <input
                type="text"
                placeholder="Search settings..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface text-[14px] placeholder:text-outline focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-stack-sm ml-auto">
            <button className="relative text-secondary hover:text-primary transition-colors p-1" aria-label="Notifications">
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-primary text-[10px] leading-4 text-on-primary text-center border-2 border-surface">3</span>
            </button>
            <ThemeToggle isInline={true} />
            <div className="ml-1 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" userProfileMode="modal" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-margin pb-24 lg:pb-margin overflow-y-auto w-full max-w-container-max mx-auto space-y-gutter">
          <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-display-lg font-display-xl text-primary">Settings</h2>
                <p className="text-body-lg text-on-surface-variant">Manage your notifications and preferences.</p>
              </div>
              <div className="flex items-center gap-2 text-[12px] text-on-surface-variant">
                {saving ? 'Saving...' : success ? success : 'Changes sync to your account'}
              </div>
            </div>
          </section>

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
