# Little Owl's Word Adventure — Netlify Deployment Bundle

This folder turns **Little Owl's Word Adventure** into a live public website with **optional cloud-synced user accounts, learning progress, coins, and costume purchases** powered by:
- **Netlify Identity** (email/password or Google login)
- **Netlify Functions** (`/.netlify/functions/profile` & `/.netlify/functions/purchase`)
- **Netlify Blobs** (zero-config per-user JSON storage)

Offline / guest play still works automatically via `localStorage` if a learner isn't signed in.

## Folder Structure
```
little-owl-netlify/
├── index.html
├── netlify.toml
├── package.json
├── README.md
└── netlify/
    └── functions/
        ├── profile.mjs    # GET / POST user profile, activity log & progress sync
        └── purchase.mjs   # Server-side coin verification for costume/shoe/accessory unlocks
```

## Deploy to Netlify (5 Minutes)

### Option A: Deploy via GitHub (Recommended)
1. Push this folder to a new GitHub repository.
2. Sign in to [Netlify](https://app.netlify.com/) → **Add new site** → **Import an existing project**.
3. Pick your repository (Netlify reads `netlify.toml` automatically — leave build command blank and publish directory as `.`).
4. Click **Deploy site**.

### Option B: Deploy via Netlify CLI
```bash
npm install
npx netlify-cli login
npx netlify-cli deploy --prod
```

## Enable Cloud Accounts (Netlify Identity)
1. In your Netlify site dashboard, go to **Project configuration** → **Identity** → **Enable Identity**.
2. *(Optional)* Under **External providers**, enable **Google** so parents/kids can sign in with Google.
3. Open your live site URL — click **Cloud Sync** (top-right pill or inside the Account modal) to sign up or sign in.

## Local Testing with Functions
```bash
npm install
npx netlify-cli dev
```
This starts the site and serverless functions together at `http://localhost:8888`.
