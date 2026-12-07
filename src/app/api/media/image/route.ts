import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const animePrompt = `${prompt}, high quality anime style illustration, cel shaded, vibrant colors, detailed background, cinematic lighting`;

    // 1. Try Hugging Face Inference Providers first (returns base64 directly)
    if (process.env.HF_TOKEN) {
      try {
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
      } catch (hfErr) {
        console.warn('HF image fallback triggered:', hfErr);
      }
    }

    // 2. Fallback: Return Pollinations URL directly to the browser (avoids server fetch issues)
    const seed = Math.floor(Math.random() * 1_000_000);
    const pollUrl = `https://pollinations.ai{encodeURIComponent(animePrompt)}?width=1024&height=576&model=flux&seed=${seed}&nologo=true`;
    return NextResponse.json({ imageUrl: pollUrl });
  } catch (error) {
    console.error('Image generation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Image generation failed' },
      { status: 500 }
    );
  }
}
