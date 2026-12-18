import { Router } from "express";
import { z } from "zod";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { UserModel } from "../models/user.js";

export const authRouter = Router();

const credentials = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8).max(100),
});

const registration = credentials.extend({
  username: z.string().trim().min(2).max(30),
});

function makeToken(userId: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is missing in .env");
  return jwt.sign({ sub: userId }, secret, { expiresIn: "7d" });
}

authRouter.post("/register", async (req, res) => {
  const parsed = registration.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Use a name (2–30 characters), a valid email and a password of at least 8 characters." });
  }
  const { username, email, password } = parsed.data;

  if (await UserModel.exists({ email })) {
    return res.status(409).json({ error: "This email is already registered." });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await UserModel.create({ username, email, passwordHash });
  res.status(201).json({ token: makeToken(user.id), username: user.username, email: user.email });
});

authRouter.post("/login", async (req, res) => {
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: "Use a valid email and a password of at least 8 characters." });
  }
  const { email, password } = parsed.data;

  const user = await UserModel.findOne({ email });
  if (!user) {
    return res.status(404).json({ error: "There's no account with this email yet. Please create one.", code: "NO_ACCOUNT" });
  }
  if (!(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: "Wrong password. Please try again." });
  }
  res.json({ token: makeToken(user.id), username: user.username, email: user.email });
});