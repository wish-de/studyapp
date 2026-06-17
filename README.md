# StudyNest

A cozy gamified AI study room with timers, goals, notes, pets, rewards, backgrounds, demo AI, and an online-ready Friends/Chat system.

## Run locally

Open `index.html` in Chrome, or run a tiny local server:

```bash
python -m http.server 8765
```

Then open:

```text
http://localhost:8765
```

The app saves your local notes, pets, goals, coins, ranks and study hours in Chrome LocalStorage.

## What works offline/local

- Study room
- Timer and rewards
- Coins, XP, ranks and streaks
- Pets and shop
- Backgrounds
- Unlimited notebooks/pages
- Goals
- Demo AI panel

## New online Friends/Chat system

The new Friends page is ready for Supabase. It supports:

- Email/password accounts
- User profiles and usernames
- Add friends by username or email
- Accept friend requests
- Online status using Supabase Realtime Presence
- Direct messages using Supabase Realtime + Postgres

## Set up Supabase for friends/chat

1. Create a Supabase project.
2. Go to **SQL Editor**.
3. Paste and run everything in `supabase-social-schema.sql`.
4. Go to **Project Settings → API**.
5. Copy:
   - Project URL
   - `anon` public key
6. Open StudyNest → **Friends**.
7. Paste the Supabase URL and anon key.
8. Click **Save online settings**.
9. Create an account or log in.
10. Ask your friend to do the same, then add them by `@username` or email.

Important: only use the **anon public key** in the app. Never use the service-role key in frontend code.

## Deploying so friends can use it

The easiest public link for this version is Vercel or Netlify.

Upload these files:

```text
index.html
styles.css
app.js
supabase-social-schema.sql
README.md
server-openai-example.js
package.example.json
```

After deployment, open the link, go to Friends, paste the same Supabase URL + anon key, and sign in.

## Real AI setup

The AI panel currently works in demo mode unless you connect an AI backend endpoint.

Use `server-openai-example.js` as the starting backend. Keep the OpenAI API key on the server only, never in `app.js` or `index.html`.

## Next production upgrade

This is still a static frontend MVP. The proper production version should become:

```text
Next.js + Tailwind + Supabase Auth/Database/Realtime + OpenAI server route + Vercel
```

That would allow cloud saving of all notes, pets, coins, ranks, study time and goals across devices.
