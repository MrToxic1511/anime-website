'use client';
import { useState, useEffect, useRef } from 'react';
import { Play, Loader2, AlertCircle, BookOpen, ChevronRight, Zap, ZapOff, Download, ChevronUp } from 'lucide-react';
import { AnimeSeries, Episode, MediaFormat } from '@/types';
import { Button, Card } from '@/components/ui';
import { saveSeries } from '@/lib/storage';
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
  const autoRef = useRef(false);

  const nextEpisode = series.episodes.find(e => e.status !== 'ready');
  const isBusy = generatingEpisode !== null;
  const allDone = !nextEpisode;

  useEffect(() => { autoRef.current = autoGenerate; }, [autoGenerate]);

  const toggleEpisodeScenes = (epNumber: number) => {
    setExpandedEpisodes(prev => ({ ...prev, [epNumber]: !prev[epNumber] }));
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
          .map(a => `Act ${a.number}: ${a.scenes.map(s => s.dialogue).join(' ')}`)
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

  if (allDone && !error) {
    return (
      <div className='space-y-4'>
        <h2 className='text-xl font-bold flex items-center gap-2'><BookOpen className='w-5 h-5' /> Episode Roadmap</h2>
        {series.episodes.map((ep) => {
          const isExpanded = !!expandedEpisodes[ep.number];
          const allScenes = ep.acts.flatMap(a => a.scenes);
          const visibleScenes = isExpanded ? allScenes : allScenes.slice(0, 2);

          return (
            <Card key={ep.number} className='p-4'>
              <div className='flex items-center justify-between gap-4'>
                <div className='flex-1'>
                  <div className='flex items-center gap-3 mb-1'>
                    <span className='px-2 py-0.5 rounded text-xs font-mono bg-green-100 text-green-700'>EP {ep.number}</span>
                    <h3 className='font-bold text-gray-800'>{ep.title}</h3>
                    <span className='text-xs text-gray-400'>({allScenes.length} scenes)</span>
                  </div>
                  <p className='text-sm text-gray-500 line-clamp-1'>{ep.synopsis}</p>
                </div>
                <div className='flex gap-2'>
                  <Button size='sm' variant='outline' onClick={() => handleDownload(ep)} disabled={downloading !== null} className='gap-2'>
                    {downloading === ep.number ? <Loader2 className='w-4 h-4 animate-spin' /> : <Download className='w-4 h-4' />}
                    {downloading === ep.number ? (downloadProgress || 'Preparing...') : 'Download Episode'}
                  </Button>
                  <Button size='sm' className='bg-green-600 hover:bg-green-700' onClick={() => toggleEpisodeScenes(ep.number)}>
                    {isExpanded ? <ChevronUp className='w-4 h-4 mr-2' /> : <Play className='w-4 h-4 mr-2' />}
                    {isExpanded ? 'Hide Scenes' : `View All ${allScenes.length} Scenes`}
                  </Button>
                </div>
              </div>

              {isExpanded ? (
                <div className='mt-4 space-y-6'>
                  {ep.acts.map((act) => (
                    <div key={act.number} className='space-y-3 border-t pt-4'>
                      <h4 className='font-semibold text-purple-700'>Act {act.number}: {act.title} ({act.scenes.length} scenes)</h4>
                      {act.scenes.map((scene) => (
                        <SceneMediaView key={scene.id} scene={scene} format={format} />
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                <div className='mt-3 space-y-3'>
                  {visibleScenes.map((scene) => (
                    <SceneMediaView key={scene.id} scene={scene} format={format} />
                  ))}
                  {allScenes.length > 2 && (
                    <button
                      onClick={() => toggleEpisodeScenes(ep.number)}
                      className='w-full py-2 text-sm font-medium text-purple-600 hover:text-purple-800 bg-purple-50 rounded-lg transition-colors'
                    >
                      + Show all {allScenes.length - 2} remaining scenes across {ep.acts.length} Acts
                    </button>
                  )}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    );
  }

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
              <p className='text-xs text-gray-500 mt-0.5'>{nextEpisode.title} — {nextEpisode.synopsis.slice(0, 100)}...</p>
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
