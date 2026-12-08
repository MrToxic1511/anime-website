import { AnimeSeries, Episode, Act } from '@/types';
import { BIBLE_SYSTEM_PROMPT, BIBLE_USER_PROMPT, ACT_SYSTEM_PROMPT, ACT_USER_PROMPT } from './prompts';

const GEMINI_URL = (model: string) =>
  ['https:', '', 'generativelanguage.googleapis.com', 'v1beta', 'models', `${model}:generateContent`].join('/');

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

/**
 * Server-only: call Google Gemini with exponential backoff retry on 429.
 */
export async function callGemini(contents: string, systemInstruction: string, maxRetries = 4): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY is not configured on the server.');

  let lastError = '';

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(GEMINI_URL(GEMINI_MODEL), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: contents }] }],
        systemInstruction: { parts: [{ text: systemInstruction }] },
        generationConfig: {
          temperature: 0.8,
          responseMimeType: 'application/json',
          maxOutputTokens: 8192,
        },
      }),
    });

    if (response.ok) {
      const data = await response.json();
      const text = data?.candidates?.[0]?.content?.parts
        ?.map((p: { text?: string }) => p.text ?? '')
        .join('');
      if (text) return text;
      lastError = 'Gemini returned an empty response.';
    } else if (response.status === 429 || response.status === 503) {
      const retryAfter = response.headers.get('Retry-After');
      const delay = retryAfter
        ? parseInt(retryAfter, 10) * 1000
        : Math.min(60000, 4000 * Math.pow(2, attempt));
      console.warn(`[gemini] rate limited, retry ${attempt + 1}/${maxRetries} in ${delay}ms`);
      await new Promise((r) => setTimeout(r, delay));
      continue;
    } else {
      const body = await response.text();
      throw new Error(`Gemini API error ${response.status}: ${body.slice(0, 300)}`);
    }
  }

  throw new Error(`Gemini rate limit persisted after retries: ${lastError || 'please try again shortly.'}`);
}

function extractJson(raw: string): Record<string, unknown> {
  const cleaned = raw.trim().replace(/^```json\s*|```$/g, '');
  const parsed = JSON.parse(cleaned);
  return Array.isArray(parsed) ? (parsed[0] as Record<string, unknown>) : (parsed as Record<string, unknown>);
}

export async function generateSeriesBible(input: {
  prompt: string;
  genre: string[];
  tone: string;
  episodeCount: number;
}): Promise<AnimeSeries> {
  const raw = await callGemini(
    BIBLE_USER_PROMPT(input),
    BIBLE_SYSTEM_PROMPT
  );
  const parsed = extractJson(raw);

  const outlinesRaw = Array.isArray(parsed.episodeOutlines)
    ? parsed.episodeOutlines
    : Array.isArray(parsed.episodes)
    ? parsed.episodes
    : [];

  const episodeOutlines = outlinesRaw.map((o: Record<string, unknown>, idx: number) => ({
    number: Number(o.number ?? idx + 1),
    title: String(o.title ?? `Episode ${idx + 1}`),
    synopsis: String(o.synopsis ?? o.summary ?? ''),
  }));

  const charactersRaw = Array.isArray(parsed.mainCharacters)
    ? parsed.mainCharacters
    : Array.isArray(parsed.characters)
    ? parsed.characters
    : [];

  const mainCharacters = charactersRaw.map((c: Record<string, unknown>) => ({
    name: String(c.name ?? 'Character'),
    role: String(c.role ?? 'Protagonist'),
    description: String(c.description ?? ''),
    personality: Array.isArray(c.personality) ? c.personality.map(String) : [],
    visualDescription: String(c.visualDescription ?? c.appearance ?? ''),
    visualPrompt: String(c.visualPrompt ?? c.visualDescription ?? ''),
  }));

  const now = new Date();
  return {
    id: crypto.randomUUID(),
    title: String(parsed.title ?? 'Untitled Anime'),
    genre: input.genre,
    tone: input.tone,
    logline: String(parsed.logline ?? ''),
    synopsis: String(parsed.synopsis ?? ''),
    bible: {
      worldRules: String(parsed.worldRules ?? ''),
      mainCharacters,
      episodeOutlines,
    },
    episodes: episodeOutlines.map((outline) => ({
      number: outline.number,
      title: outline.title,
      synopsis: outline.synopsis,
      acts: [],
      status: 'planned' as const,
      generationProgress: 0,
    })),
    totalEpisodes: input.episodeCount,
    createdAt: now,
    updatedAt: now,
  };
}

export async function generateEpisodeAct(
  series: AnimeSeries,
  episodeNumber: number,
  actNumber: number,
  previousActsContext: string
): Promise<Act> {
  const episode = series.episodes.find((e) => e.number === episodeNumber);
  if (!episode) throw new Error(`Episode ${episodeNumber} not found`);

  const raw = await callGemini(
    ACT_USER_PROMPT(series, episode, actNumber, previousActsContext),
    ACT_SYSTEM_PROMPT
  );
  const parsed = extractJson(raw);
  const nestedAct = (parsed.act as Record<string, unknown> | undefined) ?? parsed;

  const rawScenes = Array.isArray(nestedAct.scenes)
    ? nestedAct.scenes
    : Array.isArray(nestedAct.beats)
    ? nestedAct.beats
    : Array.isArray(nestedAct.shots)
    ? nestedAct.shots
    : [];

  return {
    number: actNumber,
    title: String(nestedAct.actTitle ?? nestedAct.title ?? `Act ${actNumber}`),
    scenes: rawScenes.map((s: Record<string, unknown>) => ({
      id: crypto.randomUUID(),
      characterName: s.characterName ? String(s.characterName) : undefined,
      dialogue: String(s.dialogue ?? s.narration ?? s.text ?? ''),
      visualPrompt: String(s.visualPrompt ?? s.visual ?? s.description ?? 'anime scene'),
    })),
  };
}
