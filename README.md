# Wortschatz 🇩🇪

A full-stack app for learning German vocabulary. Add a word, let AI fill in the meaning, gender, plural and example sentences, then practise with flashcards.

**Live demo:** https://mein-wortschatz-app.netlify.app
*(The API runs on a free server that sleeps when idle, so the first request can take up to a minute.)*

![Wortschatz screenshot](docs/wordschatz.png)

## Features

- **Accounts:** register and log in. Passwords are hashed and sessions use JWT tokens. Every user sees only their own words.
- **AI suggestions:** type a German word and Gemini suggests its meaning, article (der/die/das), plural and example sentences.
- **My words:** a card grid with live search by word or meaning, plus editing and deleting.
- **Review:** flashcards with a 3D flip, shuffled order, "Again" to see a card later, and a first-try score at the end.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Angular 22 (standalone components, signals, functional guards and interceptors) |
| Backend | Node.js, Express 5, TypeScript |
| Database | MongoDB Atlas with Mongoose |
| Validation | Zod |
| Auth | bcryptjs, jsonwebtoken (JWT) |
| AI | Google Gemini via `@google/genai` (called server-side only) |
| Hosting | Netlify (frontend), Render (API) |

## How it works

```
Angular (Netlify)  ──HTTP + JWT──►  Express API (Render)  ──Mongoose──►  MongoDB Atlas
                                          │
                                          └──►  Gemini (AI suggestions)
```

- Angular sends every request with an `Authorization: Bearer <token>` header (added by an HTTP interceptor).
- Express checks the token in an auth middleware, validates input with Zod, and filters every database query by the logged-in user's id.
- The Gemini API key never leaves the server.

## Run it locally

You need Node.js 22+ and a MongoDB Atlas connection string.

**1. API**
```bash
cd api
npm install
```
Create `api/.env`:
```
MONGODB_URI=your-mongodb-connection-string
JWT_SECRET=a-long-random-string
GEMINI_API_KEY=your-gemini-key
```
Then start it:
```bash
npm run dev
```
The API runs on http://localhost:3000.

**2. Frontend** (in a second terminal)
```bash
cd web
npm install
npx ng serve
```
Open http://localhost:4200.

## API endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in, returns a JWT |
| GET | `/api/cards` | List your cards |
| POST | `/api/cards` | Add a card |
| PATCH | `/api/cards/:id` | Edit a card |
| DELETE | `/api/cards/:id` | Delete a card |
| POST | `/api/ai/suggest` | AI suggestions for a word |

All `/api/cards` and `/api/ai` routes require login.

## Roadmap

- Spaced repetition (show each card when it's due)
- Learning statistics
- Automated tests
- Email confirmation on sign-up


