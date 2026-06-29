'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useUser } from '@clerk/nextjs'

function ResultDashboardContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const sessionId = searchParams.get('session_id')
  
  const { isLoaded, isSignedIn, user } = useUser()
  const [results, setResults] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return
    if (!sessionId) {
      setError("No session ID provided")
      setIsLoading(false)
      return
    }

    const fetchResults = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://127.0.0.1:8000'}/interview/session/${sessionId}/results`)
        if (!res.ok) throw new Error("Failed to fetch session results")
        const data = await res.json()
        setResults(data.answers || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setIsLoading(false)
      }
    }
    
    fetchResults()
  }, [isLoaded, isSignedIn, sessionId])

  if (!isLoaded || isLoading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center text-on-surface">
        <div className="flex flex-col items-center gap-4 text-primary">
          <span className="material-symbols-outlined animate-spin text-[48px]">sync</span>
          <p className="text-xl">Loading your complete interview evaluation...</p>
        </div>
      </div>
    )
  }

  if (error || !results || results.length === 0) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
         <div className="bg-surface-container p-8 rounded-3xl max-w-lg w-full text-center">
            <span className="material-symbols-outlined text-on-surface text-[48px] mb-4">error</span>
            <h1 className="text-2xl font-bold text-on-surface mb-2">No Results Found</h1>
            <p className="text-on-surface-variant mb-6">{error || "We couldn't find the results for this session."}</p>
             <Link href="/interview-coach" className="inline-flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-full hover:bg-primary-container hover:text-on-primary-container transition-colors">
              <span className="material-symbols-outlined">restart_alt</span>
              Return to Coach
            </Link>
         </div>
      </div>
    )
  }

  // Compute averages
  const totals = results.reduce((acc, curr) => {
     acc.technical += (curr.technical_accuracy || 0)
     acc.communication += (curr.communication || 0)
     acc.confidence += (curr.confidence || 0)
     acc.problemSolving += (curr.problem_solving || 0)
     acc.completeness += (curr.completeness || 0)
     acc.overall += (curr.overall_score || 0)
     return acc
  }, { technical: 0, communication: 0, confidence: 0, problemSolving: 0, completeness: 0, overall: 0 })
  
  const count = results.length
  const averages = {
     technical: Math.round(totals.technical / count),
     communication: Math.round(totals.communication / count),
     confidence: Math.round(totals.confidence / count),
     problemSolving: Math.round(totals.problemSolving / count),
     completeness: Math.round(totals.completeness / count),
     overall: Math.round(totals.overall / count)
  }

  // Create Bar representation
  const StatBar = ({ label, value, max = 10 }) => (
    <div className="mb-4">
       <div className="flex justify-between text-sm mb-1 font-medium">
         <span className="text-on-surface">{label}</span>
         <span className="text-primary">{value} / {max}</span>
       </div>
       <div className="w-full bg-surface-container-high rounded-full h-2.5">
         <div className="bg-primary h-2.5 rounded-full" style={{ width: `${(value / max) * 100}%` }}></div>
       </div>
    </div>
  )

  return (
    <div className="bg-surface text-on-surface min-h-screen py-10 px-4 md:px-8">
      <div className="max-w-5xl mx-auto">
        <header className="mb-10 text-center">
            <h1 className="text-4xl font-extrabold text-primary mb-2">Interview Result Dashboard</h1>
            <p className="text-on-surface-variant text-lg">Detailed analysis of your responses</p>
        </header>

        {/* Global Stats */}
        <div className="bg-surface-container rounded-3xl p-6 md:p-8 mb-10 shadow-sm border border-outline-variant">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
               <span className="material-symbols-outlined text-primary">monitoring</span>
               Aggregate Performance
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <div className="flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-outline-variant p-4">
                  <div className="text-[72px] font-black text-primary leading-none">{averages.overall}<span className="text-2xl text-on-surface-variant">/50</span></div>
                  <div className="text-on-surface-variant uppercase tracking-widest text-sm font-bold mt-2">Overall Score Avg</div>
               </div>
               <div className="pt-4 md:pt-0">
                  <StatBar label="Technical Accuracy" value={averages.technical} />
                  <StatBar label="Communication" value={averages.communication} />
                  <StatBar label="Problem Solving" value={averages.problemSolving} />
                  <StatBar label="Confidence" value={averages.confidence} />
                  <StatBar label="Completeness" value={averages.completeness} />
               </div>
            </div>
        </div>

        <h2 className="text-2xl font-bold mb-6 text-on-surface pl-2">Answers Breakdown</h2>
        
        <div className="space-y-8">
          {results.map((ans, idx) => (
            <div key={idx} className="bg-surface-container rounded-3xl p-6 shadow-sm border border-outline-variant transition-all hover:border-primary/30">
               <div className="flex flex-col md:flex-row md:items-start gap-4 mb-6">
                 <div className="w-12 h-12 shrink-0 bg-primary-container text-on-primary-container flex items-center justify-center rounded-full font-bold text-xl">
                   {idx + 1}
                 </div>
                 <div className="flex-1">
                   <h3 className="text-xl font-bold mb-2">Question</h3>
                   <div className="p-4 bg-surface-container-high rounded-xl mb-4 text-on-surface font-medium border border-outline-variant">
                     {ans.question}
                   </div>
                   
                   <h4 className="font-bold text-on-surface-variant mb-1">Your Transcription:</h4>
                   <p className="text-on-surface italic bg-surface-container-lowest p-3 rounded-lg mb-4">
                     &quot;{ans.answer || 'No response recorded'}&quot;
                   </p>
                 </div>
                 <div className="md:w-32 shrink-0 text-center bg-surface-container-highest p-4 rounded-2xl flex flex-col justify-center border border-outline-variant border-opacity-50">
                    <span className="text-3xl font-black text-primary">{ans.overall_score || 0}</span>
                    <span className="text-xs text-on-surface-variant font-bold uppercase mt-1">Total Score</span>
                 </div>
               </div>

               <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-6 text-center text-sm border-t border-b border-outline-variant py-4">
                  <div>
                    <div className="font-bold text-primary">{ans.technical_accuracy || 0}/10</div>
                    <div className="text-xs text-on-surface-variant">Technical</div>
                  </div>
                  <div>
                    <div className="font-bold text-primary">{ans.communication || 0}/10</div>
                    <div className="text-xs text-on-surface-variant">Comm.</div>
                  </div>
                  <div>
                    <div className="font-bold text-primary">{ans.problem_solving || 0}/10</div>
                    <div className="text-xs text-on-surface-variant">Problem Solv</div>
                  </div>
                  <div>
                    <div className="font-bold text-primary">{ans.confidence || 0}/10</div>
                    <div className="text-xs text-on-surface-variant">Confidence</div>
                  </div>
                  <div>
                    <div className="font-bold text-primary">{ans.completeness || 0}/10</div>
                    <div className="text-xs text-on-surface-variant">Completeness</div>
                  </div>
               </div>

               <div className="space-y-4">
                  <div className="bg-surface-container border border-outline-variant text-on-surface p-4 rounded-xl">
                     <div className="flex items-center gap-2 font-bold mb-1 text-on-surface">
                        <span className="material-symbols-outlined text-[20px]">feedback</span> Improve
                     </div>
                     <p className="text-sm">{ans.feedback || 'No specific improvement feedback provided.'}</p>
                  </div>
                  <div className="bg-surface-container-lowest border border-outline-variant text-on-surface p-4 rounded-xl">
                     <div className="flex items-center gap-2 font-bold mb-1 text-on-surface">
                        <span className="material-symbols-outlined text-[20px]">lightbulb</span> Ideal Answer
                     </div>
                     <p className="text-sm">{ans.ideal_answer || 'Expected answer unavailable.'}</p>
                  </div>
               </div>
            </div>
          ))}
        </div>

        <div className="mt-12 text-center">
            <Link href="/dashboard" className="inline-flex items-center gap-2 bg-surface-container-high text-on-surface px-6 py-3 rounded-full hover:bg-surface-container-highest transition-colors font-medium">
              <span className="material-symbols-outlined">arrow_back</span>
              Back to Main Dashboard
            </Link>
        </div>
      </div>
    </div>
  )
}


export default function ResultDashboardPage() {
  return (
    <div className="bg-surface text-on-surface min-h-screen">
      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center">
            <span className="material-symbols-outlined animate-spin text-[48px] text-primary">sync</span>
        </div>
      }>
        <ResultDashboardContent />
      </Suspense>
    </div>
  )
}
