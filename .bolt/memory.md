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
- Media (fal.ai fully removed): images via Pollinations.ai URL endpoint (`flux-anime`, 1024×576, no API key, effectively unlimited); video via Hugging Face free Inference API (`Wan-AI/Wan2.1-T2V-1.3B` text-to-video, `Lightricks/LTX-Video` image-to-video) using `HF_TOKEN`.
- Batch "Generate All Images" (EpisodeList.tsx, SceneMediaView.tsx sync): loops scenes lacking images across all acts per ready episode, sequential requests with 1.5s delay, auto-retry on 429 (waits longer, up to ~3 retries), Stop button halts after current scene; each image attached to scene and saved via saveSeries immediately so progress persists and is included in downloadEpisodeZip.
- Video results delivered as base64 for client playback; download button saves the currently displayed version.
- All API keys server-only via `.env` (`GEMINI_API_KEY`, `HF_TOKEN`; documented in `.env.example`); never exposed to client.
- Exponential-backoff retry on HTTP 429 for Gemini calls; missing/quota-exhausted HF_TOKEN shows a friendly message while image mode keeps working.
- One-at-a-time and paced batch generation are deliberate to avoid rate-limit errors.

## Open questions & assumptions

- `GEMINI_API_KEY` may not yet be set; app reports missing-key errors until then. `HF_TOKEN` is a required user-provided free token from huggingface.co/settings/tokens.
- Free HF video models are shared/cold-started: first video per session may take 1–2 minutes; daily free quota assumed sufficient for testing.
- Auto-generate delay (3s) and batch-image delay (1.5s) are chosen defaults; may need tuning for rate limits.