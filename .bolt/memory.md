# Project memory

## Product intent & audience

- AI anime story/episode generator: produces a title, synopsis, characters, and multi-episode scripts (1–24 episodes) with accompanying media.
- Media per scene: anime illustrations or animated video clips, user-selectable.
- Target flow: configure episode count and format → generate episodes sequentially → view/play per-scene media.

## Brand personality & voice

- Friendly, guided UX with clear progress cues ("Generate Next Episode (Episode X of Y)").
- Errors surfaced gracefully (e.g., friendly one-click fallback buttons instead of raw failures); quota/token issues get helpful messages, not raw failures.

## Visual design & UX direction

- Episode count via an interactive slider (1–24, default 1) with the chosen number displayed prominently; no quick-pick buttons.
- Format toggle shown before generating: "Anime Images (Fast & Free)" vs "Animated Video".
- Strictly one-at-a-time generation: Episode 1 appears immediately, then a "Generate Next" card; optional auto-generate toggle chains remaining episodes with 3-second delays.
- Scene box pattern: empty scenes show "Generate Image (Free)" and "Generate Video" side by side; after an image, "Animate into Video" appears underneath; after a video, "Generate Still Image" underneath; when both exist, an Image/Video tab toggle switches versions.
- Uses a local `Button` primitive; `icon` size variant for player controls.
- A dedicated `AdminPanel` was removed (corrupted code, unused backend); avoid reintroducing admin remnants.

## Decisions, constraints & rationale

- Stack: Next.js App Router (`src/app/`), API routes under `src/app/api/`.
- Text generation: Google Gemini `gemini-2.5-flash` (replaced Claude/Anthropic and OpenAI; OpenAI lib removed).
- Media (fal.ai fully removed): images via Pollinations.ai URL endpoint (`flux-anime` model, 1024×576, no API key, effectively unlimited); video via Hugging Face free Inference API (`Wan-AI/Wan2.1-T2V-1.3B` text-to-video, `Lightricks/LTX-Video` image-to-video) using `HF_TOKEN`.
- Video results delivered as base64 for client playback; download button saves the currently displayed version.
- All API keys server-only via `.env` (`GEMINI_API_KEY`, `HF_TOKEN`; documented in `.env.example`); never exposed to client.
- Exponential-backoff retry on HTTP 429 for Gemini calls; missing/quota-exhausted HF_TOKEN shows a friendly message while image mode keeps working.
- One-at-a-time generation is deliberate to avoid rate-limit errors.

## Open questions & assumptions

- `GEMINI_API_KEY` may not yet be set; app reports missing-key errors until then. `HF_TOKEN` is a new requirement user must add (free token from huggingface.co/settings/tokens).
- Free HF video models are shared/cold-started: first video per session may take 1–2 minutes (spinner shown); daily free quota limits are assumed sufficient for testing.
- Auto-generate delay (3s) is a chosen default; may need tuning for rate limits.