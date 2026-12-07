$files = @{
    "package.json" = @"
{
  "name": "anime-story-generator",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  },
  "dependencies": {
    "next": "14.2.0",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "openai": "^4.28.0",
    "lucide-react": "^0.344.0",
    "clsx": "^2.1.0",
    "tailwind-merge": "^2.2.0"
  },
  "devDependencies": {
    "@types/node": "^20.11.0",
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "typescript": "^5.3.0",
    "tailwindcss": "^3.4.0",
    "postcss": "^8.4.0",
    "autoprefixer": "^10.4.0",
    "eslint": "^8.56.0",
    "eslint-config-next": "14.2.0"
  }
}
"@
    "tsconfig.json" = @"
{
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [{ "name": "next" }],
    "paths": { "@/*": ["./src/*"] }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
"@
    "next.config.js" = @"
/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
};
module.exports = nextConfig;
"@
    "tailwind.config.ts" = @"
import type { Config } from 'tailwindcss';
const config: Config = {
  content: ['./src/pages/**/*.{js,ts,jsx,tsx,mdx}', './src/components/**/*.{js,ts,jsx,tsx,mdx}', './src/app/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      colors: { primary: { 50: '#faf5ff', 100: '#f3e8ff', 200: '#e9d5ff', 300: '#d8b4fe', 400: '#c084fc', 500: '#a855f7', 600: '#9333ea', 700: '#7e22ce', 800: '#6b21a8', 900: '#581c87' } },
      animation: { 'fade-in': 'fadeIn 0.4s ease-out', 'slide-down': 'slideDown 0.3s ease-out' },
      keyframes: { fadeIn: { '0%': { opacity: '0', transform: 'translateY(10px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } }, slideDown: { '0%': { opacity: '0', maxHeight: '0' }, '100%': { opacity: '1', maxHeight: '500px' } } },
    },
  },
  plugins: [],
};
export default config;
"@
    "postcss.config.js" = @"
module.exports = { plugins: { tailwindcss: {}, autoprefixer: {} } };
"@
    ".env.example" = @"
# Admin password for API key management
ADMIN_PASSWORD=your-secure-password-here

# Default API key (optional - can be set via Admin UI)
# OpenAI key format: sk-...
# NVIDIA key format: nvapi-...
NVIDIA_API_KEY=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
OPENAI_API_KEY=
"@
    "src/types/index.ts" = @"
export interface Episode {
  number: number;
  title: string;
  synopsis: string;
  keyScenes: string[];
  socialMediaCaption: string;
  hashtags: string[];
  thumbnailPrompt: string;
}

export interface AnimeStory {
  id: string;
  title: string;
  genre: string[];
  logline: string;
  synopsis: string;
  mainCharacters: Character[];
  setting: string;
  tone: string;
  episodes: Episode[];
  createdAt: Date;
  apiKeyUsed?: string;
}

export interface Character {
  name: string;
  role: string;
  description: string;
  personality: string[];
  visualDescription: string;
}

export interface GenerationRequest {
  prompt: string;
  genre?: string[];
  tone?: string;
  episodeCount?: number;
  apiKey?: string;
}
"@
    "src/lib/prompts.ts" = @"
export const SYSTEM_PROMPT = \`You are a master anime storyteller and series composer. Create compelling, original anime series with deep worldbuilding, memorable characters, and episode structures perfect for social media serialization.

Each story MUST have at least 12 episodes. Each episode needs:
1. Episode title
2. Detailed synopsis (2-3 paragraphs)
3. 3-5 key visual scenes for thumbnail generation
4. Social media caption (engaging, under 2200 chars)
5. 10-15 relevant hashtags
6. Thumbnail image generation prompt

Make stories binge-worthy with cliffhangers, character arcs, and visual spectacle.\`;

export const USER_PROMPT_TEMPLATE = (request: GenerationRequest) => \`
Create an original anime series based on this concept: "\${request.prompt}"

Requirements:
- Genre: \${request.genre?.join(', ') || 'Any'}
- Tone: \${request.tone || 'Balanced mix of action, emotion, and mystery'}
- Minimum \${request.episodeCount || 12} episodes
- Each episode must be social-media ready with thumbnails and captions

Return ONLY valid JSON matching this exact structure:
{
  "title": "Series Title",
  "genre": ["Genre1", "Genre2"],
  "logline": "One-sentence hook",
  "synopsis": "2-3 paragraph series overview",
  "mainCharacters": [
    {
      "name": "Character Name",
      "role": "Protagonist/Antagonist/Supporting",
      "description": "Physical and background description",
      "personality": ["trait1", "trait2", "trait3"],
      "visualDescription": "Detailed visual description for character design"
    }
  ],
  "setting": "World/setting description",
  "tone": "Overall tone description",
  "episodes": [
    {
      "number": 1,
      "title": "Episode Title",
      "synopsis": "2-3 paragraph episode synopsis",
      "keyScenes": ["Scene 1 description", "Scene 2 description", "Scene 3 description"],
      "socialMediaCaption": "Engaging caption for Instagram/TikTok/Twitter",
      "hashtags": ["#anime", "#originalanime", ...],
      "thumbnailPrompt": "Detailed prompt for AI image generation (character focus, cinematic lighting, anime style)"
    }
  ]
}

Ensure ALL \${request.episodeCount || 12} episodes are included. Make each episode distinct with escalating stakes.\`;
"@
    "src/lib/openai.ts" = @"
import OpenAI from 'openai';
import { GenerationRequest, AnimeStory } from '@/types';

let openai: OpenAI | null = null;

export function getOpenAIClient(apiKey?: string): OpenAI {
  if (openai && !apiKey) return openai;

  const key = apiKey || process.env.OPENAI_API_KEY || process.env.NVIDIA_API_KEY;

  if (!key) {
    throw new Error('No API key configured. Please set up your API key in Admin panel.');
  }

  const baseURL = key.startsWith('nvapi-') 
    ? 'https://integrate.api.nvidia.com/v1'
    : 'https://api.openai.com/v1';

  return new OpenAI({
    apiKey: key,
    baseURL,
    dangerouslyAllowBrowser: false,
  });
}

export async function generateAnimeStory(request: GenerationRequest): Promise<AnimeStory> {
  const client = getOpenAIClient(request.apiKey);

  const { SYSTEM_PROMPT, USER_PROMPT_TEMPLATE } = await import('@/lib/prompts');

  const completion = await client.chat.completions.create({
    model: request.apiKey?.startsWith('nvapi-') ? 'meta/llama-3.1-405b-instruct' : 'gpt-4-turbo-preview',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: USER_PROMPT_TEMPLATE(request) },
    ],
    temperature: 0.8,
    max_tokens: 8000,
    response_format: { type: 'json_object' },
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error('No response from AI');

  const parsed = JSON.parse(content);

  return {
    id: crypto.randomUUID(),
    ...parsed,
    createdAt: new Date(),
    apiKeyUsed: request.apiKey?.startsWith('nvapi-') ? 'NVIDIA' : 'OpenAI',
  };
}
"@
    "src/lib/utils.ts" = @"
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
"@
    "src/app/globals.css" = @"
@tailwind base;
@tailwind components;
@tailwind utilities;

* { box-sizing: border-box; }
body { @apply text-gray-900; }

::-webkit-scrollbar { width: 8px; height: 8px; }
::-webkit-scrollbar-track { @apply bg-gray-100; }
::-webkit-scrollbar-thumb { @apply bg-gray-300 rounded-full hover:bg-gray-400; }

input[type='range'] { -webkit-appearance: none; appearance: none; background: transparent; cursor: pointer; }
input[type='range']::-webkit-slider-runnable-track { height: 6px; background: #e5e7eb; border-radius: 3px; }
input[type='range']::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 18px; height: 18px; background: #9333ea; border-radius: 50%; margin-top: -6px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); transition: transform 0.15s, box-shadow 0.15s; }
input[type='range']::-webkit-slider-thumb:hover { transform: scale(1.15); box-shadow: 0 4px 8px rgba(147, 51, 234, 0.3); }
input[type='range']::-moz-range-track { height: 6px; background: #e5e7eb; border-radius: 3px; border: none; }
input[type='range']::-moz-range-thumb { width: 18px; height: 18px; background: #9333ea; border-radius: 50%; border: none; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }

@layer utilities { .text-balance { text-wrap: balance; } }
"@
    "src/app/layout.tsx" = @"
import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Anime Story Generator',
  description: 'Generate complete anime series with 12+ episodes for social media',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang='en'><body className='antialiased'>{children}</body></html>;
}
"@
    "src/app/page.tsx" = @"
import { Metadata } from 'next';
import { Script } from 'next/script';
import Navbar from '@/components/Navbar';
import StoryGenerator from '@/components/StoryGenerator';
import AdminPanel from '@/components/AdminPanel';

export const metadata: Metadata = {
  title: 'Anime Story Generator - Create 12+ Episode Series for Social Media',
  description: 'Generate complete anime series with 12+ episodes, social media captions, hashtags, and thumbnail prompts. Perfect for content creators.',
};

export default function HomePage() {
  return (
    <div className='min-h-screen bg-gradient-to-b from-purple-50 via-white to-pink-50'>
      <Navbar />
      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12'>
        <div className='text-center mb-12'>
          <h1 className='text-4xl md:text-5xl lg:text-6xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-4'>
            Anime Story Generator
          </h1>
          <p className='text-xl text-gray-600 max-w-2xl mx-auto'>
            Create complete anime series with 12+ episodes, ready-to-post social media captions, hashtags, and AI image prompts for thumbnails.
          </p>
        </div>
        <div className='grid lg:grid-cols-3 gap-8 mb-12'>
          <div className='lg:col-span-2'><StoryGenerator /></div>
          <div className='lg:col-span-1'><AdminPanel /></div>
        </div>
        <section className='mt-16'>
          <h2 className='text-3xl font-bold text-center mb-8'>How It Works</h2>
          <div className='grid md:grid-cols-3 gap-6 max-w-5xl mx-auto'>
            {[
              { icon: '✨', title: 'Describe Your Concept', desc: 'Enter any anime idea - a sentence or a paragraph. The AI will expand it into a full series.' },
              { icon: '📖', title: 'Get 12+ Episodes', desc: 'Each episode includes synopsis, key scenes, social captions, hashtags, and thumbnail prompts.' },
              { icon: '🚀', title: 'Post & Grow', desc: 'Copy captions, download episodes, generate thumbnails. One series = weeks of content.' },
            ].map((step, i) => (
              <div key={i} className='p-6 bg-white rounded-xl border border-gray-200 hover:shadow-lg transition-shadow'>
                <div className='text-4xl mb-3'>{step.icon}</div>
                <h3 className='text-xl font-semibold mb-2'>{step.title}</h3>
                <p className='text-gray-600'>{step.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <footer className='border-t border-gray-200 py-8 mt-16'>
        <p className='text-center text-gray-500 text-sm'>Built for anime creators • Powered by AI • Not affiliated with any anime studio</p>
      </footer>
      <Script strategy='afterInteractive' dangerouslySetInnerHTML={{ __html: \`
        const style = document.createElement('style');
        style.textContent = \`
          @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
          @keyframes slideDown { from { opacity: 0; max-height: 0; } to { opacity: 1; max-height: 500px; } }
          .animate-fade-in { animation: fadeIn 0.4s ease-out; }
          .animate-slide-down { animation: slideDown 0.3s ease-out; }
        \`;
        document.head.appendChild(style);
      \` }} />
    </div>
  );
}
"@
    "src/app/api/generate/route.ts" = @"
import { NextRequest, NextResponse } from 'next/server';
import { generateAnimeStory } from '@/lib/openai';
import { GenerationRequest } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body: GenerationRequest = await request.json();
    if (!body.prompt || body.prompt.trim().length < 10) {
      return NextResponse.json({ error: 'Prompt must be at least 10 characters' }, { status: 400 });
    }
    const story = await generateAnimeStory({
      prompt: body.prompt, genre: body.genre, tone: body.tone, episodeCount: body.episodeCount || 12, apiKey: body.apiKey,
    });
    return NextResponse.json({ story });
  } catch (error) {
    console.error('Generation error:', error);
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Generation failed' }, { status: 500 });
  }
}
"@
    "src/app/api/admin/api-key/route.ts" = @"
import { NextRequest, NextResponse } from 'next/server';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
let storedApiKey = process.env.NVIDIA_API_KEY || process.env.OPENAI_API_KEY || '';

export async function POST(request: NextRequest) {
  try {
    const { password, apiKey } = await request.json();
    if (password !== ADMIN_PASSWORD) return NextResponse.json({ error: 'Invalid admin password' }, { status: 401 });
    if (!apiKey || (!apiKey.startsWith('sk-') && !apiKey.startsWith('nvapi-'))) {
      return NextResponse.json({ error: 'Invalid API key format. Use OpenAI (sk-...) or NVIDIA (nvapi-...) key' }, { status: 400 });
    }
    storedApiKey = apiKey;
    return NextResponse.json({ success: true, message: 'API key saved successfully' });
  } catch { return NextResponse.json({ error: 'Failed to save API key' }, { status: 500 }); }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const password = searchParams.get('password');
  if (password !== ADMIN_PASSWORD) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ hasKey: !!storedApiKey, keyPrefix: storedApiKey ? storedApiKey.substring(0, 7) + '...' : null });
}
"@
    "src/components/ui/Button.tsx" = @"
import { ButtonHTMLAttributes, forwardRef } from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', children, disabled, ...props }, ref) => {
    const baseStyles = 'inline-flex items-center justify-center font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
    const variants = {
      primary: 'bg-purple-600 text-white hover:bg-purple-700 focus:ring-purple-500',
      secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200 focus:ring-gray-500',
      outline: 'border-2 border-purple-600 text-purple-600 hover:bg-purple-50 focus:ring-purple-500',
      ghost: 'text-gray-600 hover:bg-gray-100 focus:ring-gray-500',
    };
    const sizes = { sm: 'px-3 py-1.5 text-sm', md: 'px-4 py-2 text-base', lg: 'px-6 py-3 text-lg' };
    return <button ref={ref} className={twMerge(baseStyles, variants[variant], sizes[size], className)} disabled={disabled} {...props}>{children}</button>;
  }
);
Button.displayName = 'Button';
"@
    "src/components/ui/Input.tsx" = @"
import { InputHTMLAttributes, forwardRef } from 'react';
import { twMerge } from 'tailwind-merge';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> { label?: string; error?: string; }

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\\s+/g, '-');
    return (
      <div className='w-full'>
        {label && <label htmlFor={inputId} className='block text-sm font-medium text-gray-700 mb-1'>{label}</label>}
        <input ref={ref} id={inputId} className={twMerge('w-full px-4 py-2.5 border rounded-lg bg-white text-gray-900 placeholder-gray-400', 'focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent', 'disabled:bg-gray-50 disabled:cursor-not-allowed', error && 'border-red-500 focus:ring-red-500', 'border-gray-300', className)} {...props} />
        {error && <p className='mt-1 text-sm text-red-600'>{error}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';
"@
    "src/components/ui/Textarea.tsx" = @"
import { TextareaHTMLAttributes, forwardRef } from 'react';
import { twMerge } from 'tailwind-merge';

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> { label?: string; error?: string; }

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\\s+/g, '-');
    return (
      <div className='w-full'>
        {label && <label htmlFor={inputId} className='block text-sm font-medium text-gray-700 mb-1'>{label}</label>}
        <textarea ref={ref} id={inputId} className={twMerge('w-full px-4 py-2.5 border rounded-lg bg-white text-gray-900 placeholder-gray-400 resize-y min-h-[100px]', 'focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent', 'disabled:bg-gray-50 disabled:cursor-not-allowed', error && 'border-red-500 focus:ring-red-500', 'border-gray-300', className)} {...props} />
        {error && <p className='mt-1 text-sm text-red-600'>{error}</p>}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';
"@
    "src/components/ui/Card.tsx" = @"
import { HTMLAttributes, forwardRef } from 'react';
import { twMerge } from 'tailwind-merge';

interface CardProps extends HTMLAttributes<HTMLDivElement> {}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, children, ...props }, ref) => <div ref={ref} className={twMerge('bg-white border border-gray-200 rounded-xl shadow-sm', className)} {...props}>{children}</div>
);
Card.displayName = 'Card';
"@
    "src/components/Navbar.tsx" = @"
import Link from 'next/link';

export default function Navbar() {
  return (
    <nav className='bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
        <div className='flex items-center justify-between h-16'>
          <Link href='/' className='flex items-center gap-2'>
            <span className='text-2xl'>✨</span>
            <span className='font-bold text-xl bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent'>AnimeStory</span>
          </Link>
          <div className='flex items-center gap-4'>
            <Link href='#' className='text-gray-600 hover:text-purple-600 text-sm font-medium'>Features</Link>
            <Link href='#' className='text-gray-600 hover:text-purple-600 text-sm font-medium'>Pricing</Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
"@
    "src/components/StoryGenerator.tsx" = @"
'use client';
import { useState } from 'react';
import { Button, Input, Textarea, Card } from '@/components/ui';
import { Sparkles, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { GenerationRequest, AnimeStory } from '@/types';

export default function StoryGenerator() {
  const [prompt, setPrompt] = useState('');
  const [genre, setGenre] = useState<string[]>([]);
  const [tone, setTone] = useState('');
  const [episodeCount, setEpisodeCount] = useState(12);
  const [isGenerating, setIsGenerating] = useState(false);
  const [story, setStory] = useState<AnimeStory | null>(null);
  const [error, setError] = useState('');
  const [customApiKey, setCustomApiKey] = useState('');

  const genres = ['Action', 'Adventure', 'Fantasy', 'Sci-Fi', 'Mecha', 'Isekai', 'Romance', 'Slice of Life', 'Mystery', 'Horror', 'Sports', 'Supernatural', 'Cyberpunk', 'Post-Apocalyptic', 'Historical'];
  const tones = ['Dark & Gritty', 'Lighthearted & Fun', 'Emotional & Dramatic', 'Epic & Cinematic', 'Mystery & Suspense', 'Comedy & Parody', 'Psychological & Mind-Bending', 'Wholesome & Healing'];

  const handleGenerate = async () => {
    if (!prompt.trim()) { setError('Please enter a story concept'); return; }
    setIsGenerating(true); setError(''); setStory(null);
    try {
      const response = await fetch('/api/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, genre, tone, episodeCount, apiKey: customApiKey || undefined }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Generation failed');
      setStory(data.story);
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to generate story'); }
    finally { setIsGenerating(false); }
  };

  return (
    <div className='max-w-4xl mx-auto space-y-6'>
      <Card className='p-6'>
        <div className='flex items-center gap-2 mb-4'><Sparkles className='w-6 h-6 text-purple-500' /><h2 className='text-2xl font-bold'>Create Your Anime Series</h2></div>
        <p className='text-gray-500 mb-6'>Describe your anime concept and get a full 12+ episode series ready for social media</p>
        <div className='space-y-4'>
          <Textarea label='Story Concept *' placeholder='A lonely android discovers emotions through gardening in a post-apocalyptic world where plants are extinct...' value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} className='w-full' />
          <div><label className='block text-sm font-medium mb-2'>Genres</label><div className='flex flex-wrap gap-2'>{genres.map(g => (<button key={g} type='button' onClick={() => setGenre(genre.includes(g) ? genre.filter(x => x !== g) : [...genre, g])} className={\`px-3 py-1 rounded-full text-sm border transition-colors \${genre.includes(g) ? 'bg-purple-600 text-white border-purple-600' : 'bg-white border-gray-300 hover:border-purple-400'}\`}>{g}</button>))}</div></div>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
            <Input label='Tone' placeholder='Select or type custom tone' value={tone} onChange={(e) => setTone(e.target.value)} list='tone-options' /><datalist id='tone-options'>{tones.map(t => <option key={t} value={t} />)}</datalist>
            <div><label className='block text-sm font-medium mb-1'>Episodes: {episodeCount}</label><input type='range' min='12' max='24' value={episodeCount} onChange={(e) => setEpisodeCount(Number(e.target.value))} className='w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600' /></div>
          </div>
          <div className='border-t pt-4'><label className='block text-sm font-medium mb-2'>Custom API Key (Optional) - Overrides admin setting</label><Input type='password' placeholder='sk-... or nvapi-...' value={customApiKey} onChange={(e) => setCustomApiKey(e.target.value)} /><p className='text-xs text-gray-500 mt-1'>Supports OpenAI (sk-...) and NVIDIA (nvapi-...) keys</p></div>
          {error && <div className='flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700'><AlertCircle className='w-5 h-5' /><span>{error}</span></div>}
          <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className='w-full py-3 text-lg' size='lg'>{isGenerating ? (<><Loader2 className='w-5 h-5 mr-2 animate-spin' />Generating {episodeCount} Episodes...</>) : (<><Sparkles className='w-5 h-5 mr-2' />Generate Anime Series</>)}</Button>
        </div>
      </Card>
      {story && <StoryResult story={story} />}
    </div>
  );
}

function StoryResult({ story }: { story: AnimeStory }) {
  return (
    <Card className='p-6 animate-fade-in'>
      <div className='flex items-start justify-between mb-4'><div><h3 className='text-2xl font-bold'>{story.title}</h3><p className='text-gray-500'>{story.logline}</p><div className='flex flex-wrap gap-2 mt-2'>{story.genre.map(g => <span key={g} className='px-2 py-1 bg-purple-100 text-purple-700 rounded text-sm'>{g}</span>)}</div></div><CheckCircle className='w-8 h-8 text-green-500' /></div>
      <div className='prose max-w-none text-gray-700 mb-6'><p>{story.synopsis}</p></div>
      <div className='border-t pt-4'><h4 className='font-semibold mb-3'>Main Characters</h4><div className='grid gap-3 md:grid-cols-2 lg:grid-cols-3'>{story.mainCharacters.map((char, i) => (<div key={i} className='p-3 bg-gray-50 rounded-lg'><h5 className='font-medium'>{char.name}</h5><p className='text-sm text-gray-600'>{char.role}</p><p className='text-xs text-gray-500 mt-1 line-clamp-2'>{char.description}</p></div>))}</div></div>
      <EpisodeList episodes={story.episodes} storyTitle={story.title} />
    </Card>
  );
}
"@
    "src/components/EpisodeList.tsx" = @"
'use client';
import { useState } from 'react';
import { Copy, Download, Eye, BookOpen, Hashtag } from 'lucide-react';
import { Episode } from '@/types';
import { Button, Card } from '@/components/ui';

interface EpisodeListProps { episodes: Episode[]; storyTitle: string; }

export default function EpisodeList({ episodes, storyTitle }: EpisodeListProps) {
  const [expandedEpisode, setExpandedEpisode] = useState<number | null>(null);
  const [copiedEpisode, setCopiedEpisode] = useState<number | null>(null);

  const copyToClipboard = (text: string, episodeNum: number) => { navigator.clipboard.writeText(text); setCopiedEpisode(episodeNum); setTimeout(() => setCopiedEpisode(null), 2000); };
  const downloadEpisode = (episode: Episode) => { const content = \`Episode \${episode.number}: \${episode.title}\n\n\${episode.synopsis}\n\n--- SOCIAL MEDIA POST ---\n\${episode.socialMediaCaption}\n\n\${episode.hashtags.join(' ')}\`; const blob = new Blob([content], { type: 'text/plain' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = \`\${storyTitle.replace(/\\s+/g, '-')}-Episode-\${episode.number}.txt\`; a.click(); URL.revokeObjectURL(url); };

  return (
    <div className='space-y-4'>
      <h4 className='font-semibold text-lg flex items-center gap-2'><BookOpen className='w-5 h-5' /> All {episodes.length} Episodes - Ready for Social Media</h4>
      <div className='space-y-3'>{episodes.map(episode => (<Card key={episode.number} className={\`p-4 transition-all \${expandedEpisode === episode.number ? 'ring-2 ring-purple-500' : ''}\`}><div className='flex items-start justify-between gap-4'><div className='flex-1 min-w-0'><div className='flex items-center gap-3 mb-2'><span className='px-2 py-1 bg-purple-600 text-white rounded-full font-mono text-sm'>EP \${episode.number.toString().padStart(2, '0')}</span><h5 className='font-semibold text-lg'>{episode.title}</h5></div><p className='text-gray-600 line-clamp-2'>{episode.synopsis}</p></div><div className='flex items-center gap-2 flex-shrink-0'><Button variant='ghost' size='sm' onClick={() => setExpandedEpisode(expandedEpisode === episode.number ? null : episode.number)}><Eye className={\`w-4 h-4 \${expandedEpisode === episode.number ? 'rotate-180' : ''}\`} /></Button><Button variant='ghost' size='sm' onClick={() => copyToClipboard(episode.socialMediaCaption, episode.number)}>{copiedEpisode === episode.number ? <span className='text-green-600 text-xs'>Copied!</span> : <Copy className='w-4 h-4' />}</Button><Button variant='ghost' size='sm' onClick={() => downloadEpisode(episode)}><Download className='w-4 h-4' /></Button></div></div>{expandedEpisode === episode.number && (<div className='mt-4 pt-4 border-t space-y-4 animate-slide-down'><div><h6 className='font-medium mb-2 flex items-center gap-2'><Hashtag className='w-4 h-4' /> Social Media Caption</h6><div className='p-3 bg-gray-50 rounded-lg'><p className='text-sm'>{episode.socialMediaCaption}</p><div className='flex flex-wrap gap-1 mt-2'>{episode.hashtags.map((tag, i) => (<span key={i} className='px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs'>{tag}</span>))}</div></div></div><div><h6 className='font-medium mb-2'>Key Scenes for Thumbnails</h6><div className='space-y-1'>{episode.keyScenes.map((scene, i) => (<div key={i} className='text-sm text-gray-600 p-2 bg-gray-50 rounded'>\${i + 1}. {scene}</div>))}</div></div><div><h6 className='font-medium mb-2'>Thumbnail Generation Prompt</h6><div className='p-3 bg-purple-50 border border-purple-200 rounded-lg'><p className='text-sm font-mono'>{episode.thumbnailPrompt}</p><Button variant='outline' size='sm' className='mt-2' onClick={() => copyToClipboard(episode.thumbnailPrompt, episode.number)}>Copy Prompt</Button></div></div></div>)}</Card>))}</div>
      <div className='mt-6 p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl'><h5 className='font-semibold mb-2'>📱 Ready to Post!</h5><ul className='text-sm text-gray-700 space-y-1'><li>• Each episode has a unique caption optimized for Instagram/TikTok/Twitter</li><li>• 10-15 targeted hashtags per episode for maximum reach</li><li>• Thumbnail prompts ready for Midjourney/DALL-E/Stable Diffusion</li><li>• Download individual episodes or copy captions with one click</li><li>• {episodes.length} episodes = {episodes.length} days of content!</li></ul></div>
    </div>
  );
}
"@
    "src/components/AdminPanel.tsx" = @"
'use client';
import { useState, useEffect } from 'react';
import { Key, Save, Loader2, Check, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { Button, Input, Card } from '@/components/ui';

export default function AdminPanel() {
  const [password, setPassword] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [keyStatus, setKeyStatus] = useState<{ hasKey: boolean; keyPrefix: string | null } | null>(null);

  const checkKeyStatus = async () => { if (!password) return; try { const res = await fetch(\`/api/admin/api-key?password=\${password}\`); if (res.ok) { const data = await res.json(); setKeyStatus(data); } } catch {} };

  useEffect(() => { const t = setTimeout(checkKeyStatus, 500); return () => clearTimeout(t); }, [password]);

  const handleSave = async () => {
    if (!apiKey || (!apiKey.startsWith('sk-') && !apiKey.startsWith('nvapi-'))) { setMessage({ type: 'error', text: 'Enter a valid OpenAI (sk-...) or NVIDIA (nvapi-...) API key' }); return; }
    setIsLoading(true); setMessage(null);
    try {
      const res = await fetch('/api/admin/api-key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password, apiKey }) });
      const data = await res.json(); if (!res.ok) throw new Error(data.error || 'Failed to save');
      setMessage({ type: 'success', text: 'API key saved successfully!' }); setApiKey(''); checkKeyStatus();
    } catch (err) { setMessage({ type: 'error', text: err instanceof Error ? err.message : 'Failed to save' }); }
    finally { setIsLoading(false); }
  };

  return (
    <Card className='p-6 max-w-md mx-auto'><div className='flex items-center gap-2 mb-6'><Key className='w-6 h-6 text-purple-500' /><h2 className='text-2xl font-bold'>Admin: API Configuration</h2></div><p className='text-gray-500 mb-6'>Configure the API key for AI story generation. Supports both OpenAI and NVIDIA APIs.</p><div className='space-y-4'><Input label='Admin Password' type='password' value={password} onChange={(e) => setPassword(e.target.value)} placeholder='Enter admin password' />{keyStatus && (<div className={\`p-3 rounded-lg \${keyStatus.hasKey ? 'bg-green-50 border border-green-200' : 'bg-yellow-50 border border-yellow-200'}\`}><div className='flex items-center justify-between'><span className='text-sm'>{keyStatus.hasKey ? <>API Key configured: <code className='ml-1'>{keyStatus.keyPrefix}</code></> : 'No API key configured'}</span></div></div>)}<div><label className='block text-sm font-medium mb-2'>New API Key {keyStatus?.hasKey ? '(will replace existing)' : ''}</label><div className='relative'><Input type={showKey ? 'text' : 'password'} value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder='sk-... or nvapi-...' className='pr-10' /><button type='button' onClick={() => setShowKey(!showKey)} className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600'>{showKey ? <EyeOff className='w-5 h-5' /> : <Eye className='w-5 h-5' />}</button></div><p className='text-xs text-gray-500 mt-1'>OpenAI keys start with <code>sk-</code>, NVIDIA keys start with <code>nvapi-</code></p></div>{message && (<div className={\`flex items-center gap-2 p-3 rounded-lg \${message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'}\`}>{message.type === 'success' ? <Check className='w-5 h-5' /> : <AlertCircle className='w-5 h-5' />}<span>{message.text}</span></div>)}<Button onClick={handleSave} disabled={isLoading || !password || !apiKey} className='w-full' size='lg'>{isLoading ? (<><Loader2 className='w-5 h-5 mr-2 animate-spin' />Saving...</>) : (<><Save className='w-5 h-5 mr-2' />Save API Key</>)}</Button><p className='text-xs text-gray-500 text-center'>Key is stored in server memory. For production, use encrypted database storage.</p></div></Card>
  );
}
"@
}

# Create all files
foreach ($file in $files.Keys) {
    $path = Join-Path $PSScriptRoot $file
    $dir = Split-Path $path -Parent
    if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
    [IO.File]::WriteAllText($path, $files[$file])
    Write-Host \"Created: $file\"
}

Write-Host \"\nAll files created! Run: npm install && npm run dev\"