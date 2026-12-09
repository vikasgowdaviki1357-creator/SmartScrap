// src/services/aiClassificationService.js
// Server-side AI scrap image classification using Google Gemini Vision API.
// Keeps GEMINI_API_KEY strictly on the backend and provides graceful fallback if unavailable.

const SUPPORTED_CATEGORIES = [
  { id: 'plastic', label: 'Plastic' },
  { id: 'paper', label: 'Paper' },
  { id: 'iron', label: 'Iron' },
  { id: 'steel', label: 'Steel' },
  { id: 'aluminium', label: 'Aluminium' },
  { id: 'copper', label: 'Copper' },
  { id: 'ewaste', label: 'E-waste' },
  { id: 'cardboard', label: 'Cardboard' },
  { id: 'other', label: 'Other' },
];

const LABEL_TO_ID = {
  plastic: 'plastic',
  paper: 'paper',
  iron: 'iron',
  steel: 'steel',
  aluminium: 'aluminium',
  aluminum: 'aluminium',
  copper: 'copper',
  'e-waste': 'ewaste',
  ewaste: 'ewaste',
  cardboard: 'cardboard',
  metal: 'iron',
  other: 'other',
};

const classifyScrapImage = async (buffer, mimeType) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return {
      aiAvailable: false,
      fallbackToManual: true,
      message: 'AI classification service is not configured. Please select the scrap category manually.',
    };
  }

  const base64Image = buffer.toString('base64');
  const model = process.env.GEMINI_VISION_MODEL || 'gemini-2.0-flash';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey.trim()}`;

  const prompt = [
    'You are an expert recyclable scrap material classifier for SmartScrap.',
    'Analyze the uploaded image and classify the primary scrap material into exactly one of these categories:',
    'Plastic, Paper, Iron, Steel, Aluminium, Copper, E-waste, Cardboard, Other.',
    'If the image is blurry, too dark, or does not clearly show scrap material, set isSupported to false and category to "Other" with low confidence.',
    'Respond ONLY with a valid JSON object matching this schema:',
    '{"category":"<one of the 9 categories>","confidence":<number between 0 and 1>,"isSupported":<boolean>,"reason":"<short 1-sentence explanation>"}',
  ].join(' ');

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType || 'image/jpeg',
                  data: base64Image,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      return {
        aiAvailable: false,
        fallbackToManual: true,
        message: 'AI classification service is temporarily unavailable. Please select a category manually.',
      };
    }

    const payload = await response.json();
    const rawText = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return {
        aiAvailable: false,
        fallbackToManual: true,
        message: 'AI did not return a classification result. Please select a category manually.',
      };
    }

    const parsed = JSON.parse(rawText);
    const rawCat = String(parsed.category || 'Other').trim();
    const normalizedKey = rawCat.toLowerCase();
    const categoryId = LABEL_TO_ID[normalizedKey] || 'other';
    const matched = SUPPORTED_CATEGORIES.find((c) => c.id === categoryId) || SUPPORTED_CATEGORIES[8];
    const confidence = Math.max(0, Math.min(1, Number(parsed.confidence) || 0));
    const isSupported = parsed.isSupported !== false && confidence >= 0.35;

    return {
      aiAvailable: true,
      fallbackToManual: false,
      unclearOrUnsupported: !isSupported,
      predictedCategory: matched.label,
      categoryId: matched.id,
      confidence,
      reason: String(parsed.reason || ''),
    };
  } catch (err) {
    clearTimeout(timeoutId);
    const isTimeout = err && err.name === 'AbortError';
    return {
      aiAvailable: false,
      fallbackToManual: true,
      message: isTimeout
        ? 'AI classification timed out. Please select the scrap category manually.'
        : 'Could not reach AI classification service. Please select the scrap category manually.',
    };
  }
};

module.exports = { classifyScrapImage, SUPPORTED_CATEGORIES };
