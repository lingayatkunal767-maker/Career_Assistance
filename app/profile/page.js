'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ThemeToggle from '@/components/ThemeToggle'
import { useUser, UserButton, SignOutButton } from '@clerk/nextjs'

export default function ProfilePage() {
  const router = useRouter()
  const { isLoaded, isSignedIn, user } = useUser()
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    profession: '',
    education: '',
    bio: '',
    phone: '',
    profile_completeness: 0
  });
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      router.push('/')
    }
  }, [isLoaded, isSignedIn, router])

  useEffect(() => {
    if (isLoaded && isSignedIn && user) {
      fetchProfile();
    }
  }, [isLoaded, isSignedIn, user]);

  const fetchProfile = async () => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/profile?clerk_id=${user.id}`);
      if (res.ok) {
        const data = await res.json();
        setProfileData({
          name: data?.name || `${user.firstName || ''} ${user.lastName || ''}`.trim(),
          email: data?.email || user.primaryEmailAddress?.emailAddress || '',
          profession: data?.profession || '',
          education: data?.education || '',
          bio: data?.bio || '',
          phone: data?.phone || '',
          profile_completeness: data?.profile_completeness || 0
        });
      }
    } catch (err) {
      console.error("Failed to fetch profile:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clerk_id: user.id,
          avatar_url: user.imageUrl,
          ...profileData
        })
      });
      if (res.ok) {
        const data = await res.json();
        setProfileData(prev => ({
          ...prev,
          profile_completeness: data.profile_completeness || prev.profile_completeness
        }));
        setIsEditing(false);
      }
    } catch (err) {
      console.error("Failed to save profile:", err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({ ...prev, [name]: value }));
  };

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

        <div className="mt-auto flex flex-col gap-stack-xs pb-2">
          <Link href="/settings" className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors">
            <span className="material-symbols-outlined text-[20px]">settings</span>
            Settings
          </Link>
          <SignOutButton redirectUrl="/">
            <button className="text-secondary font-label-sm text-label-sm hover:bg-surface-container-high rounded-xl flex items-center gap-stack-sm px-4 py-3 transition-colors w-full text-left">
              <span className="material-symbols-outlined text-[20px]">logout</span>
              Logout
            </button>
          </SignOutButton>
        </div>
      </nav>

      {/* ===== MAIN CONTENT ===== */}
      <div className="flex-1 flex flex-col lg:ml-64 min-h-screen">
        <header className="sticky top-0 z-50 flex items-center w-full px-margin h-16 bg-surface border-b border-outline-variant">
          <div className="lg:hidden flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[28px]" style={{ fontVariationSettings: "'FILL' 1" }}>support_agent</span>
            <h1 className="text-headline-sm font-headline-md font-bold text-primary">Career Assistance</h1>
          </div>

          <div className="hidden lg:flex flex-1 justify-center" />

          <div className="flex items-center gap-stack-sm ml-auto">
            <ThemeToggle isInline={true} />
            <div className="ml-1 flex items-center justify-center">
              <UserButton afterSignOutUrl="/" userProfileMode="modal" />
            </div>
          </div>
        </header>

        <main className="flex-1 p-margin pb-24 lg:pb-margin overflow-y-auto w-full max-w-4xl mx-auto space-y-gutter">
          <section className="bg-surface-container-lowest rounded-2xl border border-outline-variant shadow-sm p-8 flex flex-col md:flex-row items-center gap-6 relative">
            <div className="relative">
              <img src={user.imageUrl} alt="Profile Avatar" className="w-24 h-24 rounded-full border-4 border-surface object-cover shadow-sm bg-surface-container-high" />
              <div 
                className="absolute bottom-0 right-0 bg-primary text-on-primary rounded-full p-2 hover:bg-primary/90 transition-colors shadow-md cursor-pointer flex items-center justify-center"
                title="Change Image (Handled via Clerk)"
                onClick={() => {
                  const clerkBtn = document.querySelector('.clerk-user-button-trigger');
                  if (clerkBtn) clerkBtn.click();
                }}
              >
                <span className="material-symbols-outlined text-[16px]">edit</span>
              </div>
            </div>
            
            <div className="flex-1 text-center md:text-left mt-2 md:mt-0">
              <h2 className="text-headline-md font-headline-md text-primary font-bold">{profileData.name || 'User'}</h2>
              <p className="text-[15px] text-on-surface-variant font-medium mt-1">{profileData.profession || 'Add your profession'}</p>
              
              <div className="mt-4 flex flex-col md:flex-row items-center gap-4">
                <div className="w-full md:w-64 bg-surface-container-high rounded-full h-2 overflow-hidden shadow-inner">
                  <div className="bg-primary h-full transition-all duration-500 rounded-full" style={{ width: `${profileData.profile_completeness}%` }}></div>
                </div>
                <span className="text-[13px] font-semibold text-secondary">Profile Completeness: {profileData.profile_completeness}%</span>
              </div>
            </div>
            
            {!isEditing && (
              <button 
                onClick={() => setIsEditing(true)}
                className="w-full md:w-auto bg-surface-container-low border border-outline-variant text-on-surface hover:bg-surface-container-high transition-colors font-label-md px-6 py-2.5 rounded-xl shadow-sm flex items-center justify-center gap-2 mt-6 md:mt-0"
              >
                <span className="material-symbols-outlined text-[18px]">edit</span>
                Edit Profile
              </button>
            )}
          </section>

          <section className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-6 lg:p-8 shadow-sm">
            {isLoading ? (
              <div className="flex items-center justify-center p-12">
                <span className="material-symbols-outlined animate-spin text-primary text-4xl">autorenew</span>
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-8">
                <div>
                  <h3 className="font-headline-sm text-[18px] text-primary font-bold mb-6 flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary">person</span>
                    Personal Information
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="font-label-sm text-[13px] text-on-surface-variant ml-1 font-medium">Full Name</label>
                      <input 
                        type="text"
                        name="name"
                        value={profileData.name}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                        className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface focus:ring-2 focus:ring-primary focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                        placeholder="John Doe"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="font-label-sm text-[13px] text-on-surface-variant ml-1 font-medium">Email Address</label>
                      <input 
                        type="email"
                        name="email"
                        value={profileData.email}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                        className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface focus:ring-2 focus:ring-primary focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                        placeholder="john@example.com"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="font-label-sm text-[13px] text-on-surface-variant ml-1 font-medium">Phone Number</label>
                      <input 
                        type="tel"
                        name="phone"
                        value={profileData.phone}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                        className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface focus:ring-2 focus:ring-primary focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                        placeholder="+1 (555) 000-0000"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-8 border-t border-outline-variant">
                  <h3 className="font-headline-sm text-[18px] text-primary font-bold mb-6 flex items-center gap-2">
                    <span className="material-symbols-outlined text-secondary">work</span>
                    Professional Details
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="font-label-sm text-[13px] text-on-surface-variant ml-1 font-medium">Profession</label>
                      <input 
                        type="text"
                        name="profession"
                        value={profileData.profession}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                        className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface focus:ring-2 focus:ring-primary focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                        placeholder="Product Manager, Software Engineer..."
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="font-label-sm text-[13px] text-on-surface-variant ml-1 font-medium">Education / Degree</label>
                      <input 
                        type="text"
                        name="education"
                        value={profileData.education}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                        className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface focus:ring-2 focus:ring-primary focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                        placeholder="B.Sc. Computer Science"
                      />
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <label className="font-label-sm text-[13px] text-on-surface-variant ml-1 font-medium">Bio / Summary</label>
                      <textarea 
                        name="bio"
                        value={profileData.bio}
                        onChange={handleInputChange}
                        disabled={!isEditing}
                        rows={4}
                        className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low text-on-surface focus:ring-2 focus:ring-primary focus:border-primary transition-all disabled:opacity-60 disabled:cursor-not-allowed resize-none"
                        placeholder="A brief summary about yourself and your career goals..."
                      />
                    </div>
                  </div>
                </div>

                {isEditing && (
                  <div className="pt-8 flex flex-col md:flex-row justify-end gap-3 md:gap-4 border-t border-outline-variant">
                    <button 
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="w-full md:w-auto px-6 py-2.5 rounded-xl font-label-md bg-surface-container text-on-surface hover:bg-surface-container-high transition-colors"
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit"
                      className="w-full md:w-auto px-6 py-2.5 rounded-xl font-label-md bg-primary text-on-primary hover:opacity-90 shadow-sm transition-opacity"
                    >
                      Save Changes
                    </button>
                  </div>
                )}
              </form>
            )}
          </section>
        </main>
      </div>
    </div>
  )
}
