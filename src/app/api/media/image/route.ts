import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const token = process.env.CLOUDFLARE_API_TOKEN;

    if (!accountId || !token) {
      return NextResponse.json(
        { error: 'Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN to .env and restart Terminal.' },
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
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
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
    console.error('Image generation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Image generation failed' },
      { status: 500 }
    );
  }
}