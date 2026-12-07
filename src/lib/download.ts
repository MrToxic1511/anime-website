import JSZip from 'jszip';

async function fetchAsBlob(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch media (${response.status})`);
  return response.blob();
}

function safeName(text: string): string {
  return text
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase() || 'untitled';
}

function triggerDownload(blob: Blob, filename: string) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

function extensionFor(url: string, blob: Blob): string {
  const pathMatch = url.split('?')[0].match(/\.(jpe?g|png|webp|mp4|webm)$/i);
  if (pathMatch) return pathMatch[1].toLowerCase();
  return blob.type.includes('video') ? 'mp4' : 'jpg';
}

export async function downloadMedia(url: string, filenameBase: string): Promise<void> {
  const blob = await fetchAsBlob(url);
  triggerDownload(blob, `${safeName(filenameBase)}.${extensionFor(url, blob)}`);
}

export interface EpisodeZipInput {
  seriesTitle: string;
  episodeNumber: number;
  episodeTitle: string;
  synopsis: string;
  acts: { number: number; title: string; scenes: { id: string; characterName?: string; dialogue: string; visualPrompt: string; imageUrl?: string; videoUrl?: string }[] }[];
}

export async function downloadEpisodeZip(episode: EpisodeZipInput, onProgress?: (done: number, total: number) => void): Promise<void> {
  const zip = new JSZip();
  const base = `ep${String(episode.episodeNumber).padStart(2, '0')}-${safeName(episode.episodeTitle)}`;
  const mediaFolder = zip.folder('media');

  const scenes = episode.acts.flatMap(act =>
    act.scenes.map(scene => ({ ...scene, actNumber: act.number }))
  );

  const mediaUrls = new Set<string>();
  scenes.forEach(scene => {
    if (scene.imageUrl) mediaUrls.add(scene.imageUrl);
    if (scene.videoUrl) mediaUrls.add(scene.videoUrl);
  });

  const usedNames = new Map<string, string>();
  let done = 0;
  const total = mediaUrls.size;

  for (const url of Array.from(mediaUrls)) {
    try {
      const blob = await fetchAsBlob(url);
      const ext = extensionFor(url, blob);
      let name = `${base}-scene-${usedNames.size + 1}.${ext}`;
      usedNames.set(url, name);
      mediaFolder?.file(name, blob);
    } catch {
      // Skip media that fails to download rather than aborting the whole ZIP
    }
    done++;
    onProgress?.(done, total);
  }

  const scriptLines: string[] = [
    episode.seriesTitle,
    `Episode ${episode.episodeNumber}: ${episode.episodeTitle}`,
    '',
    episode.synopsis,
    '',
  ];

  episode.acts.forEach(act => {
    scriptLines.push(`=== Act ${act.number}: ${act.title} ===`, '');
    act.scenes.forEach((scene, i) => {
      const mediaFile = scene.imageUrl ? usedNames.get(scene.imageUrl) : undefined;
      const videoFile = scene.videoUrl ? usedNames.get(scene.videoUrl) : undefined;
      scriptLines.push(
        `Scene ${i + 1}${scene.characterName ? ` — ${scene.characterName}` : ''}`,
        scene.dialogue,
        `Visual: ${scene.visualPrompt}`,
        mediaFile ? `Image: media/${mediaFile}` : '',
        videoFile ? `Video: media/${videoFile}` : '',
        ''
      );
    });
  });

  zip.file(`${base}-script.txt`, scriptLines.join('\n'));

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  triggerDownload(zipBlob, `${base}.zip`);
}
