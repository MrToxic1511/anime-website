'use client';
import { useState } from 'react';
import { Loader2, ImageIcon, Film, RefreshCw, ArrowRightLeft, AlertTriangle, ImageOff, Download } from 'lucide-react';
import { Button } from '@/components/ui';
import { Scene, SceneMedia, MediaGenerationResponse } from '@/types';
import { downloadMedia } from '@/lib/download';

interface SceneMediaProps {
  scene: Scene;
  format: 'image' | 'video';
}

async function postJson(url: string, body: Record<string, unknown>): Promise<MediaGenerationResponse> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Media generation failed');
  return data;
}

export default function SceneMediaView({ scene, format }: SceneMediaProps) {
  const [active, setActive] = useState<SceneMedia | null>(
    scene.activeMedia ?? (scene.imageUrl ? { type: 'image', url: scene.imageUrl } : null)
  );
  const [converting, setConverting] = useState<'image' | 'video' | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showFallback, setShowFallback] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    if (!active) return;
    setIsDownloading(true); setError(null);
    try {
      await downloadMedia(active.url, `scene-${scene.id}-${active.type}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed');
    } finally {
      setIsDownloading(false);
    }
  };

  const convert = async (target: 'image' | 'video') => {
    setConverting(target); setError(null);
    try {
      if (target === 'image') {
        // From existing video -> still image
        const res = await postJson('/api/media/image', { prompt: scene.visualPrompt });
        if (!res.imageUrl) throw new Error('No image returned');
        setActive({ type: 'image', url: res.imageUrl });
      } else {
        // From existing image -> video
        const source = active?.type === 'image' ? active.url : scene.imageUrl;
        if (!source) throw new Error('No source image available');
        const res = await postJson('/api/media/image-to-video', { imageUrl: source, prompt: scene.visualPrompt });
        if (!res.videoUrl) throw new Error('No video returned');
        setActive({ type: 'video', url: res.videoUrl });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Conversion failed';
      setError(msg);
      if (/429|rate limit|quota|credits/i.test(msg)) setShowFallback(true);
    } finally {
      setConverting(null);
    }
  };

  const generateDirect = async (target: 'image' | 'video') => {
    setConverting(target); setError(null);
    try {
      if (target === 'image') {
        const res = await postJson('/api/media/image', { prompt: scene.visualPrompt });
        if (!res.imageUrl) throw new Error('No image returned');
        setActive({ type: 'image', url: res.imageUrl });
      } else {
        const res = await postJson('/api/media/video', { prompt: scene.visualPrompt });
        if (!res.videoUrl) throw new Error('No video returned');
        setActive({ type: 'video', url: res.videoUrl });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Generation failed';
      setError(msg);
      if (/429|rate limit|quota|credits/i.test(msg)) setShowFallback(true);
    } finally {
      setConverting(null);
    }
  };

  if (!active) {
    return (
      <div className='mt-3 p-4 border border-dashed border-gray-300 rounded-lg text-center'>
        <ImageOff className='w-5 h-5 text-gray-300 mx-auto mb-2' />
        <p className='text-xs text-gray-500 mb-2'>No media generated for this scene yet</p>
        <Button size='sm' variant='outline' onClick={() => generateDirect(format)} disabled={converting !== null}>
          {converting ? <Loader2 className='w-4 h-4 animate-spin' /> : <>Generate {format === 'image' ? 'Image' : 'Video'}</>}
        </Button>
        {error && <p className='text-xs text-red-600 mt-2'>{error}</p>}
      </div>
    );
  }

  return (
    <div className='mt-3 space-y-2'>
      <div className='relative rounded-lg overflow-hidden bg-black'>
        {active.type === 'image' ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={active.url} alt={scene.dialogue.slice(0, 80)} className='w-full aspect-video object-cover' />
        ) : (
          <video src={active.url} controls playsInline className='w-full aspect-video object-cover' />
        )}
      </div>

      <div className='flex flex-wrap gap-2'>
        {active.type === 'image' ? (
          <Button size='sm' variant='outline' onClick={() => convert('video')} disabled={converting !== null} className='gap-2'>
            {converting === 'video' ? <Loader2 className='w-4 h-4 animate-spin' /> : <Film className='w-4 h-4' />}
            Animate into Video
          </Button>
        ) : (
          <Button size='sm' variant='outline' onClick={() => convert('image')} disabled={converting !== null} className='gap-2'>
            {converting === 'image' ? <Loader2 className='w-4 h-4 animate-spin' /> : <ImageIcon className='w-4 h-4' />}
            Generate Still Image Version
          </Button>
        )}
        <Button size='sm' variant='ghost' onClick={handleDownload} disabled={isDownloading} className='gap-2'>
          {isDownloading ? <Loader2 className='w-4 h-4 animate-spin' /> : <Download className='w-4 h-4' />}
          Download
        </Button>
        <Button size='sm' variant='ghost' onClick={() => setActive(active.type === 'image' ? { type: 'video', url: scene.videoUrl! } : { type: 'image', url: scene.imageUrl! })} disabled={converting !== null || (active.type === 'image' ? !scene.videoUrl : !scene.imageUrl)} className='gap-2'>
          <ArrowRightLeft className='w-4 h-4' /> Switch to {active.type === 'image' ? 'Video' : 'Image'}
        </Button>
      </div>

      {showFallback && active.type === 'video' && (
        <div className='p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-center justify-between gap-2'>
          <div className='flex items-center gap-2 text-amber-700 text-xs'>
            <AlertTriangle className='w-4 h-4 shrink-0' />
            <span>Video credits may be exhausted. Switch to Image Mode?</span>
          </div>
          <Button size='sm' onClick={() => convert('image')} disabled={converting !== null}>
            {converting === 'image' ? <Loader2 className='w-4 h-4 animate-spin' /> : <><RefreshCw className='w-3 h-3 mr-1' />Switch to Images</>}
          </Button>
        </div>
      )}

      {error && !showFallback && <p className='text-xs text-red-600'>{error}</p>}
    </div>
  );
}
