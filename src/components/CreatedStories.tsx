'use client';
import { useState, useEffect } from 'react';
import { Card, Button } from '@/components/ui';
import { Book, Play, Trash2, Clock, CheckCircle2 } from 'lucide-react';
import { AnimeSeries } from '@/types';
import { getAllSeries, deleteSeries } from '@/lib/storage';

export default function CreatedStories({ 
  onSelectSeries, 
  refreshTrigger 
}: { 
  onSelectSeries: (series: AnimeSeries) => void,
  refreshTrigger: number
}) {
  const [seriesList, setSeriesList] = useState<AnimeSeries[]>([]);

  const loadSeries = async () => {
    const list = await getAllSeries();
    setSeriesList(list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()));
  };

  useEffect(() => { loadSeries(); }, [refreshTrigger]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('Delete this series?')) {
      await deleteSeries(id);
      loadSeries();
    }
  };

  if (seriesList.length === 0) {
    return (
      <Card className='p-8 text-center bg-gray-50 border-dashed'>
        <Book className='w-12 h-12 text-gray-300 mx-auto mb-4' />
        <h3 className='text-lg font-medium text-gray-600'>No stories created yet</h3>
        <p className='text-sm text-gray-400'>Start your first anime series to see it here</p>
      </Card>
    );
  }

  return (
    <div className='space-y-4'>
      <h2 className='text-xl font-bold flex items-center gap-2'><Book className='w-5 h-5' /> Your Anime Library</h2>
      <div className='grid gap-4'>
        {seriesList.map(series => {
          const readyCount = series.episodes.filter(e => e.status === 'ready').length;
          const progress = (readyCount / series.totalEpisodes) * 100;

          return (
            <Card 
              key={series.id} 
              className='p-4 hover:shadow-md transition-shadow cursor-pointer border-l-4 border-l-purple-500'
              onClick={() => onSelectSeries(series)}
            >
              <div className='flex items-start justify-between'>
                <div className='flex-1'>
                  <h3 className='font-bold text-lg text-gray-800'>{series.title}</h3>
                  <p className='text-sm text-gray-500 line-clamp-1 mb-2'>{series.logline}</p>
                  <div className='flex items-center gap-3 text-xs'>
                    <span className='flex items-center gap-1 text-purple-600 font-medium'>
                      <Clock className='w-3 h-3' /> Episode {readyCount}/{series.totalEpisodes}
                    </span>
                    <div className='w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden'>
                      <div className='h-full bg-purple-500 transition-all' style={{ width: `${progress}%` }} />
                    </div>
                    {readyCount === series.totalEpisodes && <CheckCircle2 className='w-3 h-3 text-green-500' />}
                  </div>
                </div>
                <div className='flex gap-2 ml-4'>
                  <Button variant='ghost' size='sm' onClick={() => onSelectSeries(series)} className='text-purple-600'>
                    <Play className='w-4 h-4' />
                  </Button>
                  <Button variant='ghost' size='sm' onClick={(e) => handleDelete(e, series.id)} className='text-red-400 hover:text-red-600'>
                    <Trash2 className='w-4 h-4' />
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
