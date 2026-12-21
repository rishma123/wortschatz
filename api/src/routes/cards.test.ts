import { describe, it, expect, beforeAll, afterAll } from "vitest";
import express from "express";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";
import { requireAuth } from "../middleware/auth.js";
import { cardsRouter } from "./cards.js";
import { CardModel } from "../models/card.js";

const SECRET = "test-secret";
const userA = new mongoose.Types.ObjectId();
const userB = new mongoose.Types.ObjectId();
const tokenFor = (id: mongoose.Types.ObjectId, secret = SECRET) =>
  jwt.sign({}, secret, { subject: id.toString() });

let mongo: MongoMemoryServer;
let server: Server;
let baseUrl: string;

// Same wiring as server.ts, without connecting to the real DB or listening on 3000
beforeAll(async () => {
  process.env.JWT_SECRET = SECRET;
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  await CardModel.create([
    { owner: userA, word: "Haus", type: "noun", meaning: "house" },
    { owner: userA, word: "gehen", type: "verb", meaning: "to go" },
    { owner: userB, word: "Hund", type: "noun", meaning: "dog" },
  ]);
  const app = express();
  app.use(express.json());
  app.use("/api/cards", requireAuth, cardsRouter);
  server = app.listen(0); // 0 = any free port
  await once(server, "listening");
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/cards`;
}, 120_000); // first run downloads a mongod binary

afterAll(async () => {
  server?.close();
  await mongoose.disconnect();
  await mongo?.stop();
});

function get(query = "", token: string | null = tokenFor(userA)) {
  return fetch(baseUrl + query, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
}
const words = (cards: { word: string }[]) => cards.map((c) => c.word).sort();

describe("GET /api/cards", () => {
  it("without type returns all of my cards", async () => {
    const res = await get();
    expect(res.status).toBe(200);
    expect(words(await res.json())).toEqual(["Haus", "gehen"]);
  });

  it("?type=noun returns only my nouns, never another user's", async () => {
    const res = await get("?type=noun");
    expect(res.status).toBe(200);
    expect(words(await res.json())).toEqual(["Haus"]); // user B's "Hund" is a noun too
  });

  it("isolation works the other way round too", async () => {
    const res = await get("?type=noun", tokenFor(userB));
    expect(words(await res.json())).toEqual(["Hund"]);
  });

  it("valid type with no matches returns 200 []", async () => {
    const res = await get("?type=phrase");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
  });

  it("sort=oldest and sort=newest return cards in the requested date order", async () => {
    const older = await CardModel.create({
      owner: userA,
      word: "Sort older",
      type: "noun",
      meaning: "older",
      createdAt: new Date("2020-01-01T00:00:00Z"),
      updatedAt: new Date("2020-01-01T00:00:00Z"),
    });
    const newer = await CardModel.create({
      owner: userA,
      word: "Sort newer",
      type: "noun",
      meaning: "newer",
      createdAt: new Date("2021-01-01T00:00:00Z"),
      updatedAt: new Date("2021-01-01T00:00:00Z"),
    });

    try {
      const oldest = await get("?sort=oldest");
      const oldestWords = (await oldest.json() as { word: string }[]).map((card) => card.word);
      expect(oldestWords.indexOf(older.word)).toBeLessThan(oldestWords.indexOf(newer.word));

      const newest = await get("?sort=newest");
      const newestWords = (await newest.json() as { word: string }[]).map((card) => card.word);
      expect(newestWords.indexOf(newer.word)).toBeLessThan(newestWords.indexOf(older.word));

      const defaultNewest = await get();
      const defaultNewestWords = (await defaultNewest.json() as { word: string }[]).map((card) => card.word);
      expect(defaultNewestWords.indexOf(newer.word)).toBeLessThan(defaultNewestWords.indexOf(older.word));
    } finally {
      await CardModel.deleteMany({ _id: { $in: [older._id, newer._id] } });
    }
  });

  it("sort=az uses German dictionary order and is case-insensitive", async () => {
    const wordsForTest = ["Apfel", "apfel", "Äpfel", "Baum"];
    const created = await CardModel.create(
      wordsForTest.map((word) => ({
        owner: userA,
        word,
        type: "noun",
        meaning: word,
      })),
    );

    try {
      const res = await get("?type=noun&sort=az");
      expect(res.status).toBe(200);
      const responseWords = (await res.json() as { word: string }[]).map((card) => card.word);
      const positions = wordsForTest.map((word) => responseWords.indexOf(word));
      expect(positions).toEqual([0, 1, 2, 3]);
    } finally {
      await CardModel.deleteMany({ _id: { $in: created.map((card) => card._id) } });
    }
  });

  it("invalid sort returns 400", async () => {
    const res = await get("?sort=banana");
    expect(res.status).toBe(400);
  });

  it("invalid type returns 400 with a message about `type`", async () => {
    const res = await get("?type=banana");
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error.fieldErrors.type[0]).toMatch(/expected one of/);
  });

  it.each([
    ["empty value", "?type="],
    ["wrong case", "?type=NOUN"],
    ["repeated param (becomes an array)", "?type=noun&type=verb"],
  ])("rejects %s with 400", async (_label, query) => {
    expect((await get(query)).status).toBe(400);
  });

  it("ignores ?owner= so I can't read someone else's cards", async () => {
    const res = await get(`?owner=${userB}`);
    expect(words(await res.json())).toEqual(["Haus", "gehen"]);
  });

  it("an operator-injection attempt never leaks other users' cards", async () => {
    const res = await get("?type[$ne]=noun");
    const owners = res.ok ? (await res.json()).map((c: { owner: string }) => c.owner) : [];
    expect(owners.every((o: string) => o === userA.toString())).toBe(true);
  });

  it("without a token returns 401", async () => {
    expect((await get("?type=noun", null)).status).toBe(401);
  });

  it("with a token signed by another secret returns 401", async () => {
    expect((await get("", tokenFor(userA, "wrong-secret"))).status).toBe(401);
  });
});
