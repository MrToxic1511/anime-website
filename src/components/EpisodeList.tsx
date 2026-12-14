'use client';
import { useState, useEffect, useRef } from 'react';
import { Loader2, AlertCircle, BookOpen, ChevronRight, Zap, ZapOff, Download, Play, ChevronUp, Images, Square } from 'lucide-react';
import { AnimeSeries, Episode, MediaFormat } from '@/types';
import { Button, Card } from '@/components/ui';
import { saveSeries, compressImageToDataUrl } from '@/lib/storage';
import { sleep } from '@/lib/api-utils';
import { downloadEpisodeZip } from '@/lib/download';
import SceneMediaView from './SceneMediaView';

interface EpisodeListProps {
  series: AnimeSeries;
  format: MediaFormat;
  onUpdate: (series: AnimeSeries) => void;
}

export default function EpisodeList({ series, format, onUpdate }: EpisodeListProps) {
  const [generatingEpisode, setGeneratingEpisode] = useState<number | null>(null);
  const [currentAct, setCurrentAct] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [autoGenerate, setAutoGenerate] = useState(false);
  const [downloading, setDownloading] = useState<number | null>(null);
  const [downloadProgress, setDownloadProgress] = useState('');
  const [expandedEpisodes, setExpandedEpisodes] = useState<Record<number, boolean>>({});
  const [batchEpisode, setBatchEpisode] = useState<number | null>(null);
  const [batchProgress, setBatchProgress] = useState('');
  const batchStopRef = useRef(false);
  const autoRef = useRef(false);

  const nextEpisode = series.episodes.find(e => e.status !== 'ready');
  const isBusy = generatingEpisode !== null;

  useEffect(() => { autoRef.current = autoGenerate; }, [autoGenerate]);

  const toggleEpisodeScenes = (epNumber: number) => {
    setExpandedEpisodes(prev => ({ ...prev, [epNumber]: !prev[epNumber] }));
  };

  const stopBatch = () => { batchStopRef.current = true; };

  const generateAllImages = async (episode: Episode) => {
    setBatchEpisode(episode.number);
    batchStopRef.current = false;
    setError(null);

    const updatedSeries: AnimeSeries = JSON.parse(JSON.stringify(series));
    const target = updatedSeries.episodes.find(e => e.number === episode.number);
    if (!target) return;

    const pendingScenes = target.acts.flatMap(a => a.scenes).filter(s => !s.imageUrl);
    const total = pendingScenes.length;

    try {
      for (let i = 0; i < pendingScenes.length; i++) {
        if (batchStopRef.current) {
          setBatchProgress('Stopped');
          break;
        }

        const scene = pendingScenes[i];
        setBatchProgress(`Generating image ${i + 1}/${total}...`);

        let attached = false;
        for (let attempt = 0; attempt <= 3 && !attached; attempt++) {
          const response = await fetch('/api/media/image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt: scene.visualPrompt }),
          });
          const data = await response.json();

          if (response.ok && data.imageUrl) {
            // Compress on an offscreen canvas before saving so 70+ images stay small in IndexedDB
            scene.imageUrl = await compressImageToDataUrl(data.imageUrl, 1024, 0.75);
            attached = true;
          } else if (response.status === 429 && attempt < 3) {
            const delay = 4000 * Math.pow(2, attempt);
            setBatchProgress(`Rate limited, retrying in ${Math.round(delay / 1000)}s (${i + 1}/${total})...`);
            await sleep(delay);
          } else {
            throw new Error(data.error || `Failed to generate image ${i + 1}`);
          }
        }

        // Persist after each scene so progress survives a page reload
        await saveSeries(updatedSeries);
        onUpdate(JSON.parse(JSON.stringify(updatedSeries)));

        if (i < pendingScenes.length - 1 && !batchStopRef.current) {
          await sleep(1500);
        }
      }

      await saveSeries(updatedSeries);
      onUpdate(JSON.parse(JSON.stringify(updatedSeries)));
      setBatchProgress(batchStopRef.current ? 'Stopped' : `Done — ${total} images generated`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Batch image generation failed');
      setBatchProgress('');
    } finally {
      setBatchEpisode(null);
      setTimeout(() => setBatchProgress(''), 4000);
    }
  };

  const generateEpisode = async (episodeNumber: number) => {
    setGeneratingEpisode(episodeNumber);
    setError(null);
    const updatedSeries: AnimeSeries = JSON.parse(JSON.stringify(series));
    const episode = updatedSeries.episodes.find(e => e.number === episodeNumber);
    if (!episode) return;

    episode.status = 'generating';
    episode.acts = [];
    episode.generationProgress = 0;

    try {
      for (let actNum = 1; actNum <= 5; actNum++) {
        setCurrentAct(actNum);
        const previousActsContext = episode.acts
          .map(a => `Act ${a.number}: ${a.scenes.map(s => (s.dialogue ?? '')).join(' ')}`)
          .join('\n')
          .substring(0, 1000);

        const response = await fetch('/api/generate/act', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ series: updatedSeries, episodeNumber, actNumber: actNum, previousActsContext })
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.error || `Failed to generate Act ${actNum}`);
        }

        const { act } = await response.json();
        episode.acts.push(act);
        episode.generationProgress = (actNum / 5) * 100;

        await saveSeries(updatedSeries);
        onUpdate(JSON.parse(JSON.stringify(updatedSeries)));

        if (actNum < 5) await sleep(3000);
      }

      episode.status = 'ready';
      await saveSeries(updatedSeries);
      onUpdate(JSON.parse(JSON.stringify(updatedSeries)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed');
      episode.status = 'planned';
      onUpdate(JSON.parse(JSON.stringify(updatedSeries)));
      return false;
    } finally {
      setGeneratingEpisode(null);
      setCurrentAct(0);
    }
    return true;
  };

  const generateNext = async () => {
    if (!nextEpisode || isBusy) return;
    const ok = await generateEpisode(nextEpisode.number);
    if (ok && autoRef.current) {
      await sleep(3000);
      const remaining = series.episodes.find(e => e.number > nextEpisode.number && e.status !== 'ready');
      if (remaining && autoRef.current) generateEpisode(remaining.number);
    }
  };

  const handleDownload = async (episode: Episode) => {
    setDownloading(episode.number);
    setDownloadProgress('');
    try {
      await downloadEpisodeZip({
        seriesTitle: series.title,
        episodeNumber: episode.number,
        episodeTitle: episode.title,
        synopsis: episode.synopsis,
        acts: episode.acts,
      }, (done, total) => setDownloadProgress(`Downloading media ${done}/${total}...`));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setDownloading(null);
      setDownloadProgress('');
    }
  };

  return (
    <div className='space-y-4'>
      <div className='flex items-center justify-between'>
        <h2 className='text-xl font-bold flex items-center gap-2'><BookOpen className='w-5 h-5' /> Episode Roadmap</h2>
        <button
          onClick={() => setAutoGenerate(!autoGenerate)}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border transition-colors ${autoGenerate ? 'bg-purple-100 border-purple-300 text-purple-700' : 'bg-white border-gray-200 text-gray-600'}`}
        >
          {autoGenerate ? <Zap className='w-4 h-4' /> : <ZapOff className='w-4 h-4' />}
          Auto-generate remaining: {autoGenerate ? 'ON' : 'OFF'}
        </button>
      </div>

      {error && (
        <div className='p-4 bg-red-50 border border-red-200 rounded-xl flex items-center gap-3 text-red-700'>
          <AlertCircle className='w-5 h-5' />
          <p className='text-sm'>{error}</p>
        </div>
      )}

      {!isBusy && nextEpisode && (
        <Card className='p-4 border-2 border-purple-300 bg-purple-50/40'>
          <div className='flex flex-col sm:flex-row sm:items-center justify-between gap-3'>
            <div>
              <p className='text-sm text-gray-500'>Up Next</p>
              <h3 className='font-bold text-gray-800'>
                Generate Next Episode (Episode {nextEpisode.number} of {series.totalEpisodes})
              </h3>
              <p className='text-xs text-gray-500 mt-0.5'>{nextEpisode.title} — {(nextEpisode.synopsis ?? '').slice(0, 100)}...</p>
            </div>
            <Button onClick={generateNext} className='whitespace-nowrap'>
              {generatingEpisode !== null ? <Loader2 className='w-4 h-4 animate-spin' /> : <>Generate Next Episode <ChevronRight className='w-4 h-4 ml-1' /></>}
            </Button>
          </div>
        </Card>
      )}

      <div className='grid gap-4'>
        {series.episodes.map((episode) => {
          const isGenerating = generatingEpisode === episode.number;
          const isReady = episode.status === 'ready';
          const isExpanded = !!expandedEpisodes[episode.number];
          const allScenes = episode.acts.flatMap(a => a.scenes);

          return (
            <Card key={episode.number} className={`p-4 transition-all ${isGenerating ? 'border-purple-400 bg-purple-50/30' : ''}`}>
              <div className='flex items-center justify-between gap-4'>
                <div className='flex-1'>
                  <div className='flex items-center gap-3 mb-1'>
                    <span className={`px-2 py-0.5 rounded text-xs font-mono ${isReady ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                      EP {episode.number}
                    </span>
                    <h3 className='font-bold text-gray-800'>{episode.title}</h3>
                    {isReady && <span className='text-xs text-gray-400'>({allScenes.length} scenes)</span>}
                  </div>
                  <p className='text-sm text-gray-500 line-clamp-1'>{episode.synopsis}</p>

                  {isGenerating && (
                    <div className='mt-3 space-y-2'>
                      <div className='flex justify-between text-[10px] text-purple-600 font-medium'>
                        <span>Generating Act {currentAct} of 5...</span>
                        <span>{Math.round(episode.generationProgress)}%</span>
                      </div>
                      <div className='w-full h-1.5 bg-purple-100 rounded-full overflow-hidden'>
                        <div className='h-full bg-purple-500 transition-all duration-500' style={{ width: `${episode.generationProgress}%` }} />
                      </div>
                    </div>
                  )}

                  {isReady && batchEpisode === episode.number && batchProgress && (
                    <div className='mt-3 flex items-center gap-2 p-2 bg-purple-50 border border-purple-200 rounded-lg text-xs text-purple-700'>
                      {batchProgress !== 'Stopped' && <Loader2 className='w-3 h-3 animate-spin' />}
                      <span>{batchProgress}</span>
                    </div>
                  )}
                </div>

                <div className='flex flex-wrap gap-2 justify-end'>
                  {isReady && (
                    <>
                      <Button size='sm' variant='outline' onClick={() => stopBatch()} disabled={batchEpisode !== episode.number} className='gap-2'>
                        <Square className='w-4 h-4' /> Stop
                      </Button>
                      <Button size='sm' variant='outline' onClick={() => generateAllImages(episode)} disabled={batchEpisode !== null || downloading !== null} className='gap-2'>
                        {batchEpisode === episode.number ? <Loader2 className='w-4 h-4 animate-spin' /> : <Images className='w-4 h-4' />}
                        Generate All Images
                      </Button>
                      <Button size='sm' variant='outline' onClick={() => handleDownload(episode)} disabled={downloading !== null || batchEpisode !== null} className='gap-2'>
                        {downloading === episode.number ? <Loader2 className='w-4 h-4 animate-spin' /> : <Download className='w-4 h-4' />}
                        {downloading === episode.number ? (downloadProgress || 'Preparing...') : 'Download Episode (ZIP)'}
                      </Button>
                      <Button size='sm' className='bg-green-600 hover:bg-green-700' onClick={() => toggleEpisodeScenes(episode.number)}>
                        {isExpanded ? <ChevronUp className='w-4 h-4 mr-2' /> : <Play className='w-4 h-4 mr-2' />}
                        {isExpanded ? 'Hide Scenes' : `View All ${allScenes.length} Scenes`}
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {isReady && isExpanded && (
                <div className='mt-4 space-y-6'>
                  {episode.acts.map((act) => (
                    <div key={act.number} className='space-y-3 border-t pt-4'>
                      <h4 className='font-semibold text-purple-700'>Act {act.number}: {act.title} ({act.scenes.length} scenes)</h4>
                      {act.scenes.map((scene) => (
                        <SceneMediaView key={scene.id} scene={scene} format={format} />
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
