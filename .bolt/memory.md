# Project memory

## Product intent & audience

- AI anime story/episode generator: produces a title, synopsis, characters, and multi-episode scripts (1–24 episodes) with accompanying media.
- Media per scene: anime illustrations or animated video clips, user-selectable.
- Target flow: configure episode count and format → generate episodes sequentially → view/play per-scene media.

## Brand personality & voice

- Friendly, guided UX with clear progress cues ("Generate Next Episode (Episode X of Y)", "Generating image 12/73...").
- Errors surfaced gracefully (friendly one-click fallback buttons, helpful messages instead of raw failures).

## Visual design & UX direction

- Episode count via an interactive slider (1–24, default 1), number displayed prominently; no quick-pick buttons.
- Format toggle before generating: "Anime Images (Fast & Free)" vs "Animated Video".
- Strictly one-at-a-time generation: Episode 1 appears immediately, then a "Generate Next" card; optional auto-generate toggle chains remaining episodes with 3-second delays.
- Scene box pattern: empty scenes show "Generate Image (Free)" and "Generate Video" side by side; after an image, "Animate into Video" appears underneath; after a video, "Generate Still Image" underneath; when both exist, an Image/Video tab toggle switches versions.
- Ready episode cards include "Download Episode (ZIP)" plus "Generate All Images" with inline live progress and a Stop button.
- Uses a local `Button` primitive; `icon` size variant for player controls.
- A dedicated `AdminPanel` was removed (corrupted code, unused backend); avoid reintroducing admin remnants.

## Decisions, constraints & rationale

- Stack: Next.js App Router (`src/app/`), API routes under `src/app/api/`.
- Text generation: Google Gemini `gemini-2.5-flash` (replaced Claude/Anthropic and OpenAI; OpenAI lib removed).
- **Image generation (`/api/media/image`):** Cloudflare Workers AI primary; automatic retries with backoff. Fallback is a single Google Gemini `generateContent` call to `gemini-2.5-flash-image` using `GEMINI_API_KEY`, body `{ contents: [{ parts: [{ text: animePrompt }] }], generationConfig: { responseModalities: ["IMAGE"] } }`; base64 extracted from the first part containing inline image data, returned as a `data:image/png;base64,...` URL in the identical `{ imageUrl }` shape (key in env, never in code). The earlier Imagen predict endpoint 404'd and was fully removed. Single-scene and batch flows continue through Cloudflare-to-Gemini failover without interruption; no new credentials.
- **Video (fal.ai fully removed):** Hugging Face free Inference API (`Wan-AI/Wan2.1-T2V-1.3B` text-to-video, `Lightricks/LTX-Video` image-to-video) using a user-provided token.
- Batch "Generate All Images" (EpisodeList.tsx / SceneMediaView.tsx): sequential requests across all acts per ready episode, 1.5s delay, auto-retry on 429 (up to ~3), Stop button halts after current scene; each image saved immediately so progress persists and is included in downloadEpisodeZip.
- **Storage hardening (crash fix):** all series data and base64 images live exclusively in IndexedDB; the tiny "selected series ID" localStorage pointer is wrapped in try/catch so QuotaExceededError logs and skips instead of crashing. Selected series persists across reloads; "Back to Library" clears it intentionally.
- **Image compression:** batch-generated images (including fallback images) drawn to offscreen canvas, capped at 1024px wide, re-encoded as JPEG quality 0.75 before saving — keeps 70+ images under storage limits; on failure the original is kept.
- **Crash root cause fixed:** a scene with a null text field crashed the scene panel on batch refresh; now guarded for nullable scene fields.
- Video results delivered as base64 for client playback; download button saves the currently displayed version.
- All API keys server-only via `.env` (`GEMINI_API_KEY`, Cloudflare credentials, `HF_TOKEN`; documented in `.env.example`); never exposed to client.
- Exponential-backoff retry on HTTP 429 for Gemini calls; missing/quota-exhausted HF token shows a friendly message while image mode keeps working.
- One-at-a-time and paced batch generation are deliberate to avoid rate-limit errors.

## Open questions & assumptions

- `GEMINI_API_KEY` and Cloudflare credentials may not yet be set; app reports missing-key errors until then. `HF_TOKEN` is a required user-provided free token from huggingface.co/settings/tokens.
- Gemini free-tier image generation has its own daily limits; separate from Cloudflare's pool, so simultaneous exhaustion is unlikely but possible — image generation pauses until quota reset if both are exhausted same-day.
- Availability of `gemini-2.5-flash-image` on the user's key is assumed (now the sole fallback model, no Imagen backstop).
- Free HF video models are shared/cold-started: first video per session may take 1–2 minutes; daily free quota assumed sufficient for testing.
- Auto-generate delay (3s) and batch-image delay (1.5s) are chosen defaults; may need tuning for rate limits.
- Canvas-compressed JPEGs (1024px, q0.75) assumed acceptable quality trade-off for storage headroom.