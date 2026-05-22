/** @type {import('next').NextConfig} */
const nextConfig = {
  // Fix HTTP 431 "Request Header Fields Too Large" caused by Clerk's large auth tokens
  experimental: {
    serverMinification: false,
  },
  // Increase header size limit to handle Clerk's large JWT/session cookies
  // Default is 8KB which is too small when Clerk adds session tokens
  httpAgentOptions: {
    keepAlive: true,
  },
}

// Pass --max-http-header-size flag via NODE_OPTIONS if not set
if (!process.env.NODE_OPTIONS || !process.env.NODE_OPTIONS.includes('max-http-header-size')) {
  process.env.NODE_OPTIONS = (process.env.NODE_OPTIONS || '') + ' --max-http-header-size=32768'
}

module.exports = nextConfig
