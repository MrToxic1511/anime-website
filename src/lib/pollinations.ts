/**
 * Pollinations.ai: free unlimited anime image generation via a plain URL (no API key).
 */
export function buildAnimeImageUrl(prompt: string, width = 1024, height = 576, seed?: number): string {
  const encoded = encodeURIComponent(`${prompt}, high quality anime style illustration, cel shaded, vibrant colors, detailed background, cinematic lighting`);
  const seedPart = seed !== undefined ? `&seed=${seed}` : '';
  return `https://pollinations.ai/${encoded}?width=${width}&height=${height}&model=flux-anime&nologo=true${seedPart}`;
}
