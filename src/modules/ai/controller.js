import { generateBatchDescription, runHarvestAssistant } from "./service.js";

export async function chatWithAssistant(req, res) {
  try {
    const reply = await runHarvestAssistant(req.body?.messages);
    res.status(200).json({ reply });
  } catch (error) {
    console.error("AI assistant error:", error.message);
    res.status(error.statusCode || 500).json({
      message: error.message || "AI assistant is temporarily unavailable",
    });
  }
}

export async function writeBatchDescription(req, res) {
  try {
    const description = await generateBatchDescription(req.body || {});
    res.status(200).json({ description });
  } catch (error) {
    console.error("AI description error:", error.message);
    res.status(error.statusCode || 500).json({
      message: error.message || "Could not generate description",
    });
  }
}
