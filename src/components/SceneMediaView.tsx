'use client';
import { useState, useEffect } from 'react';
import { Loader2, ImageIcon, Film, ArrowRightLeft, ImageOff, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui';
import { Scene, SceneMedia, MediaGenerationResponse } from '@/types';
import { downloadMedia } from '@/lib/download';

interface SceneMediaViewProps {
  scene: Scene;
  format: 'image' | 'video';
}

interface MediaGenerationResponseWithVideo extends MediaGenerationResponse {
  videoBase64?: string;
  mimeType?: string;
}

async function postJson(url: string, body: Record<string, unknown>): Promise<MediaGenerationResponseWithVideo> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Media generation failed');
  return data;
}

export default function SceneMediaView({ scene, format }: SceneMediaViewProps) {
  const [image, setImage] = useState<SceneMedia | null>(
    scene.imageUrl ? { type: 'image', url: scene.imageUrl } : null
  );
  const [video, setVideo] = useState<SceneMedia | null>(
    scene.videoUrl ? { type: 'video', url: scene.videoUrl } : null
  );
  const [active, setActive] = useState<SceneMedia | null>(
    scene.activeMedia ?? (scene.imageUrl ? { type: 'image', url: scene.imageUrl } : null)
  );
  const [busy, setBusy] = useState<'image' | 'video' | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Sync when a new image is attached to the scene from outside (e.g. batch generation)
  useEffect(() => {
    if (!scene.imageUrl) return;
    setImage(prev => (prev && prev.url === scene.imageUrl ? prev : { type: 'image', url: scene.imageUrl! }));
    setActive(prev => (prev?.type === 'video' ? prev : { type: 'image', url: scene.imageUrl! }));
  }, [scene.imageUrl]);

  const dialoguePreview = (scene.dialogue ?? '').toString().slice(0, 80);
  const promptText = (scene.visualPrompt ?? '').toString();

  const generateImage = async () => {
    setBusy('image'); setError(null);
    try {
      const res = await postJson('/api/media/image', { prompt: promptText });
      if (!res.imageUrl) throw new Error('No image returned');
      const media: SceneMedia = { type: 'image', url: res.imageUrl };
      setImage(media);
      setActive(media);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image generation failed');
    } finally {
      setBusy(null);
    }
  };

  const generateVideo = async (fromImage?: SceneMedia | null) => {
    setBusy('video'); setError(null);
    try {
      const isConversion = fromImage?.type === 'image';
      const res = isConversion
        ? await postJson('/api/media/image-to-video', { imageUrl: fromImage.url, prompt: promptText })
        : await postJson('/api/media/video', { prompt: promptText });
      if (!res.videoBase64) throw new Error('No video returned');
      const media: SceneMedia = { type: 'video', url: `data:${res.mimeType || 'video/mp4'};base64,${res.videoBase64}` };
      setVideo(media);
      setActive(media);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video generation failed');
    } finally {
      setBusy(null);
    }
  };

  const handleDownload = async () => {
    if (!active) return;
    setError(null);
    try {
      await downloadMedia(active.url, `scene-${scene.id}-${active.type}`);
    } catch (err) {
      // data: URLs fail fetch in some browsers; convert via blob first
      if (active.url.startsWith('data:')) {
        const blob = await (await fetch(active.url)).blob();
        const objectUrl = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = objectUrl;
        anchor.download = `scene-${scene.id}-${active.type}.mp4`;
        anchor.click();
        URL.revokeObjectURL(objectUrl);
      } else {
        setError(err instanceof Error ? err.message : 'Download failed');
      }
    }
  };

  // ---------- Empty state: both options side by side ----------
  if (!active) {
    return (
      <div className='mt-3 p-4 border border-dashed border-gray-300 rounded-lg text-center'>
        <ImageOff className='w-5 h-5 text-gray-300 mx-auto mb-2' />
        <p className='text-xs text-gray-500 mb-3'>No media generated for this scene yet</p>
        <div className='grid grid-cols-2 gap-2'>
          <Button size='sm' variant='outline' onClick={generateImage} disabled={busy !== null} className='gap-2'>
            {busy === 'image' ? <Loader2 className='w-4 h-4 animate-spin' /> : <ImageIcon className='w-4 h-4' />}
            Generate Image (Free)
          </Button>
          <Button size='sm' variant='outline' onClick={() => generateVideo()} disabled={busy !== null} className='gap-2'>
            {busy === 'video' ? <Loader2 className='w-4 h-4 animate-spin' /> : <Film className='w-4 h-4' />}
            Generate Video
          </Button>
        </div>
        {error && <p className='text-xs text-red-600 mt-2'>{error}</p>}
      </div>
    );
  }

  // ---------- Media present ----------
  return (
    <div className='mt-3 space-y-2'>
      {image && video && (
        <div className='flex gap-1 p-1 bg-gray-100 rounded-lg text-xs font-medium'>
          <button
            onClick={() => setActive(image)}
            className={`flex-1 py-1 rounded transition-colors ${active.type === 'image' ? 'bg-white shadow text-purple-700' : 'text-gray-500'}`}
          >
            Image
          </button>
          <button
            onClick={() => setActive(video)}
            className={`flex-1 py-1 rounded transition-colors ${active.type === 'video' ? 'bg-white shadow text-purple-700' : 'text-gray-500'}`}
          >
            Video
          </button>
        </div>
      )}

      <div className='relative rounded-lg overflow-hidden bg-black'>
        {active.type === 'image' ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={active.url} alt={dialoguePreview} className='w-full aspect-video object-cover' />
        ) : (
          <video src={active.url} controls playsInline className='w-full aspect-video object-cover' />
        )}
      </div>

      <div className='flex flex-wrap gap-2'>
        {active.type === 'image' ? (
          <Button size='sm' variant='outline' onClick={() => generateVideo(image)} disabled={busy !== null} className='gap-2'>
            {busy === 'video' ? <Loader2 className='w-4 h-4 animate-spin' /> : <Film className='w-4 h-4' />}
            Animate into Video
          </Button>
        ) : (
          <Button size='sm' variant='outline' onClick={generateImage} disabled={busy !== null} className='gap-2'>
            {busy === 'image' ? <Loader2 className='w-4 h-4 animate-spin' /> : <ImageIcon className='w-4 h-4' />}
            Generate Still Image
          </Button>
        )}
        {image && video && (
          <Button size='sm' variant='ghost' onClick={() => setActive(active.type === 'image' ? video : image)} disabled={busy !== null} className='gap-2'>
            <ArrowRightLeft className='w-4 h-4' /> Switch to {active.type === 'image' ? 'Video' : 'Image'}
          </Button>
        )}
        <Button size='sm' variant='ghost' onClick={handleDownload} disabled={busy !== null} className='gap-2'>
          Download
        </Button>
      </div>

      {error && (
        <div className='p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2 text-amber-800 text-xs'>
          <WifiOff className='w-4 h-4 shrink-0 mt-0.5' />
          <span>{error} Free unlimited image generation is unaffected — you can always use that instead.</span>
        </div>
      )}
    </div>
  );
}
