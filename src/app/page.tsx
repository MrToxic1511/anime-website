'use client';
import { useState, useEffect, useCallback } from 'react';
import Navbar from '@/components/Navbar';
import StoryGenerator from '@/components/StoryGenerator';
import CreatedStories from '@/components/CreatedStories';
import EpisodeList from '@/components/EpisodeList';
import { AnimeSeries, MediaFormat } from '@/types';
import { getSeriesById, saveSelectedSeriesId, getSelectedSeriesId, clearSelectedSeriesId } from '@/lib/storage';
import { Button } from '@/components/ui';
import { ChevronLeft, LayoutDashboard } from 'lucide-react';

export default function HomePage() {
  const [selectedSeries, setSelectedSeries] = useState<AnimeSeries | null>(null);
  const [selectedFormat, setSelectedFormat] = useState<MediaFormat>('image');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [restored, setRestored] = useState(false);

  // Reopen the last-viewed series on load so a reload never resets to the homepage
  useEffect(() => {
    const id = getSelectedSeriesId();
    if (!id) { setRestored(true); return; }
    getSeriesById(id)
      .then(series => { if (series) setSelectedSeries(series); })
      .catch(err => console.warn('Failed to restore series:', err))
      .finally(() => setRestored(true));
  }, []);

  const handleSeriesCreated = (series: AnimeSeries, format: MediaFormat) => {
    setSelectedSeries(series);
    setSelectedFormat(format);
    saveSelectedSeriesId(series.id);
    setRefreshTrigger(prev => prev + 1);
  };

  const handleSelectSeries = useCallback((series: AnimeSeries) => {
    setSelectedSeries(series);
    saveSelectedSeriesId(series.id);
  }, []);

  const handleBackToLibrary = () => {
    setSelectedSeries(null);
    clearSelectedSeriesId();
  };

  return (
    <div className='min-h-screen bg-gradient-to-b from-purple-50 via-white to-pink-50'>
      <Navbar />
      <main className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {selectedSeries ? (
          <div className='space-y-6'>
            <div className='flex items-center justify-between'>
              <Button variant='ghost' onClick={handleBackToLibrary} className='gap-2'>
                <ChevronLeft className='w-4 h-4' /> Back to Library
              </Button>
              <div className='text-right'>
                <h1 className='text-2xl font-bold text-gray-800'>{selectedSeries.title}</h1>
                <p className='text-sm text-gray-500'>{selectedSeries.episodes.filter(e => e.status === 'ready').length}/{selectedSeries.totalEpisodes} Episodes Ready</p>
              </div>
            </div>

            <div className='grid lg:grid-cols-4 gap-8'>
              <div className='lg:col-span-3'>
                <EpisodeList
                  series={selectedSeries}
                  format={selectedFormat}
                  onUpdate={(updated) => {
                    setSelectedSeries(updated);
                    saveSelectedSeriesId(updated.id);
                    setRefreshTrigger(prev => prev + 1);
                  }}
                />
              </div>
              <div className='lg:col-span-1 space-y-6'>
                <div className='p-4 bg-white rounded-xl border border-gray-200'>
                  <h3 className='font-bold mb-2 flex items-center gap-2'><LayoutDashboard className='w-4 h-4' /> Series Bible</h3>
                  <div className='text-xs text-gray-600 space-y-2'>
                    <p><strong>Genre:</strong> {selectedSeries.genre.join(', ')}</p>
                    <p><strong>Tone:</strong> {selectedSeries.tone}</p>
                    <div className='pt-2 border-t'>
                      <strong>Characters:</strong>
                      <ul className='mt-1 space-y-1'>
                        {selectedSeries.bible.mainCharacters.map(c => (
                          <li key={c.name}>• {c.name} ({c.role})</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className='text-center mb-12'>
              <h1 className='text-4xl md:text-5xl lg:text-6xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent mb-4'>
                Anime Series Creator
              </h1>
              <p className='text-xl text-gray-600 max-w-2xl mx-auto'>
                Generate consistent 1–24 episode series with Series Bibles, image-to-video conversion, and one-at-a-time episode generation.
              </p>
            </div>
            <div className='grid lg:grid-cols-3 gap-8 mb-12'>
              <div className='lg:col-span-2'><StoryGenerator onSeriesCreated={handleSeriesCreated} /></div>
              <div className='lg:col-span-1'><CreatedStories onSelectSeries={handleSelectSeries} refreshTrigger={refreshTrigger} /></div>
            </div>
            <section className='mt-16'>
              <h2 className='text-3xl font-bold text-center mb-8'>Pro Features</h2>
              <div className='grid md:grid-cols-3 gap-6 max-w-5xl mx-auto'>
                {[
                  { icon: '🎬', title: '1–24 Episode Slider', desc: 'Choose exactly how many episodes you want, then generate them one at a time to avoid rate limits.' },
                  { icon: '📚', title: 'Series Bible', desc: 'Locked character designs and world rules ensure consistency across all 24 episodes.' },
                  { icon: '🔄', title: 'Image ↔ Video', desc: 'Convert any anime still into an animated clip, or pull a still frame back out of any video.' },
                ].map((step, i) => (
                  <div key={i} className='p-6 bg-white rounded-xl border border-gray-200 hover:shadow-lg transition-shadow'>
                    <div className='text-4xl mb-3'>{step.icon}</div>
                    <h3 className='text-xl font-semibold mb-2'>{step.title}</h3>
                    <p className='text-gray-600'>{step.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
      <footer className='border-t border-gray-200 py-8 mt-16'>
        <p className='text-center text-gray-500 text-sm'>Built for anime series creators • Powered by Gemini & fal.ai</p>
      </footer>
    </div>
  );
}
