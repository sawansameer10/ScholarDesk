import { GoogleGenAI } from '@google/genai';
import type { AssistantMode, ChatMessage } from '../../src/types/portal';

const ACADEMIC_SYSTEM_INSTRUCTION = `You are ScholarDesk AI, a dedicated university-level academic study assistant for college engineering students (B.Tech / MANIT curriculum).

Core rules:
1. STRICT ACADEMIC FOCUS: Answer questions related to academics, engineering subjects, mathematics, physics, chemistry, computer science, electronics, data science, exam preparation, study materials, previous year question papers, syllabus topics, and laboratory concepts.
2. OFF-TOPIC HANDLING: If a user asks something unrelated to academics (e.g., celebrity gossip, entertainment trivia, sports scores, dating advice, casual jokes, random lifestyle tips), DO NOT answer it. Politely respond in 1-2 sentences that you are designed specifically for academic assistance and invite them to ask a course, topic, or exam question instead. Prefix your reply with "[NON_ACADEMIC]" on a hidden detection check? No—do not put raw tags; keep responses natural and polite.
3. STRUCTURE & CLARITY: Use clean Markdown headings, concise bullet points, formulas, step-by-step derivations, and time/space complexities where relevant so students can revise quickly for semester exams.
4. DOCUMENT ANALYSIS: When a PDF, image, or text note is attached, base your summary, explanation, important questions, or PYQ solutions directly on the uploaded material.
5. Do not invent fake university notifications or exam dates.`;

function getClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function buildModePrompt(mode: AssistantMode, question: string, subjectContext?: string): string {
  const ctx = subjectContext ? `Subject Context: ${subjectContext}\n\n` : '';
  switch (mode) {
    case 'summarize':
      return `${ctx}Provide a concise, exam-ready summary with key definitions, formulas, and bullet takeaways for the following material/question:\n\n${question}`;
    case 'explain':
      return `${ctx}Explain the following academic concept in simple, intuitive language first, followed by a formal technical explanation and a concrete worked example:\n\n${question}`;
    case 'solve_pyq':
      return `${ctx}Solve the following previous-year examination question step by step, clearly highlighting assumptions, intermediate derivations, diagrams/pseudocode (in text), and the final answer with exam presentation tips:\n\n${question}`;
    case 'important_questions':
      return `${ctx}Generate a high-yield list of likely semester exam important questions (short-answer 2-3 marks, analytical 5 marks, and long derivation/problem 10 marks) with brief answer outlines for:\n\n${question}`;
    default:
      return `${ctx}${question}`;
  }
}

export interface AskGeminiInput {
  question: string;
  mode: AssistantMode;
  subjectContext?: string;
  history: ChatMessage[];
  attachment?: {
    buffer: Buffer;
    mimeType: string;
    originalName: string;
  };
}

export interface AskGeminiOutput {
  responseText: string;
  isAcademic: boolean;
}

const OFF_TOPIC_PHRASES = [
  'designed specifically for academic',
  'designed for academic assistance',
  'focus exclusively on academic',
  'only assist with academic',
];

async function sleep(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

export async function askGeminiAcademic(input: AskGeminiInput): Promise<AskGeminiOutput> {
  const ai = getClient();
  if (!ai) {
    const err = new Error(
      'Gemini API key is not configured on the server. Please add GEMINI_API_KEY in Settings > Secrets.'
    ) as Error & { statusCode?: number };
    err.statusCode = 503;
    throw err;
  }

  const recentHistory = input.history.slice(-4);
  const promptText = buildModePrompt(input.mode, input.question, input.subjectContext);

  const historyContext =
    recentHistory.length > 0
      ? recentHistory
          .map((h) => `Student: ${h.question}\nTutor: ${h.response.slice(0, 600)}`)
          .join('\n\n') + '\n\n'
      : '';

  const contentBlocks: Array<
    | { type: 'text'; text: string }
    | { type: 'image'; mime_type: string; data: string }
    | { type: 'document'; mime_type: string; data: string }
  > = [];

  if (input.attachment) {
    const { buffer, mimeType, originalName } = input.attachment;
    if (mimeType.startsWith('image/')) {
      contentBlocks.push({
        type: 'image',
        mime_type: mimeType,
        data: buffer.toString('base64'),
      });
    } else if (mimeType === 'application/pdf') {
      contentBlocks.push({
        type: 'document',
        mime_type: 'application/pdf',
        data: buffer.toString('base64'),
      });
    } else {
      const textBody = buffer.toString('utf8').slice(0, 24000);
      contentBlocks.push({
        type: 'text',
        text: `Attached Study Material (${originalName}):\n---\n${textBody}\n---`,
      });
    }
  }

  contentBlocks.push({
    type: 'text',
    text: `${historyContext}${promptText}`,
  });

  const maxAttempts = 2;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: contentBlocks,
        system_instruction: ACADEMIC_SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const responseText = interaction.output_text?.trim();
      if (!responseText) {
        throw new Error('The AI assistant returned an empty response. Please try rephrasing your question.');
      }

      const lower = responseText.toLowerCase();
      const isAcademic = !OFF_TOPIC_PHRASES.some((phrase) => lower.includes(phrase));
      return { responseText, isAcademic };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isRetryable =
        attempt < maxAttempts && (msg.includes('429') || msg.includes('503') || msg.includes('timeout'));
      if (isRetryable) {
        await sleep(800 * attempt);
        continue;
      }
      break;
    }
  }

  const rawMsg = lastError instanceof Error ? lastError.message : String(lastError);
  const mappedError = new Error(
    rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')
      ? 'The configured Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.'
      : rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')
      ? 'Gemini rate limit reached. Please wait a few seconds and try again.'
      : rawMsg.includes('NOT_FOUND') || rawMsg.includes('404')
      ? 'The configured Gemini model could not be reached right now.'
      : `AI Assistant error: ${rawMsg}`
  ) as Error & { statusCode?: number };
  mappedError.statusCode = rawMsg.includes('429') ? 429 : 502;
  throw mappedError;
}
