# HabitFlow - Local & Deployment Guide

Bhai, HabitFlow ko locally chalane aur Netlify pe live karne ke liye niche wale steps follow karo.

## 1. Local Setup (.env.local)

Pehle repository ko clone karo aur project folder mein jaao:

```bash
npm install
```

Ab `root` directory mein ek naya file bnao `.env.local` naam ka aur ye values daalo:

```env
VITE_FIREBASE_API_KEY="YOUR_API_KEY"
VITE_FIREBASE_AUTH_DOMAIN="YOUR_PROJECT_ID.firebaseapp.com"
VITE_FIREBASE_PROJECT_ID="YOUR_PROJECT_ID"
VITE_FIREBASE_STORAGE_BUCKET="YOUR_PROJECT_ID.appspot.com"
VITE_FIREBASE_MESSAGING_SENDER_ID="YOUR_SENDER_ID"
VITE_FIREBASE_APP_ID="YOUR_APP_ID"
VITE_FIREBASE_DATABASE_ID="(default)"
```

> **Note**: Ye sari values aapko Firebase Console -> Project Settings mein mil jayengi.

Local server start karne ke liye:
```bash
npm run dev
```

---

## 2. Deployment to Netlify (Step-by-Step)

Netlify pe app live karna bahut simple hai:

### Step A: Build the Project
Terminal mein ye command chalao:
```bash
npm run build
```
Isse ek `dist` folder ban jayega jisme production-ready code hoga.

### Step B: Upload to Netlify
1. [Netlify](https://www.netlify.com/) pe login karo.
2. 'Add new site' -> 'Deploy manually' select karo.
3. Jo `dist` folder aapne bnya hai, usse drag and drop kar do.
4. Congratulations! Aapki site live ho gayi.

### Step C: Environment Variables (Netlify UI)
Agar aap GitHub se connect kar rahe ho toh Netlify Dashboard mein:
1. **Site settings** -> **Environment variables** jaao.
2. Wahan wahi `.env.local` wali sari keys add kar do (e.g., `VITE_FIREBASE_API_KEY`).

---

## 3. Firebase Authentication Setup

Sahi se login hone ke liye:
1. Firebase Console mein jaao.
2. **Authentication** -> **Settings** -> **Authorized Domains** mein:
   - Apne Netlify URL ko add karo (e.g., `my-habitflow.netlify.app`).

Bas bhai! Sab set hai. Ab apna discipline maintain rakho! 🔥
