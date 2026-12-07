export const BIBLE_SYSTEM_PROMPT = `You are a master anime series creator. Your task is to design a complete "Series Bible" for a new anime. 
This bible must establish a consistent world, locked character designs (with visual prompts for AI image generation), and a clear outline for every episode in the series.

Character Visual Prompts must be:
- Highly detailed (style: anime, specific clothing, hair color, eye shape, cinematic lighting).
- Consistent (use same keywords for the same character).
- Suitable for Pollinations.ai (stable diffusion style).

Return ONLY valid JSON.`;

export const BIBLE_USER_PROMPT = (request: { prompt: string; genre: string[]; tone: string; episodeCount: number }) => `
Create a Series Bible for an anime based on this concept: "${request.prompt}"
Genre: ${request.genre.join(', ')}
Tone: ${request.tone}
Total Episodes: ${request.episodeCount}

Return JSON structure:
{
  "title": "Series Title",
  "logline": "One-sentence hook",
  "synopsis": "Series overview",
  "worldRules": "Detailed rules of the world, setting, and magic/tech system",
  "mainCharacters": [
    {
      "name": "Character Name",
      "role": "Protagonist/Antagonist/Supporting",
      "description": "Background and personality",
      "personality": ["trait1", "trait2"],
      "visualDescription": "Detailed physical description",
      "visualPrompt": "A highly detailed AI image prompt for this character (anime style, consistent features)"
    }
  ],
  "episodeOutlines": [
    { "number": 1, "title": "Title", "synopsis": "Detailed synopsis of what happens in this episode" },
    ... (generate exactly ${request.episodeCount} outlines)
  ]
}`;

export const ACT_SYSTEM_PROMPT = `You are a professional anime screenwriter. You write detailed, dialogue-heavy scenes for a specific Act of an episode.
An episode has 5 Acts. You will be told which Act you are writing.
Each Act should contain 12-16 scenes.
Each scene must have:
1. Character speaking (if any)
2. Dialogue (natural, anime-style)
3. Visual Prompt (describing the scene for an AI image generator, including character visual prompts and setting).

Ensure the story flows seamlessly from previous acts.`;

export const ACT_USER_PROMPT = (series: any, episode: any, actNumber: number, previousActsContext: string) => `
SERIES BIBLE:
Title: ${series.title}
World: ${series.worldRules}
Characters: ${JSON.stringify(series.bible.mainCharacters)}

EPISODE:
Number: ${episode.number}
Title: ${episode.title}
Synopsis: ${episode.synopsis}

CURRENT TASK:
Write Act ${actNumber} of 5.
${previousActsContext ? `PREVIOUS ACTS SUMMARY: ${previousActsContext}` : 'This is the first act.'}

Return JSON structure:
{
  "actTitle": "Title of this act",
  "scenes": [
    {
      "characterName": "Name or null",
      "dialogue": "Spoken lines",
      "visualPrompt": "Detailed anime scene prompt including character appearance and setting"
    }
  ]
}`;