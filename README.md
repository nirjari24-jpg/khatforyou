# 🍒 Khat For You (ख़त)
> *Some feelings deserve their own little world.*

A sweet handwritten interactive card & animated storybook letter studio built with **React**, **Vite**, **TailwindCSS**, **Framer Motion**, and **Web Audio API**.

---

## 🌟 Key Features

### 1. 🎬 Animated Storybook Letters
- **Multi-Scene Timelines**: Build continuous chapter-by-chapter animated story letters with smooth transitions (Fade, Slide, Zoom, Flip).
- **62 Hand-Illustrated Characters**: Casual, ethnic, couples, modern, and kids categories with directional flipping, size scaling, and ground elevation positioning.
- **Cute Comic Speech Bubbles 💬**: Floating speech, heart, and thought clouds anchored above characters with typewriter animation.
- **Atmospheric Scenery & Weather**: Cozy cafe, rainy old town, cherry blossoms, moonlit rooftops, seaside, snowfall, sunset glow, and petal showers.
- **Custom Location & AI Story Director**: Describe your memory to auto-generate customized storybook scenes and watercolor backgrounds.

### 2. 💌 Interactive 3D Greeting Cards & Letters
- **3D Card Flip**: Realistic cover-to-inside page flip with perspective depth and vintage gingham textures.
- **Canva-Style Free Canvas**: Direct click-and-drag element positioning, side pill handles for dynamic text reflow, 4 corner proportional scaling, and rotation.
- **15 Curated Aesthetics & Fonts**: Fraunces, Caveat, Great Vibes, Playfair Display, Berkshire Swash, Sacramento, and more.
- **Zero-Background Transparent Typography**: Pure overlaid typography directly on illustrations.

### 3. 🕊️ Magical Recipient Unboxing Experience
- **Realistic Vintage Wax Seal**: Recipients click to break the wax seal with custom monogram and postmarks.
- **Audio Serenade**: Built-in 0-dependency synthesizer playing romantic, birthday, calm, and celebration tracks.
- **FX Particle Bursts**: Confetti, floating hearts, sparkles, and cherry bursts.
- **Pen-Pal Reply & WhatsApp Sharing**: Instant 1-click secret link copying and messaging.

### 4. 📹 Video & GIF Export
- Download animated letters as looping animated GIFs or MP4 video reels ready for Instagram Stories, TikTok, or WhatsApp Status.

---

## 🚀 Full-Stack Deployment Guide

### Recommended: Deploy Full-Stack to Render (Vite Frontend + Node API + MongoDB)
Because Khat For You includes both the interactive frontend and the live server API (MongoDB order verification, HMAC signing, and share links), deploying to **Render** or **Railway** gives you a complete, unified live deployment:
1. Push this project to your GitHub repository.
2. Go to [render.com](https://render.com) and click **New +** -> **Web Service** (or **Blueprint**).
3. Connect your repository.
4. Settings:
   - **Environment**: Node
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
5. Add your Environment Variables in Render:
   - `MONGODB_URI`: Your MongoDB Atlas URI
   - `ADMIN_SECRET_KEY`: Your owner verification secret
   - `VITE_UPI_ID`: `nirjari24@okaxis`
   - `VITE_PAYEE_NAME`: `Nirjari Purohit`
6. Click **Deploy Web Service**!

### Alternative: Deploy to Railway
1. Go to [railway.app](https://railway.app) and click **New Project** -> **Deploy from GitHub repo**.
2. Set Build Command: `npm run build` and Start Command: `npm start`.
3. Add your `MONGODB_URI` and `ADMIN_SECRET_KEY` in the Variables tab.

### Frontend-Only Deployment (Vercel / Netlify)
> *Note: For public sharing and payment verification, host the Node backend on Render/Railway and point `VITE_API_URL` to it.*
1. Push this project to GitHub.
2. Go to [vercel.com](https://vercel.com) or [netlify.com](https://netlify.com).
3. Framework Preset: **Vite** (Build: `npm run build`, Output: `dist`).

---

## 🛠️ Local Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev
# Server runs at http://localhost:3000

# Build production bundle
npm run build
```

---

## 🔒 Privacy & Architecture
- **Zero Database Required**: All cards and letters are encoded directly into shareable URL hashes using Base64 UTF-8 serialization.
- **Client-Side Storage**: Drafts and created collections are stored securely in local browser storage without remote data harvesting.
