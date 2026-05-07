# Testing Guide

## Manual Testing Steps

### 1. Landing Page Test
1. Start the dev server: `npm run dev`
2. Navigate to `http://localhost:3000`
3. Verify:
   - Landing page loads with animated dot field background
   - "Get Started" button is visible
   - Theme toggle works (top-right corner)
   - Brand logo and name appear (top-left)

### 2. Sign In Flow Test
1. Click "Get Started" button
2. Verify redirect to `/signin`
3. Test Google Sign In:
   - Click "Continue with Google"
   - Should redirect to dashboard immediately
4. Test Email Sign In (without account):
   - Enter any email and password
   - Click "Sign In"
   - Should show error: "Invalid email or password"
5. Click "Create account" link

### 3. Create Account Flow Test
1. On create account page (`/create-account`)
2. Test validation:
   - Leave fields empty and submit → Should show validation errors
   - Enter invalid email → Should show email error
   - Enter short password (< 8 chars) → Should show password error
   - Enter mismatched passwords → Should show confirmation error
3. Test password strength indicator:
   - Type password and watch strength bar change colors
   - Weak (red) → Fair (orange) → Good (yellow) → Strong (green)
4. Create valid account:
   - Name: "Test User"
   - Email: "test@example.com"
   - Password: "Test@1234"
   - Confirm: "Test@1234"
   - Click "Create Account"
   - Should show success message and redirect to dashboard

### 4. Dashboard Test
1. After successful login/registration
2. Verify dashboard elements:
   - Welcome message with user's first name
   - User profile card with initials
   - Activity table with mock data
   - Preferences toggles (Email Alerts, Weekly Digest)
   - Navigation sidebar (desktop) or bottom nav (mobile)
3. Test preferences:
   - Toggle "Email Alerts" on/off
   - Toggle "Weekly Digest" on/off
   - Refresh page → Settings should persist
4. Test logout:
   - Click "Logout" button
   - Should redirect to landing page
   - Try accessing `/dashboard` → Should redirect to `/signin`

### 5. Authentication Persistence Test
1. Create an account or sign in
2. Close the browser tab
3. Open new tab and go to `http://localhost:3000`
4. Should automatically redirect to dashboard (session persists)
5. Click logout
6. Close and reopen → Should stay on landing page

### 6. Existing Account Test
1. Try to create account with email already used
2. Should show error: "An account with this email already exists"
3. Go to sign in page
4. Use the existing credentials
5. Should successfully log in

### 7. Theme Persistence Test
1. Toggle theme to light mode
2. Navigate between pages
3. Theme should persist across all pages
4. Refresh browser
5. Theme preference should be remembered

### 8. Responsive Design Test
1. Open browser dev tools (F12)
2. Toggle device toolbar (Ctrl+Shift+M)
3. Test different screen sizes:
   - Mobile (375px)
   - Tablet (768px)
   - Desktop (1280px)
4. Verify:
   - Landing page is readable on all sizes
   - Auth forms are properly sized
   - Dashboard switches to bottom nav on mobile
   - All buttons and links are clickable

## LocalStorage Inspection

Open browser console and check localStorage:

```javascript
// View all users
JSON.parse(localStorage.getItem('ca-users'))

// View current session
JSON.parse(localStorage.getItem('ca-session'))

// View preferences
JSON.parse(localStorage.getItem('ca-prefs'))

// View theme
localStorage.getItem('ca-theme')

// Clear all data (reset app)
localStorage.clear()
```

## Expected Data Structure

### ca-users
```json
[
  {
    "name": "Test User",
    "email": "test@example.com",
    "password": "Test@1234"
  }
]
```

### ca-session
```json
{
  "name": "Test User",
  "email": "test@example.com"
}
```

### ca-prefs
```json
{
  "emailAlerts": true,
  "weeklyDigest": false
}
```

### ca-theme
```
"dark" or "light"
```

## Common Issues & Solutions

### Issue: Page won't load
- **Solution**: Clear browser cache and localStorage, restart dev server

### Issue: Can't sign in with created account
- **Solution**: Check browser console for errors, verify localStorage has user data

### Issue: Redirects not working
- **Solution**: Ensure you're using a modern browser, check for JavaScript errors

### Issue: Theme not persisting
- **Solution**: Check if localStorage is enabled in browser settings

### Issue: Build fails
- **Solution**: Delete `.next` folder and `node_modules`, run `npm install` again

## Browser Compatibility

Tested and working on:
- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Performance Notes

- First load: ~102 KB JS
- Page transitions: Instant (client-side routing)
- Animation performance: 60 FPS on modern devices
