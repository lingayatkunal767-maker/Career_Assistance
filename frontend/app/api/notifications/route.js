import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

function getSupabase() {
  return createClient(supabaseUrl, supabaseKey)
}

// GET /api/notifications?clerk_id=xxx
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const clerkId = searchParams.get('clerk_id')
    if (!clerkId) return Response.json({ detail: 'clerk_id required' }, { status: 400 })

    const supabase = getSupabase()

    // Pull the user's real activity and build contextual notifications
    const [{ data: interviews }, { data: resumes }] = await Promise.all([
      supabase.from('interview_sessions').select('*').eq('clerk_id', clerkId).order('created_at', { ascending: false }).limit(10),
      supabase.from('resumes').select('*').eq('clerk_id', clerkId).order('created_at', { ascending: false }).limit(5),
    ])

    const notifications = []

    // Interview-based notifications
    if (interviews && interviews.length > 0) {
      const latest = interviews[0]
      if (latest.status === 'completed' && latest.score != null) {
        notifications.push({
          id: `iv-${latest.id}`,
          type: 'score',
          icon: 'military_tech',
          iconBg: 'bg-surface-container-high border border-outline-variant',
          iconColor: 'text-on-surface-variant',
          title: 'Interview score recorded',
          body: `Your ${latest.target_role || 'interview'} session scored ${Math.round(latest.score)}%.`,
          time: latest.created_at,
          read: false,
          link: '/activity',
        })
      } else if (latest.status === 'started') {
        notifications.push({
          id: `iv-incomplete-${latest.id}`,
          type: 'reminder',
          icon: 'schedule',
          iconBg: 'bg-surface-container-high border border-outline-variant',
          iconColor: 'text-on-surface-variant',
          title: 'Incomplete interview session',
          body: `You have an unfinished ${latest.target_role || 'interview'} session. Complete it to get your score.`,
          time: latest.created_at,
          read: false,
          link: '/interview-coach',
        })
      }
    }

    // Resume-based notifications
    if (resumes && resumes.length > 0) {
      const latest = resumes[0]
      notifications.push({
        id: `rs-${latest.id}`,
        type: 'resume',
        icon: 'description',
        iconBg: 'bg-primary/10',
        iconColor: 'text-primary',
        title: 'Resume scan complete',
        body: `ATS score: ${latest.ats_score != null ? Math.round(latest.ats_score) + '%' : 'Available'}. View your full analysis.`,
        time: latest.created_at,
        read: false,
        link: '/activity',
      })
    }

    // Tip notification if no interviews yet
    if (!interviews || interviews.length === 0) {
      notifications.push({
        id: 'tip-start',
        type: 'tip',
        icon: 'lightbulb',
        iconBg: 'bg-surface-container-high border border-outline-variant',
        iconColor: 'text-on-surface-variant',
        title: 'Start your first practice interview',
        body: 'AI-powered mock interviews help you get 3x more callbacks. Start with just 5 questions.',
        time: new Date().toISOString(),
        read: false,
        link: '/interview-coach',
      })
    }

    // Weekly tip
    notifications.push({
      id: 'tip-weekly',
      type: 'tip',
      icon: 'lightbulb',
      iconBg: 'bg-surface-container-high border border-outline-variant',
      iconColor: 'text-on-surface-variant',
      title: 'Pro Tip: Use the STAR method',
      body: 'Situation, Task, Action, Result. Structure your answers for maximum impact in behavioral questions.',
      time: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      read: true,
      link: '/interview-coach',
    })

    return Response.json({ notifications: notifications.slice(0, 8) })
  } catch (err) {
    return Response.json({ detail: err.message }, { status: 500 })
  }
}
