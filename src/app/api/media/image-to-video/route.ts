import { NextRequest, NextResponse } from 'next/server';
import { generateImageToVideo } from '@/lib/fal';

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const { imageUrl, prompt } = await request.json();
    if (!imageUrl || typeof imageUrl !== 'string') {
      return NextResponse.json({ error: 'Missing imageUrl' }, { status: 400 });
    }
    const videoUrl = await generateImageToVideo(imageUrl, prompt || 'anime scene, smooth motion');
    return NextResponse.json({ videoUrl });
  } catch (error) {
    console.error('Image-to-video error:', error);
    const msg = error instanceof Error ? error.message : 'Video generation failed';
    const isRateLimit = /429|rate limit|quota|credits/i.test(msg);
    return NextResponse.json({ error: msg, isRateLimit }, { status: isRateLimit ? 429 : 500 });
  }
}
