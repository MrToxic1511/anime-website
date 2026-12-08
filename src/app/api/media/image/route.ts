import { NextRequest, NextResponse } from 'next/server';

const PROVIDERS = [
  'https://' + 'router.huggingface.co/wavespeed/models/black-forest-labs/FLUX.1-schnell',
  'https://' + 'router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-dev',
];

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    if (!process.env.HF_TOKEN) {
      return NextResponse.json({ error: 'HF_TOKEN missing in .env' }, { status: 500 });
    }

    const animePrompt = `${prompt}, high quality anime style illustration, cel shaded, vibrant colors, detailed background, cinematic lighting`;
    let lastError = 'Unknown error';

    for (const endpoint of PROVIDERS) {
      const hfRes = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + process.env.HF_TOKEN,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ inputs: animePrompt }),
      });

      if (hfRes.ok) {
        const buffer = await hfRes.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        return NextResponse.json({ imageUrl: 'data:image/jpeg;base64,' + base64 });
      }

      lastError = `${endpoint.split('/')[3]} (${hfRes.status}): ${(await hfRes.text()).slice(0, 140)}`;
    }

    return NextResponse.json({ error: lastError }, { status: 502 });
  } catch (error) {
    console.error('Image generation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Image generation failed' },
      { status: 500 }
    );
  }
}