const backendBaseUrl = (process.env.BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8000').replace(/\/$/, '')

export const runtime = 'nodejs'

export async function POST(request) {
  try {
    const formData = await request.formData()

    const response = await fetch(`${backendBaseUrl}/resume/analyze`, {
      method: 'POST',
      body: formData,
    })

    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      const data = await response.json()
      return new Response(JSON.stringify(data), {
        status: response.status,
        headers: { 'content-type': 'application/json' },
      })
    }

    const text = await response.text()
    return new Response(text, {
      status: response.status,
      headers: { 'content-type': contentType || 'text/plain' },
    })
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Unknown error'
    return new Response(
      JSON.stringify({ detail: 'Backend unavailable', error: detail }),
      {
        status: 502,
        headers: { 'content-type': 'application/json' },
      }
    )
  }
}
