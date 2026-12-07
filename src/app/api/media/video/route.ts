import { NextRequest, NextResponse } from 'next/server';
import { callHFVideo, FriendlyError, T2V_MODEL } from '@/lib/hf';

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }
    const buffer = await callHFVideo(T2V_MODEL, {
      inputs: { prompt: `${prompt}, anime style, smooth motion, cinematic` },
    });
    return NextResponse.json({ videoBase64: Buffer.from(buffer).toString('base64'), mimeType: 'video/mp4' });
  } catch (error) {
    console.error('Video generation error:', error);
    if (error instanceof FriendlyError) {
      return NextResponse.json({ error: error.message, isQuotaError: true }, { status: 429 });
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Video generation failed' }, { status: 500 });
  }
}
