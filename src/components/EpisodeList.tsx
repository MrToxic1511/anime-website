'use client';
import { useState } from 'react';
import { Play, Loader2, CheckCircle2, AlertCircle, BookOpen, Clock, ChevronRight } from 'lucide-react';
import { AnimeSeries, Episode, Act } from '@/types';
import { Button, Card } from '@/components/ui';
import { saveSeries } from '@/lib/storage';
import { sleep } from '@/lib/api-utils';
import AnimaticPlayer from './AnimaticPlayer';

interface EpisodeListProps { 
  series: AnimeSeries;
  onUpdate: (series: AnimeSeries) => void;
}

export default function EpisodeList({ series, onUpdate }: EpisodeListProps) {
  const [generatingEpisode, setGeneratingEpisode] = useState<number | null>(null);
  const [currentAct, setCurrentAct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [playingEpisode, setPlayingEpisode] = useState<Episode | null>(null);

  const generateEpisode = async (episodeNumber: number) => {
    setGeneratingEpisode(episodeNumber);
    setError(null);
    const episodeIndex = series.episodes.findIndex(e => e.number === episodeNumber);
    const updatedSeries = { ...series };
    const episode = updatedSeries.episodes[episodeIndex];

    episode.status = 'generating';
    episode.acts = [];
    episode.generationProgress = 0;

    try {
      for (let actNum = 1; actNum <= 5; actNum++) {
        setCurrentAct(actNum);

        const previousActsContext = episode.acts
          .map(a => `Act ${a.number}: ${a.scenes.map(s => s.dialogue).join(' ')}`)
          .join('\n')
          .substring(0, 1000); // Keep it within limits

        const response = await fetch('/api/generate/act', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            series: updatedSeries,
            episodeNumber,
            actNumber: actNum,
            previousActsContext
          })
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || `Failed to generate Act ${actNum}`);
        }

        const { act } = await response.json();
        episode.acts.push(act);
        episode.generationProgress = (actNum / 5) * 100;

        // Save progress to IndexedDB after each act
        await saveSeries(updatedSeries);
        onUpdate({ ...updatedSeries });

        if (actNum < 5) {
          // Mandatory 3s pause between acts to avoid rate limits
          await sleep(3000);
        }
      }

      episode.status = 'ready';
      await saveSeries(updatedSeries);
      onUpdate({ ...updatedSeries });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed');
      episode.status = 'planned'; // Reset on error
      onUpdate({ ...updatedSeries });
    } finally {
      setGeneratingEpisode(null);
      setCurrentAct(0);
    }
  };

  if (playingEpisode) {
    return (
      <div className='fixed inset-0 z-[100] bg-black'>
        <AnimaticPlayer 
          episode={playingEpisode} 
          characters={series.bible.mainCharacters}
          onClose={() => setPlayingEpisode(null)} 
        />
      </div>
    );
  }

  return (
    <div className='space-y-4'>
      <h2 className='text-xl font-bold flex items-center gap-2'><BookOpen className='w-5 h-5' /> Episode Roadmap</h2>

      {error && (
        <div className='p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-700 mb-4'>
          <AlertCircle className='w-5 h-5' />
          <p className='text-sm'>{error}</p>
        </div>
      )}

      <div className='grid gap-4'>
        {series.episodes.map((episode) => {
          const isGenerating = generatingEpisode === episode.number;
          const isReady = episode.status === 'ready';

          return (
            <Card key={episode.number} className={`p-4 transition-all ${isGenerating ? 'border-purple-400 bg-purple-50/30' : ''}`}>
              <div className='flex items-center justify-between gap-4'>
                <div className='flex-1'>
                  <div className='flex items-center gap-3 mb-1'>
                    <span className={`px-2 py-0.5 rounded text-xs font-mono ${isReady ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      EP {episode.number}
                    </span>
                    <h3 className='font-bold text-gray-800'>{episode.title}</h3>
                  </div>
                  <p className='text-sm text-gray-500 line-clamp-1'>{episode.synopsis}</p>

                  {isGenerating && (
                    <div className='mt-3 space-y-2'>
                      <div className='flex justify-between text-[10px] text-purple-600 font-medium'>
                        <span>Generating Act {currentAct} of 5...</span>
                        <span>{Math.round(episode.generationProgress)}%</span>
                      </div>
                      <div className='w-full h-1.5 bg-purple-100 rounded-full overflow-hidden'>
                        <div 
                          className='h-full bg-purple-500 transition-all duration-500' 
                          style={{ width: `${episode.generationProgress}%` }} 
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className='flex items-center gap-2'>
                  {isReady ? (
                    <Button onClick={() => setPlayingEpisode(episode)} size='sm' className='bg-green-600 hover:bg-green-700'>
                      <Play className='w-4 h-4 mr-2' /> Play Episode
                    </Button>
                  ) : (
                    <Button 
                      onClick={() => generateEpisode(episode.number)} 
                      disabled={generatingEpisode !== null}
                      size='sm'
                      variant={isGenerating ? 'outline' : 'default'}
                    >
                      {isGenerating ? (
                        <Loader2 className='w-4 h-4 animate-spin' />
                      ) : (
                        <>Generate <ChevronRight className='w-4 h-4 ml-1' /></>
                      )}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}