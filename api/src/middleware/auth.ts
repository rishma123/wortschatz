import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  if (!token) {
    return res.status(401).json({ error: "Please log in." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET ?? "");
    if (typeof payload === "string" || !payload.sub) throw new Error("Bad token");
    req.userId = payload.sub;
    next();
  } catch {
    return res.status(401).json({ error: "Your login has expired. Please log in again." });
  }
}