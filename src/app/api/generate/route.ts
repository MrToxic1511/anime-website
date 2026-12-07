import { NextRequest, NextResponse } from 'next/server';
import { generateSeriesBible } from '@/lib/openai';
import { GenerationRequest } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body: GenerationRequest = await request.json();
    if (!body.prompt || body.prompt.trim().length < 10) {
      return NextResponse.json({ error: 'Prompt must be at least 10 characters' }, { status: 400 });
    }
    const series = await generateSeriesBible({
      prompt: body.prompt, 
      genre: body.genre, 
      tone: body.tone, 
      episodeCount: body.episodeCount || 12, 
      apiKey: body.apiKey,
    });
    return NextResponse.json({ series });
  } catch (error) {
    console.error('Generation error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Generation failed' }, { status: 500 });
  }
}