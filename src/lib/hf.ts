import { InferenceClient } from '@huggingface/inference';

export const T2V_MODEL = 'Wan-AI/Wan2.1-T2V-1.3B';
export const I2V_MODEL = 'Lightricks/LTX-Video';

export class FriendlyError extends Error {}

export async function callHFVideo(
  model: string,
  payload: { inputs: { prompt: string; image_url?: string } }
): Promise<ArrayBuffer> {
  const token = process.env.HF_TOKEN;
  if (!token) {
    throw new FriendlyError(
      'Video generation needs a Hugging Face token. Add HF_TOKEN to your .env settings.'
    );
  }

  try {
    const client = new InferenceClient(token);
    const { prompt, image_url } = payload.inputs;

    if (image_url) {
      const imgRes = await fetch(image_url);
      const imageBlob = await imgRes.blob();

      const videoBlob = await client.imageToVideo({
        model,
        inputs: imageBlob,
        parameters: { prompt },
        provider: 'auto',
      });
      return await videoBlob.arrayBuffer();
    } else {
      const videoBlob = await client.textToVideo({
        model,
        inputs: prompt,
        provider: 'auto',
      });
      return await videoBlob.arrayBuffer();
    }
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/401|403|unauthorized|token/i.test(msg)) {
      throw new FriendlyError('The Hugging Face token was rejected. Ensure HF_TOKEN has Inference Providers permission.');
    }
    if (/402|quota|credits|billing|payment/i.test(msg)) {
      throw new FriendlyError(
        'Your free Hugging Face inference credits for video are used up. Free unlimited image generation still works.'
      );
    }
    throw new FriendlyError(`Video generation failed: ${msg.slice(0, 200)}`);
  }
}