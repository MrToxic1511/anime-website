'use client';
import { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause, SkipForward, SkipBack, X, Volume2, Loader2 } from 'lucide-react';
import { Episode, Scene, Character } from '@/types';
import { Button } from '@/components/ui';
import { globalImageQueue } from '@/lib/api-utils';

interface AnimaticPlayerProps {
  episode: Episode;
  characters: Character[];
  onClose: () => void;
}

export default function AnimaticPlayer({ episode, characters, onClose }: AnimaticPlayerProps) {
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [loadedImages, setLoadedImages] = useState<Record<string, string>>({});
  const [isSpeaking, setIsSpeaking] = useState(false);
  
  const scenes = useMemo(() => episode.acts.flatMap(act => act.scenes), [episode]);
  const currentScene = scenes[currentSceneIndex];
  
  const speechRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Preload images
  useEffect(() => {
    scenes.forEach((scene, index) => {
      const prompt = scene.visualPrompt;
      const url = `https://pollinations.ai/p/${encodeURIComponent(prompt)}?width=1280&height=720&nologo=true&seed=${episode.number}${index}`;
      
      // Priority for the first 5 scenes
      const priority = index < currentSceneIndex + 5 ? 100 - (index - currentSceneIndex) : 0;
      
      globalImageQueue.add(url, (blobUrl) => {
        setLoadedImages(prev => ({ ...prev, [scene.id]: blobUrl }));
      }, priority);
    });
  }, [scenes, episode.number]);

  // Handle Speech and Auto-advance
  useEffect(() => {
    if (!isPlaying || !currentScene) return;

    const speak = () => {
      if (!window.speechSynthesis) return;
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(currentScene.dialogue);
      
      // Assign different voices based on character name (simplified)
      const voices = window.speechSynthesis.getVoices();
      const charIndex = characters.findIndex(c => c.name === currentScene.characterName);
      if (charIndex !== -1 && voices.length > 0) {
        utterance.voice = voices[charIndex % voices.length];
      }

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => {
        setIsSpeaking(false);
        if (isPlaying) {
          setTimeout(() => {
            if (currentSceneIndex < scenes.length - 1) {
              setCurrentSceneIndex(prev => prev + 1);
            } else {
              setIsPlaying(false);
            }
          }, 1000);
        }
      };

      speechRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    };

    if (loadedImages[currentScene.id]) {
      speak();
    }

    return () => {
      window.speechSynthesis.cancel();
    };
  }, [currentSceneIndex, isPlaying, loadedImages, scenes.length, characters]);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
    if (isPlaying) {
      window.speechSynthesis.pause();
    } else {
      window.speechSynthesis.resume();
    }
  };

  return (
    <div className='relative w-full h-full flex flex-col bg-black overflow-hidden select-none'>
      {/* Scene Display */}
      <div className='relative flex-1 flex items-center justify-center overflow-hidden'>
        {currentScene && loadedImages[currentScene.id] ? (
          <div 
            className='absolute inset-0 bg-cover bg-center transition-transform duration-[10000ms] ease-linear transform scale-110'
            style={{ 
              backgroundImage: `url(${loadedImages[currentScene.id]})`,
              animation: isPlaying ? 'kenburns 12s infinite alternate ease-in-out' : 'none'
            }}
          />
        ) : (
          <div className='flex flex-col items-center gap-4 text-white'>
            <Loader2 className='w-12 h-12 animate-spin text-purple-500' />
            <p className='text-lg font-medium'>Loading Scene {currentSceneIndex + 1}...</p>
          </div>
        )}

        {/* Ken Burns Animation Style */}
        <style dangerouslySetInnerHTML={{ __html: `
          @keyframes kenburns {
            from { transform: scale(1) translate(0, 0); }
            to { transform: scale(1.2) translate(-2%, -2%); }
          }
        `}} />

        {/* Subtitles Overlay */}
        <div className='absolute bottom-24 left-0 right-0 px-8 text-center pointer-events-none'>
          {currentScene?.dialogue && (
            <p className='inline-block px-6 py-2 bg-black/60 backdrop-blur-md rounded-lg text-white text-xl md:text-2xl font-medium border border-white/20 shadow-2xl'>
              {currentScene.characterName && (
                <span className='text-purple-400 font-bold mr-2'>{currentScene.characterName}:</span>
              )}
              {currentScene.dialogue}
            </p>
          )}
        </div>
      </div>

      {/* Controls Footer */}
      <div className='h-24 bg-gradient-to-t from-black/80 to-transparent flex items-center justify-between px-8 text-white z-10'>
        <div className='flex items-center gap-4'>
          <h2 className='text-lg font-bold truncate max-w-[200px]'>{episode.title}</h2>
          <span className='text-sm text-gray-400'>Scene {currentSceneIndex + 1} / {scenes.length}</span>
        </div>

        <div className='flex items-center gap-6'>
          <Button variant='ghost' size='icon' onClick={() => setCurrentSceneIndex(Math.max(0, currentSceneIndex - 1))}>
            <SkipBack className='w-6 h-6' />
          </Button>
          <Button variant='ghost' size='icon' className='w-14 h-14 bg-white/10 hover:bg-white/20 rounded-full' onClick={togglePlay}>
            {isPlaying ? <Pause className='w-8 h-8' /> : <Play className='w-8 h-8' />}
          </Button>
          <Button variant='ghost' size='icon' onClick={() => setCurrentSceneIndex(Math.min(scenes.length - 1, currentSceneIndex + 1))}>
            <SkipForward className='w-6 h-6' />
          </Button>
        </div>

        <div className='flex items-center gap-4'>
          <Volume2 className='w-5 h-5 text-gray-400' />
          <Button variant='ghost' size='icon' onClick={onClose} className='hover:bg-red-500/20'>
            <X className='w-6 h-6' />
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className='absolute bottom-0 left-0 right-0 h-1 bg-white/10'>
        <div 
          className='h-full bg-purple-500 transition-all duration-300' 
          style={{ width: `${((currentSceneIndex + 1) / scenes.length) * 100}%` }} 
        />
      </div>
    </div>
  );
}
