'use client';
import { useState } from 'react';
import { Button, Input, Textarea, Card } from '@/components/ui';
import { Sparkles, Loader2, AlertCircle, Film, ImageIcon } from 'lucide-react';
import { GenerationRequest, AnimeSeries, MediaFormat } from '@/types';
import { saveSeries } from '@/lib/storage';

interface StoryGeneratorProps {
  onSeriesCreated: (series: AnimeSeries, format: MediaFormat) => void;
}

export default function StoryGenerator({ onSeriesCreated }: StoryGeneratorProps) {
  const [prompt, setPrompt] = useState('');
  const [genre, setGenre] = useState<string[]>([]);
  const [tone, setTone] = useState('');
  const [episodeCount, setEpisodeCount] = useState(1);
  const [format, setFormat] = useState<MediaFormat>('image');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');

  const genres = ['Action', 'Adventure', 'Fantasy', 'Sci-Fi', 'Mecha', 'Isekai', 'Romance', 'Slice of Life', 'Mystery', 'Horror', 'Sports', 'Supernatural', 'Cyberpunk', 'Post-Apocalyptic', 'Historical'];
  const tones = ['Dark & Gritty', 'Lighthearted & Fun', 'Emotional & Dramatic', 'Epic & Cinematic', 'Mystery & Suspense', 'Comedy & Parody', 'Psychological & Mind-Bending', 'Wholesome & Healing'];

  const handleGenerate = async () => {
    if (!prompt.trim()) { setError('Please enter a story concept'); return; }
    setIsGenerating(true); setError('');
    try {
      const payload: GenerationRequest = { prompt, genre, tone, episodeCount };
      const response = await fetch('/api/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Generation failed');

      const series: AnimeSeries = data.series;
      await saveSeries(series);
      onSeriesCreated(series, format);
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to generate series'); }
    finally { setIsGenerating(false); }
  };

  return (
    <Card className='p-6'>
      <div className='flex items-center gap-2 mb-4'><Sparkles className='w-6 h-6 text-purple-500' /><h2 className='text-2xl font-bold'>Start New Anime Series</h2></div>
      <p className='text-gray-500 mb-6'>Design your series bible, then generate episodes one at a time</p>
      <div className='space-y-4'>
        <Textarea label='Story Concept *' placeholder='A lonely android discovers emotions through gardening in a post-apocalyptic world where plants are extinct...' value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} className='w-full' />

        <div>
          <label className='block text-sm font-medium mb-2'>Visual Format</label>
          <div className='grid grid-cols-2 gap-3'>
            <button
              type='button'
              onClick={() => setFormat('image')}
              className={`flex flex-col items-start gap-1 p-4 rounded-xl border-2 text-left transition-all ${format === 'image' ? 'border-purple-600 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}`}
            >
              <ImageIcon className={`w-5 h-5 mb-1 ${format === 'image' ? 'text-purple-600' : 'text-gray-400'}`} />
              <span className='font-semibold text-sm'>Anime Images</span>
              <span className='text-xs text-gray-500'>Fast &amp; free &middot; fal.ai Flux Schnell</span>
            </button>
            <button
              type='button'
              onClick={() => setFormat('video')}
              className={`flex flex-col items-start gap-1 p-4 rounded-xl border-2 text-left transition-all ${format === 'video' ? 'border-purple-600 bg-purple-50' : 'border-gray-200 hover:border-purple-300'}`}
            >
              <Film className={`w-5 h-5 mb-1 ${format === 'video' ? 'text-purple-600' : 'text-gray-400'}`} />
              <span className='font-semibold text-sm'>Animated Video</span>
              <span className='text-xs text-gray-500'>&nbsp;fal.ai Wan 2.1 T2V</span>
            </button>
          </div>
        </div>

        <div><label className='block text-sm font-medium mb-2'>Genres</label><div className='flex flex-wrap gap-2'>{genres.map(g => (<button key={g} type='button' onClick={() => setGenre(genre.includes(g) ? genre.filter(x => x !== g) : [...genre, g])} className={`px-3 py-1 rounded-full text-sm border transition-colors ${genre.includes(g) ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-gray-600 border-gray-200 hover:border-purple-300'}`}>{g}</button>))}</div></div>

        <div>
          <Input label='Tone' placeholder='Select or type custom tone' value={tone} onChange={(e) => setTone(e.target.value)} list='tone-options' />
          <datalist id='tone-options'>{tones.map(t => <option key={t} value={t} />)}</datalist>
        </div>

        <div>
          <label className='block text-sm font-medium mb-2'>
            Episodes: <span className='text-purple-600 font-bold text-lg'>{episodeCount}</span>
          </label>
          <input
            type='range' min='1' max='24' value={episodeCount}
            onChange={(e) => setEpisodeCount(Number(e.target.value))}
            className='w-full' aria-label='Number of episodes'
          />
          <div className='flex justify-between text-[10px] text-gray-400 mt-1'>
            <span>1</span><span>12</span><span>24</span>
          </div>
          <p className='text-xs text-gray-500 mt-2'>Episodes generate one at a time to stay within rate limits.</p>
        </div>

        {error && <div className='flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700'><AlertCircle className='w-5 h-5' /><span>{error}</span></div>}
        <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className='w-full py-3 text-lg' size='lg'>{isGenerating ? (<><Loader2 className='w-5 h-5 mr-2 animate-spin' />Generating Series Bible...</>) : (<><Sparkles className='w-5 h-5 mr-2' />Create Series Bible</>)}</Button>
      </div>
    </Card>
  );
}
