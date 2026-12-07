import { NextRequest, NextResponse } from 'next/server';
import { generateEpisodeAct } from '@/lib/openai';

export async function POST(request: NextRequest) {
  try {
    const { series, episodeNumber, actNumber, previousActsContext, apiKey } = await request.json();
    
    if (!series || !episodeNumber || !actNumber) {
      return NextResponse.json({ error: 'Missing required parameters' }, { status: 400 });
    }

    const act = await generateEpisodeAct(
      series,
      episodeNumber,
      actNumber,
      previousActsContext || '',
      apiKey
    );

    return NextResponse.json({ act });
  } catch (error) {
    console.error('Act generation error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Act generation failed' }, { status: 500 });
  }
}
