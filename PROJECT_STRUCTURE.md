# Project Structure

## 📁 Root Directory

```
Career_Assistance/
├── app/                      # Next.js App Router pages
│   ├── create-account/       # Account creation page
│   │   └── page.js
│   ├── dashboard/            # User dashboard (protected)
│   │   └── page.js
│   ├── signin/               # Sign-in page
│   │   └── page.js
│   ├── globals.css           # Global styles and CSS variables
│   ├── layout.js             # Root layout component
│   └── page.js               # Landing page (home)
│
├── components/               # Reusable React components
│   ├── DotField.js          # Animated dot field background
│   └── ThemeToggle.js       # Dark/Light theme switcher
│
├── .next/                    # Next.js build output (auto-generated)
├── node_modules/             # Dependencies (auto-generated)
│
├── .env.example              # Environment variables template
├── .gitattributes            # Git attributes configuration
├── .gitignore                # Git ignore rules
├── CHANGELOG.md              # Project changes and improvements
├── jsconfig.json             # JavaScript configuration
├── next.config.js            # Next.js configuration
├── package.json              # Project dependencies and scripts
├── package-lock.json         # Locked dependency versions
├── postcss.config.js         # PostCSS configuration
├── QUICKSTART.md             # Quick start guide
├── README.md                 # Main project documentation
├── tailwind.config.js        # Tailwind CSS configuration
├── TESTING.md                # Testing guide
└── PROJECT_STRUCTURE.md      # This file
```

---

## 📄 File Descriptions

### Application Pages

#### `app/page.js` - Landing Page
- **Purpose**: First page users see
- **Features**: 
  - Animated dot field background
  - Hero section with title and subtitle
  - "Get Started" CTA button
  - Theme toggle
  - Brand logo
- **Route**: `/`

#### `app/signin/page.js` - Sign In Page
- **Purpose**: User authentication
- **Features**:
  - Email/password sign-in form
  - Google sign-in (demo)
  - Form validation
  - Error handling
  - Link to create account
- **Route**: `/signin`
- **Protected**: No (public)

#### `app/create-account/page.js` - Create Account Page
- **Purpose**: New user registration
- **Features**:
  - Registration form (name, email, password)
  - Password strength indicator
  - Form validation
  - Duplicate email detection
  - Auto-login after registration
- **Route**: `/create-account`
- **Protected**: No (public)

#### `app/dashboard/page.js` - Dashboard Page
- **Purpose**: User's main interface after login
- **Features**:
  - Welcome message with user name
  - User profile card
  - Activity table (mock data)
  - Preferences toggles
  - Responsive navigation
  - Logout functionality
- **Route**: `/dashboard`
- **Protected**: Yes (requires authentication)

#### `app/layout.js` - Root Layout
- **Purpose**: Wraps all pages
- **Features**:
  - Sets up Inter font
  - Defines metadata
  - Loads Material Symbols icons
  - Provides HTML structure

#### `app/globals.css` - Global Styles
- **Purpose**: Application-wide styling
- **Features**:
  - CSS variables for theming
  - Dark/Light mode styles
  - Component-specific styles
  - Responsive design rules
  - Animation keyframes

---

### Components

#### `components/DotField.js`
- **Purpose**: Interactive animated background
- **Features**:
  - Canvas-based dot grid
  - Mouse interaction (bulge effect)
  - Smooth animations
  - Configurable properties
  - Performance optimized
- **Used in**: Landing page, Sign-in page, Create account page

#### `components/ThemeToggle.js`
- **Purpose**: Theme switcher button
- **Features**:
  - Toggle between dark/light modes
  - Persists preference to localStorage
  - Smooth icon transition
  - Accessible (ARIA labels)
- **Used in**: All pages

---

### Configuration Files

#### `next.config.js`
- Next.js framework configuration
- Currently using default settings

#### `tailwind.config.js`
- Tailwind CSS configuration
- Custom colors for Material Design 3
- Custom spacing tokens
- Custom font sizes
- Typography scale

#### `postcss.config.js`
- PostCSS configuration
- Enables Tailwind CSS
- Enables Autoprefixer

#### `jsconfig.json`
- JavaScript/TypeScript configuration
- Path aliases (`@/*` → `./`)
- Compiler options

#### `package.json`
- Project metadata
- Dependencies list
- NPM scripts:
  - `npm run dev` - Development server
  - `npm run build` - Production build
  - `npm start` - Production server

---

## 🔐 Authentication Flow

```
┌─────────────────┐
│  Landing Page   │
│      (/)        │
└────────┬────────┘
         │ Click "Get Started"
         ↓
┌─────────────────┐
│   Sign In Page  │
│    (/signin)    │
└────┬───────┬────┘
     │       │
     │       └─────────────┐
     │                     │
     │ Existing User       │ New User
     │                     │
     ↓                     ↓
┌─────────────────┐  ┌──────────────────┐
│  Authenticate   │  │ Create Account   │
│  with Email/    │  │ (/create-account)│
│  Password       │  └────────┬─────────┘
└────────┬────────┘           │
         │                    │ Register
         │                    │
         └────────┬───────────┘
                  │
                  ↓
         ┌────────────────┐
         │   Dashboard    │
         │  (/dashboard)  │
         └────────┬───────┘
                  │
                  │ Logout
                  ↓
         ┌────────────────┐
         │  Landing Page  │
         │      (/)       │
         └────────────────┘
```

---

## 💾 Local Storage Structure

### Keys Used

| Key | Type | Description |
|-----|------|-------------|
| `ca-users` | Array | All registered users |
| `ca-session` | Object | Current user session |
| `ca-prefs` | Object | User preferences |
| `ca-theme` | String | Theme preference |

### Data Schemas

#### `ca-users`
```javascript
[
  {
    name: "John Doe",
    email: "john@example.com",
    password: "Password123"  // Plain text (demo only!)
  }
]
```

#### `ca-session`
```javascript
{
  name: "John Doe",
  email: "john@example.com"
}
```

#### `ca-prefs`
```javascript
{
  emailAlerts: true,
  weeklyDigest: false
}
```

#### `ca-theme`
```javascript
"dark"  // or "light"
```

---

## 🎨 Styling Architecture

### CSS Variables (Theme System)

#### Dark Theme (Default)
- Background: `#0A0A0A`
- Text: `#FFFFFF`
- Accent: `#FFFFFF`
- Cards: `rgba(255, 255, 255, 0.03)`

#### Light Theme
- Background: `#FFFFFF`
- Text: `#000000`
- Accent: `#000000`
- Cards: `rgba(0, 0, 0, 0.02)`

### Tailwind Integration
- Material Design 3 color tokens
- Custom spacing scale
- Typography system
- Responsive breakpoints

---

## 📱 Responsive Breakpoints

| Breakpoint | Width | Layout Changes |
|------------|-------|----------------|
| Mobile | < 768px | Bottom nav, stacked layout |
| Tablet | 768px - 1024px | Adjusted spacing |
| Desktop | > 1024px | Sidebar nav, full layout |

---

## 🚀 Build Output

### Production Build
- **Landing**: 2.81 KB
- **Sign In**: 3.74 KB
- **Create Account**: 3.87 KB
- **Dashboard**: 4.48 KB
- **Shared JS**: 102 KB

### Optimization
- Static page generation
- Code splitting
- Tree shaking
- Minification
- Image optimization (Sharp)

---

## 🔧 Development Workflow

1. **Start Dev Server**: `npm run dev`
2. **Make Changes**: Edit files in `app/` or `components/`
3. **Hot Reload**: Changes appear instantly
4. **Test**: Use browser dev tools
5. **Build**: `npm run build`
6. **Deploy**: `npm start`

---

## 📦 Dependencies

### Production
- **next**: ^15.3.2 - React framework
- **react**: ^19.0.0 - UI library
- **react-dom**: ^19.0.0 - React DOM renderer
- **motion**: ^12.38.0 - Animation library
- **@tailwindcss/postcss**: ^4.0.0 - Tailwind PostCSS

### Development
- **tailwindcss**: ^3.4.19 - Utility CSS framework
- **autoprefixer**: ^10.5.0 - CSS vendor prefixes
- **postcss**: ^8.5.14 - CSS processor
- **@tailwindcss/forms**: ^0.5.11 - Form styles
- **@tailwindcss/container-queries**: ^0.1.1 - Container queries

---

## 🎯 Key Features by File

| Feature | Primary File | Supporting Files |
|---------|-------------|------------------|
| Landing Page | `app/page.js` | `components/DotField.js` |
| Authentication | `app/signin/page.js` | `app/create-account/page.js` |
| Dashboard | `app/dashboard/page.js` | - |
| Theme System | `components/ThemeToggle.js` | `app/globals.css` |
| Animations | `components/DotField.js` | `app/globals.css` |
| Styling | `app/globals.css` | `tailwind.config.js` |

---

## 📚 Documentation Files

- **README.md**: Main project overview
- **QUICKSTART.md**: Get started in 3 steps
- **TESTING.md**: Comprehensive testing guide
- **CHANGELOG.md**: All changes and improvements
- **PROJECT_STRUCTURE.md**: This file
- **.env.example**: Environment variables template

---

## 🔒 Security Notes

⚠️ **Important**: This is a demo application using localStorage for authentication.

**Current Implementation**:
- Passwords stored in plain text
- No encryption
- Client-side only
- No server validation

**For Production**:
- Use proper backend API
- Hash passwords (bcrypt)
- Implement JWT tokens
- Add HTTPS
- Use secure cookies
- Add rate limiting
- Implement CSRF protection

---

## 🎓 Learning Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [React Documentation](https://react.dev)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Material Design 3](https://m3.material.io)

---

This structure provides a clean, maintainable, and scalable foundation for the CareerPath application.
