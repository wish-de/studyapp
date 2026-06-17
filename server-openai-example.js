/**
 * Optional OpenAI backend for StudyNest.
 *
 * Why this exists:
 * - Do NOT put your OpenAI API key in index.html/app.js.
 * - Run this tiny server separately, then paste its endpoint into StudyNest Settings:
 *   http://localhost:8787/api/ai
 *
 * Setup:
 *   npm init -y
 *   npm install express cors openai dotenv
 *   echo "OPENAI_API_KEY=your_key_here" > .env
 *   node server-openai-example.js
 */

import express from "express";
import cors from "cors";
import "dotenv/config";
import OpenAI from "openai";

const app = express();
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const personaInstructions = {
  gentle: "You are a gentle bestie-style study tutor. Be encouraging, clear, and specific.",
  professor: "You are a strict but fair university professor. Be precise and point out gaps.",
  exam: "You are an exam coach. Focus on marks, structure, common mistakes, and model-answer quality.",
  simple: "You are a simple explainer. Break ideas down using plain language and examples.",
};

app.post("/api/ai", async (req, res) => {
  try {
    const { prompt, context, persona = "gentle" } = req.body || {};

    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "Missing prompt" });
    }

    const response = await client.responses.create({
      model: "gpt-5.5-mini",
      input: [
        {
          role: "system",
          content:
            `${personaInstructions[persona] || personaInstructions.gentle}\n` +
            "You are inside StudyNest, a cozy study app. Help students study from their notes. " +
            "When generating exam questions, include model answer guidance. When marking answers, give a score and improvement steps. " +
            "Never claim certainty beyond the supplied notes; say when the notes are insufficient.",
        },
        {
          role: "user",
          content: `Study context:\n${context || "No notes selected."}\n\nStudent request:\n${prompt}`,
        },
      ],
    });

    res.json({ answer: response.output_text });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "AI request failed" });
  }
});

const port = process.env.PORT || 8787;
app.listen(port, () => {
  console.log(`StudyNest AI server running on http://localhost:${port}/api/ai`);
});
