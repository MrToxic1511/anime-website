import { NextRequest, NextResponse } from 'next/server';

const PROVIDERS = [
  {
    url: 'https://' + 'router.huggingface.co/together/v1/images/generations',
    model: 'black-forest-labs/FLUX.1-schnell',
  },
  {
    url: 'https://' + 'router.huggingface.co/nebius/v1/images/generations',
    model: 'black-forest-labs/FLUX.1-schnell',
  },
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

    for (const p of PROVIDERS) {
      const hfRes = await fetch(p.url, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + process.env.HF_TOKEN,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: p.model,
          prompt: animePrompt,
          response_format: 'b64_json',
        }),
      });

      if (hfRes.ok) {
        const data = await hfRes.json();
        const b64 = data?.data?.[0]?.b64_json;
        if (b64) {
          return NextResponse.json({ imageUrl: 'data:image/jpeg;base64,' + b64 });
        }
        const url = data?.data?.[0]?.url;
        if (url) {
          return NextResponse.json({ imageUrl: url });
        }
      }

      lastError = `${p.url.split('/')[3]} (${hfRes.status}): ${(await hfRes.text()).slice(0, 140)}`;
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