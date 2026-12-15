import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import { connectDb } from "./db.js";
import { cardsRouter } from "./routes/cards.js";
import { aiRouter } from "./routes/ai.js";

process.loadEnvFile(); // reads .env (built into Node, no dotenv needed)

const { MONGODB_URI, PORT = "3000" } = process.env;
if (!MONGODB_URI) throw new Error("MONGODB_URI is missing from .env");

const app = express();
app.use(cors({ origin: "http://localhost:4200" }));
app.use(express.json());

// debug: print every request in the terminal (remove later)
app.use((req, _res, next) => {
  console.log(req.method, req.url);
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});
app.use("/api/cards", cardsRouter);
app.use("/api/ai", aiRouter);

const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
};
app.use(onError);

await connectDb(MONGODB_URI);
app.listen(Number(PORT), () => console.log(`API on http://localhost:${PORT}`));