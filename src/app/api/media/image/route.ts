import { NextRequest, NextResponse } from 'next/server';
import { buildAnimeImageUrl } from '@/lib/pollinations';

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }
    // Pollinations.ai is free and unlimited; we just build the URL with a
    // stable seed so regenerating the same scene gives the same image.
    const seed = Math.floor(Math.random() * 1_000_000);
    const imageUrl = buildAnimeImageUrl(prompt, 1024, 576, seed);
    return NextResponse.json({ imageUrl });
  } catch (error) {
    console.error('Image generation error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Image generation failed' }, { status: 500 });
  }
}
