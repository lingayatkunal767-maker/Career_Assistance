'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton, SignOutButton } from '@clerk/nextjs'

function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatScore(value) {
  if (value === null || value === undefined) return 'Pending'
  return `${Math.round(Number(value))}%`
}

function buildLinePoints(items) {
  if (!items.length) return []
  const scores = items.map(item => Math.max(0, Math.min(100, Number(item.score ?? 0))))
  const max = Math.max(...scores, 100)
  const min = Math.min(...scores, 0)
  const range = Math.max(1, max - min)

  return scores.map((score, index) => {
    const x = items.length === 1 ? 50 : (index / (items.length - 1)) * 100
    const y = 100 - ((score - min) / range) * 80 - 10
    return { x, y, score }
  })
}

export default function ActivityPage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user } = useUser()
  const [loading, setLoading] = useState(true)
  const [interviews, setInterviews] = useState([])
  const [resumes, setResumes] = useState([])
  const [error, setError] = useState('')
  const [expandedInterviewId, setExpandedInterviewId] = useState(null)
  const [expandedResumeId, setExpandedResumeId] = useState(null)

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    }
  }, [isLoaded, isSignedIn, router])

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !user) return

    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const res = await fetch(`/api/activity?clerk_id=${encodeURIComponent(user.id)}`)
        const data = await res.json()
        if (!res.ok) {
          throw new Error(data?.detail || 'Failed to load activity')
        }
        setInterviews(data.interviews || [])
        setResumes(data.resumes || [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load activity')
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [isLoaded, isSignedIn, user])

  const interviewScores = useMemo(() => {
    return interviews
      .filter(item => item.score !== null && item.score !== undefined)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
  }, [interviews])

  const linePoints = useMemo(() => buildLinePoints(interviewScores), [interviewScores])

  const trend = useMemo(() => {
    if (interviewScores.length < 2) return null
    const first = Number(interviewScores[0].score || 0)
    const last = Number(interviewScores[interviewScores.length - 1].score || 0)
    const diff = Math.round(last - first)
    return diff
  }, [interviewScores])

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
            <Link href="/activity" className="bg-secondary-container text-on-secondary-container rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-200">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>history</span>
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

        <div className="mt-auto flex flex-col gap-stack-xs pb-2">
          <button className="bg-primary text-on-primary font-label-sm text-label-sm rounded-xl py-3 px-4 mb-2 hover:opacity-90 transition-opacity flex justify-center items-center gap-2">
            <span className="material-symbols-outlined text-[20px]">workspace_premium</span>
            Upgrade to Pro
          </button>
          <Link href="/settings" className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
            <span className="material-symbols-outlined text-[20px]">settings</span>
            Settings
          </Link>
          <SignOutButton redirectUrl="/">
            <button className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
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
                placeholder="Search activity..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface text-[14px] placeholder:text-outline focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-stack-sm ml-auto">
            <button className="relative text-secondary hover:text-primary transition-colors p-1" aria-label="Notifications">
              <span className="material-symbols-outlined text-[22px]">notifications</span>
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-error text-[10px] leading-4 text-on-primary text-center border-2 border-surface">3</span>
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
                <h2 className="text-display-lg font-display-xl text-primary">Activity</h2>
                <p className="text-body-lg text-on-surface-variant">Track your interview performance and resume scans over time.</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <div className="rounded-xl border border-outline-variant bg-surface px-4 py-3">
                  <p className="text-[11px] uppercase tracking-wider text-on-surface-variant">Interviews</p>
                  <p className="text-lg font-semibold text-primary">{interviews.length}</p>
                </div>
                <div className="rounded-xl border border-outline-variant bg-surface px-4 py-3">
                  <p className="text-[11px] uppercase tracking-wider text-on-surface-variant">Resume Scans</p>
                  <p className="text-lg font-semibold text-primary">{resumes.length}</p>
                </div>
              </div>
            </div>
          </section>

          {error && (
            <div className="bg-error/10 border border-error/30 text-error rounded-xl p-4">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-gutter">
            <div className="xl:col-span-2 space-y-gutter">
              <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-6 lg:p-8">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-headline-md font-headline-md text-primary">Interview Progress</h3>
                  {trend !== null && (
                    <span className={`text-[13px] font-medium ${trend >= 0 ? 'text-primary' : 'text-error'}`}>
                      {trend >= 0 ? '+' : ''}{trend}% since first session
                    </span>
                  )}
                </div>
                <p className="text-[13px] text-on-surface-variant mb-4">Scores are calculated from your completed interview sessions.</p>

                <div className="rounded-2xl border border-outline-variant bg-surface p-4">
                  {loading ? (
                    <div className="h-48 flex items-center justify-center text-on-surface-variant">Loading chart...</div>
                  ) : interviewScores.length === 0 ? (
                    <div className="h-48 flex items-center justify-center text-on-surface-variant">No interview scores yet.</div>
                  ) : (
                    <svg viewBox="0 0 100 100" className="w-full h-52">
                      <defs>
                        <linearGradient id="scoreGradient" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#4f46e5" />
                          <stop offset="100%" stopColor="#22c55e" />
                        </linearGradient>
                      </defs>
                      <polyline
                        fill="none"
                        stroke="url(#scoreGradient)"
                        strokeWidth="2"
                        points={linePoints.map(p => `${p.x},${p.y}`).join(' ')}
                      />
                      {linePoints.map((point, index) => (
                        <circle key={index} cx={point.x} cy={point.y} r="2.5" fill="#4f46e5" />
                      ))}
                    </svg>
                  )}
                  <div className="mt-4 flex flex-wrap gap-3">
                    {interviewScores.slice(-4).map((item, index) => (
                      <div key={index} className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-[12px] text-on-surface-variant">
                        {formatDate(item.created_at)} · {formatScore(item.score)}
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-6 lg:p-8">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-headline-md text-[22px] text-primary font-semibold">Interview Activity</h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-outline-variant">
                        <th className="pb-3 text-[13px] font-medium text-on-surface-variant uppercase tracking-wider">Role</th>
                        <th className="pb-3 text-[13px] font-medium text-on-surface-variant uppercase tracking-wider">Difficulty</th>
                        <th className="pb-3 text-[13px] font-medium text-on-surface-variant uppercase tracking-wider">Date</th>
                        <th className="pb-3 text-[13px] font-medium text-on-surface-variant uppercase tracking-wider">Score</th>
                        <th className="pb-3 text-[13px] font-medium text-on-surface-variant uppercase tracking-wider">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading ? (
                        <tr><td colSpan="5" className="py-6 text-center text-on-surface-variant">Loading...</td></tr>
                      ) : interviews.length === 0 ? (
                        <tr><td colSpan="5" className="py-6 text-center text-on-surface-variant">No interviews yet.</td></tr>
                      ) : (
                        interviews.map((item, index) => (
                          <React.Fragment key={item.id || index}>
                            <tr 
                              onClick={() => setExpandedInterviewId(expandedInterviewId === item.id ? null : item.id)}
                              className="border-b border-outline-variant/50 hover:bg-surface-container-low transition-colors cursor-pointer"
                            >
                              <td className="py-4 pr-4 text-[14px] text-on-surface">
                                <div className="flex items-center gap-2">
                                  <span className="material-symbols-outlined text-[18px] text-primary">
                                    {expandedInterviewId === item.id ? 'expand_less' : 'expand_more'}
                                  </span>
                                  <div>
                                    {item.target_role || 'Interview Session'}
                                    {item.target_company ? ` · ${item.target_company}` : ''}
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 pr-4 text-[14px] text-on-surface-variant capitalize">{item.difficulty || '-'}</td>
                              <td className="py-4 pr-4 text-[14px] text-on-surface-variant">{formatDate(item.created_at)}</td>
                              <td className="py-4 pr-4 text-[14px] text-on-surface font-semibold">{formatScore(item.score)}</td>
                              <td className="py-4">
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-medium ${
                                  item.status === 'completed'
                                    ? 'bg-[#dcfce7] text-[#166534]'
                                    : 'bg-[#fef3c7] text-[#92400e]'
                                }`}>
                                  <span className="material-symbols-outlined text-[14px]">
                                    {item.status === 'completed' ? 'check_circle' : 'schedule'}
                                  </span>
                                  {item.status || 'started'}
                                </span>
                              </td>
                            </tr>
                            {expandedInterviewId === item.id && (
                              <tr className="bg-surface-container-lowest border-b border-outline-variant/50">
                                <td colSpan="5" className="py-4 px-6 text-[14px] text-on-surface-variant">
                                  <h4 className="font-semibold text-primary mb-2">Interview Feedback & Details</h4>
                                  {item.feedback ? (
                                    <div className="whitespace-pre-wrap bg-surface-container-low p-4 rounded-xl text-[13px] leading-relaxed border border-outline-variant">
                                      {item.feedback}
                                    </div>
                                  ) : (
                                    <p className="italic text-on-surface-variant/70">No feedback available for this session.</p>
                                  )}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            <div className="xl:col-span-1 space-y-gutter">
              <aside className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-6">
                <h3 className="text-headline-md font-headline-md text-primary mb-4">Resume Activity</h3>
                <div className="space-y-4">
                  {loading ? (
                    <div className="text-on-surface-variant">Loading resumes...</div>
                  ) : resumes.length === 0 ? (
                    <div className="text-on-surface-variant">No resume scans yet.</div>
                  ) : (
                    resumes.map((item, index) => (
                      <div 
                        key={item.id || index} 
                        className="rounded-xl border border-outline-variant bg-surface p-4 cursor-pointer hover:bg-surface-container-low transition-colors"
                        onClick={() => setExpandedResumeId(expandedResumeId === item.id ? null : item.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[18px] text-primary">
                              {expandedResumeId === item.id ? 'expand_less' : 'expand_more'}
                            </span>
                            <div>
                              <p className="text-[12px] uppercase tracking-wider text-on-surface-variant">ATS Score</p>
                              <p className="text-lg font-semibold text-primary">{Math.round(Number(item.ats_score || 0))}%</p>
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-[12px] text-on-surface-variant">
                            <span className="material-symbols-outlined text-[16px]">schedule</span>
                            {formatDate(item.created_at)}
                          </span>
                        </div>
                        <div className={`mt-3 ${expandedResumeId === item.id ? '' : 'line-clamp-2'}`}>
                          <p className="text-[13px] text-on-surface-variant font-medium">Job Description Context:</p>
                          <p className="text-[12px] text-on-surface-variant mb-2">
                            {item.job_description || 'General resume scan (no specific JD provided).'}
                          </p>
                          
                          {expandedResumeId === item.id && (
                            <div className="mt-4 space-y-4 pt-4 border-t border-outline-variant/30">
                              {item.ai_feedback && (
                                <div>
                                  <h4 className="text-[13px] font-semibold text-primary mb-1">AI Feedback</h4>
                                  <div className="whitespace-pre-wrap bg-surface-container-low p-3 rounded-lg text-[12px] leading-relaxed border border-outline-variant">
                                    {item.ai_feedback}
                                  </div>
                                </div>
                              )}
                              
                              {item.skills_extracted && item.skills_extracted.length > 0 && (
                                <div>
                                  <h4 className="text-[13px] font-semibold text-primary mb-1">Extracted Skills</h4>
                                  <div className="flex flex-wrap gap-1.5 mt-2">
                                    {Array.isArray(item.skills_extracted) ? item.skills_extracted.map((skill, sIdx) => (
                                      <span key={sIdx} className="bg-primary/10 text-primary text-[11px] px-2 py-0.5 rounded-md">
                                        {typeof skill === 'string' ? skill : skill.name || skill.skill || JSON.stringify(skill)}
                                      </span>
                                    )) : (
                                      <span className="text-[12px] text-on-surface-variant">Parse error or unstructured skills data.</span>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </aside>
            </div>
          </div>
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
        <Link className="flex flex-col items-center justify-center text-primary bg-secondary-container/20 rounded-full px-4 py-1 active:scale-90 transition-transform duration-150" href="/activity">
          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>history</span>
          <span className="font-label-sm text-[10px]">Activity</span>
        </Link>
        <Link className="flex flex-col items-center justify-center text-secondary hover:text-primary active:scale-90 transition-transform duration-150" href="/resume-matcher">
          <span className="material-symbols-outlined">document_scanner</span>
          <span className="font-label-sm text-[10px]">Scanner</span>
        </Link>
      </nav>
    </div>
  )
}
