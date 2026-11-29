# telegram-chatbot-admin

React admin dashboard for the AI Telegram chatbot.

## Setup

```bash
cp .env.example .env
# set VITE_API_URL to your backend URL
npm install
npm run dev
```

## Env

```env
VITE_API_URL=http://localhost:3000
```

Production example:

```env
VITE_API_URL=https://your-api.onrender.com
```

## Scripts

- `npm run dev` — local Vite server
- `npm run build` — production build
- `npm run preview` — preview build

## Deploy (Vercel)

1. Import this repo in Vercel
2. Framework: Vite
3. Env: `VITE_API_URL` = backend API URL
4. Deploy

Backend lives in a separate repo: `telegram-chatbot`.
