import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { AiesecProgram, InterestCategory } from '../src/types/expa.js';

export interface ClassificationAndDraftResult {
  classification: InterestCategory;
  classificationReason: string;
  suggestedProgram: AiesecProgram;
  whatsappDraft: string;
}

const VALID_CATEGORIES: InterestCategory[] = ['Leadership', 'Technical', 'Others'];
const VALID_PROGRAMS: AiesecProgram[] = [
  'Global Volunteer',
  'Global Talent',
  'Global Teacher',
  'AIESEC Member',
];

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add your API key in Settings > Secrets to run AI classification and draft generation.'
    );
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function classifyAndDraftWithGemini(params: {
  name: string;
  university: string;
  interestAnswer: string;
}): Promise<ClassificationAndDraftResult> {
  const ai = getGeminiClient();

  const systemInstruction = `You are an AIESEC Local Committee lead engagement coordinator automating EXPA (AIESEC Experience Portal) signups.
Given a new registrant's name, university, and open-ended EXPA interest answer:
1. Classify their primary interest into EXACTLY one of:
   - "Leadership": desires team management, leading projects, public speaking, organizational leadership, youth empowerment, or strategic management.
   - "Technical": desires software engineering, programming, data science, product/IT, web development, automation, or technical skills.
   - "Others": general curiosity, cultural exchange, volunteering, exploring new experiences, travel, teaching, or unspecified interests.
2. Recommend the best-fit AIESEC program ("Global Volunteer", "Global Talent", "Global Teacher", or "AIESEC Member").
3. Provide a concise 1-sentence rationale explaining the classification.
4. Write a warm, concise, personalized WhatsApp draft message (2-3 sentences max, friendly and natural, no hashtags, no emojis overload).
   Important: The message is a DRAFT for human review—address the registrant by first name, reference their specific interest naturally, and invite them to reply to hear about relevant AIESEC opportunities.`;

  const prompt = `Registrant Name: ${params.name}
University: ${params.university || 'Not specified'}
EXPA Interest Answer: "${params.interestAnswer}"`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          classification: {
            type: Type.STRING,
            description: 'Must be one of: Leadership, Technical, Others',
          },
          classificationReason: {
            type: Type.STRING,
            description: 'One-sentence explanation of why this category was chosen.',
          },
          suggestedProgram: {
            type: Type.STRING,
            description:
              'Must be one of: Global Volunteer, Global Talent, Global Teacher, AIESEC Member',
          },
          whatsappDraft: {
            type: Type.STRING,
            description:
              'Personalized WhatsApp outreach draft tailored to the registrant name and interest.',
          },
        },
        required: [
          'classification',
          'classificationReason',
          'suggestedProgram',
          'whatsappDraft',
        ],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty classification response.');
  }

  let parsed: Partial<ClassificationAndDraftResult>;
  try {
    parsed = JSON.parse(rawText) as Partial<ClassificationAndDraftResult>;
  } catch {
    throw new Error(`Unable to parse structured AI output: ${rawText.slice(0, 140)}`);
  }

  const classification = VALID_CATEGORIES.includes(
    parsed.classification as InterestCategory
  )
    ? (parsed.classification as InterestCategory)
    : 'Others';

  const suggestedProgram = VALID_PROGRAMS.includes(
    parsed.suggestedProgram as AiesecProgram
  )
    ? (parsed.suggestedProgram as AiesecProgram)
    : 'AIESEC Member';

  if (!parsed.whatsappDraft || parsed.whatsappDraft.trim().length < 12) {
    throw new Error('Generated WhatsApp draft was unexpectedly short or missing.');
  }

  return {
    classification,
    classificationReason:
      parsed.classificationReason?.trim() ||
      `Matched "${params.interestAnswer}" to ${classification}.`,
    suggestedProgram,
    whatsappDraft: parsed.whatsappDraft.trim(),
  };
}
