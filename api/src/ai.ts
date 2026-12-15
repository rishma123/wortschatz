import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

const MODEL = "gemini-3.5-flash-lite";   // ← this decides the model

// The shape we want back from the AI
export const suggestionSchema = z.object({
  word: z.string(),
  type: z.enum(["noun", "verb", "adjective", "phrase", "other"]),
  gender: z.enum(["m", "f", "n"]).nullable(),
  plural: z.string().nullable(),
  meaning: z.string(),
  examples: z.array(z.object({ de: z.string(), en: z.string() })).min(1).max(3),
});
export type Suggestion = z.infer<typeof suggestionSchema>;

export async function suggestWord(word: string): Promise<Suggestion> {
  const ai = new GoogleGenAI({}); // created here, after .env has been loaded

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: `German word or phrase: "${word}"`,
    config: {
      systemInstruction:
        "You help a German learner make vocabulary cards. For the given word, return: " +
        "word = dictionary form without article (nouns capitalised), " +
        "type, gender (m, f or n for nouns only, otherwise null), " +
        "plural (nouns only, otherwise null), meaning = short English meaning, " +
        "examples = 2 short, simple sentences (A2 level) using the word, each with an English translation.",
      responseMimeType: "application/json",
      responseJsonSchema: z.toJSONSchema(suggestionSchema),
    },
  });

  return suggestionSchema.parse(JSON.parse(response.text ?? ""));
}