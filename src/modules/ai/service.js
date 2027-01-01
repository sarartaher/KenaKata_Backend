import { GoogleGenAI } from "@google/genai";
import { Batch } from "../batch/model.js";
import { Crop } from "../crop/model.js";

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "PASTE_YOUR_AIza_KEY_HERE") {
    const err = new Error(
      "AI service is not configured yet. Please add a valid GEMINI_API_KEY on the server."
    );
    err.statusCode = 503;
    throw err;
  }
  return new GoogleGenAI({ apiKey });
}

async function callGeminiWithFallback({
  contents,
  systemInstruction,
  maxOutputTokens = 600,
}) {
  const ai = getGeminiClient();
  const preferred = process.env.GEMINI_MODEL?.trim() || "gemini-helium";
  const models = [
    ...new Set([preferred, "gemini-helium", "gemini-3.5-flash-lite"]),
  ];

  let lastError;
  for (const model of models) {
    // 1. Try Interactions API first (supports gemini-helium and newer Flash models)
    if (ai.interactions?.create) {
      try {
        const interaction = await ai.interactions.create({
          model,
          ...(systemInstruction ? { system_instruction: systemInstruction } : {}),
          input: contents,
          store: false,
          generation_config: {
            max_output_tokens: maxOutputTokens,
          },
        });
        if (interaction?.output_text) {
          return interaction.output_text.trim();
        }
      } catch (error) {
        lastError = error;
        const msg = String(error?.message || "");
        const status = error?.status || error?.statusCode;
        if (status === 429 || msg.includes("429") || msg.toLowerCase().includes("quota")) {
          const rateErr = new Error(
            "The AI free-tier limit has been reached. Please wait a minute and try again."
          );
          rateErr.statusCode = 429;
          throw rateErr;
        }
      }
    }

    // 2. Fall back to standard generateContent API
    try {
      const result = await ai.models.generateContent({
        model,
        contents,
        config: {
          ...(systemInstruction ? { systemInstruction } : {}),
          maxOutputTokens,
        },
      });
      if (result.text) {
        return result.text.trim();
      }
    } catch (error) {
      lastError = error;
      const msg = String(error?.message || "");
      const status = error?.status || error?.statusCode;

      if (status === 429 || msg.includes("429") || msg.toLowerCase().includes("quota")) {
        const rateErr = new Error(
          "The AI free-tier limit has been reached. Please wait a minute and try again."
        );
        rateErr.statusCode = 429;
        throw rateErr;
      }

      if (status === 400 && msg.includes("API key not valid")) {
        const keyErr = new Error(
          "Server GEMINI_API_KEY is invalid. Please update it with a valid Google AI Studio key."
        );
        keyErr.statusCode = 503;
        throw keyErr;
      }
    }
  }

  const err = new Error(
    lastError?.message || "AI assistant is temporarily unavailable. Please try again shortly."
  );
  err.statusCode = 502;
  throw err;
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
    const err = new Error("Please enter a message before sending.");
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
Stay strictly on topic for KrishiHaat (harvest batches, seasonal crops, pre-ordering, storage, ripening, and recipes).
Answer using ONLY the live KrishiHaat database context below when recommending batches or prices.
Include price in BDT/kg, district, farm name, minimum order, and harvest date when recommending a batch.
Never invent fake batches, prices, or policies.
Reply in Bangla if the user writes in Bangla; otherwise reply in clear English.

ACTIVE CROPS: ${cropSummary}

OPEN HARVEST BATCHES:
${batchSummary}`;

  return callGeminiWithFallback({
    contents: conversation,
    systemInstruction,
    maxOutputTokens: 600,
  });
}

export async function generateBatchDescription({ cropName, district, notes }) {
  if (!cropName || !district) {
    const err = new Error("Crop name and district are required.");
    err.statusCode = 400;
    throw err;
  }

  const prompt = `Write a clear, honest, 2-3 sentence harvest batch description for a Bangladeshi farm-to-home pre-order listing on KrishiHaat.
Crop: ${cropName}
District: ${district}
Farm notes: ${notes || "Freshly harvested and packed at the farm."}
Keep it factual, warm, and free of exaggerated marketing hype.`;

  return callGeminiWithFallback({
    contents: prompt,
    systemInstruction:
      "You write concise, factual harvest descriptions for Bangladeshi farmer cooperatives on KrishiHaat.",
    maxOutputTokens: 220,
  });
}

export async function getCropStorageAndRecipeTips({ batchId, cropName }) {
  let targetCrop = cropName;
  let district = "";

  if (batchId) {
    const batch = await Batch.findById(batchId).lean().catch(() => null);
    if (batch) {
      targetCrop = batch.cropName || targetCrop;
      district = batch.district || "";
    }
  }

  if (!targetCrop) {
    const err = new Error("Crop name or batchId is required.");
    err.statusCode = 400;
    throw err;
  }

  const cropDoc = await Crop.findOne({ name: targetCrop }).lean().catch(() => null);

  const prompt = `Give practical advice for a KrishiHaat buyer ordering ${targetCrop}${district ? ` from ${district}` : ""}${cropDoc?.season ? ` (Season: ${cropDoc.season})` : ""}:
1. Storage & ripening tips (2-3 short bullet points)
2. Two simple Bangladeshi home recipe ideas (1 sentence each)
Keep it concise, friendly, and directly useful.`;

  return callGeminiWithFallback({
    contents: prompt,
    systemInstruction:
      "You are the KrishiHaat produce specialist giving concise storage and recipe tips for Bangladeshi seasonal harvests.",
    maxOutputTokens: 350,
  });
}
