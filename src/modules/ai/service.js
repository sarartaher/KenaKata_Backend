import { GoogleGenAI } from "@google/genai";
import { Batch } from "../batch/model.js";
import { Crop } from "../crop/model.js";

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const err = new Error("GEMINI_API_KEY is not configured on the server");
    err.statusCode = 500;
    throw err;
  }
  return new GoogleGenAI({ apiKey });
}

export async function runHarvestAssistant(messages = []) {
  const cleanMessages = Array.isArray(messages)
    ? messages
        .filter(
          (m) =>
            ["user", "assistant"].includes(m?.role) &&
            typeof m?.content === "string" &&
            m.content.trim().length > 0
        )
        .slice(-10)
        .map((m) => ({
          role: m.role,
          content: m.content.trim().slice(0, 1500),
        }))
    : [];

  if (!cleanMessages.length || cleanMessages.at(-1).role !== "user") {
    const err = new Error("Please send a valid message");
    err.statusCode = 400;
    throw err;
  }

  // Pull real open harvest batches and active crops from MongoDB
  const [openBatches, activeCrops] = await Promise.all([
    Batch.find({ status: "open", availableKg: { $gt: 0 } })
      .sort({ harvestDate: 1 })
      .limit(20)
      .lean(),
    Crop.find({ isActive: true }).limit(20).lean(),
  ]);

  const batchSummary = openBatches.length
    ? openBatches
        .map(
          (b) =>
            `- ${b.title} | Crop: ${b.cropName} (${b.category}) | District: ${b.district} | Farm: ${b.farmName} | Price: BDT ${b.pricePerKg}/kg | Min order: ${b.minOrderKg} kg | Available: ${b.availableKg}/${b.totalKg} kg | Delivery: BDT ${b.deliveryCharge} | Harvest: ${new Date(b.harvestDate).toISOString().slice(0, 10)}`
        )
        .join("\n")
    : "No open harvest batches right now.";

  const cropSummary = activeCrops.length
    ? activeCrops.map((c) => `${c.name} (${c.category}, ${c.season})`).join(", ")
    : "None listed.";

  const conversation = cleanMessages
    .map((m) => `${m.role === "assistant" ? "Assistant" : "Buyer"}: ${m.content}`)
    .join("\n\n");

  const systemInstruction = `You are the official KrishiHaat Harvest Assistant — a friendly farm-to-home produce expert in Bangladesh.
Answer using ONLY the live KrishiHaat database context below.
Recommend matching open batches with their price in BDT/kg, district, farm name, minimum order, and harvest date.
Also answer general produce storage/ripening/recipe tips for crops listed on KrishiHaat.
Never invent fake batches, prices, or policies.
Reply in Bangla if the user writes in Bangla; otherwise reply in clear English.

ACTIVE CROPS: ${cropSummary}

OPEN HARVEST BATCHES:
${batchSummary}`;

  const ai = getGeminiClient();
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  const result = await ai.models.generateContent({
    model,
    contents: conversation,
    config: {
      systemInstruction,
      maxOutputTokens: 600,
    },
  });

  return result.text || "Sorry, I could not generate a response right now.";
}

export async function generateBatchDescription({ cropName, district, notes }) {
  if (!cropName || !district) {
    const err = new Error("Crop name and district are required");
    err.statusCode = 400;
    throw err;
  }

  const ai = getGeminiClient();
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  const prompt = `Write a clear, honest, 2-3 sentence harvest batch description for a Bangladeshi farm-to-home pre-order listing on KrishiHaat.
Crop: ${cropName}
District: ${district}
Farm notes: ${notes || "Freshly harvested and packed at the farm."}
Keep it factual, warm, and free of exaggerated marketing hype.`;

  const result = await ai.models.generateContent({
    model,
    contents: prompt,
    config: { maxOutputTokens: 200 },
  });

  return (result.text || "").trim();
}
