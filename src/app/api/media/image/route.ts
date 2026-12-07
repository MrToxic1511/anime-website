import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const animePrompt = `${prompt}, high quality anime style illustration, cel shaded, vibrant colors, detailed background, cinematic lighting`;

    // 1. Primary: Hugging Face free FLUX.1-schnell (fast, reliable, uses your HF_TOKEN)
    if (process.env.HF_TOKEN) {
      const hfRes = await fetch(
        'https://huggingface.co',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.HF_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ inputs: animePrompt }),
        }
      );

      if (hfRes.ok) {
        const buffer = await hfRes.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        return NextResponse.json({ imageUrl: `data:image/jpeg;base64,${base64}` });
      }
    }

    // 2. Fallback: Pollinations fetched on the server and converted to base64
    const seed = Math.floor(Math.random() * 1_000_000);
    const pollUrl = `https://pollinations.ai{encodeURIComponent(animePrompt)}?width=1024&height=576&model=flux&seed=${seed}&nologo=true`;
    const pollRes = await fetch(pollUrl);

    if (pollRes.ok) {
      const buffer = await pollRes.arrayBuffer();
      const base64 = Buffer.from(buffer).toString('base64');
      return NextResponse.json({ imageUrl: `data:image/jpeg;base64,${base64}` });
    }

    return NextResponse.json({ error: 'Image providers busy. Please try again.' }, { status: 502 });
  } catch (error) {
    console.error('Image generation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Image generation failed' },
      { status: 500 }
    );
  }
}
