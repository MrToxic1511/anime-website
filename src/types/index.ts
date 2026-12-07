export interface Character {
  name: string;
  role: string;
  description: string;
  personality: string[];
  visualDescription: string;
  visualPrompt: string; // Locked visual prompt for consistency
}

export interface SeriesBible {
  worldRules: string;
  mainCharacters: Character[];
  episodeOutlines: {
    number: number;
    title: string;
    synopsis: string;
  }[];
}

export type MediaFormat = 'image' | 'video';

export type MediaType = 'image' | 'video';

export interface SceneMedia {
  type: MediaType;
  url: string;
}

export interface Scene {
  id: string;
  characterName?: string;
  dialogue: string;
  visualPrompt: string;
  imageUrl?: string;
  videoUrl?: string;
  activeMedia?: SceneMedia;
}

export interface Act {
  number: number;
  title: string;
  scenes: Scene[];
}

export interface Episode {
  number: number;
  title: string;
  synopsis: string;
  acts: Act[];
  status: 'planned' | 'generating' | 'ready';
  generationProgress: number; // 0 to 100
}

export interface AnimeSeries {
  id: string;
  title: string;
  genre: string[];
  tone: string;
  logline: string;
  synopsis: string;
  bible: SeriesBible;
  episodes: Episode[];
  totalEpisodes: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface GenerationRequest {
  prompt: string;
  genre?: string[];
  tone?: string;
  episodeCount?: number;
}

export interface MediaGenerationResponse {
  imageUrl?: string;
  videoUrl?: string;
  error?: string;
  isRateLimit?: boolean;
}
