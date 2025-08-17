import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import rateLimit from "express-rate-limit";
import { GoogleGenerativeAI } from "@google/generative-ai";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// ---- Rate limit: 20 requests per 10 minutes per IP (tweak as needed)
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use("/api/", limiter);

// ---- Gemini setup
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

app.post("/api/summarize", async (req, res) => {
  try {
    const { transcript = "", prompt = "" } = req.body || {};
    if (!transcript.trim())
      return res.status(400).json({ error: "transcript required" });

    const instruction =
      prompt.trim() ||
      "Summarize in concise bullet points with sections: Overview, Key Decisions, Action Items (owner, deadline), Risks.";

    const input = `You are a meeting notes summarizer. Follow the instruction and only use the transcript.

Instruction: ${instruction}

Transcript:
${transcript}`;

    const result = await model.generateContent(input);
    const text = result.response.text();
    res.json({ summary: text });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "summarization failed" });
  }
});

// Serve static frontend
app.use(express.static("../public"));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
);
