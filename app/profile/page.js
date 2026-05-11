'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton, UserProfile, SignOutButton } from '@clerk/nextjs'

export default function ProfilePage() {
  const router = useRouter()
  const { isLoaded, isSignedIn } = useUser()

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    }
  }, [isLoaded, isSignedIn, router])

  if (!isLoaded || !isSignedIn) return null

  return (
    <div className="bg-surface text-on-surface font-body-md text-body-md min-h-screen flex">
      {/* ===== SIDEBAR (Desktop) ===== */}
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
            <Link href="#" className="text-secondary hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-300">
              <span className="material-symbols-outlined">analytics</span>
              <span className="font-label-sm text-label-sm">Feedback</span>
            </Link>
          </li>
          <li>
            <Link href="/profile" className="bg-secondary-container text-on-secondary-container rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-all duration-200">
              <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>person</span>
              <span className="font-label-sm text-label-sm">Profile</span>
            </Link>
          </li>
        </ul>

        {/* Bottom sidebar actions */}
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

      {/* ===== MAIN CONTENT ===== */}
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
                placeholder="Search resources, jobs..."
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
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" style={{ fontVariationSettings: "'FILL' 1" }}>person</span>
              </div>
              <div>
                <h2 className="text-headline-md font-headline-md text-primary">Profile Settings</h2>
                <p className="text-[13px] text-on-surface-variant">Manage your account and security preferences.</p>
              </div>
            </div>
          </section>

          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-4 lg:p-6 shadow-sm">
            <UserProfile />
          </section>
        </main>
      </div>
    </div>
  )
}
