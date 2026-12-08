import { NextRequest, NextResponse } from 'next/server';

const HF_IMAGE_MODELS = [
  'black-forest-labs/FLUX.1-schnell',
  'stabilityai/stable-diffusion-xl-base-1.0',
];

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    if (!process.env.HF_TOKEN) {
      return NextResponse.json(
        { error: 'HF_TOKEN missing. Restart Terminal (Ctrl+C -> npm run dev).' },
        { status: 500 }
      );
    }

    const animePrompt = `${prompt}, high quality anime style illustration, cel shaded, vibrant colors, detailed background, cinematic lighting`;
    let lastError = 'Unknown error';

    for (const model of HF_IMAGE_MODELS) {
      const endpoint = 'https://router.huggingface.co/hf-inference/models/' + model;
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

      lastError = `HF ${model} (${hfRes.status}): ${(await hfRes.text()).slice(0, 140)}`;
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