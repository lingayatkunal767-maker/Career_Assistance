'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton } from '@clerk/nextjs'

export default function DashboardPage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user } = useUser()
  const [emailAlerts, setEmailAlerts] = useState(true)
  const [weeklyDigest, setWeeklyDigest] = useState(false)

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    } else if (isLoaded && isSignedIn && user) {
      // Automatically save/sync the user to Supabase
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

  useEffect(() => {
    if (!user) return
    try {
      const prefs = JSON.parse(localStorage.getItem('ca-prefs-' + user.id) || '{}')
      if (prefs.emailAlerts !== undefined) setEmailAlerts(prefs.emailAlerts)
      if (prefs.weeklyDigest !== undefined) setWeeklyDigest(prefs.weeklyDigest)
    } catch {
      // default prefs
    }
  }, [user])

  useEffect(() => {
    if (!user) return
    localStorage.setItem('ca-prefs-' + user.id, JSON.stringify({ emailAlerts, weeklyDigest }))
  }, [user, emailAlerts, weeklyDigest])

  if (!isLoaded || !isSignedIn || !user) return null

  const firstName = user.firstName || 'User'

  const onComingSoon = () => {
    // Placeholder action for buttons/links that don't have a page yet.
    window.alert('Coming soon')
  }

  return (
    <div className="bg-surface text-on-surface font-body-md text-body-md min-h-screen flex">
      
      {/* SideNavBar */}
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
          <li>
            <button onClick={onComingSoon} className="w-full text-left text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 hover:bg-surface-container-highest transition-all duration-300">
              <span className="material-symbols-outlined">history</span>
              <span className="font-label-sm text-label-sm">Activity</span>
            </button>
          </li>
          <li>
            <button onClick={onComingSoon} className="w-full text-left text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 hover:bg-surface-container-highest transition-all duration-300">
              <span className="material-symbols-outlined">analytics</span>
              <span className="font-label-sm text-label-sm">Feedback</span>
            </button>
          </li>
        </ul>

        <div className="mt-auto flex flex-col gap-base">
          <button onClick={onComingSoon} className="bg-primary text-on-primary font-label-sm text-label-sm py-3 px-4 rounded-full w-full hover:bg-primary-container hover:text-on-primary-container transition-colors">
            Upgrade to Pro
          </button>
          <button onClick={onComingSoon} className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 hover:bg-surface-container-highest transition-all duration-300">
            <span className="material-symbols-outlined">settings</span>
            <span className="font-label-sm text-label-sm">Settings</span>
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        {/* TopNavBar */}
        <header className="sticky top-0 z-50 flex justify-between items-center w-full px-margin h-16 max-w-container-max mx-auto bg-surface border-b border-outline-variant">
          <div className="lg:hidden">
            <h1 className="text-headline-md font-headline-md font-bold text-primary">CareerPath</h1>
          </div>

          {/* Search Bar */}
          <div className="hidden md:flex flex-1 max-w-md ml-auto mr-margin">
            <div className="relative w-full">
              <span className="material-symbols-outlined absolute left-3 top-1/2 transform -translate-y-1/2 text-on-surface-variant">search</span>
              <input
                className="w-full bg-surface-container-low border border-outline-variant text-on-surface rounded-full py-2 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-primary-container focus:border-transparent font-body-md text-body-md transition-shadow"
                placeholder="Search resources, jobs..."
                type="text"
              />
            </div>
          </div>

          {/* Trailing Actions */}
          <div className="flex items-center gap-stack-sm">
            <button aria-label="Notifications" onClick={onComingSoon} className="p-2 text-primary hover:bg-surface-container-highest rounded-full transition-colors relative">
              <span className="material-symbols-outlined">notifications</span>
              <span className="absolute top-1 right-1 w-2 h-2 bg-error rounded-full"></span>
            </button>
            <ThemeToggle isInline={true} />
            <div className="ml-2 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" />
            </div>
          </div>
        </header>

        {/* Dashboard Canvas */}
        <main className="flex-1 p-margin pb-24 lg:pb-margin overflow-y-auto w-full max-w-container-max mx-auto space-y-stack-xl">
          {/* Hero / Welcome */}
          <section className="relative rounded-xl overflow-hidden bg-surface-container-lowest border border-outline-variant shadow-[0_4px_6px_-1px_rgba(0,0,0,0.05)] p-margin flex flex-col md:flex-row items-center gap-stack-md justify-between">
            <div className="z-10 flex-1 space-y-stack-sm">
              <h2 className="font-display-xl text-display-xl text-primary" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'baseline' }}>
                <span>Welcome back,</span>
                <span>{firstName}.</span>
              </h2>
              <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl">
                Your career trajectory is looking strong. You have completed 3 mock interviews this week and your resume match rate for Product Manager roles is up 12%.
              </p>
              <div className="pt-stack-xs flex gap-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>trending_up</span>
                  <span className="font-label-sm text-label-sm text-on-surface">Top 15% Applicant</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>local_fire_department</span>
                  <span className="font-label-sm text-label-sm text-on-surface">5 Day Streak</span>
                </div>
              </div>
            </div>

            {/* Decorative panel (avoid external images that may not load) */}
            <div className="w-full md:w-1/3 h-48 md:h-auto rounded-lg overflow-hidden relative shadow-sm border border-outline-variant bg-surface-container-low">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(19,27,46,0.18),transparent_55%),radial-gradient(circle_at_70%_70%,rgba(80,95,118,0.18),transparent_60%)]" />
              <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(90deg, transparent 0, rgba(0,0,0,0.06) 50%, transparent 100%)' }} />
            </div>
          </section>

          {/* Core AI Tools & Snapshot (Bento Grid) */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter">
            <div className="col-span-1 md:col-span-1 bg-surface-container-lowest rounded-xl border border-outline-variant p-stack-md flex flex-col hover:shadow-[0_8px_15px_-3px_rgba(0,0,0,0.08)] transition-shadow duration-300 group">
              <div className="flex items-center justify-between mb-stack-sm">
                <div className="w-12 h-12 bg-secondary-container rounded-lg flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
                </div>
                <span className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm px-3 py-1 rounded-full border border-outline-variant">AI Driven</span>
              </div>
              <h3 className="font-headline-md text-headline-md text-primary mb-2">Interview Coach</h3>
              <p className="font-body-md text-body-md text-on-surface-variant flex-1 mb-stack-md">Practice with our advanced AI. Receive real-time feedback on tone, pacing, and STAR method delivery.</p>
              <Link href="/interview-coach" className="bg-primary text-on-primary font-label-sm text-label-sm py-3 px-6 rounded-lg w-full flex items-center justify-center gap-2 hover:bg-primary-container hover:text-on-primary-container transition-colors group-hover:scale-[1.02]">
                <span>Start New Session</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>

            <div className="col-span-1 md:col-span-1 bg-surface-container-lowest rounded-xl border border-outline-variant p-stack-md flex flex-col hover:shadow-[0_8px_15px_-3px_rgba(0,0,0,0.08)] transition-shadow duration-300 group">
              <div className="flex items-center justify-between mb-stack-sm">
                <div className="w-12 h-12 bg-secondary-container rounded-lg flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>description</span>
                </div>
                <span className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm px-3 py-1 rounded-full border border-outline-variant">Smart Scan</span>
              </div>
              <h3 className="font-headline-md text-headline-md text-primary mb-2">Resume Matcher</h3>
              <p className="font-body-md text-body-md text-on-surface-variant flex-1 mb-stack-md">Upload a Job Description and your Resume to instantly identify keyword gaps and formatting issues.</p>
              <button onClick={onComingSoon} className="bg-surface-container-lowest text-primary border border-primary font-label-sm text-label-sm py-3 px-6 rounded-lg w-full flex items-center justify-center gap-2 hover:bg-surface-container-low transition-colors group-hover:scale-[1.02]">
                <span>Analyze Resume</span>
                <span className="material-symbols-outlined text-[18px]">upload_file</span>
              </button>
            </div>

            <div className="col-span-1 md:col-span-1 bg-surface-container-lowest rounded-xl border border-outline-variant p-stack-md flex flex-col relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-secondary-container opacity-20 rounded-bl-full -z-10"></div>
              <h3 className="font-headline-md text-headline-md text-primary mb-stack-sm flex items-center gap-2">
                <span className="material-symbols-outlined">insights</span>
                Latest Feedback
              </h3>
              <div className="flex-1 flex flex-col items-center justify-center py-stack-sm">
                <div className="relative w-24 h-24 flex items-center justify-center mb-4">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path className="text-surface-container-high" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="3"></path>
                    <path className="text-primary" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeDasharray="85, 100" strokeWidth="3"></path>
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="font-headline-lg text-headline-lg text-primary">85<span className="text-body-md">%</span></span>
                  </div>
                </div>
                <p className="font-label-sm text-label-sm text-on-surface-variant text-center">Mock Interview:<br />Senior Product Designer</p>
              </div>
              <button onClick={onComingSoon} className="text-primary font-label-sm text-label-sm flex items-center justify-center gap-1 hover:text-on-primary-fixed-variant transition-colors pt-2 border-t border-outline-variant mt-auto">
                Review Detailed Feedback
                <span className="material-symbols-outlined text-[16px]">chevron_right</span>
              </button>
            </div>
          </section>

          {/* Activity & Settings Split */}
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter">
            <div className="lg:col-span-2 bg-surface-container-lowest rounded-xl border border-outline-variant p-stack-md flex flex-col">
              <div className="flex items-center justify-between mb-stack-md pb-stack-xs border-b border-outline-variant">
                <h3 className="font-headline-md text-headline-md text-primary">Recent Activity</h3>
                <div className="flex gap-2">
                  <button onClick={onComingSoon} className="flex items-center gap-1 text-on-surface-variant border border-outline-variant rounded-md px-3 py-1.5 font-label-sm text-label-sm hover:bg-surface-container-low transition-colors">
                    <span className="material-symbols-outlined text-[16px]">filter_list</span>
                    Status
                  </button>
                  <button onClick={onComingSoon} className="flex items-center gap-1 text-on-surface-variant border border-outline-variant rounded-md px-3 py-1.5 font-label-sm text-label-sm hover:bg-surface-container-low transition-colors">
                    <span className="material-symbols-outlined text-[16px]">calendar_today</span>
                    Date
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="text-on-surface-variant font-label-sm text-label-sm border-b border-outline-variant">
                      <th className="py-3 px-2 font-medium">Type</th>
                      <th className="py-3 px-2 font-medium">Role / Target</th>
                      <th className="py-3 px-2 font-medium">Date</th>
                      <th className="py-3 px-2 font-medium">Result</th>
                    </tr>
                  </thead>
                  <tbody className="font-body-md text-body-md text-on-surface">
                    <tr className="border-b border-outline-variant hover:bg-surface-container-low transition-colors cursor-pointer group" onClick={onComingSoon}>
                      <td className="py-3 px-2 flex items-center gap-2">
                        <div className="w-8 h-8 rounded bg-surface-container-high flex items-center justify-center">
                          <span className="material-symbols-outlined text-secondary text-[18px]">psychology</span>
                        </div>
                        Interview
                      </td>
                      <td className="py-3 px-2 font-medium">Senior Product Manager</td>
                      <td className="py-3 px-2 text-on-surface-variant">Oct 24, 2023</td>
                      <td className="py-3 px-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-medium bg-[#ecfdf5] text-[#065f46]">
                          <span className="material-symbols-outlined text-[14px]">check_circle</span>
                          85% Score
                        </span>
                      </td>
                    </tr>
                    <tr className="border-b border-outline-variant hover:bg-surface-container-low transition-colors cursor-pointer group" onClick={onComingSoon}>
                      <td className="py-3 px-2 flex items-center gap-2">
                        <div className="w-8 h-8 rounded bg-surface-container-high flex items-center justify-center">
                          <span className="material-symbols-outlined text-secondary text-[18px]">description</span>
                        </div>
                        Resume Scan
                      </td>
                      <td className="py-3 px-2 font-medium">UX Designer - Google</td>
                      <td className="py-3 px-2 text-on-surface-variant">Oct 22, 2023</td>
                      <td className="py-3 px-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-medium bg-[#fef3c7] text-[#92400e]">
                          <span className="material-symbols-outlined text-[14px]">warning</span>
                          Needs Work (62%)
                        </span>
                      </td>
                    </tr>
                    <tr className="hover:bg-surface-container-low transition-colors cursor-pointer group" onClick={onComingSoon}>
                      <td className="py-3 px-2 flex items-center gap-2">
                        <div className="w-8 h-8 rounded bg-surface-container-high flex items-center justify-center">
                          <span className="material-symbols-outlined text-secondary text-[18px]">psychology</span>
                        </div>
                        Interview
                      </td>
                      <td className="py-3 px-2 font-medium">Product Owner</td>
                      <td className="py-3 px-2 text-on-surface-variant">Oct 18, 2023</td>
                      <td className="py-3 px-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-medium bg-[#ecfdf5] text-[#065f46]">
                          <span className="material-symbols-outlined text-[14px]">check_circle</span>
                          78% Score
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="mt-4 text-center">
                <button onClick={onComingSoon} className="text-primary font-label-sm text-label-sm hover:underline">View All Activity</button>
              </div>
            </div>

            <div className="lg:col-span-1 space-y-gutter">
              <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-stack-md flex flex-col items-center text-center">
                <div className="mb-4">
                  <UserButton afterSignOutUrl="/" appearance={{ elements: { userButtonAvatarBox: "w-20 h-20" } }} />
                </div>
                <h4 className="font-headline-md text-headline-md text-primary">{user.fullName || 'User'}</h4>
                <p className="font-body-md text-body-md text-on-surface-variant mb-4">{user.primaryEmailAddress?.emailAddress}</p>
                <div className="w-full bg-surface-container-low rounded-full h-2 mb-2 overflow-hidden">
                  <div className="bg-primary h-2 rounded-full" style={{ width: '75%' }}></div>
                </div>
                <p className="font-label-sm text-label-sm text-on-surface-variant w-full text-left mb-4">Profile Completeness: 75%</p>
                <button onClick={onComingSoon} className="w-full border border-outline-variant text-on-surface-variant font-label-sm text-label-sm py-2 px-4 rounded-lg hover:bg-surface-container-low transition-colors">
                  Edit Profile
                </button>
              </div>

              <div className="bg-surface-container-lowest rounded-xl border border-outline-variant p-stack-md">
                <h4 className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider mb-4 border-b border-outline-variant pb-2">Quick Preferences</h4>
                <ul className="space-y-4">
                  <li className="flex items-center justify-between">
                    <span className="font-body-md text-body-md text-on-surface flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary text-[20px]">mark_email_unread</span>
                      Email Alerts
                    </span>
                    <div className="relative inline-block w-10 h-5 align-middle select-none transition duration-200 ease-in">
                      <input
                        checked={emailAlerts}
                        onChange={(e) => setEmailAlerts(e.target.checked)}
                        className={`toggle-checkbox absolute block w-5 h-5 rounded-full bg-white border-4 appearance-none cursor-pointer transition-transform ${emailAlerts ? 'border-primary translate-x-5' : 'border-surface-container-high translate-x-0'}`}
                        id="toggle1"
                        name="toggle1"
                        type="checkbox"
                      />
                      <label className={`toggle-label block overflow-hidden h-5 rounded-full cursor-pointer ${emailAlerts ? 'bg-primary' : 'bg-surface-container-high'}`} htmlFor="toggle1"></label>
                    </div>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="font-body-md text-body-md text-on-surface flex items-center gap-2">
                      <span className="material-symbols-outlined text-secondary text-[20px]">campaign</span>
                      Weekly Digest
                    </span>
                    <div className="relative inline-block w-10 h-5 align-middle select-none transition duration-200 ease-in">
                      <input
                        checked={weeklyDigest}
                        onChange={(e) => setWeeklyDigest(e.target.checked)}
                        className={`toggle-checkbox absolute block w-5 h-5 rounded-full bg-white border-4 appearance-none cursor-pointer transition-transform ${weeklyDigest ? 'border-primary translate-x-5' : 'border-surface-container-high translate-x-0'}`}
                        id="toggle2"
                        name="toggle2"
                        type="checkbox"
                      />
                      <label className={`toggle-label block overflow-hidden h-5 rounded-full cursor-pointer ${weeklyDigest ? 'bg-primary' : 'bg-surface-container-high'}`} htmlFor="toggle2"></label>
                    </div>
                  </li>
                </ul>
              </div>
            </div>
          </section>
        </main>
      </div>

      {/* BottomNavBar (Mobile Only) */}
      <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center bg-surface px-4 py-3 pb-safe border-t border-outline-variant shadow-lg lg:hidden rounded-t-xl">
        <Link className="flex flex-col items-center justify-center text-primary bg-secondary-container/20 rounded-full px-4 py-1 active:scale-90 transition-transform duration-150" href="/dashboard">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>home</span>
          <span className="font-label-sm text-label-sm">Home</span>
        </Link>
        <button onClick={onComingSoon} className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150">
          <span className="material-symbols-outlined">record_voice_over</span>
          <span className="font-label-sm text-label-sm">Coach</span>
        </button>
        <button onClick={onComingSoon} className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150">
          <span className="material-symbols-outlined">document_scanner</span>
          <span className="font-label-sm text-label-sm">Scanner</span>
        </button>
        <button onClick={onComingSoon} className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150">
          <span className="material-symbols-outlined">person</span>
          <span className="font-label-sm text-label-sm">Profile</span>
        </button>
      </nav>
    </div>
  )
}
