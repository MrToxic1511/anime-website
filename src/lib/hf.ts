const HF_BASE = 'https://router.huggingface.co/hf-inference/models';

export const T2V_MODEL = 'Wan-AI/Wan2.1-T2V-1.3B';
export const I2V_MODEL = 'Lightricks/LTX-Video';

/**
 * Server-only: call the Hugging Face Inference API and return raw bytes.
 * Retries with exponential backoff while a model is loading (503) or rate limited (429).
 */
export async function callHFVideo(
  model: string,
  payload: Record<string, unknown>,
  maxRetries = 3
): Promise<ArrayBuffer> {
  const token = process.env.HF_TOKEN;
  if (!token) {
    throw new FriendlyError(
      'Video generation needs a free Hugging Face token. Add HF_TOKEN to the project settings — free image generation still works without it.'
    );
  }

  let lastError = '';

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const response = await fetch(`${HF_BASE}/${model}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        // HF sometimes returns JSON errors with a 200; treat as failure
        const body = await response.text();
        throw new FriendlyError(`Video model returned an error: ${body.slice(0, 200)}`);
      }
      return response.arrayBuffer();
    }

    if (response.status === 503 || response.status === 429) {
      const retryAfter = response.headers.get('Retry-After');
      const delay = retryAfter
        ? parseInt(retryAfter, 10) * 1000
        : Math.min(45000, 8000 * Math.pow(2, attempt));
      console.warn(`[hf] model loading or rate limited (${response.status}), retry ${attempt + 1}/${maxRetries} in ${delay}ms`);
      await new Promise((r) => setTimeout(r, delay));
      lastError = `model status ${response.status}`;
      continue;
    }

    const body = await response.text();
    if (response.status === 401 || response.status === 403) {
      throw new FriendlyError('The Hugging Face token was rejected. Check that HF_TOKEN is valid and has access to this model.');
    }
    if (response.status === 402 || /quota|credits|billing/i.test(body)) {
      throw new FriendlyError(
        'The free Hugging Face daily quota for video has been reached. Free unlimited image generation still works — try again tomorrow.'
      );
    }
    throw new FriendlyError(`Video generation failed (${response.status}): ${body.slice(0, 200)}`);
  }

  throw new FriendlyError(
    'The free video model is busy right now (loading or rate limited). Please try again in a moment — image generation is unaffected.'
  );
}

export class FriendlyError extends Error {}
