import Link from 'next/link';
import { Sparkles } from 'lucide-react';

export default function Navbar() {
  return (
    <nav className='bg-white/80 backdrop-blur-sm border-b border-gray-200 sticky top-0 z-50'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8'>
        <div className='flex items-center justify-between h-16'>
          <Link href='/' className='flex items-center gap-2'>
            <Sparkles className='w-5 h-5 text-purple-600' />
            <span className='font-bold text-xl bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent'>AnimeStory</span>
          </Link>
          <div className='flex items-center gap-4'>
            <Link href='#' className='text-gray-600 hover:text-purple-600 text-sm font-medium'>Features</Link>
            <Link href='#' className='text-gray-600 hover:text-purple-600 text-sm font-medium'>Pricing</Link>
          </div>
        </div>
      </div>
    </nav>
  );
}