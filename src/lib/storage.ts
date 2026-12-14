import { AnimeSeries } from '@/types';

const DB_NAME = 'AnimeStoryDB';
const STORE_NAME = 'series';
const DB_VERSION = 1;

const SELECTED_SERIES_KEY = 'anime-story-selected-series-id';

export async function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
}

export async function saveSeries(series: AnimeSeries): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.put(series);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getAllSeries(): Promise<AnimeSeries[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.getAll();

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getSeriesById(id: string): Promise<AnimeSeries | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(id);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteSeries(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const request = store.delete(id);

    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

/**
 * localStorage can throw QuotaExceededError (or be unavailable); never let it crash the app.
 * All series data lives exclusively in IndexedDB — localStorage only stores the
 * small "which series is open" pointer.
 */
function safeLocalSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch (err) {
    console.warn('localStorage write skipped:', err);
  }
}

function safeLocalGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (err) {
    console.warn('localStorage read skipped:', err);
    return null;
  }
}

export function saveSelectedSeriesId(id: string): void {
  safeLocalSet(SELECTED_SERIES_KEY, id);
}

export function getSelectedSeriesId(): string | null {
  return safeLocalGet(SELECTED_SERIES_KEY);
}

export function clearSelectedSeriesId(): void {
  try {
    localStorage.removeItem(SELECTED_SERIES_KEY);
  } catch (err) {
    console.warn('localStorage remove skipped:', err);
  }
}

/**
 * Download an image, draw it onto an offscreen canvas at a reduced size and
 * re-encode as JPEG so dozens of saved images stay small in IndexedDB.
 * Falls back to the original URL if the image cannot be processed.
 */
export async function compressImageToDataUrl(
  url: string,
  maxWidth = 1024,
  quality = 0.75
): Promise<string> {
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Image failed to load'));
      image.src = url;
    });

    const scale = Math.min(1, maxWidth / img.naturalWidth);
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return url;
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', quality);
  } catch (err) {
    console.warn('Image compression failed, keeping original URL:', err);
    return url;
  }
}
