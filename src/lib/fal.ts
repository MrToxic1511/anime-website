const FAL_BASE = 'https://fal.run/fal-ai';

/**
 * Server-only: submit a fal.ai job and poll until the result is ready.
 * Retries with exponential backoff on 429 / 5xx.
 */
export async function callFal(
  modelPath: string,
  input: Record<string, unknown>,
  maxRetries = 4
): Promise<Record<string, unknown>> {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error('FAL_KEY is not configured on the server.');

  let lastError = '';

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(`${FAL_BASE}/${modelPath}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Key ${key}` },
      body: JSON.stringify(input),
    });

    if (response.ok) {
      return (await response.json()) as Record<string, unknown>;
    }

    if (response.status === 429 || response.status === 503 || response.status >= 500) {
      const retryAfter = response.headers.get('Retry-After');
      const delay = retryAfter
        ? parseInt(retryAfter, 10) * 1000
        : Math.min(60000, 4000 * Math.pow(2, attempt));
      console.warn(`[fal] rate limited (${response.status}), retry ${attempt + 1}/${maxRetries} in ${delay}ms`);
      await new Promise((r) => setTimeout(r, delay));
      lastError = `fal.ai returned ${response.status}`;
      continue;
    }

    // 422 usually means out of credits or invalid input
    const body = await response.text();
    throw new Error(body.slice(0, 300) || `fal.ai error ${response.status}`);
  }

  throw new Error(lastError || 'fal.ai request failed after retries.');
}

export async function generateAnimeImage(prompt: string): Promise<string> {
  const result = await callFal('flux/schnell', {
    prompt: `${prompt}, high quality anime style illustration, cel shaded, vibrant colors, detailed background, cinematic lighting`,
    image_size: 'landscape_16_9',
    num_inference_steps: 4,
  });
  const images = result?.images as { url?: string }[] | undefined;
  const url = images?.[0]?.url;
  if (!url) throw new Error('fal.ai returned no image.');
  return url;
}

export async function generateImageToVideo(imageUrl: string, prompt: string): Promise<string> {
  const result = await callFal('wan/v2.1/image-to-video', {
    image_url: imageUrl,
    prompt: `${prompt}, anime style animation, smooth motion`,
  });
  const video = result?.video as { url?: string } | undefined;
  const url = video?.url ?? (result?.url as string | undefined);
  if (!url) throw new Error('fal.ai returned no video.');
  return url as string;
}

export async function generateTextToVideo(prompt: string): Promise<string> {
  const result = await callFal('wan/v2.1/t2v-1.3b', {
    prompt: `${prompt}, anime style, smooth motion, cinematic`,
  });
  const video = result?.video as { url?: string } | undefined;
  const url = video?.url ?? (result?.url as string | undefined);
  if (!url) throw new Error('fal.ai returned no video.');
  return url as string;
}
