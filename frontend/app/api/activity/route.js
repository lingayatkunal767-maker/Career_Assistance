import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

function getSupabaseClient() {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Supabase env vars are missing')
  }
  return createClient(supabaseUrl, supabaseKey)
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url)
    const clerkId = searchParams.get('clerk_id')

    if (!clerkId) {
      return new Response(JSON.stringify({ detail: 'clerk_id is required' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      })
    }

    const supabase = getSupabaseClient()

    const [interviews, resumes] = await Promise.all([
      supabase
        .from('interview_sessions')
        .select('*')
        .eq('clerk_id', clerkId)
        .order('created_at', { ascending: false }),
      supabase
        .from('resumes')
        .select('*')
        .eq('clerk_id', clerkId)
        .order('created_at', { ascending: false }),
    ])

    if (interviews.error) {
      return new Response(JSON.stringify({ detail: interviews.error.message }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      })
    }

    if (resumes.error) {
      return new Response(JSON.stringify({ detail: resumes.error.message }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      })
    }

    return new Response(
      JSON.stringify({
        interviews: interviews.data || [],
        resumes: resumes.data || [],
      }),
      { status: 200, headers: { 'content-type': 'application/json' } }
    )
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown error'
    return new Response(JSON.stringify({ detail }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    })
  }
}

export async function DELETE(request) {
  try {
    const { searchParams } = new URL(request.url)
    const clerkId = searchParams.get('clerk_id')
    const id = searchParams.get('id')
    const type = searchParams.get('type') // 'interview' or 'resume'

    if (!clerkId || !id || !type) {
      return new Response(JSON.stringify({ detail: 'clerk_id, id, and type are required' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      })
    }

    const supabase = getSupabaseClient()

    const table = type === 'interview' ? 'interview_sessions' : 'resumes'
    const { error } = await supabase
      .from(table)
      .delete()
      .eq('id', id)
      .eq('clerk_id', clerkId)

    if (error) {
      return new Response(JSON.stringify({ detail: error.message }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    })
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown error'
    return new Response(JSON.stringify({ detail }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    })
  }
}

