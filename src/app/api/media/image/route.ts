import { NextRequest, NextResponse } from 'next/server';
import https from 'node:https';

export const maxDuration = 60;

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const IMAGE_FLASH_MODEL = 'gemini-2.5-flash-image';

function postJsonHttps(
  hostname: string,
  path: string,
  token: string,
  payload: Record<string, unknown>
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(payload);
    const req = https.request(
      {
        hostname,
        port: 443,
        path,
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(data),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        res.on('end', () => {
          resolve({
            status: res.statusCode || 500,
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      }
    );
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

/**
 * Fallback: Google Gemini image generation using the same GEMINI_API_KEY
 * as story generation. Returns a base64 data URL so the response shape stays
 * identical to the Cloudflare path — clients can't tell which provider served the image.
 */
async function fetchGeminiImage(animePrompt: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server — no image fallback available.');
  }

  const response = await fetch(`${GEMINI_API_BASE}/${IMAGE_FLASH_MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ parts: [{ text: animePrompt }] }],
      generationConfig: { responseModalities: ['IMAGE'] },
    }),
    signal: AbortSignal.timeout(60000),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Gemini image generation failed (${response.status}): ${body.slice(0, 200)}`);
  }

  const data = await response.json();
  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const base64 = parts.find((p: { inlineData?: { data?: string } }) => p.inlineData)?.inlineData?.data;
  if (!base64) throw new Error('Gemini image generation returned no image.');
  return `data:image/png;base64,${base64}`;
}

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const animePrompt = `${prompt}, high quality anime style illustration, cel shaded, vibrant colors, detailed anime background, cinematic lighting`;

    const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID || '').replace(/[^a-zA-Z0-9_-]/g, '');
    const token = (process.env.CLOUDFLARE_API_TOKEN || '').trim();

    if (accountId && token) {
      const apiPath = `/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`;
      const maxRetries = 2;

      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        const cfRes = await postJsonHttps('api.cloudflare.com', apiPath, token, {
          prompt: animePrompt,
          steps: 4,
        });

        if (cfRes.status >= 200 && cfRes.status < 300) {
          try {
            const parsed = JSON.parse(cfRes.body);
            const b64 = parsed?.result?.image;
            if (b64) {
              return NextResponse.json({ imageUrl: 'data:image/jpeg;base64,' + b64 });
            }
          } catch {
            // Fall through to fallback
          }
          break;
        }

        const quotaHit = cfRes.status === 429 || /quota|neurons|balance|limit/i.test(cfRes.body);
        if (quotaHit || attempt === maxRetries) break;

        // Exponential backoff before retrying transient Cloudflare failures
        await new Promise((r) => setTimeout(r, 2000 * Math.pow(2, attempt)));
      }
    }

    // Cloudflare missing, rate limited, quota exhausted, or failed after retries
    const fallbackUrl = await fetchGeminiImage(animePrompt);
    return NextResponse.json({ imageUrl: fallbackUrl, fallback: true });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Image generation failed';
    console.error('Image generation error:', detail);
    return NextResponse.json({ error: detail }, { status: 500 });
  }
}
