import { Router } from "express";
import { z } from "zod";
import { CardModel } from "../models/card.js";

const cardInput = z.object({
  word: z.string().trim().min(1),
  type: z.enum(["noun", "verb", "adjective", "phrase", "other"]),
  gender: z.enum(["m", "f", "n"]).optional(),
  plural: z.string().optional(),
  meaning: z.string().trim().min(1),
  tags: z.array(z.string()).default([]),
});

export const cardsRouter = Router();

cardsRouter.get("/", async (_req, res) => {
  const cards = await CardModel.find().sort({ createdAt: -1 }).limit(100).lean();
  res.json(cards);
});

cardsRouter.post("/", async (req, res) => {
  const parsed = cardInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: z.flattenError(parsed.error) });
    return;
  }
  const card = await CardModel.create(parsed.data);
  res.status(201).json(card);
});

cardsRouter.delete("/:id", async (req, res) => {
  const deleted = await CardModel.findByIdAndDelete(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  res.status(204).end();
});