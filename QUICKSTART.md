# Quick Start Guide

## 🚀 Get Started in 3 Steps

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```

### 3. Open in Browser
Navigate to [http://localhost:3000](http://localhost:3000)

---

## 🎯 First Time User Flow

### Step 1: Landing Page
- You'll see the CareerPath landing page
- Click the **"Get Started"** button

### Step 2: Create Your Account
- Click **"Create account"** link at the bottom
- Fill in your details:
  - **Name**: Your full name
  - **Email**: Any email (e.g., user@example.com)
  - **Password**: At least 8 characters (e.g., Test@1234)
  - **Confirm Password**: Same as above
- Click **"Create Account"**

### Step 3: Access Dashboard
- You'll be automatically redirected to your dashboard
- Explore the features:
  - View your profile
  - Check activity table
  - Toggle preferences
  - Try the theme switcher (top-right)

### Step 4: Sign Out & Sign In
- Click **"Logout"** in the sidebar
- You'll return to the landing page
- Click **"Get Started"** again
- Sign in with your credentials

---

## 🎨 Features to Try

### Theme Toggle
- Click the sun/moon icon in the top-right corner
- Switch between dark and light modes
- Your preference is saved automatically

### Google Sign In (Demo)
- On the sign-in page, click **"Continue with Google"**
- This is a demo feature that creates a test user instantly

### Password Strength
- When creating an account, watch the password strength indicator
- It changes color based on your password complexity:
  - 🔴 Weak
  - 🟠 Fair  
  - 🟡 Good
  - 🟢 Strong

### Preferences
- On the dashboard, toggle **Email Alerts** and **Weekly Digest**
- Refresh the page - your settings persist!

---

## 📱 Responsive Design

### Desktop View
- Full sidebar navigation on the left
- Spacious dashboard layout
- All features visible

### Mobile View
- Bottom navigation bar
- Optimized touch targets
- Scrollable content

**Try it**: Press `F12` → Click device toolbar icon → Select different devices

---

## 🔍 Inspect Your Data

Open browser console (`F12`) and run:

```javascript
// View all registered users
console.log(JSON.parse(localStorage.getItem('ca-users')))

// View current session
console.log(JSON.parse(localStorage.getItem('ca-session')))

// View your preferences
console.log(JSON.parse(localStorage.getItem('ca-prefs')))

// View theme setting
console.log(localStorage.getItem('ca-theme'))
```

---

## 🧹 Reset Everything

To start fresh:

```javascript
// In browser console
localStorage.clear()
// Then refresh the page
```

---

## 🏗️ Build for Production

```bash
# Create optimized production build
npm run build

# Run production server
npm start
```

The production build will be available at [http://localhost:3000](http://localhost:3000)

---

## ⚡ Pro Tips

1. **Multiple Accounts**: Create multiple accounts with different emails to test the authentication system

2. **Session Persistence**: Close and reopen your browser - you'll stay logged in!

3. **Form Validation**: Try submitting forms with invalid data to see the validation in action

4. **Responsive Testing**: Resize your browser window to see the responsive design adapt

5. **Theme Consistency**: The theme persists across all pages and browser sessions

---

## 🐛 Troubleshooting

### Can't sign in?
- Make sure you created an account first
- Check that email and password match exactly
- Try clearing localStorage and creating a new account

### Page won't load?
- Make sure dev server is running (`npm run dev`)
- Check terminal for any error messages
- Try restarting the dev server

### Styles look broken?
- Clear browser cache (`Ctrl+Shift+Delete`)
- Hard refresh the page (`Ctrl+Shift+R`)
- Restart the dev server

### Build fails?
```bash
# Delete build artifacts
rm -rf .next node_modules

# Reinstall dependencies
npm install

# Try building again
npm run build
```

---

## 📚 Learn More

- **README.md** - Full project documentation
- **TESTING.md** - Comprehensive testing guide
- **CHANGELOG.md** - All changes and improvements

---

## 🎉 You're All Set!

Enjoy exploring the CareerPath application. The entire authentication system works with local storage, so no backend setup is required!
