# FotoMat 2000 — Mobile App Product Requirements Document (PRD)

**Version**: 1.0
**Date**: September 17, 2026
**Author**: FotoMat Team
**Status**: Draft

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Product Overview](#2-product-overview)
3. [Technical Architecture](#3-technical-architecture)
4. [Environment Requirements](#4-environment-requirements)
5. [Implementation Plan](#5-implementation-plan)
6. [UI/UX Wireframe Specifications](#6-uiux-wireframe-specifications)
7. [Component Library](#7-component-library)
8. [Design System](#8-design-system)
9. [Animations & Transitions](#9-animations--transitions)
10. [Store Submission Requirements](#10-store-submission-requirements)
11. [Timeline & Milestones](#11-timeline--milestones)

---

## 1. Executive Summary

### 1.1 Product Vision

FotoMat 2000 is a retro-themed photobooth web application that captures 4-shot photo strips with customizable filters, themes, and drag-and-drop stickers. The goal is to convert this web app into native iOS and Android mobile applications using Capacitor 8, delivering a full native experience with camera access, photo saving, native sharing, local notifications, and biometric authentication.

### 1.2 Key Objectives

- Wrap existing vanilla HTML/CSS/JS codebase into native iOS and Android shells via Capacitor
- Replace web APIs with native equivalents for camera, sharing, notifications, and biometrics
- Maintain the distinctive Windows Vista / Aero Glass / MySpace-era aesthetic
- Publish to Apple App Store and Google Play Store
- Preserve all existing functionality: 20 filters, 31 themes, 33 stickers, drag-and-drop, 4-shot strips

### 1.3 Target Platforms

| Platform | Minimum Version |
|----------|----------------|
| iOS | 16.0+ |
| Android | 8.0+ (API 26+) |

### 1.4 Target Audience

Gen Z and Millennials who enjoy retro aesthetics, photobooth culture, and social photo sharing.

---

## 2. Product Overview

### 2.1 Current Web App Features

| Feature | Description |
|---------|-------------|
| Authentication | Custom sign-up/sign-in with username + password, PBKDF2 hashing, session tokens via Supabase |
| Camera Capture | Browser getUserMedia API, front-facing camera, 640x480, mirror effect |
| 20 CSS Filters | Normal, Glam, Grunge, VHS, B&W, Sepia, Cold, Warm, Fade, Punch, Dreamy, Invert, Chrome, Neon, Xmas, Halloween, Matrix, Vintage, Xray, Pop |
| 4-Shot Photo Strip | Sequential capture with configurable countdown (3s, 5s, 10s) |
| 31 Film/Theme Styles | 10 solid, 10 gradient, 8 emoji-background, 4 polka-dot themes |
| 33 Stickers | 20 emoji stickers + 13 custom PNG stickers, drag-and-drop onto strip |
| Download/Export | Full strip as JPG, single shot as JPG |
| Mechanical Keyboard Sound | Web Audio API synthesized click on button press |
| Legal Pages | Privacy Policy, Terms & Conditions |

### 2.2 New Native Features

| Feature | Plugin | Description |
|---------|--------|-------------|
| Native Camera | @capacitor/camera | Open device camera, capture photos, save to gallery |
| Native Share | @capacitor/share | Native share sheet (AirDrop, Messages, Instagram, etc.) |
| Local Notifications | @capacitor/local-notifications | Photo reminders, scheduled notifications |
| Biometric Auth | @capgo/capacitor-native-biometric | Face ID / Fingerprint login |
| Filesystem | @capacitor/filesystem | Save/load strips to persistent storage |
| Preferences | @capacitor/preferences | Replace localStorage with native storage |
| Haptics | @capacitor/haptics | Replace Web Audio click with haptic feedback |
| App Lifecycle | @capacitor/app | Handle app state changes, back button |

### 2.3 Current Tech Stack

| Layer | Technology |
|-------|-----------|
| Markup | Plain HTML5 |
| Styling | Plain CSS3 |
| Logic | Vanilla ES6+ JavaScript (single script.js) |
| Backend | Supabase (hosted BaaS) |
| Fonts | Google Fonts (Great Vibes) |

### 2.4 Target Tech Stack

| Layer | Technology |
|-------|-----------|
| Build | Vite |
| Mobile Framework | Capacitor 8 |
| Modules | ES Modules |
| Backend | Supabase (npm package) |
| iOS Native | Swift (via Capacitor) |
| Android Native | Kotlin/Java (via Capacitor) |

---

## 3. Technical Architecture

### 3.1 Project Structure (Target)

```
photobooth/
├── index.html                    # Vite entry point
├── vite.config.js                # Vite configuration
├── capacitor.config.ts           # Capacitor configuration
├── package.json                  # npm dependencies
├── src/
│   ├── main.js                   # App logic (ES modules)
│   ├── style.css                 # All styles
│   ├── stickers-data.js          # Base64 sticker data
│   ├── camera.js                 # Native camera integration
│   ├── share.js                  # Native share functionality
│   ├── notifications.js          # Local notifications
│   ├── biometric.js              # Biometric authentication
│   ├── storage.js                # Filesystem + Preferences
│   └── stickers/                 # Sticker image assets
│       ├── *.png
│       ├── thumbs/
│       └── resized/
├── public/                       # Static assets (copied as-is to dist/)
│   ├── stickers/
│   ├── privacy.html
│   └── terms.html
├── ios/                          # iOS native project (generated by Capacitor)
├── android/                      # Android native project (generated by Capacitor)
└── dist/                         # Build output (Vite)
```

### 3.2 Dependencies

#### Production Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| @capacitor/core | ^8.0.0 | Capacitor runtime |
| @capacitor/camera | ^8.0.0 | Native camera access |
| @capacitor/share | ^8.0.0 | Native share sheet |
| @capacitor/local-notifications | ^8.0.0 | Local notifications |
| @capacitor/filesystem | ^8.0.0 | File system access |
| @capacitor/app | ^8.0.0 | App lifecycle |
| @capacitor/haptics | ^8.0.0 | Haptic feedback |
| @capacitor/preferences | ^8.0.0 | Native key-value storage |
| @capgo/capacitor-native-biometric | ^8.0.0 | Face ID / Fingerprint |
| @supabase/supabase-js | ^2.x | Supabase client |

#### Development Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| vite | ^6.x | Build tool |
| @capacitor/cli | ^8.0.0 | Capacitor CLI |
| @capacitor/ios | ^8.0.0 | iOS platform |
| @capacitor/android | ^8.0.0 | Android platform |

### 3.3 Supabase Configuration

Current tables used:
- `fotomat_users` (id, username, password_hash)
- `fotomat_sessions` (token, user_id, expires_at)
- `fotomat_strips` (user_id, username, filter_name, photo_1-4)

No schema changes required. Supabase client switches from CDN to npm import.

### 3.4 Native Plugin Integration Map

| Web API | Native Replacement | Fallback |
|---------|-------------------|----------|
| navigator.mediaDevices.getUserMedia | Camera.getPhoto() | getUserMedia in browser |
| canvas.toDataURL + download link | Share.share() + Filesystem | download link |
| localStorage | Preferences.set/get | localStorage |
| Web Audio API click | Haptics.impact() | Web Audio |
| Manual login | NativeBiometric.verifyIdentity() | Username/password |

---

## 4. Environment Requirements

### 4.1 Development Machine

| Requirement | Status | Action |
|-------------|--------|--------|
| macOS | Installed | None |
| Node.js 22+ | v24.19.0 | None |
| npm | 11.17.0 | None |
| Xcode | NOT installed | Install from Mac App Store (~12GB) |
| Android Studio | NOT installed | Download from developer.android.com |
| Java | NOT installed | Comes bundled with Android Studio |
| Apple Developer Account | NOT registered | $99/yr at developer.apple.com |
| Google Play Developer Account | NOT registered | $25 one-time at play.google.com/console |

### 4.2 iOS Build Requirements

- macOS with Xcode 16.0+
- Xcode Command Line Tools: `xcode-select --install`
- Swift Package Manager (default for Capacitor 8)
- Apple Developer Program membership ($99/year)
- Physical device or iOS Simulator for testing

### 4.3 Android Build Requirements

- Android Studio 2024.2.1+
- Android SDK with API level 26+ (Android 8.0)
- Android SDK Build-Tools 34.0.0+
- Physical device or Android Emulator for testing
- Java JDK (bundled with Android Studio)

---

## 5. Implementation Plan

### Phase 1: Project Scaffolding (1-2 hours)

**Step 1: Initialize npm project**
```bash
cd /Users/saisrijan/Desktop/photobooth
npm init -y
```
Configure package.json with `"type": "module"` and build scripts.

**Step 2: Install all dependencies**
```bash
npm install -D vite
npm install @capacitor/core
npm install -D @capacitor/cli
npm install @capacitor/ios @capacitor/android
npm install @capacitor/camera @capacitor/share @capacitor/local-notifications
npm install @capacitor/filesystem @capacitor/app @capacitor/haptics @capacitor/preferences
npm install @capgo/capacitor-native-biometric
npm install @supabase/supabase-js
```

**Step 3: Create Vite configuration**

Create `vite.config.js` with root set to `.`, output to `dist/`, public directory set to `public/`.

**Step 4: Restructure project files**

Move files into Vite-compatible structure:
- `script.js` → `src/main.js`
- `style.css` → `src/style.css`
- `stickers-data.js` → `src/stickers-data.js`
- `stickers/` → `public/stickers/`
- `privacy.html` → `public/privacy.html`
- `terms.html` → `public/terms.html`

**Step 5: Update index.html**

- Change script tag to `<script type="module" src="/src/main.js">`
- Update CSS path to `<link rel="stylesheet" href="/src/style.css">`
- Add mobile meta tags (viewport-fit=cover, apple-mobile-web-app-capable, theme-color)
- Verify `</body>` tag exists at line 282

**Step 6: Initialize Capacitor**
```bash
npx cap init "FotoMat 2000" "com.fotomat.app" --web-dir dist
```

**Step 7: Build and test web version**
```bash
npm run build
npm run preview
```

### Phase 2: Code Conversion (2-3 hours)

**Step 8: Convert script.js to ES modules**

Add imports at top of `src/main.js`:
```js
import { createClient } from '@supabase/supabase-js';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Share } from '@capacitor/share';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { App } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Preferences } from '@capacitor/preferences';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import { Capacitor } from '@capacitor/core';
```

**Step 9: Replace Supabase CDN with npm import**

Replace CDN-based Supabase client with:
```js
const supabase = createClient('YOUR_URL', 'YOUR_ANON_KEY');
```

**Step 10: Replace camera implementation**

Add platform detection and native camera:
```js
async function startCamera() {
  if (Capacitor.isNativePlatform()) {
    const photo = await Camera.getPhoto({
      quality: 90,
      allowEditing: false,
      resultType: CameraResultType.DataUrl,
      source: CameraSource.Camera,
      width: 640,
      height: 480,
    });
    // Process photo...
  } else {
    // Existing getUserMedia code for browser testing
  }
}
```

**Step 11: Replace download with native share**

```js
async function exportStrip(base64Data) {
  if (Capacitor.isNativePlatform()) {
    const file = await Filesystem.writeFile({
      path: `fotomat_${Date.now()}.jpg`,
      data: base64Data.split(',')[1],
      directory: Directory.Cache,
    });
    await Share.share({
      title: 'My FotoMat 2000 Strip',
      files: [file.uri],
    });
  } else {
    // Existing download link code
  }
}
```

**Step 12: Replace click sound with haptics**

```js
async function playClick() {
  if (Capacitor.isNativePlatform()) {
    await Haptics.impact({ style: ImpactStyle.Light });
  } else {
    // Existing Web Audio code
  }
}
```

**Step 13: Create modular files**

Create separate modules:
- `src/camera.js` — Camera.getPhoto, Camera.chooseFromGallery
- `src/share.js` — Share.share, Filesystem.writeFile
- `src/notifications.js` — LocalNotifications.schedule
- `src/biometric.js` — NativeBiometric.verifyIdentity, getCredentials, setCredentials
- `src/storage.js` — Preferences.set/get/remove, Filesystem read/write

### Phase 3: Native Platform Setup (1-2 hours)

**Step 14: Add iOS platform**
```bash
npx cap add ios
npx cap sync
```

**Step 15: Configure iOS permissions**

Edit `ios/App/App/Info.plist`:
```xml
<key>NSCameraUsageDescription</key>
<string>FotoMat needs camera access to take photos for your photobooth strip.</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>FotoMat needs photo library access to save your photobooth strips.</string>
<key>NSPhotoLibraryAddUsageDescription</key>
<string>FotoMat needs access to save photobooth strips to your library.</string>
<key>NSFaceIDUsageDescription</key>
<string>FotoMat uses Face ID to securely unlock the app.</string>
```

**Step 16: Add Android platform**
```bash
npx cap add android
npx cap sync
```

**Step 17: Configure Android permissions**

Edit `android/app/src/main/AndroidManifest.xml`:
```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32"/>
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="29"/>
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />
<uses-permission android:name="android.permission.INTERNET" />
```

### Phase 4: Native Feature Integration (3-4 hours)

**Step 18: Implement camera flow with native + web fallback**

**Step 19: Implement native share flow with save-to-gallery**

**Step 20: Implement local notifications**

```js
// Schedule a reminder
await LocalNotifications.schedule({
  notifications: [{
    title: 'FotoMat 2000',
    body: 'Time to take some photos!',
    id: 1,
    schedule: { at: new Date(Date.now() + 86400000) },
    presentationOptions: ['badge', 'sound', 'banner'],
  }],
});
```

**Step 21: Implement biometric authentication**

```js
// Check availability and authenticate
const available = await NativeBiometric.isAvailable();
if (available.isAvailable) {
  await NativeBiometric.verifyIdentity({
    reason: 'Authenticate to access FotoMat 2000',
    title: 'BioMat Login',
    subtitle: 'Use Face ID or Fingerprint',
  });
  // Load stored credentials
  const creds = await NativeBiometric.getCredentials({ service: 'com.fotomat.app' });
}
```

**Step 22: Implement Preferences for session management**

```js
// Save session
await Preferences.set({ key: 'session_token', value: token });
// Load session
const { value } = await Preferences.get({ key: 'session_token' });
// Clear session
await Preferences.remove({ key: 'session_token' });
```

**Step 23: Add app lifecycle handling**

```js
App.addListener('appStateChange', ({ isActive }) => { /* ... */ });
App.addListener('backButton', ({ canGoBack }) => { /* ... */ });
```

### Phase 5: UI Adaptations (1-2 hours)

**Step 24: Add safe area insets**

```css
body {
  padding-top: env(safe-area-inset-top);
  padding-bottom: env(safe-area-inset-bottom);
}
.topbar {
  padding-top: env(safe-area-inset-top);
}
```

**Step 25: Update index.html meta tags**

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="theme-color" content="#000000" />
```

**Step 26: Handle camera preview on native**

- Hide `<video>` element when using Capacitor Camera (opens native UI)
- Show captured photo in `<img>` element
- Keep `<video>` approach for web dev/testing

**Step 27: Add haptic feedback to all interactive elements**

Replace all `playClick()` calls throughout the app.

### Phase 6: Build, Test, Deploy (2-3 hours)

**Step 28: Build and sync**
```bash
npm run build
npx cap sync
```

**Step 29: Test on iOS**
```bash
npx cap open ios
# In Xcode: select team, set bundle ID, run on simulator/device
```

**Step 30: Test on Android**
```bash
npx cap open android
# In Android Studio: sync Gradle, run on emulator/device
```

**Step 31: Generate app icons**

Create 1024x1024px master icon and generate all required sizes using https://icon.kitchen/ or https://www.appicon.co/.

**Step 32: Configure splash screen**

Use `@capacitor/splash-screen` plugin or native asset catalogs.

---

## 6. UI/UX Wireframe Specifications

### 6.1 Screen Inventory

| # | Screen | Purpose |
|---|--------|---------|
| 1 | Splash / Loading | App launch, 1-2 seconds |
| 2 | Landing / Home | Main welcome, feature cards, CTA |
| 3 | Auth (Sign In / Create) | Login and registration |
| 4 | Booth — Camera View | Core photobooth capture experience |
| 5 | Booth — Strip Preview & Edit | Preview strip, add stickers, share |
| 6 | Booth — Settings Overlay | Quick settings bottom sheet |
| 7 | Countdown Overlay | Full-screen countdown between shots |
| 8 | Share Sheet Overlay | Pre-share preview (triggers OS share) |
| 9 | Gallery Screen | Grid of saved strips |
| 9b | Strip Detail Screen | Full-screen single strip view |
| 10 | Settings Screen | App-wide settings and account |

---

### 6.2 SCREEN 1: Splash / Loading Screen

**Purpose**: App launch screen shown for 1-2 seconds while the app initializes.

**Layout**:
- Full-screen dark background (#0a0a1a) with subtle animated starfield (small white dots scattered randomly, some with gentle twinkle animation)
- Center of screen: App logo area
  - Large camera/photo strip icon (stylized retro camera or 4-frame photo strip silhouette) — 120×120px, centered
  - Below icon: "FotoMat" in "Great Vibes" cursive font, 48px, white with subtle text-shadow glow
  - Below that: "2000" in bold sans-serif, 32px, gradient text (gold to yellow)
  - Below that: tagline "Online Photobooth" in small caps, 14px, rgba(255,255,255,0.5)
- Bottom of screen: subtle loading spinner (thin circular progress indicator, white, 24px)
- No interactive elements

**State**: Static — no user interaction needed

---

### 6.3 SCREEN 2: Landing / Home Screen

**Purpose**: Main welcome screen after splash — the app's "home" tab.

**Layout**:
- **Status bar area** (top 44px): System status bar (time, battery, signal) — dark background
- **Top Navigation Bar** (56px height):
  - Left: Brand text "FotoMat 2000" in white, 16px bold
  - Right: Settings gear icon (outline style, white, 24×24px)
  - Background: Frosted glass effect (rgba(255,255,255,0.05) with backdrop-blur)
  - Bottom border: 1px solid rgba(255,255,255,0.1)
- **Hero Section** (top 40% of remaining screen):
  - Full-width gradient background (dark blue → deep purple)
  - Large centered text: "Your Pocket Photobooth" in white, 28px bold
  - Subtitle: "4 shots. Classic strips. Retro vibes." in rgba(255,255,255,0.7), 16px
  - Decorative element: 4 small square frames arranged in a 2×2 grid (representing the 4-shot strip), each frame 40×40px with 4px gap, white border, slight rotation (-5°), subtle shadow
- **Feature Cards** (middle section, horizontal scroll):
  - 3 cards in a horizontal scrollable row, each 280×160px with 16px gap
  - Card 1: Camera icon + "Take Photos" + "4-shot strip with countdown timer"
  - Card 2: Palette icon + "20 Filters" + "Glam, VHS, Chrome, Neon & more"
  - Card 3: Sticker icon + "33 Themes" + "Galaxy, Coral, Cyberpunk & stickers"
  - Card style: Rounded corners (16px), frosted glass background, white text, icon 40px at top-left
- **CTA Button** (bottom 20%):
  - Primary button: "Start Photobooth" — full-width minus 40px padding (margin: 0 20px), 56px height, gradient background (#2a5298 → #1e3c72), white text 18px bold, rounded corners (16px), subtle box-shadow
  - Secondary button: "View Gallery" — ghost/outline style, same dimensions, white border, transparent background
- **Bottom Tab Bar** (80px, includes safe area):
  - 3 tabs: Home (house icon), Booth (camera icon — large, center, highlighted), Gallery (grid icon)
  - Active tab: White icon + white label, 12px
  - Inactive tabs: Gray icon (rgba(255,255,255,0.4)) + gray label
  - Background: Frosted glass, top border 1px solid rgba(255,255,255,0.1)

**Interactions**:
- Tap "Start Photobooth" → navigate to Booth Screen (Screen 4)
- Tap "View Gallery" → navigate to Gallery Screen (Screen 9)
- Tap settings gear → navigate to Settings Screen (Screen 10)
- Tap bottom tabs → switch between Home, Booth, Gallery
- Feature cards scroll horizontally with snap-to-card behavior

---

### 6.4 SCREEN 3: Auth Screen (Sign In / Create Account)

**Purpose**: Login and registration — shown when user is not authenticated.

**Layout**:
- Same dark starry background as splash
- **Back arrow** (top-left, 24px, white, chevron-left icon)
- **Logo area** (top 25%):
  - Small camera icon (64×64px)
  - "FotoMat 2000" text (24px, white)
- **Card container** (center, 85% width, max 360px):
  - Rounded corners (20px), frosted glass background, padding 32px
  - **Tab switcher** at top of card: "Sign In" | "Create Account" — two text tabs, active tab has white text + underline indicator (2px, white, animated slide)

  **Sign In Tab (default)**:
  - Username input: Label "Username" (12px, uppercase, rgba(255,255,255,0.5)), Input field (full-width, 48px height, rgba(255,255,255,0.08) background, 12px border-radius, white text, placeholder "Enter username")
  - Password input: Same style, placeholder "Enter password", show/hide eye icon on right
  - "Sign In" button: Full-width, 48px height, gradient (#2a5298 → #1e3c72), white text 16px bold, rounded 12px
  - Divider: "or" text with horizontal lines on each side
  - Biometric login button: "Use Face ID / Fingerprint" — outline button, fingerprint icon, 48px height
  - Bottom text: "Don't have an account? Create one" — "Create one" is tappable link, white underline

  **Create Account Tab**:
  - Username input: Same style
  - Password input: Same style, with strength indicator below (3 bars: red/yellow/green)
  - Confirm password input: Same style
  - "Create Account" button: Same gradient style as Sign In
  - Bottom text: "Already have an account? Sign in"

- **Privacy link** (bottom of screen): "Privacy Policy" and "Terms of Service" — small text, white, tappable

**Interactions**:
- Tab switch animates underline and content
- Biometric button checks availability, shows Face ID prompt on iOS or fingerprint on Android
- Successful auth → navigate to Landing Screen (Screen 2)
- Back arrow → exit app (or go to splash)

---

### 6.5 SCREEN 4: Booth — Camera View (Main Experience)

**Purpose**: The core photobooth screen — where users take their 4-shot photo strip.

**Layout**:
- **Status bar** (44px): System
- **Top bar** (48px):
  - Left: Back chevron icon (white, 24px)
  - Center: "FotoMat Booth" text (16px, white, bold)
  - Right: Filter icon (sparkles, 24px, white) — opens filter panel
  - Background: Frosted glass
- **Camera preview area** (top 50% of screen):
  - Full-width, 4:3 aspect ratio container
  - Background: Pure black (#000)
  - Camera feed fills this area (front-facing camera, mirrored)
  - Overlay: 4-frame strip preview overlay — 4 transparent rectangles stacked vertically with thin white dashed borders, showing where each shot will be placed
  - **Shot counter** (top-right of camera area): "1/4" text in white pill badge (rgba(0,0,0,0.6), rounded 20px, padding 8px 16px)
  - **Flash overlay**: When photo is taken, full-screen white flash animation (200ms fade)
- **Countdown display** (centered over camera, shown during countdown):
  - Large number (96px, white, bold) with text-shadow glow
  - Circular progress ring around number (white, 4px stroke, animates countdown)
  - Visible during 3-5-10 second countdown between shots
- **Filter selector strip** (below camera, horizontal scroll):
  - Horizontal row of circular filter previews, each 56×56px
  - Each circle shows a mini preview of the filter effect
  - Active filter has white border (3px) and scale(1.1)
  - Labels below each: "Normal", "Glam", "VHS", "B&W", etc. (10px, white)
  - Scrollable horizontally with momentum
  - Currently selected filter shown first
- **Theme selector** (below filters):
  - Horizontal scroll of theme thumbnails, each 80×48px, rounded 8px
  - Shows the strip background/theme preview
  - Active theme has white border
  - Labels: "Classic", "Galaxy", "Coral", etc.
- **Bottom controls** (100px):
  - Center: Large capture button — 72×72px circle, white outer ring (3px), solid white inner circle (56px), with camera icon inside
  - Left of capture: Gallery pick button (image icon, 32px)
  - Right of capture: Flip camera button (rotate camera icon, 32px)
  - Below capture: "Take 4 Shots" text (12px, rgba(255,255,255,0.5))
- **Bottom tab bar** (80px): Same as Landing Screen

**Interactions**:
- Tap capture button → starts countdown (3/5/10s based on settings), takes 4 photos sequentially
- Between each shot: countdown timer animates, flash fires, shot counter updates (1/4 → 2/4 → 3/4 → 4/4)
- After 4th shot → auto-navigate to Strip Preview Screen (Screen 5)
- Tap filter circle → applies filter to camera preview in real-time
- Tap theme thumbnail → changes strip background preview
- Tap gallery pick → opens device photo picker
- Tap flip camera → switches front/back camera
- Swipe filter strip → scroll through filters
- Swipe theme strip → scroll through themes

---

### 6.6 SCREEN 5: Booth — Strip Preview & Edit

**Purpose**: Preview the completed 4-shot strip, add stickers, choose final theme, download/share.

**Layout**:
- **Status bar** (44px): System
- **Top bar** (48px):
  - Left: Back chevron (returns to Camera View)
  - Center: "Your Strip" text (16px, white, bold)
  - Right: Reset/retake icon (circular arrow, 24px, white)
- **Strip preview area** (top 70% of screen):
  - Centered vertical strip: 4 photos stacked in a 4:3 frame ratio
  - Strip width: ~280px, total height: ~600px (each photo ~140px tall)
  - Background: Selected theme (solid color, gradient, or pattern)
  - Date stamp at bottom of strip: "Sep 17, 2026" in small text
  - Username at bottom: "@username" in small text
  - Strip has subtle shadow and slight rotation (1-2°) for a natural feel
- **Sticker palette** (below strip, horizontal scroll):
  - Title: "Add Stickers" (12px, uppercase, rgba(255,255,255,0.5))
  - Horizontal scroll of sticker options:
    - Emoji stickers (32×32px each): ❤️ ⭐ 🎉 🔥 💃 🌟 ✨ 🎊 etc.
    - Custom PNG stickers (48×48px): camera icon, retro frame, polaroid, etc.
  - Selected sticker has scale(1.2) and glow effect
  - Stickers can be dragged onto the strip (drag gesture support)
  - Placed stickers show with small × delete button (top-right corner, 16px red circle)
- **Sticker controls** (when sticker is placed):
  - Pinch-to-resize gesture
  - Rotation handle
  - Delete button (× icon)
- **Action buttons** (bottom 20%):
  - Row of 3 buttons:
    1. "Save to Gallery" — icon (download arrow) + text, outline style, 48px height
    2. "Share" — icon (share arrow) + text, primary gradient style, 48px height (most prominent)
    3. "New Strip" — icon (plus) + text, ghost style, 48px height
  - Buttons have 12px gap between them
- **Bottom tab bar** (80px): Same as Landing Screen

**Interactions**:
- Drag sticker from palette → onto strip (drop anywhere on strip)
- Tap placed sticker → shows resize/rotate handles
- Tap × on sticker → removes sticker
- Tap "Save to Gallery" → saves strip to device photo library, shows success toast
- Tap "Share" → opens native share sheet (AirDrop, Messages, Instagram, etc.)
- Tap "New Strip" → navigates back to Camera View (Screen 4), clears current strip
- Tap back → returns to Camera View
- Tap reset → confirmation dialog "Discard this strip?", then return to Camera View

---

### 6.7 SCREEN 6: Booth — Settings Overlay (Bottom Sheet)

**Purpose**: Quick settings for timer, camera, and preferences — slides up from bottom.

**Layout**:
- **Dimmed background overlay** (rgba(0,0,0,0.5))
- **Bottom sheet** (top 60% of screen, slides up):
  - **Handle bar**: Small gray bar (40×4px, rounded, centered at top)
  - **Header**: "Booth Settings" (20px, white, bold) + close × icon (top-right)
  - **Settings list** (scrollable):
    - **Timer Setting**:
      - Label: "Countdown Timer" (16px, white)
      - Segmented control: "3s" | "5s" | "10s" — three pill segments, active is white background + dark text
    - **Camera Setting**:
      - Label: "Default Camera" (16px, white)
      - Toggle switch: "Front" ↔ "Back" — iOS-style toggle
    - **Mirror Setting**:
      - Label: "Mirror Front Camera" (16px, white)
      - Toggle switch: ON/OFF
    - **Sound Setting**:
      - Label: "Click Sound" (16px, white)
      - Toggle switch: ON/OFF
    - **Notifications**:
      - Label: "Photo Reminders" (16px, white)
      - Toggle switch: ON/OFF
      - Sub-label: "Get reminded to take photos" (12px, rgba(255,255,255,0.4))
    - **Biometric Login**:
      - Label: "Face ID / Fingerprint Login" (16px, white)
      - Toggle switch: ON/OFF
      - Sub-label: "Quick sign-in with biometrics" (12px, rgba(255,255,255,0.4))
    - **Save Settings**:
      - Label: "Auto-save to Gallery" (16px, white)
      - Toggle switch: ON/OFF
  - **Done button** (bottom of sheet): Full-width, 48px, gradient, "Done" text

**Interactions**:
- Swipe down on handle bar → dismiss sheet
- Tap dimmed background → dismiss sheet
- Toggle switches → save setting immediately
- Segmented control → animates selection

---

### 6.8 SCREEN 7: Countdown Overlay

**Purpose**: Full-screen overlay shown during the countdown between shots.

**Layout**:
- **Full-screen overlay** (covers everything except status bar):
  - Background: Semi-transparent black (rgba(0,0,0,0.7))
  - **Center**: Large countdown number
    - Font size: 120px, white, bold
    - Text shadow: 0 0 40px rgba(255,255,255,0.5) (glow effect)
    - Animated: scales from 1.5 → 1.0 with each tick, fades in/out
  - **Circular progress ring**: Around the number
    - Diameter: 200px
    - Stroke: 4px, white
    - Animates countdown (full circle → empty)
  - **Shot indicator**: Below number
    - Text: "Shot 1 of 4" (16px, rgba(255,255,255,0.7))
    - 4 small dots, filled = completed, outline = remaining
  - **Camera preview**: Visible behind overlay (dimmed but live)

**States**:
- "3" → "2" → "1" → "📸" (camera emoji or flash animation)
- Then: flash white overlay (150ms), capture sound, back to camera view
- Repeat for shots 2, 3, 4

**Interactions**:
- No user interaction — auto-advances
- User can tap anywhere to cancel countdown (shows "Cancel?" confirmation)

---

### 6.9 SCREEN 8: Share Sheet Overlay

**Purpose**: Pre-share preview shown after tapping "Share" — triggers OS native share sheet.

**Layout**:
- **Dimmed background** (rgba(0,0,0,0.5))
- **Share preview card** (center, 320px wide):
  - Strip thumbnail (small version, 160px tall)
  - App name: "FotoMat 2000" (14px, white)
  - Text: "Check out my photobooth strip!" (12px, rgba(255,255,255,0.7))
- **Share options grid** (below card):
  - Row 1: AirDrop, Messages, Mail, Instagram
  - Row 2: WhatsApp, Twitter/X, Facebook, Save Image
  - Each option: 64×64px icon (rounded 16px) + label below (10px, white)
  - Horizontal scroll if more than 4 per row
- **Cancel button** (bottom): "Cancel" text, white, 48px height

**Note**: On actual devices, this triggers the OS-native share sheet. This screen is for the pre-trigger preview.

---

### 6.10 SCREEN 9: Gallery Screen

**Purpose**: View all saved photobooth strips.

**Layout**:
- **Status bar** (44px): System
- **Top bar** (48px):
  - Left: "Gallery" text (20px, white, bold)
  - Right: Select/edit icon (pencil or checkboxes, 24px, white)
- **Content area**:
  - **Empty state** (if no strips saved):
    - Large camera icon (80px, rgba(255,255,255,0.2))
    - "No strips yet" (18px, rgba(255,255,255,0.5))
    - "Take your first photo strip!" (14px, rgba(255,255,255,0.3))
    - "Start Photobooth" button (gradient, centered)
  - **Grid layout** (if strips exist):
    - 2-column grid, 12px gap
    - Each cell: Strip thumbnail (aspect ratio ~1:3, vertical strip), full-width in cell
    - Each cell has:
      - Strip image (rounded 8px corners)
      - Date label below (12px, rgba(255,255,255,0.5))
      - Theme color indicator (small colored dot, 8px)
    - Tap cell → opens Strip Detail Screen (Screen 9b)
    - Long press → enters selection mode (checkmark overlay, multi-select)
  - **Scroll**: Vertical scroll, momentum
- **Bottom tab bar** (80px): Same as Landing Screen, "Gallery" tab active

**Interactions**:
- Tap strip → opens full-screen detail view
- Long press → selection mode (multi-select for delete/share)
- Pull down to refresh
- Empty state "Start" button → navigates to Booth (Screen 4)

---

### 6.11 SCREEN 9b: Strip Detail Screen

**Purpose**: Full-screen view of a single saved strip with actions.

**Layout**:
- **Full-screen dark background**
- **Top bar** (48px, transparent overlay):
  - Left: Back chevron (white)
  - Right: Share icon (white), Delete icon (white)
- **Strip display** (center, 80% width, max 320px):
  - Strip image fills the width, maintains aspect ratio
  - Subtle shadow and slight rotation (2°)
  - Date stamp visible on strip
- **Info below strip**:
  - Date: "September 17, 2026" (14px, rgba(255,255,255,0.5))
  - Theme: "Galaxy Theme" (12px, rgba(255,255,255,0.3))
  - Filter: "VHS Filter" (12px, rgba(255,255,255,0.3))
- **Action buttons** (bottom):
  - "Share" button (primary gradient, full-width)
  - "Save to Photos" button (outline, full-width)
  - "Delete" button (red text, ghost style, full-width)

---

### 6.12 SCREEN 10: Settings Screen

**Purpose**: App-wide settings and account management.

**Layout**:
- **Status bar** (44px): System
- **Top bar** (48px):
  - Left: Back chevron
  - Center: "Settings" (20px, white, bold)
- **Content** (scrollable list):
  - **Account section**:
    - Profile row: Avatar placeholder (40px circle, gradient) + Username (16px, white) + "Edit" link
    - Divider line
  - **Booth Settings section** (grouped card):
    - "Default Timer" → Segmented: 3s | 5s | 10s
    - "Default Filter" → Dropdown/selector
    - "Default Theme" → Dropdown/selector
    - "Mirror Front Camera" → Toggle
    - "Click Sound" → Toggle
    - "Haptic Feedback" → Toggle
  - **Notifications section** (grouped card):
    - "Photo Reminders" → Toggle
    - "Reminder Frequency" → Dropdown: Daily | Weekly | Monthly
  - **Security section** (grouped card):
    - "Biometric Login" → Toggle
    - "Auto-lock" → Toggle + time selector
  - **Storage section** (grouped card):
    - "Saved Strips" → Shows count (e.g., "12 strips")
    - "Clear Gallery" → Red text, tappable (confirmation dialog)
    - "Export All" → Tappable
  - **About section** (grouped card):
    - "Version" → "1.0.0"
    - "Privacy Policy" → Tappable link
    - "Terms of Service" → Tappable link
    - "Support" → Tappable link
  - **Account actions**:
    - "Sign Out" button (red text, centered)
- **Bottom tab bar** (80px): Same as Landing Screen

**Interactions**:
- All toggles save immediately
- Segmented controls animate selection
- "Clear Gallery" → confirmation dialog
- "Sign Out" → confirmation dialog, then navigate to Auth Screen (Screen 3)

---

## 7. Component Library

### 7.1 Reusable Components

| Component | Specs |
|-----------|-------|
| **Button — Primary** | Height 48-56px, gradient (#2a5298 → #1e3c72), white text 16px bold, border-radius 12-16px, full-width within parent padding |
| **Button — Secondary/Outline** | Same dimensions, transparent background, 1.5px white border, white text |
| **Button — Ghost** | Same dimensions, transparent background, no border, white text, opacity 0.7 |
| **Input Field** | Height 48px, rgba(255,255,255,0.08) background, 12px border-radius, white text, placeholder rgba(255,255,255,0.3) |
| **Toggle Switch** | iOS-style toggle, 51×31px, green when ON (#44ff44), gray when OFF |
| **Segmented Control** | Pill-shaped container with segments, active segment has white background + dark text |
| **Card** | Rounded 16-20px, frosted glass background (rgba(255,255,255,0.08)), backdrop-blur, 24px padding |
| **Tab Bar** | 80px height (including safe area), frosted glass, 3-4 tabs with icon + label |
| **Top Bar** | 48px height, frosted glass, title centered, actions on sides |
| **Bottom Sheet** | Slides from bottom, handle bar at top, rounded top corners (20px) |
| **Toast/Snackbar** | Appears at top, 56px height, rounded 12px, auto-dismiss after 3s |
| **Filter Circle** | 56×56px circle, shows filter preview, white border when active |
| **Theme Thumbnail** | 80×48px rounded rectangle, shows theme preview |
| **Sticker Icon** | 32×32px or 48×48px, tappable, scale animation on select |
| **Photo Strip Frame** | 4-frame vertical strip, 1:3 aspect ratio, themed background |

---

## 8. Design System

### 8.1 Color Palette

| Token | Value | Usage |
|-------|-------|-------|
| `--bg-primary` | #0a0a1a | Main background |
| `--bg-card` | rgba(255,255,255,0.08) | Card/sheet backgrounds |
| `--bg-card-blur` | backdrop-blur(20px) | Frosted glass effect |
| `--gradient-primary` | #2a5298 → #1e3c72 | Primary buttons, accents |
| `--text-primary` | #FFFFFF | Headings, body text |
| `--text-secondary` | rgba(255,255,255,0.5) | Captions, labels |
| `--text-tertiary` | rgba(255,255,255,0.3) | Disabled, hints |
| `--accent-red` | #ff4444 | Errors, delete actions |
| `--accent-green` | #44ff44 | Success, active toggles |
| `--accent-yellow` | #ffcc00 | Warnings, "2000" text |
| `--border-subtle` | rgba(255,255,255,0.1) | Dividers, borders |

### 8.2 Typography

| Style | Font | Size | Weight | Usage |
|-------|------|------|--------|-------|
| Display | Great Vibes | 48px | 400 | Logo, decorative |
| Heading 1 | System | 28px | 700 | Hero text |
| Heading 2 | System | 20px | 700 | Screen titles |
| Heading 3 | System | 16px | 600 | Section headers |
| Body | System | 14-16px | 400 | Body text |
| Caption | System | 10-12px | 400 | Labels, hints |
| Button | System | 16px | 700 | Button text |
| Tab Label | System | 12px | 500 | Tab bar labels |

### 8.3 Spacing

| Token | Value |
|-------|-------|
| `--space-xs` | 4px |
| `--space-sm` | 8px |
| `--space-md` | 12px |
| `--space-base` | 16px |
| `--space-lg` | 20px |
| `--space-xl` | 24px |
| `--space-2xl` | 32px |

### 8.4 Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-sm` | 8px | Thumbnails, small cards |
| `--radius-md` | 12px | Buttons, inputs |
| `--radius-lg` | 16px | Feature cards, images |
| `--radius-xl` | 20px | Bottom sheets, auth card |

### 8.5 Shadows

| Token | Value |
|-------|-------|
| `--shadow-card` | 0 4px 24px rgba(0,0,0,0.3) |
| `--shadow-button` | 0 2px 12px rgba(42,82,152,0.4) |
| `--shadow-strip` | 0 8px 32px rgba(0,0,0,0.5) |

---

## 9. Animations & Transitions

| Animation | Property | Duration | Easing |
|-----------|----------|----------|--------|
| Screen push | transform: translateX | 300ms | ease-out |
| Screen pop | transform: translateX | 300ms | ease-in |
| Bottom sheet | transform: translateY | 300ms | spring |
| Backdrop fade | opacity | 300ms | ease |
| Filter select | transform: scale | 200ms | ease-out |
| Countdown tick | transform: scale, opacity | 300ms | ease-out |
| Photo flash | opacity (white overlay) | 150ms in + 150ms out | linear |
| Sticker drag | transform: translate | 1:1 follow | linear |
| Toast slide | transform: translateY | 300ms | ease-out |
| Tab switch | opacity (crossfade) | 200ms | ease |
| Toggle switch | background-color, transform | 200ms | ease |
| Card press | transform: scale | 100ms | ease-out |

---

## 10. Store Submission Requirements

### 10.1 iOS App Store

**Required Assets**:
- App icon: 1024×1024px
- Screenshots: 6.7" (iPhone 15 Pro Max), 6.5" (iPhone 14 Plus), 5.5" (iPhone SE)
- App name: "FotoMat 2000" (max 30 characters)
- Subtitle: "Retro Photobooth" (max 30 characters)
- Description: Feature-focused, highlight filters, themes, stickers
- Keywords: photobooth, photo strip, filters, retro, camera, stickers, vintage
- Privacy policy URL
- Support URL
- App Review notes (demo account credentials if login required)
- Category: Photo & Video
- Age rating: 4+ (no objectionable content)

**Technical Requirements**:
- Built with iOS 18 SDK or later
- Supports iPhone and iPad
- No private APIs
- Compatible with Dark Mode
- Supports Dynamic Type

### 10.2 Google Play Store

**Required Assets**:
- App icon: 512×512px
- Feature graphic: 1024×500px
- Screenshots: Phone, 7" tablet, 10" tablet
- App name: "FotoMat 2000" (max 30 characters)
- Short description: "Retro photobooth with 20 filters, 33 themes & stickers"
- Full description: Feature-focused
- Privacy policy URL
- Content rating questionnaire
- Category: Photography
- Target audience: Not primarily for children

**Technical Requirements**:
- Signed AAB (Android App Bundle)
- Minimum SDK: 26 (Android 8.0)
- Target SDK: 34+
- No violations of content policies

---

## 11. Timeline & Milestones

| Phase | Description | Duration | Dependencies |
|-------|-------------|----------|--------------|
| Phase 1 | Project scaffolding & build system | 1-2 hours | Node.js, npm |
| Phase 2 | Code conversion to ES modules | 2-3 hours | Phase 1 |
| Phase 3 | Native platform setup | 1-2 hours | Phase 2, Xcode, Android Studio |
| Phase 4 | Native feature integration | 3-4 hours | Phase 3 |
| Phase 5 | UI adaptations for mobile | 1-2 hours | Phase 2 |
| Phase 6 | Build, test, deploy | 2-3 hours | Phases 3-5 |
| Asset creation | App icons, splash screens | 2-3 hours | Any phase |
| Store submission | iOS + Android submission | 1-2 hours | All phases, dev accounts |
| **Total Development** | | **~10-16 hours** | |
| App Store review | Apple review process | 24-48 hours | Submission |
| Play Store review | Google review process | Hours to 7 days | Submission |

### Milestones

| Milestone | Criteria |
|-----------|----------|
| M1: Web build works | `npm run build && npm run preview` runs correctly |
| M2: Native platforms added | `npx cap sync` succeeds for both iOS and Android |
| M3: Camera works natively | Can capture photos using Capacitor Camera on device |
| M4: Share works natively | Can share photo strips via native share sheet |
| M5: Full feature parity | All web features work in native WebView |
| M6: Store-ready | Icons, screenshots, descriptions complete |
| M7: Submitted | Both iOS and Android submitted for review |

---

## Appendix A: Existing File Reference

| File | Lines | Purpose |
|------|-------|---------|
| `index.html` | 283 | Main SPA entry, three pages (landing, auth, booth) |
| `script.js` | 1033 | All application logic, state management |
| `style.css` | 1105 | All styles, responsive breakpoints |
| `stickers-data.js` | 16 | Base64 sticker thumbnails (unused at runtime) |
| `privacy.html` | 82 | Privacy policy |
| `terms.html` | 70 | Terms & conditions |
| `stickers/*.png` | 13 files | Full-size sticker images |
| `stickers/thumbs/` | 13 files | Thumbnail sticker images |
| `stickers/resized/` | 13 files | Resized sticker images |

## Appendix B: Key Code Locations in script.js

| Feature | Line Range | Function |
|---------|------------|----------|
| Supabase init | 6-7 | Hardcoded URL and key |
| State management | 10-50 | `state` object |
| Session/auth | 50-150 | createSession, verifySession, signOut |
| Camera start | 290-330 | startCamera(), getUserMedia |
| Photo capture | 380-420 | captureToCanvas(), canvas filters |
| Filter application | 420-510 | applyFilter() with pixel manipulation |
| Strip generation | 520-600 | generateStrip(), canvas composition |
| Download | 510-520 | toBlob() download link |
| Stickers | 600-800 | Drag-and-drop logic |
| Keyboard click | 100-120 | Web Audio API click sound |
