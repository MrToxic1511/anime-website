import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'GEMINI_API_KEY missing in .env' }, { status: 500 });
    }

    const animePrompt = `${prompt}, high quality anime style illustration, cel shaded, vibrant colors, detailed anime background, cinematic lighting, 16:9 widescreen`;

    // 1. Try Gemini native image generation (free tier supported on Google AI Studio keys)
    const geminiUrl =
      'https://' +
      'https://googleapis.com' +
      apiKey;

    const gemRes = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: animePrompt }] }],
        generationConfig: { responseModalities: ['IMAGE'] },
      }),
    });

    if (gemRes.ok) {
      const data = await gemRes.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const imgPart = parts.find((p: { inlineData?: { data?: string; mimeType?: string } }) => p.inlineData?.data);
      if (imgPart?.inlineData?.data) {
        const mime = imgPart.inlineData.mimeType || 'image/png';
        return NextResponse.json({ imageUrl: `data:${mime};base64,${imgPart.inlineData.data}` });
      }
    }

    // 2. Fallback to Imagen 3 via the same GEMINI_API_KEY
    const imagenUrl =
      'https://' +
      'https://googleapis.com' +
      apiKey;

    const imgRes = await fetch(imagenUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        instances: [{ prompt: animePrompt }],
        parameters: { sampleCount: 1, aspectRatio: '16:9' },
      }),
    });

    if (imgRes.ok) {
      const data = await imgRes.json();
      const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
      if (b64) {
        return NextResponse.json({ imageUrl: `data:image/png;base64,${b64}` });
      }
    }

    const errText = await gemRes.text();
    return NextResponse.json(
      { error: `Gemini Image (${gemRes.status}): ${errText.slice(0, 150)}` },
      { status: 502 }
    );
  } catch (error) {
    console.error('Image generation error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Image generation failed' },
      { status: 500 }
    );
  }
}