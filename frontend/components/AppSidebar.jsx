'use client'

import Link from 'next/link'
import { SignOutButton } from '@clerk/nextjs'
import { usePathname } from 'next/navigation'

const navLinks = [
  { href: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { href: '/interview-coach', icon: 'psychology', label: 'Interview Coach' },
  { href: '/resume-matcher', icon: 'description', label: 'Resume Matcher' },
  { href: '/activity', icon: 'history', label: 'Activity' },
]

export default function AppSidebar() {
  const pathname = usePathname()

  return (
    <nav className="hidden lg:flex flex-col h-screen w-60 left-0 top-0 fixed bg-surface-container-lowest border-r border-outline-variant p-5 gap-1 z-40">
      {/* Brand */}
      <div className="flex items-center gap-2.5 mb-8 px-1 pt-1">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
          <span className="material-symbols-outlined text-on-primary text-[17px]" style={{ fontVariationSettings: "'FILL' 1" }}>support_agent</span>
        </div>
        <span className="text-[15px] font-bold text-primary tracking-tight">Career Assistance</span>
      </div>

      {/* Nav Links */}
      <ul className="flex flex-col gap-0.5 flex-1">
        {navLinks.map(({ href, icon, label }) => {
          const isActive = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
          return (
            <li key={href}>
              <Link
                href={href}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                }`}
              >
                <span
                  className="material-symbols-outlined text-[19px] flex-shrink-0"
                  style={isActive ? { fontVariationSettings: "'FILL' 1" } : {}}
                >
                  {icon}
                </span>
                {label}
              </Link>
            </li>
          )
        })}
      </ul>

      {/* Bottom */}
      <div className="flex flex-col gap-0.5 pt-2 border-t border-outline-variant">
        {/* Upgrade to Pro */}
        <div className="rounded-xl border border-outline-variant p-3.5 mb-1.5">
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-[16px] text-on-surface-variant" style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
            <p className="text-[13px] font-semibold text-on-surface">Upgrade to Pro</p>
          </div>
          <p className="text-[11px] text-on-surface-variant mb-2.5 leading-relaxed">Unlimited interviews & resume scans</p>
          <span className="inline-block text-[10px] font-bold tracking-widest uppercase bg-surface-container-high text-on-surface-variant border border-outline-variant rounded-md px-2 py-0.5">
            Coming Soon
          </span>
        </div>

        <Link href="/settings" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] text-on-surface-variant font-medium hover:bg-surface-container-high hover:text-on-surface transition-colors">
          <span className="material-symbols-outlined text-[19px]">settings</span>
          Settings
        </Link>
        <SignOutButton redirectUrl="/">
          <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] text-on-surface-variant font-medium hover:bg-surface-container-high hover:text-on-surface transition-colors">
            <span className="material-symbols-outlined text-[19px]">logout</span>
            Logout
          </button>
        </SignOutButton>
      </div>
    </nav>
  )
}
