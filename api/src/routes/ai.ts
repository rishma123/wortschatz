import { Router } from "express";
import { z } from "zod";
import { suggestWord } from "../ai.js";

const suggestInput = z.object({ word: z.string().trim().min(1).max(60) });

export const aiRouter = Router();

aiRouter.post("/suggest", async (req, res) => {
  const parsed = suggestInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: z.flattenError(parsed.error) });
    return;
  }
  try {
    const suggestion = await suggestWord(parsed.data.word);
    res.json(suggestion);
  } catch (err) {
    console.error(err);
    res.status(503).json({ error: "The AI is busy right now. Try again, or fill in the card yourself." });
  }
});