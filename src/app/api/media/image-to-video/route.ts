import { NextRequest, NextResponse } from 'next/server';
import { callHFVideo, FriendlyError, I2V_MODEL } from '@/lib/hf';

export const maxDuration = 300;

export async function POST(request: NextRequest) {
  try {
    const { imageUrl, prompt } = await request.json();
    if (!imageUrl || typeof imageUrl !== 'string') {
      return NextResponse.json({ error: 'Missing imageUrl' }, { status: 400 });
    }
    const buffer = await callHFVideo(I2V_MODEL, {
      inputs: { image_url: imageUrl, prompt: `${prompt}, anime style animation, smooth motion` },
    });
    return NextResponse.json({ videoBase64: Buffer.from(buffer).toString('base64'), mimeType: 'video/mp4' });
  } catch (error) {
    console.error('Image-to-video error:', error);
    if (error instanceof FriendlyError) {
      return NextResponse.json({ error: error.message, isQuotaError: true }, { status: 429 });
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Video generation failed' }, { status: 500 });
  }
}
