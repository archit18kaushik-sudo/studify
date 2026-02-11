require("dotenv").config({ path: __dirname + "/.env" });
console.log("🔑 Loaded Gemini Key:", process.env.GEMINI_KEY);

const express = require("express");
const cors = require("cors");
const multer = require("multer");


const { GoogleGenerativeAI } = require("@google/generative-ai");


const app = express();
app.use(cors());
app.use(express.json());
const upload = multer({ storage: multer.memoryStorage() });

const genAI = new GoogleGenerativeAI(process.env.GEMINI_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });


//  OCR + PDF / IMAGE TEXT EXTRACTOR USING GEMINI
async function extractTextFromFile(file) {
  console.log("📄 Extracting text using Gemini OCR...");

  const result = await model.generateContent([
    {
      inlineData: {
        data: file.buffer.toString("base64"),
        mimeType: file.mimetype,
      },
    },
    "Extract ALL visible readable text only. Do NOT summarize.",
  ]);

  const extracted = result.response.text();
  console.log("📄 OCR Extracted:", extracted.substring(0, 80), "...");
  return extracted;
}

//  QUIZ GENERATION ENDPOINT
// ------------------------------------------------
app.post("/generate-quiz", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const text = await extractTextFromFile(req.file);
    const count = req.body.count || 5;

    const prompt = `
      You are Studify, an AI study assistant.

      Generate EXACTLY ${count} MCQ questions from the given text.
      Difficulty: mix of easy and medium.
      Return ONLY VALID JSON — NO MARKDOWN, NO EXPLANATION.

      JSON FORMAT:
      {
        "title": "Quiz title",
        "questions": [
          {
            "question": "Question text?",
            "options": ["A", "B", "C", "D"],
            "answer": "B"
          }
        ]
      }

      TEXT:
      ${text}
    `;

    console.log("🧠 Sending to Gemini for quiz generation...");

    const reply = await model.generateContent(prompt);
    let quiz = reply.response.text();

    console.log("🔥 RAW GEMINI RESPONSE:", quiz);

  
    quiz = quiz.replace(/```json/gi, "").replace(/```/g, "").trim();

    return res.json({ quiz });
  } catch (err) {
    console.error("❌ BACKEND ERROR (/generate-quiz):", err);
    res.status(500).json({ error: err.message });
  }
});



app.post("/admin-chat", async (req, res) => {
  try {
    const { message, history } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ reply: "No message provided." });
    }

   
    let historyText = "";
    if (Array.isArray(history)) {
      historyText = history
        .map((m) =>
          `${m.sender === "user" ? "Admin" : "Assistant"}: ${m.text}`
        )
        .join("\n");
    }

    const prompt = `
      You are Studify Admin Assistant, an AI that helps teachers/admins
      create and manage quizzes and explain study materials.

      - Be concise but helpful.
      - If the admin asks about quizzes, suggest ideas or improvements.
      - If the admin uploaded content separately, assume they want help
        turning it into questions or explanations.

      Conversation so far:
      ${historyText}

      Admin: ${message}
    `;

    console.log("💬 Admin chat message:", message);

    const result = await model.generateContent(prompt);
    const aiReply = result.response.text();

    console.log("🤖 AI reply:", aiReply.substring(0, 80), "...");

    return res.json({ reply: aiReply });
  } catch (err) {
    console.error("❌ BACKEND ERROR (/admin-chat):", err);
    res.status(500).json({
      reply:
        "Sorry, there was a problem talking to the AI service. Please try again.",
    });
  }
});

// ----------------------------
app.listen(5000, () => {
  console.log("🔥 Backend running at http://localhost:5000");
});
