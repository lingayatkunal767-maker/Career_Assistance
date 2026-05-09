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
  const [activityFilter, setActivityFilter] = useState(null) // null = show all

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

  const recentActivity = [
    { type: 'Interview', icon: 'psychology', role: 'Senior Product Manager', date: 'Oct 24, 2023', result: '85% Score', resultType: 'success' },
    { type: 'Resume Scan', icon: 'description', role: 'UX Designer - Google', date: 'Oct 22, 2023', result: 'Needs Work (62%)', resultType: 'warning' },
    { type: 'Interview', icon: 'psychology', role: 'Product Owner', date: 'Oct 18, 2023', result: '78% Score', resultType: 'success' },
  ]

  return (
    <div className="bg-surface text-on-surface font-body-md text-body-md min-h-screen flex">
      {/* ===== SIDEBAR (Desktop) ===== */}
      <nav className="hidden lg:flex flex-col h-screen w-64 left-0 top-0 fixed bg-surface-container-low p-4 gap-stack-md shadow-sm z-40 border-r border-outline-variant">
        <div className="flex items-center gap-base mb-stack-md pt-2">
          <span className="material-symbols-outlined text-primary text-[32px]" style={{ fontVariationSettings: "'FILL' 1" }}>work</span>
          <div>
            <h1 className="text-headline-sm font-headline-md font-black text-primary leading-tight">CareerPath</h1>
            <p className="font-label-sm text-label-sm text-on-surface-variant">Professional Hub</p>
          </div>
        </div>

        <ul className="flex flex-col gap-base flex-1">
          <li>
            <Link className="bg-secondary-container text-on-secondary-container rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-200" href="/dashboard">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>dashboard</span>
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
            <Link href="#" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">history</span>
              <span className="font-label-sm text-label-sm">Activity</span>
            </Link>
          </li>
          <li>
            <Link href="#" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">analytics</span>
              <span className="font-label-sm text-label-sm">Feedback</span>
            </Link>
          </li>
        </ul>

        {/* Bottom sidebar actions */}
        <div className="mt-auto flex flex-col gap-stack-xs pb-2">
          <button className="bg-primary text-on-primary font-label-sm text-label-sm rounded-xl py-3 px-4 mb-2 hover:opacity-90 transition-opacity flex justify-center items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">workspace_premium</span>
            Upgrade to Pro
          </button>
          <Link href="#" className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
            <span className="material-symbols-outlined text-[20px]">settings</span>
            Settings
          </Link>
          <Link href="#" className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
            <span className="material-symbols-outlined text-[20px]">logout</span>
            Logout
          </Link>
        </div>
      </nav>

      {/* ===== MAIN CONTENT ===== */}
      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-50 flex items-center w-full px-margin h-16 bg-surface border-b border-outline-variant">
          {/* Mobile: Brand */}
          <div className="lg:hidden">
            <h1 className="text-headline-md font-headline-md font-bold text-primary">CareerPath</h1>
          </div>

          {/* Desktop: Search bar */}
          <div className="hidden lg:flex flex-1 justify-center">
            <div className="relative w-full max-w-md">
              <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-secondary text-[20px]">search</span>
              <input
                type="text"
                placeholder="Search resources, jobs..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface text-[14px] placeholder:text-outline focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
          </div>

          {/* Right: actions */}
          <div className="flex items-center gap-stack-sm ml-auto">
            <button className="relative text-secondary hover:text-primary transition-colors p-1">
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 bg-error rounded-full border-2 border-surface"></span>
            </button>
            <button className="text-secondary hover:text-primary transition-colors p-1">
              <span className="material-symbols-outlined text-[22px]">help</span>
            </button>
            <ThemeToggle isInline={true} />
            <div className="ml-1 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" />
            </div>
          </div>
        </header>

        {/* Main Area */}
        <main className="flex-1 p-margin pb-24 lg:pb-margin overflow-y-auto w-full max-w-container-max mx-auto">
          {/* ===== GRID: Main + Right Sidebar ===== */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter">
            {/* LEFT 2/3 */}
            <div className="xl:col-span-2 space-y-gutter">

              {/* === WELCOME HERO === */}
              <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-8 lg:p-10">
                <h2 className="font-display-xl text-display-xl text-primary mb-3 leading-tight" style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'baseline' }}>
                  <span>Welcome back,</span>
                  <span>{firstName}.</span>
                </h2>
                <p className="font-body-lg text-body-lg text-on-surface-variant max-w-2xl mb-6 leading-relaxed">
                  Your career trajectory is looking strong. You have completed 3 mock interviews this week and your resume match rate for Product Manager roles is up 12%.
                </p>

                {/* Divider */}
                <div className="border-t border-outline-variant my-5"></div>

                {/* Stat badges */}
                <div className="flex flex-wrap items-center gap-6">
                  <div className="flex items-center gap-2 text-on-surface">
                    <span className="material-symbols-outlined text-primary text-[20px]">trending_up</span>
                    <span className="font-label-sm text-label-sm">Top 15% Applicant</span>
                  </div>
                  <div className="flex items-center gap-2 text-on-surface">
                    <span className="material-symbols-outlined text-primary text-[20px]">local_fire_department</span>
                    <span className="font-label-sm text-label-sm">5 Day Streak</span>
                  </div>
                </div>
              </section>

              {/* === BENTO: Feature Cards + Latest Feedback === */}
              <section className="grid grid-cols-1 md:grid-cols-5 gap-gutter">
                {/* Interview Coach Card */}
                <div className="md:col-span-2 bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 flex flex-col hover:shadow-md transition-shadow duration-300 group">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-secondary-container rounded-xl flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
                    </div>
                    <span className="bg-surface-container-low text-on-surface-variant font-label-sm text-[12px] px-3 py-1 rounded-full border border-outline-variant">AI Driven</span>
                  </div>
                  <h3 className="font-headline-md text-[20px] text-primary mb-2 font-semibold">Interview Coach</h3>
                  <p className="font-body-md text-[14px] text-on-surface-variant flex-1 mb-6 leading-relaxed">
                    Practice with our advanced AI. Receive real-time feedback on tone, pacing, and STAR method delivery.
                  </p>
                  <Link
                    href="/interview-coach"
                    className="bg-primary text-on-primary font-label-sm text-label-sm py-3 px-6 rounded-xl w-full flex items-center justify-center gap-2 hover:opacity-90 transition-all group-hover:shadow-sm"
                  >
                    <span>Start New Session</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </Link>
                </div>

                {/* Resume Matcher Card */}
                <div className="md:col-span-2 bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 flex flex-col hover:shadow-md transition-shadow duration-300 group">
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 bg-secondary-container rounded-xl flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>description</span>
                    </div>
                    <span className="bg-surface-container-low text-on-surface-variant font-label-sm text-[12px] px-3 py-1 rounded-full border border-outline-variant">Smart Scan</span>
                  </div>
                  <h3 className="font-headline-md text-[20px] text-primary mb-2 font-semibold">Resume Matcher</h3>
                  <p className="font-body-md text-[14px] text-on-surface-variant flex-1 mb-6 leading-relaxed">
                    Upload a Job Description and your Resume to instantly identify keyword gaps and formatting issues.
                  </p>
                  <Link
                    href="/resume-matcher"
                    className="border border-outline-variant text-on-surface font-label-sm text-label-sm py-3 px-6 rounded-xl w-full flex items-center justify-center gap-2 hover:bg-surface-container-low transition-all group-hover:shadow-sm"
                  >
                    <span>Analyze Resume</span>
                    <span className="material-symbols-outlined text-[18px]">upload_file</span>
                  </Link>
                </div>

                {/* Latest Feedback Widget */}
                <div className="md:col-span-1 bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 flex flex-col items-center justify-center text-center hover:shadow-md transition-shadow duration-300">
                  <div className="flex items-center gap-1.5 mb-4">
                    <span className="material-symbols-outlined text-primary text-[18px]">star</span>
                    <h4 className="font-headline-md text-[16px] text-primary font-bold">Latest Feedback</h4>
                  </div>

                  {/* Circular score */}
                  <div className="relative w-24 h-24 mb-3">
                    <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                      <path
                        className="text-surface-variant"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                      />
                      <path
                        className="text-primary"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeDasharray="85, 100"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-[28px] font-bold text-primary leading-none">85</span>
                      <span className="text-[11px] text-on-surface-variant">%</span>
                    </div>
                  </div>

                  <p className="text-[13px] text-on-surface-variant leading-snug mb-4">
                    Mock Interview:<br />
                    Senior Product Designer
                  </p>

                  <button className="text-primary font-label-sm text-[13px] flex items-center gap-1 hover:opacity-80 transition-opacity">
                    Review Detailed Feedback
                    <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                  </button>
                </div>
              </section>

              {/* === RECENT ACTIVITY TABLE === */}
              <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-6 lg:p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-headline-md text-[22px] text-primary font-semibold">Recent Activity</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setActivityFilter(activityFilter === 'status' ? null : 'status')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[13px] font-medium transition-all ${
                        activityFilter === 'status'
                          ? 'bg-secondary-container border-secondary-container text-on-secondary-container'
                          : 'border-outline-variant text-secondary hover:bg-surface-container-low'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">tune</span>
                      Status
                    </button>
                    <button
                      onClick={() => setActivityFilter(activityFilter === 'date' ? null : 'date')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[13px] font-medium transition-all ${
                        activityFilter === 'date'
                          ? 'bg-secondary-container border-secondary-container text-on-secondary-container'
                          : 'border-outline-variant text-secondary hover:bg-surface-container-low'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">calendar_today</span>
                      Date
                    </button>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-outline-variant">
                        <th className="pb-3 text-[13px] font-medium text-on-surface-variant uppercase tracking-wider">Type</th>
                        <th className="pb-3 text-[13px] font-medium text-on-surface-variant uppercase tracking-wider">Role / Target</th>
                        <th className="pb-3 text-[13px] font-medium text-on-surface-variant uppercase tracking-wider">Date</th>
                        <th className="pb-3 text-[13px] font-medium text-on-surface-variant uppercase tracking-wider">Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentActivity.map((item, index) => (
                        <tr key={index} className="border-b border-outline-variant/50 hover:bg-surface-container-low transition-colors cursor-pointer group">
                          <td className="py-4 pr-4">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-lg bg-surface-container-high flex items-center justify-center text-secondary group-hover:bg-secondary-container group-hover:text-primary transition-colors">
                                <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
                              </div>
                              <span className="text-[14px] text-on-surface font-medium">{item.type}</span>
                            </div>
                          </td>
                          <td className="py-4 pr-4 text-[14px] text-on-surface">{item.role}</td>
                          <td className="py-4 pr-4 text-[14px] text-on-surface-variant">{item.date}</td>
                          <td className="py-4">
                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[13px] font-medium ${
                              item.resultType === 'success'
                                ? 'bg-[#dcfce7] text-[#166534]'
                                : 'bg-[#fef3c7] text-[#92400e]'
                            }`}>
                              <span className="material-symbols-outlined text-[14px]">
                                {item.resultType === 'success' ? 'check_circle' : 'warning'}
                              </span>
                              {item.result}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <button className="w-full mt-4 text-center text-secondary font-label-sm text-label-sm hover:text-primary transition-colors py-2">
                  View All Activity
                </button>
              </section>
            </div>

            {/* RIGHT 1/3 */}
            <div className="xl:col-span-1 space-y-gutter">

              {/* === USER PROFILE CARD === */}
              <aside className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-6 text-center">
                {/* Avatar */}
                <div className="w-20 h-20 rounded-full bg-surface-container-high mx-auto mb-4 overflow-hidden flex items-center justify-center border-2 border-outline-variant">
                  <svg className="w-12 h-12 text-secondary" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                  </svg>
                </div>

                <h3 className="font-headline-md text-[18px] text-primary font-bold mb-0.5">
                  {user.firstName} {user.lastName || 'User'}
                </h3>
                <p className="text-[13px] text-on-surface-variant mb-4">Product Management Professional</p>

                {/* Profile completeness bar */}
                <div className="mb-4">
                  <div className="w-16 h-1 bg-primary rounded-full mx-auto mb-2"></div>
                  <p className="text-[13px] text-on-surface-variant">Profile Completeness: <span className="font-semibold text-on-surface">75%</span></p>
                </div>

                <button className="w-full border border-outline-variant text-on-surface font-label-sm text-label-sm py-2.5 rounded-xl hover:bg-surface-container-low transition-colors">
                  Edit Profile
                </button>
              </aside>

              {/* === QUICK PREFERENCES === */}
              <aside className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-6">
                <h4 className="font-label-sm text-[12px] text-on-surface-variant uppercase tracking-widest mb-5">Quick Preferences</h4>

                <div className="space-y-4">
                  {/* Email Alerts */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-secondary text-[20px]">mail</span>
                      <span className="text-[14px] text-on-surface">Email Alerts</span>
                    </div>
                    <button
                      onClick={() => setEmailAlerts(!emailAlerts)}
                      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${emailAlerts ? 'bg-primary' : 'bg-surface-variant'}`}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-on-primary shadow transition-transform duration-200 ${emailAlerts ? 'translate-x-5' : 'translate-x-0'}`}></span>
                    </button>
                  </div>

                  {/* Weekly Digest */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-secondary text-[20px]">campaign</span>
                      <span className="text-[14px] text-on-surface">Weekly Digest</span>
                    </div>
                    <button
                      onClick={() => setWeeklyDigest(!weeklyDigest)}
                      className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${weeklyDigest ? 'bg-primary' : 'bg-surface-variant'}`}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-on-primary shadow transition-transform duration-200 ${weeklyDigest ? 'translate-x-5' : 'translate-x-0'}`}></span>
                    </button>
                  </div>
                </div>
              </aside>
            </div>
          </div>
        </main>
      </div>

      {/* ===== BOTTOM NAV (Mobile) ===== */}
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
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="#">
          <span className="material-symbols-outlined">person</span>
          <span className="font-label-sm text-label-sm">Profile</span>
        </Link>
      </nav>
    </div>
  )
}
