import { auth, currentUser } from '@clerk/nextjs/server'
import { createClient } from '@supabase/supabase-js'

export async function POST(req) {
  const { userId } = await auth()
  
  if (!userId) {
    return new Response('Unauthorized', { status: 401 })
  }

  const user = await currentUser()
  
  console.log("=== SUPABASE SYNC STARTED ===")
  console.log("Supabase URL:", process.env.NEXT_PUBLIC_SUPABASE_URL)
  console.log("Supabase Key starts with:", process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.substring(0, 5))

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    console.error("Supabase environment variables are missing!")
    return new Response(JSON.stringify({ error: "Missing Supabase env vars" }), { status: 500 })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )

  // 1. Connection Test: Try to fetch a single row to see if the table exists and RLS allows it
  const { data: testData, error: testError } = await supabase.from('users').select('id').limit(1)
  
  if (testError) {
    console.error("Supabase Connection/Table Error:", testError)
    console.error("Did you run 'npx supabase db push' to create the table and columns?")
    return new Response(JSON.stringify({ 
      error: "Database table error", 
      details: testError.message,
      hint: "Make sure you ran 'npx supabase db push' and that the users table has the clerk_id column."
    }), { status: 500 })
  }

  console.log("Supabase connected successfully. Upserting user:", userId)

  // 2. Sync user data to Supabase
  const { data, error } = await supabase
    .from('users')
    .upsert(
      { 
        clerk_id: userId,
        email: user.emailAddresses[0]?.emailAddress || '',
        name: user.fullName || 'User'
      },
      { onConflict: 'clerk_id' }
    )

  if (error) {
    console.error('Error upserting user into Supabase:', error)
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }

  console.log("=== SUPABASE SYNC SUCCESSFUL ===")
  return new Response(JSON.stringify({ success: true, message: "User saved to database" }), { status: 200 })
}
