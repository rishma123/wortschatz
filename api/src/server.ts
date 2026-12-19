import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import { connectDb } from "./db.js";
import { cardsRouter } from "./routes/cards.js";
import { aiRouter } from "./routes/ai.js";
import { authRouter } from "./routes/auth.js"; // NEW
import { requireAuth } from "./middleware/auth.js";
import { existsSync } from "node:fs";   // put this with the other imports at the top

if (existsSync(".env")) process.loadEnvFile();

const { MONGODB_URI, PORT = "3000" } = process.env;
if (!MONGODB_URI) throw new Error("MONGODB_URI is missing from .env");

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN ?? "http://localhost:4200" }))
app.use(express.json());

// debug: print every request in the terminal (remove later)
app.use((req, _res, next) => {
  console.log(req.method, req.url);
  next();
});

app.use("/api/auth", authRouter); // NEW: open to everyone (this is how you GET a token)
app.use("/api/cards", requireAuth, cardsRouter);
app.use("/api/ai", requireAuth, aiRouter);

const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
};
app.use(onError);

await connectDb(MONGODB_URI);
const port = Number(process.env.PORT) || 3000;
app.listen(port, () => console.log(`API running on port ${port}`));