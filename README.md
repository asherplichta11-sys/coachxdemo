# CoachX App

A basketball team workspace with a live game clock and scorebook, player and team stats, schedules, scouting reports, practice tools, and account management. The starter database is empty.

## Local development

Use Node.js 22 or later. Run `npm install`, `npm run build`, and `npm start`. Open [the local app](http://localhost:3010) when using the supplied local configuration. Visitors can open **Coaches** to use the fictional demo workspace. Demo changes stay in their browser. Select **Admin Access** to sign in and manage the hosted team.

Create an ignored `.env.local` with `SITE_LOGIN_USERNAME`, `SITE_LOGIN_PASSWORD_HASH`, and `SITE_LOGIN_SESSION_KEY`. The password verifier consists of a random 16-byte salt in hexadecimal, a colon, and a 64-byte scrypt hash in hexadecimal. Use an independently generated random session key. Set `PORT=3010` for local use alongside other projects.

Local changes are stored in `data/local-content.json`, `data/accounts.json`, and `data/tiger-shooting/`. Git ignores these paths and the environment file.

## Hosting

Import this repository as a separate Vercel project with Node.js 22. The Vercel configuration builds the static shell and includes the API functions. Attach a private Blob store for content and accounts. Supply the three login environment variables for this installation using credentials generated specifically for production.
