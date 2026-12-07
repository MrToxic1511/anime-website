import OpenAI from 'openai';
import { GenerationRequest, AnimeSeries, SeriesBible, Act, Episode } from '@/types';

export function getOpenAIClient(apiKey?: string): OpenAI {
  const key = apiKey || process.env.OPENAI_API_KEY || process.env.NVIDIA_API_KEY;

  if (!key) {
    throw new Error('No API key configured. Please set up your API key in Admin panel.');
  }

  // Support for Groq if key looks like one, otherwise OpenAI/NVIDIA
  const baseURL = key.startsWith('gsk_')
    ? 'https://api.groq.com/openai/v1'
    : key.startsWith('nvapi-') 
      ? 'https://integrate.api.nvidia.com/v1'
      : 'https://api.openai.com/v1';

  return new OpenAI({
    apiKey: key,
    baseURL,
    dangerouslyAllowBrowser: false,
  });
}

export async function generateSeriesBible(request: GenerationRequest): Promise<AnimeSeries> {
  const client = getOpenAIClient(request.apiKey);
  const { BIBLE_SYSTEM_PROMPT, BIBLE_USER_PROMPT } = await import('@/lib/prompts');

  const completion = await client.chat.completions.create({
    model: request.apiKey?.startsWith('gsk_') ? 'llama-3.3-70b-versatile' : (request.apiKey?.startsWith('nvapi-') ? 'meta/llama-3.1-405b-instruct' : 'gpt-4-turbo-preview'),
    messages: [
      { role: 'system', content: BIBLE_SYSTEM_PROMPT },
      { role: 'user', content: BIBLE_USER_PROMPT({
        prompt: request.prompt,
        genre: request.genre || [],
        tone: request.tone || 'Dynamic',
        episodeCount: request.episodeCount || 12
      }) },
    ],
    temperature: 0.8,
    response_format: { type: 'json_object' },
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error('No response from AI');

  const parsedBible = JSON.parse(content);

  const series: AnimeSeries = {
    id: crypto.randomUUID(),
    title: parsedBible.title,
    genre: request.genre || [],
    tone: request.tone || 'Dynamic',
    logline: parsedBible.logline,
    synopsis: parsedBible.synopsis,
    bible: {
      worldRules: parsedBible.worldRules,
      mainCharacters: parsedBible.mainCharacters,
      episodeOutlines: parsedBible.episodeOutlines,
    },
    episodes: parsedBible.episodeOutlines.map((outline: any) => ({
      number: outline.number,
      title: outline.title,
      synopsis: outline.synopsis,
      acts: [],
      status: 'planned',
      generationProgress: 0,
    })),
    totalEpisodes: request.episodeCount || 12,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  return series;
}

export async function generateEpisodeAct(
  series: AnimeSeries,
  episodeNumber: number,
  actNumber: number,
  previousActsContext: string,
  apiKey?: string
): Promise<Act> {
  const client = getOpenAIClient(apiKey);
  const { ACT_SYSTEM_PROMPT, ACT_USER_PROMPT } = await import('@/lib/prompts');

  const episode = series.episodes.find(e => e.number === episodeNumber);
  if (!episode) throw new Error(`Episode ${episodeNumber} not found`);

  const completion = await client.chat.completions.create({
    model: apiKey?.startsWith('gsk_') ? 'llama-3.3-70b-versatile' : (apiKey?.startsWith('nvapi-') ? 'meta/llama-3.1-405b-instruct' : 'gpt-4-turbo-preview'),
    messages: [
      { role: 'system', content: ACT_SYSTEM_PROMPT },
      { role: 'user', content: ACT_USER_PROMPT(series, episode, actNumber, previousActsContext) },
    ],
    temperature: 0.7,
    response_format: { type: 'json_object' },
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error('No response from AI');

  const parsedAct = JSON.parse(content);
  
  return {
    number: actNumber,
    title: parsedAct.actTitle,
    scenes: parsedAct.scenes.map((s: any) => ({
      id: crypto.randomUUID(),
      ...s
    }))
  };
}