# Deployment Guide

## 🚀 Deployment Options

This Next.js application can be deployed to various platforms. Here are the most popular options:

---

## 1. Vercel (Recommended)

Vercel is the company behind Next.js and offers the best integration.

### Steps:

1. **Push to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git remote add origin <your-repo-url>
   git push -u origin main
   ```

2. **Deploy to Vercel**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repository
   - Click "Deploy"

3. **Done!**
   - Your app will be live at `https://your-app.vercel.app`
   - Automatic deployments on every push

### Configuration
No configuration needed! Vercel auto-detects Next.js.

---

## 2. Netlify

### Steps:

1. **Build Settings**
   - Build command: `npm run build`
   - Publish directory: `.next`

2. **Deploy**
   - Go to [netlify.com](https://netlify.com)
   - Click "New site from Git"
   - Connect your repository
   - Configure build settings
   - Deploy

3. **Add netlify.toml** (optional)
   ```toml
   [build]
     command = "npm run build"
     publish = ".next"

   [[redirects]]
     from = "/*"
     to = "/index.html"
     status = 200
   ```

---

## 3. GitHub Pages

⚠️ **Note**: GitHub Pages requires static export.

### Steps:

1. **Update next.config.js**
   ```javascript
   /** @type {import('next').NextConfig} */
   const nextConfig = {
     output: 'export',
     images: {
       unoptimized: true,
     },
   }

   module.exports = nextConfig
   ```

2. **Add deployment script to package.json**
   ```json
   {
     "scripts": {
       "deploy": "next build && next export && touch out/.nojekyll && gh-pages -d out -t true"
     }
   }
   ```

3. **Install gh-pages**
   ```bash
   npm install --save-dev gh-pages
   ```

4. **Deploy**
   ```bash
   npm run deploy
   ```

---

## 4. AWS Amplify

### Steps:

1. **Install Amplify CLI**
   ```bash
   npm install -g @aws-amplify/cli
   ```

2. **Initialize Amplify**
   ```bash
   amplify init
   ```

3. **Add hosting**
   ```bash
   amplify add hosting
   ```

4. **Deploy**
   ```bash
   amplify publish
   ```

---

## 5. Docker

### Create Dockerfile

```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT 3000

CMD ["node", "server.js"]
```

### Create .dockerignore

```
node_modules
.next
.git
*.md
```

### Build and Run

```bash
# Build
docker build -t careerpath .

# Run
docker run -p 3000:3000 careerpath
```

---

## 6. Self-Hosted (VPS)

### Prerequisites
- Ubuntu/Debian server
- Node.js 18+ installed
- Nginx installed

### Steps:

1. **Clone repository**
   ```bash
   git clone <your-repo-url>
   cd Career_Assistance
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Build**
   ```bash
   npm run build
   ```

4. **Install PM2**
   ```bash
   npm install -g pm2
   ```

5. **Start with PM2**
   ```bash
   pm2 start npm --name "careerpath" -- start
   pm2 save
   pm2 startup
   ```

6. **Configure Nginx**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

7. **Enable site**
   ```bash
   sudo ln -s /etc/nginx/sites-available/careerpath /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

8. **SSL with Let's Encrypt**
   ```bash
   sudo apt install certbot python3-certbot-nginx
   sudo certbot --nginx -d your-domain.com
   ```

---

## 7. Railway

### Steps:

1. **Go to [railway.app](https://railway.app)**
2. Click "New Project"
3. Select "Deploy from GitHub repo"
4. Choose your repository
5. Railway auto-detects Next.js
6. Click "Deploy"

### Configuration
No configuration needed!

---

## 8. Render

### Steps:

1. **Go to [render.com](https://render.com)**
2. Click "New +"
3. Select "Web Service"
4. Connect your repository
5. Configure:
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
6. Click "Create Web Service"

---

## Environment Variables

This app doesn't require environment variables, but if you add backend integration:

### Example .env
```env
# API Configuration
NEXT_PUBLIC_API_URL=https://api.example.com

# Authentication
NEXT_PUBLIC_AUTH_DOMAIN=auth.example.com
AUTH_SECRET=your-secret-key

# Database
DATABASE_URL=postgresql://user:pass@host:5432/db
```

### Setting in Vercel
```bash
vercel env add NEXT_PUBLIC_API_URL
```

### Setting in Netlify
- Go to Site settings → Environment variables
- Add key-value pairs

---

## Performance Optimization

### 1. Enable Compression
Already enabled in Next.js by default.

### 2. Image Optimization
```javascript
// next.config.js
module.exports = {
  images: {
    domains: ['your-cdn.com'],
    formats: ['image/avif', 'image/webp'],
  },
}
```

### 3. Caching Headers
```javascript
// next.config.js
module.exports = {
  async headers() {
    return [
      {
        source: '/:all*(svg|jpg|png)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ]
  },
}
```

---

## Monitoring

### Vercel Analytics
```bash
npm install @vercel/analytics
```

```javascript
// app/layout.js
import { Analytics } from '@vercel/analytics/react'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  )
}
```

### Google Analytics
```javascript
// app/layout.js
<Script
  src="https://www.googletagmanager.com/gtag/js?id=GA_MEASUREMENT_ID"
  strategy="afterInteractive"
/>
```

---

## Custom Domain

### Vercel
1. Go to Project Settings → Domains
2. Add your domain
3. Update DNS records as shown

### Netlify
1. Go to Domain settings
2. Add custom domain
3. Update DNS records

---

## CI/CD Pipeline

### GitHub Actions

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          
      - name: Install dependencies
        run: npm ci
        
      - name: Build
        run: npm run build
        
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
```

---

## Troubleshooting

### Build Fails
```bash
# Clear cache
rm -rf .next node_modules
npm install
npm run build
```

### Port Already in Use
```bash
# Kill process on port 3000
npx kill-port 3000
```

### Memory Issues
```bash
# Increase Node memory
NODE_OPTIONS=--max_old_space_size=4096 npm run build
```

---

## Checklist Before Deployment

- [ ] Run `npm run build` locally
- [ ] Test production build with `npm start`
- [ ] Check all pages load correctly
- [ ] Test authentication flow
- [ ] Verify theme toggle works
- [ ] Test on mobile devices
- [ ] Check browser console for errors
- [ ] Verify all links work
- [ ] Test form validation
- [ ] Check responsive design

---

## Post-Deployment

### 1. Test Live Site
- Visit all pages
- Test authentication
- Check mobile responsiveness
- Verify theme toggle

### 2. Monitor Performance
- Use Lighthouse
- Check Core Web Vitals
- Monitor error logs

### 3. Set Up Analytics
- Google Analytics
- Vercel Analytics
- Error tracking (Sentry)

---

## Support

For deployment issues:
- Vercel: [vercel.com/support](https://vercel.com/support)
- Netlify: [netlify.com/support](https://netlify.com/support)
- Next.js: [nextjs.org/docs](https://nextjs.org/docs)

---

**Recommended**: Deploy to Vercel for the best Next.js experience!
