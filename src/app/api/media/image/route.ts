import { NextRequest, NextResponse } from 'next/server';

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID || '').trim();
    const token = (process.env.CLOUDFLARE_API_TOKEN || '').trim();

    if (!accountId || !token) {
      return NextResponse.json(
        { error: 'Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN in Vercel.' },
        { status: 500 }
      );
    }

    const animePrompt = `${prompt}, high quality anime style illustration, cel shaded, vibrant colors, detailed anime background, cinematic lighting`;

    const cfUrl = [
      'https:',
      '',
      'https://cloudflare.com',
      'client',
      'v4',
      'accounts',
      accountId,
      'ai',
      'run',
      '@cf',
      'black-forest-labs',
      'flux-1-schnell',
    ].join('/');

    const cfRes = await fetch(cfUrl, {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ prompt: animePrompt, num_steps: 4 }),
    });

    if (!cfRes.ok) {
      const errText = await cfRes.text();
      return NextResponse.json(
        { error: `Cloudflare AI (${cfRes.status}): ${errText.slice(0, 140)}` },
        { status: cfRes.status }
      );
    }

    const data = await cfRes.json();
    const b64 = data?.result?.image;
    if (!b64) {
      return NextResponse.json({ error: 'No image returned from Cloudflare AI' }, { status: 502 });
    }

    return NextResponse.json({ imageUrl: 'data:image/jpeg;base64,' + b64 });
  } catch (error) {
    const err = error as Error & { cause?: { code?: string; message?: string } };
    const causeMsg = err?.cause?.code || err?.cause?.message || '';
    const detail = err?.message
      ? `${err.message}${causeMsg ? ` [${causeMsg}]` : ''}`
      : 'Image generation failed';
    console.error('Image generation error:', detail);
    return NextResponse.json({ error: detail }, { status: 500 });
  }
}
