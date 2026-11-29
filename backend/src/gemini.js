import { GoogleGenAI, Type } from '@google/genai';

const VALID_CATEGORIES = [
  'food',
  'transport',
  'shopping',
  'bills',
  'entertainment',
  'health',
  'education',
  'travel',
  'other',
];

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    intent: {
      type: Type.STRING,
      enum: ['add_expense', 'set_budget', 'answer'],
      description: 'Use add_expense to log a purchase, set_budget to change a category budget limit, or answer for questions/advice.',
    },
    reply: {
      type: Type.STRING,
      description: 'Concise, friendly reply grounded strictly in the provided RAG financial data.',
    },
    expense: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        amount: { type: Type.NUMBER },
        category: { type: Type.STRING, enum: VALID_CATEGORIES },
        merchant: { type: Type.STRING },
        date: { type: Type.STRING, description: 'YYYY-MM-DD' },
        note: { type: Type.STRING, nullable: true },
      },
    },
    budget: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        category: { type: Type.STRING, enum: VALID_CATEGORIES },
        limit: { type: Type.NUMBER },
      },
    },
  },
  required: ['intent', 'reply'],
};

let aiClient = null;
function getClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your-gemini-api-key') return null;
  if (!aiClient) aiClient = new GoogleGenAI({ apiKey });
  return aiClient;
}

export async function generateBudgieReply(userText, ragContext) {
  const client = getClient();
  if (!client) return null;

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const systemInstruction = [
    'You are Budgie, a sharp, friendly personal finance assistant.',
    'You MUST ground every number, merchant, date, and budget figure strictly in the provided RAG_CONTEXT JSON.',
    'Never invent transactions or amounts that are not in RAG_CONTEXT.',
    `Today's date is ${ragContext.today}. If the user says "yesterday", compute the exact YYYY-MM-DD date.`,
    `Valid categories: ${VALID_CATEGORIES.join(', ')}.`,
    'Keep replies concise (1-3 sentences) and use ₹ for currency unless context specifies otherwise.',
  ].join(' ');

  const prompt = `RAG_CONTEXT:\n${JSON.stringify(ragContext)}\n\nUSER_MESSAGE:\n${userText}`;

  try {
    const response = await client.models.generateContent({
      model,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: RESPONSE_SCHEMA,
        temperature: 0.2,
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    if (!parsed.intent || !parsed.reply) return null;
    return parsed;
  } catch (err) {
    console.warn('Gemini fallback triggered:', err?.message || err);
    return null;
  }
}
