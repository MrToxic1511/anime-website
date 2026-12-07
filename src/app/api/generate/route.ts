import { NextRequest, NextResponse } from 'next/server';
import { generateSeriesBible } from '@/lib/gemini';
import { GenerationRequest } from '@/types';

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const body: GenerationRequest = await request.json();
    if (!body.prompt || body.prompt.trim().length < 10) {
      return NextResponse.json({ error: 'Prompt must be at least 10 characters' }, { status: 400 });
    }
    if (body.episodeCount && body.episodeCount > 24) {
      return NextResponse.json({ error: 'Episode count must be 24 or fewer' }, { status: 400 });
    }
    const series = await generateSeriesBible({
      prompt: body.prompt,
      genre: body.genre ?? [],
      tone: body.tone || 'Dynamic',
      episodeCount: Math.min(24, Math.max(1, body.episodeCount || 1)),
    });
    return NextResponse.json({ series });
  } catch (error) {
    console.error('Generation error:', error);
    const msg = error instanceof Error ? error.message : 'Generation failed';
    const isRateLimit = /rate limit|429/i.test(msg);
    return NextResponse.json({ error: msg, isRateLimit }, { status: isRateLimit ? 429 : 500 });
  }
}
