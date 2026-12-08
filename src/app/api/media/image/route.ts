import { NextRequest, NextResponse } from 'next/server';
import https from 'node:https';

export const maxDuration = 60;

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

export async function POST(request: NextRequest) {
  try {
    const { prompt } = await request.json();
    if (!prompt || typeof prompt !== 'string') {
      return NextResponse.json({ error: 'Missing prompt' }, { status: 400 });
    }

    const accountId = (process.env.CLOUDFLARE_ACCOUNT_ID || '').replace(/[^a-zA-Z0-9_-]/g, '');
    const token = (process.env.CLOUDFLARE_API_TOKEN || '').trim();

    if (!accountId || !token) {
      return NextResponse.json(
        { error: 'Missing CLOUDFLARE_ACCOUNT_ID or CLOUDFLARE_API_TOKEN in Vercel.' },
        { status: 500 }
      );
    }

    const animePrompt = `${prompt}, high quality anime style illustration, cel shaded, vibrant colors, detailed anime background, cinematic lighting`;
    const apiPath = `/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`;

    const cfRes = await postJsonHttps('https://cloudflare.com', apiPath, token, {
      prompt: animePrompt,
      num_steps: 4,
    });

    if (cfRes.status < 200 || cfRes.status >= 300) {
      return NextResponse.json(
        { error: `Cloudflare AI (${cfRes.status}): ${cfRes.body.slice(0, 140)}` },
        { status: cfRes.status }
      );
    }

    const parsed = JSON.parse(cfRes.body);
    const b64 = parsed?.result?.image;
    if (!b64) {
      return NextResponse.json({ error: 'No image returned from Cloudflare AI' }, { status: 502 });
    }

    return NextResponse.json({ imageUrl: 'data:image/jpeg;base64,' + b64 });
  } catch (error) {
    const detail = error instanceof Error ? error.message : 'Image generation failed';
    console.error('Image generation error:', detail);
    return NextResponse.json({ error: detail }, { status: 500 });
  }
}
