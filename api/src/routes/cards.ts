import { Router } from "express";
import { isValidObjectId } from "mongoose";
import { z } from "zod";
import { CardModel, cardTypes } from "../models/card.js";

const exampleInput = z.object({
  de: z.string().trim().min(1),
  en: z.string().trim().min(1),
  source: z.enum(["me", "ai"]).default("ai"),
});

const cardInput = z.object({
  word: z.string().trim().min(1),
  type: z.enum(cardTypes),
  gender: z.enum(["m", "f", "n"]).optional(),
  plural: z.string().optional(),
  meaning: z.string().trim().min(1),
  tags: z.array(z.string()).default([]),
  examples: z.array(exampleInput).max(5).default([]),
});

const cardUpdate = cardInput
  .extend({
    tags: z.array(z.string()).optional(),
    examples: z.array(exampleInput).max(5).optional(),
    gender: z.enum(["m", "f", "n"]).nullable(),
  })
  .partial();

// Query string for GET /: type is optional; unknown keys (e.g. ?owner=) are dropped by Zod
const listQuery = z.object({
  type: z.enum(cardTypes).optional(),
  sort: z.enum(["newest", "oldest", "az"]).optional(),
});

export const cardsRouter = Router();

// GET /api/cards?type=noun: only my cards, optionally filtered by word type
cardsRouter.get("/", async (req, res) => {
  const parsed = listQuery.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: z.flattenError(parsed.error) });
    return;
  }

  const { type, sort = "newest" } = parsed.data;
  // owner always comes from the token, never from the query
  const owner = req.userId;
  if (!owner) {
    res.status(401).json({ error: "Please log in." });
    return;
  }

  const filter: { owner: string; type?: (typeof cardTypes)[number] } = { owner };
  if (type) filter.type = type;

  try {
    if (sort === "az") {
      const cards = await CardModel.find(filter).lean();
      cards.sort((a, b) => compareGermanWords(String(a.word), String(b.word)));
      res.json(cards.slice(0, 100));
      return;
    }

    const sortOrder = sort === "oldest" ? 1 : -1;
    const cards = await CardModel.find(filter)
      .sort({ createdAt: sortOrder, _id: sortOrder })
      .limit(100)
      .lean();
    res.json(cards);
  } catch (error) {
    console.error("Could not list cards", error);
    res.status(500).json({ error: "Could not load cards" });
  }
});

const germanCollator = new Intl.Collator("de", { sensitivity: "accent" });

function compareGermanWords(a: string, b: string) {
  const result = germanCollator.compare(a, b);
  if (result !== 0) return result;

  const aUpper = a[0] === a[0]?.toLocaleUpperCase("de");
  const bUpper = b[0] === b[0]?.toLocaleUpperCase("de");
  if (aUpper !== bUpper) return aUpper ? -1 : 1;

  return a.localeCompare(b, "de");
}

// POST /api/cards: the new card belongs to me
cardsRouter.post("/", async (req, res) => {
  const parsed = cardInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: z.flattenError(parsed.error) });
    return;
  }
  const card = await CardModel.create({ ...parsed.data, owner: req.userId });
  res.status(201).json(card);
});

// DELETE /api/cards/:id: only if it's my card
cardsRouter.delete("/:id", async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    res.status(400).json({ error: "Invalid card id" });
    return;
  }
  const deleted = await CardModel.findOneAndDelete({ _id: req.params.id, owner: req.userId });
  if (!deleted) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  res.status(204).end();
});

// PATCH /api/cards/:id: only if it's my card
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

  const card = await CardModel.findOneAndUpdate({ _id: req.params.id, owner: req.userId }, update, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!card) {
    res.status(404).json({ error: "Card not found" });
    return;
  }
  res.json(card);
});