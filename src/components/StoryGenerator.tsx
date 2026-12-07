'use client';
import { useState } from 'react';
import { Button, Input, Textarea, Card } from '@/components/ui';
import { Sparkles, Loader2, AlertCircle, Calendar } from 'lucide-react';
import { GenerationRequest, AnimeSeries } from '@/types';
import { saveSeries } from '@/lib/storage';

export default function StoryGenerator({ onSeriesCreated }: { onSeriesCreated: (series: AnimeSeries) => void }) {
  const [prompt, setPrompt] = useState('');
  const [genre, setGenre] = useState<string[]>([]);
  const [tone, setTone] = useState('');
  const [episodeCount, setEpisodeCount] = useState(12);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState('');
  const [customApiKey, setCustomApiKey] = useState('');

  const genres = ['Action', 'Adventure', 'Fantasy', 'Sci-Fi', 'Mecha', 'Isekai', 'Romance', 'Slice of Life', 'Mystery', 'Horror', 'Sports', 'Supernatural', 'Cyberpunk', 'Post-Apocalyptic', 'Historical'];
  const tones = ['Dark & Gritty', 'Lighthearted & Fun', 'Emotional & Dramatic', 'Epic & Cinematic', 'Mystery & Suspense', 'Comedy & Parody', 'Psychological & Mind-Bending', 'Wholesome & Healing'];

  const handleGenerate = async () => {
    if (!prompt.trim()) { setError('Please enter a story concept'); return; }
    setIsGenerating(true); setError('');
    try {
      const response = await fetch('/api/generate', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, genre, tone, episodeCount, apiKey: customApiKey || undefined }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Generation failed');
      
      const series: AnimeSeries = data.series;
      await saveSeries(series);
      onSeriesCreated(series);
      setPrompt('');
    } catch (err) { setError(err instanceof Error ? err.message : 'Failed to generate series'); }
    finally { setIsGenerating(false); }
  };

  return (
    <Card className='p-6'>
      <div className='flex items-center gap-2 mb-4'><Sparkles className='w-6 h-6 text-purple-500' /><h2 className='text-2xl font-bold'>Start New Anime Series</h2></div>
      <p className='text-gray-500 mb-6'>Design your series bible and prepare {episodeCount} episodes</p>
      <div className='space-y-4'>
        <Textarea label='Story Concept *' placeholder='A lonely android discovers emotions through gardening in a post-apocalyptic world where plants are extinct...' value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} className='w-full' />
        <div><label className='block text-sm font-medium mb-2'>Genres</label><div className='flex flex-wrap gap-2'>{genres.map(g => (<button key={g} type='button' onClick={() => setGenre(genre.includes(g) ? genre.filter(x => x !== g) : [...genre, g])} className={`px-3 py-1 rounded-full text-sm border transition-colors ${genre.includes(g) ? 'bg-purple-600 text-white border-purple-600' : 'bg-white text-gray-600 border-gray-200 hover:border-purple-300'}`}>{g}</button>))}</div></div>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
          <Input label='Tone' placeholder='Select or type custom tone' value={tone} onChange={(e) => setTone(e.target.value)} list='tone-options' /><datalist id='tone-options'>{tones.map(t => <option key={t} value={t} />)}</datalist>
          <div>
            <label className='block text-sm font-medium mb-1 flex justify-between'>
              Episodes: {episodeCount}
              <div className='flex gap-2'>
                {[1, 12, 24].map(v => (
                  <button key={v} onClick={() => setEpisodeCount(v)} className='text-[10px] bg-gray-100 px-1.5 rounded hover:bg-purple-100 transition-colors'>{v}</button>
                ))}
              </div>
            </label>
            <input type='range' min='1' max='24' value={episodeCount} onChange={(e) => setEpisodeCount(Number(e.target.value))} className='w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-purple-600' />
          </div>
        </div>
        <div className='border-t pt-4'><label className='block text-sm font-medium mb-2 flex items-center gap-2'><Calendar className='w-4 h-4' /> Custom API Key (Optional)</label><Input type='password' placeholder='sk-... or nvapi-... or gsk_...' value={customApiKey} onChange={(e) => setCustomApiKey(e.target.value)} /><p className='text-xs text-gray-500 mt-1'>Supports OpenAI, NVIDIA, and Groq keys</p></div>
        {error && <div className='flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700'><AlertCircle className='w-5 h-5' /><span>{error}</span></div>}
        <Button onClick={handleGenerate} disabled={isGenerating || !prompt.trim()} className='w-full py-3 text-lg' size='lg'>{isGenerating ? (<><Loader2 className='w-5 h-5 mr-2 animate-spin' />Generating Series Bible...</>) : (<><Sparkles className='w-5 h-5 mr-2' />Create Series Bible</>)}</Button>
      </div>
    </Card>
  );
}