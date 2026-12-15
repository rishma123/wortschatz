import { Router } from "express";
import { z } from "zod";
import { CardModel } from "../models/card.js";
import { isValidObjectId } from "mongoose";

const exampleInput = z.object({
  de: z.string().trim().min(1),
  en: z.string().trim().min(1),
  source: z.enum(["me", "ai"]).default("ai"),
});

const cardInput = z.object({
  word: z.string().trim().min(1),
  type: z.enum(["noun", "verb", "adjective", "phrase", "other"]),
  gender: z.enum(["m", "f", "n"]).optional(),
  plural: z.string().optional(),
  meaning: z.string().trim().min(1),
  tags: z.array(z.string()).default([]),
  examples: z.array(exampleInput).max(5).default([]),
});

// for edits: every field optional, no default for tags, gender may be null (= remove it)
const cardUpdate = cardInput
  .extend({
    tags: z.array(z.string()).optional(),
    examples: z.array(exampleInput).max(5).optional(),
    gender: z.enum(["m", "f", "n"]).nullable(),
  })
  .partial();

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
  if (!isValidObjectId(req.params.id)) {
    res.status(400).json({ error: "Invalid card id" });
    return;
  }
  const deleted = await CardModel.findByIdAndDelete(req.params.id);
  if (!deleted) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  res.status(204).end();
});

cardsRouter.patch("/:id", async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400).json({ error: "Invalid card id" });
    return;
  }
  const parsed = cardUpdate.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: z.flattenError(parsed.error) });
    return;
  }

  const { gender, ...rest } = parsed.data;
  const update = gender === null ? { $set: rest, $unset: { gender: 1 } } : { $set: parsed.data };

  const card = await CardModel.findByIdAndUpdate(req.params.id, update, {
    returnDocument: "after",
    runValidators: true,
  });

  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  res.json(card);
});