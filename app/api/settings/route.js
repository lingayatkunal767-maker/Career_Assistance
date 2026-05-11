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
    const { data, error } = await supabase
      .from('user_settings')
      .select('email_alerts, weekly_digest')
      .eq('clerk_id', clerkId)
      .maybeSingle()

    if (error) {
      return new Response(JSON.stringify({ detail: error.message }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      })
    }

    return new Response(
      JSON.stringify({
        email_alerts: data?.email_alerts ?? true,
        weekly_digest: data?.weekly_digest ?? false,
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

export async function POST(request) {
  try {
    const body = await request.json()
    const clerkId = body?.clerk_id

    if (!clerkId) {
      return new Response(JSON.stringify({ detail: 'clerk_id is required' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      })
    }

    const payload = {
      clerk_id: clerkId,
      email_alerts: !!body.email_alerts,
      weekly_digest: !!body.weekly_digest,
      updated_at: new Date().toISOString(),
    }

    const supabase = getSupabaseClient()
    const { error } = await supabase
      .from('user_settings')
      .upsert(payload, { onConflict: 'clerk_id' })

    if (error) {
      return new Response(JSON.stringify({ detail: error.message }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ status: 'ok' }), {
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
