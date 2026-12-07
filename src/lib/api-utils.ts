
/**
 * Utility for fetching with exponential backoff and retry on 429 (Rate Limit) errors.
 */
export async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries = 3,
  initialDelay = 5000
): Promise<Response> {
  let retries = 0;
  
  while (retries <= maxRetries) {
    try {
      const response = await fetch(url, options);
      
      if (response.status === 429) {
        const retryAfterHeader = response.headers.get('Retry-After');
        let delay = initialDelay * Math.pow(2, retries);
        
        if (retryAfterHeader) {
          const seconds = parseInt(retryAfterHeader, 10);
          if (!isNaN(seconds)) delay = seconds * 1000;
        }
        
        console.warn(`Rate limit hit (429). Retrying in ${delay}ms... (Attempt ${retries + 1}/${maxRetries})`);
        
        // Notify UI if needed via a global event or callback
        window.dispatchEvent(new CustomEvent('api-rate-limit', { 
          detail: { delay, attempt: retries + 1 } 
        }));
        
        await new Promise(resolve => setTimeout(resolve, delay));
        retries++;
        continue;
      }
      
      return response;
    } catch (error) {
      if (retries === maxRetries) throw error;
      
      const delay = initialDelay * Math.pow(2, retries);
      console.error(`Fetch error: ${error}. Retrying in ${delay}ms...`);
      await new Promise(resolve => setTimeout(resolve, delay));
      retries++;
    }
  }
  
  throw new Error('Max retries exceeded');
}

/**
 * Pause for a specific duration.
 */
export const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Batched queue for images to avoid rate limits.
 */
export class ImageQueue {
  private queue: { url: string; callback: (blobUrl: string) => void; priority: number }[] = [];
  private activeCount = 0;
  private maxConcurrent = 2;
  private delayBetween = 500;

  async add(url: string, callback: (blobUrl: string) => void, priority = 0) {
    this.queue.push({ url, callback, priority });
    this.queue.sort((a, b) => b.priority - a.priority);
    this.process();
  }

  private async process() {
    if (this.activeCount >= this.maxConcurrent || this.queue.length === 0) return;

    this.activeCount++;
    const item = this.queue.shift()!;
    
    try {
      const response = await fetchWithRetry(item.url, {}, 5, 2000);
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      item.callback(blobUrl);
    } catch (error) {
      console.error('Failed to load image:', error);
    } finally {
      this.activeCount--;
      await sleep(this.delayBetween);
      this.process();
    }
  }
}

export const globalImageQueue = new ImageQueue();
