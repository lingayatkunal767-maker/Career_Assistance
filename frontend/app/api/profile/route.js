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
      .from('users')
      .select('*')
      .eq('clerk_id', clerkId)
      .maybeSingle()

    if (error) {
      return new Response(JSON.stringify({ detail: error.message }), {
        status: 500,
        headers: { 'content-type': 'application/json' },
      })
    }

    return new Response(
      JSON.stringify(data || {}),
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

export async function PUT(request) {
  try {
    const body = await request.json()
    const { clerk_id, email, name, avatar_url, profession, education, bio, phone } = body
    
    if (!clerk_id) {
      return new Response(JSON.stringify({ detail: 'clerk_id is required' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      })
    }

    // Calculate profile completeness 
    let completeness = 0;
    const completenessFields = [email, name, avatar_url, profession, education, bio, phone];
    const filledFields = completenessFields.filter(field => field && field.toString().trim() !== '').length;
    completeness = Math.round((filledFields / completenessFields.length) * 100);

    const updateData = {
      email,
      name,
      avatar_url,
      profession,
      education,
      bio,
      phone,
      profile_completeness: completeness
    }

    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from('users')
      .update(updateData)
      .eq('clerk_id', clerk_id)
      .select()
      .maybeSingle()

    if (error) {
      // If it doesn't exist, maybe we should insert (upsert pattern)
      const { data: insertData, error: insertError } = await supabase
        .from('users')
        .insert([{ clerk_id, ...updateData }])
        .select()
        .maybeSingle()
        
      if (insertError) {
        return new Response(JSON.stringify({ detail: insertError.message }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        })
      }
      return new Response(JSON.stringify(insertData), { status: 200, headers: { 'content-type': 'application/json' } })
    }

    return new Response(
      JSON.stringify(data),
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
