import {
  generateBatchDescription,
  getCropStorageAndRecipeTips,
  runHarvestAssistant,
} from "./service.js";

export async function chatWithAssistant(req, res) {
  try {
    const reply = await runHarvestAssistant(req.body?.messages);
    res.status(200).json({ reply });
  } catch (error) {
    console.error("AI assistant error:", error.message);
    res.status(error.statusCode || 500).json({
      message:
        error.message ||
        "AI assistant is temporarily unavailable. Please try again shortly.",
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
      message: error.message || "Could not generate description.",
    });
  }
}

export async function cropTips(req, res) {
  try {
    const tips = await getCropStorageAndRecipeTips(req.body || {});
    res.status(200).json({ tips });
  } catch (error) {
    console.error("AI crop tips error:", error.message);
    res.status(error.statusCode || 500).json({
      message: error.message || "Could not load storage and recipe tips.",
    });
  }
}
