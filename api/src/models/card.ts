import { Schema, model, type InferSchemaType } from "mongoose";

const cardSchema = new Schema(
  {
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    word: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ["noun", "verb", "adjective", "phrase", "other"],
    },
    gender: { type: String, enum: ["m", "f", "n"] },
    plural: { type: String },
    meaning: { type: String, required: true, trim: true },
    tags: { type: [String], default: [] },
    examples: { type: [], default: [] },
  },
  { timestamps: true }
);

export type Card = InferSchemaType<typeof cardSchema>;

export const CardModel = model("Card", cardSchema);
