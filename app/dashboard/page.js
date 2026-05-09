'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton } from '@clerk/nextjs'

export default function DashboardPage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user } = useUser()

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    } else if (isLoaded && isSignedIn && user) {
      fetch('/api/auth/sync', { method: 'POST' })
        .then(async (res) => {
          const data = await res.json()
          if (!res.ok) {
            console.error('Database Sync Failed:', data)
          } else {
            console.log('Database Sync Success:', data.message)
          }
        })
        .catch(err => {
          console.error('Failed to sync user', err)
        })
    }
  }, [isLoaded, isSignedIn, user, router])

  if (!isLoaded || !isSignedIn || !user) return null

  const firstName = user.firstName || 'User'

  return (
    <div className="bg-surface text-on-surface font-body-md text-body-md min-h-screen flex">
      <nav className="hidden lg:flex flex-col h-screen w-64 left-0 top-0 fixed bg-surface-bright p-4 gap-stack-md shadow-sm bg-surface-container-low border-r border-outline-variant z-40">
        <div className="flex items-center gap-base mb-stack-md">
          <span className="material-symbols-outlined text-primary text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>work</span>
          <div>
            <h1 className="text-headline-sm font-headline-md font-black text-primary">CareerPath</h1>
            <p className="font-label-sm text-label-sm text-on-surface-variant">Professional Hub</p>
          </div>
        </div>

        <ul className="flex flex-col gap-base flex-1">
          <li>
            <Link className="bg-secondary-container text-on-secondary-container rounded-xl flex items-center gap-stack-sm px-4 py-3 translate-x-1 duration-200" href="/dashboard">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>dashboard</span>
              <span className="font-label-sm text-label-sm">Dashboard</span>
            </Link>
          </li>
          <li>
            <Link className="w-full text-left text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 hover:bg-surface-container-highest transition-all duration-300" href="/interview-coach">
              <span className="material-symbols-outlined">psychology</span>
              <span className="font-label-sm text-label-sm">Interview Coach</span>
            </Link>
          </li>
          <li>
            <Link href="/resume-matcher" className="w-full text-left text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 hover:bg-surface-container-highest transition-all duration-300">
              <span className="material-symbols-outlined">description</span>
              <span className="font-label-sm text-label-sm">Resume Matcher</span>
            </Link>
          </li>
        </ul>
      </nav>

      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        <header className="sticky top-0 z-50 flex justify-between items-center w-full px-margin h-16 max-w-container-max mx-auto bg-surface border-b border-outline-variant">
          <div className="lg:hidden">
            <h1 className="text-headline-md font-headline-md font-bold text-primary">CareerPath</h1>
          </div>

          <div className="flex items-center gap-stack-sm ml-auto">
            <ThemeToggle isInline={true} />
            <div className="ml-2 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-margin pb-24 lg:pb-margin overflow-y-auto w-full max-w-container-max mx-auto space-y-stack-xl">
          <section className="relative rounded-xl overflow-hidden bg-surface-container-lowest border border-outline-variant shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)] p-margin flex flex-col md:flex-row items-center gap-stack-md justify-between">
            <div className="z-10 flex-1 space-y-stack-sm">
              <h2 className="font-display-xl text-display-xl text-primary" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'baseline' }}>
                <span>Welcome back,</span>
                <span>{firstName}.</span>
              </h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
                Kick off a new interview session or run a resume match to see where you can improve.
              </p>
            </div>

            <div className="w-full md:w-1/3 h-48 md:h-auto rounded-lg overflow-hidden relative shadow-sm border border-outline-variant bg-surface-container-low">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(19,27,46,0.18),transparent_55%),radial-gradient(circle_at_70%_70%,rgba(80,95,118,0.18),transparent_60%)]" />
              <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(90deg, transparent 0, rgba(0,0,0,0.06) 50%, transparent 100%)' }} />
            </div>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter">
            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-stack-md flex flex-col hover:shadow-[0_8px_15px_-3px_rgba(0,0,0,0.08)] transition-shadow duration-300 group">
              <div className="flex items-center justify-between mb-stack-sm">
                <div className="w-12 h-12 bg-secondary-container rounded-lg flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
                </div>
                <span className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm px-3 py-1 rounded-full border border-outline-variant">AI Driven</span>
              </div>
              <h3 className="font-headline-md text-headline-md text-primary mb-2">Interview Coach</h3>
              <p className="font-body-md text-body-md text-on-surface-variant flex-1 mb-stack-md">Practice with realistic questions and get immediate scoring and feedback.</p>
              <Link href="/interview-coach" className="bg-primary text-on-primary font-label-sm text-label-sm py-3 px-6 rounded-lg w-full flex items-center justify-center gap-2 hover:bg-primary-container hover:text-on-primary-container transition-colors group-hover:scale-[1.02]">
                <span>Start New Session</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>

            <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-stack-md flex flex-col hover:shadow-[0_8px_15px_-3px_rgba(0,0,0,0.08)] transition-shadow duration-300 group">
              <div className="flex items-center justify-between mb-stack-sm">
                <div className="w-12 h-12 bg-secondary-container rounded-lg flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>description</span>
                </div>
                <span className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm px-3 py-1 rounded-full border border-outline-variant">Smart Scan</span>
              </div>
              <h3 className="font-headline-md text-headline-md text-primary mb-2">Resume Matcher</h3>
              <p className="font-body-md text-body-md text-on-surface-variant flex-1 mb-stack-md">Upload a job description and resume to pinpoint gaps and strengths.</p>
              <Link href="/resume-matcher" className="bg-surface-container-lowest text-primary border border-primary font-label-sm text-label-sm py-3 px-6 rounded-lg w-full flex items-center justify-center gap-2 hover:bg-surface-container-low transition-colors group-hover:scale-[1.02]">
                <span>Analyze Resume</span>
                <span className="material-symbols-outlined text-[18px]">upload_file</span>
              </Link>
            </div>
          </section>
        </main>
      </div>

      <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface px-4 py-3 pb-safe border-t border-outline-variant shadow-lg lg:hidden rounded-t-xl">
        <Link className="flex flex-col items-center justify-center text-primary bg-secondary-container/20 rounded-full px-4 py-1 active:scale-90 transition-transform duration-150" href="/dashboard">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>home</span>
          <span className="font-label-sm text-label-sm">Home</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/interview-coach">
          <span className="material-symbols-outlined">record_voice_over</span>
          <span className="font-label-sm text-label-sm">Coach</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/resume-matcher">
          <span className="material-symbols-outlined">document_scanner</span>
          <span className="font-label-sm text-label-sm">Scanner</span>
        </Link>
      </nav>
    </div>
  )
}
