import { NextRequest, NextResponse } from 'next/server';
import { generateEpisodeAct } from '@/lib/gemini';
import { AnimeSeries } from '@/types';

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const { series, episodeNumber, actNumber, previousActsContext } = await request.json();

    if (!series || !episodeNumber || !actNumber) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    const act = await generateEpisodeAct(
      series as AnimeSeries,
      episodeNumber,
      actNumber,
      previousActsContext || ''
    );

    return NextResponse.json({ act });
  } catch (error) {
    console.error('Act generation error:', error);
    const msg = error instanceof Error ? error.message : 'Act generation failed';
    const isRateLimit = /rate limit|429/i.test(msg);
    return NextResponse.json({ error: msg, isRateLimit }, { status: isRateLimit ? 429 : 500 });
  }
}
