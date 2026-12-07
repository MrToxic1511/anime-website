# Project memory

## Product intent & audience

- AI anime story/episode generator: produces a title, synopsis, characters, and multi-episode scripts (1–24 episodes) with accompanying media.
- Media per scene: anime illustrations or animated video clips, user-selectable.
- Target flow: configure episode count and format → generate episodes sequentially → view/play per-scene media.

## Brand personality & voice

- Friendly, guided UX with clear progress cues ("Generate Next Episode (Episode X of Y)").
- Errors surfaced gracefully (e.g., friendly one-click fallback buttons instead of raw failures).

## Visual design & UX direction

- Episode count via an interactive slider (1–24, default 1) with the chosen number displayed prominently; no quick-pick buttons.
- Format toggle shown before generating: "Anime Images (Fast & Free)" vs "Animated Video".
- Strictly one-at-a-time generation: Episode 1 appears immediately, then a "Generate Next" card; optional auto-generate toggle chains remaining episodes with 3-second delays.
- Per-scene media component supports two-way conversion with a toggle between image and video versions of the same scene.
- Uses a local `Button` primitive; `icon` size variant added for player controls.
- A dedicated `AdminPanel` was removed (corrupted code, unused backend); avoid reintroducing admin/OpenAI remnants.

## Decisions, constraints & rationale

- Stack: Next.js App Router (`src/app/`), API routes under `src/app/api/`.
- Text generation: Google Gemini `gemini-2.5-flash` (replaced Claude/Anthropic and OpenAI; OpenAI lib removed).
- Media: fal.ai — `fal-ai/flux/schnell` (anime-prompted images), `fal-ai/wan/v2.1/t2v-1.3b` (text-to-video), `fal-ai/wan/v2.1/image-to-video` (image→video conversion).
- All API keys server-only via `process.env.GEMINI_API_KEY` and `process.env.FAL_KEY` in `.env` (`.env.example` documents them); never exposed to client.
- Exponential-backoff retry on HTTP 429 for all Gemini and fal.ai calls; one-click fallback button switches video → image mode on credit/rate-limit failures.
- One-at-a-time generation is deliberate to avoid 429 errors.

## Open questions & assumptions

- User has not yet added real `GEMINI_API_KEY` / `FAL_KEY` values to `.env`; app reports missing-key errors until then.
- Auto-generate delay (3s) is a chosen default; may need tuning for rate limits.
- Video credit limits on fal.ai assumed sufficient for testing; fallback exists if not.