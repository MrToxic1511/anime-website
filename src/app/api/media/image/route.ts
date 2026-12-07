import { NextRequest, NextResponse } from 'next/server';
import { generateAnimeImage } from '@/lib/fal';

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }
    const imageUrl = await generateAnimeImage(prompt);
    return NextResponse.json({ imageUrl });
  } catch (error) {
    console.error('Image generation error:', error);
    const msg = error instanceof Error ? error.message : 'Image generation failed';
    const isRateLimit = /429|rate limit|quota|credits/i.test(msg);
    return NextResponse.json({ error: msg, isRateLimit }, { status: isRateLimit ? 429 : 500 });
  }
}
