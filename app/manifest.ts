import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Jody-verse — Manga, Novels & Lore',
    short_name: 'Jody-verse',
    description: 'Read Spectral Rift, Urithi, Katikati and Tales of the 47.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0a0a0c',
    theme_color: '#0a0a0c',
    icons: [
      {
        src: '/icon-192.jpeg',
        sizes: '192x192',
        type: 'image/jpeg',
      },
      {
        src: '/icon-512.jpeg',
        sizes: '512x512',
        type: 'image/jpeg',
      },
    ],
  };
}
