import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Anime Story Generator',
  description: 'Generate complete anime series with 12+ episodes for social media',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang='en'><body className='antialiased'>{children}</body></html>;
}