import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import './globals.css';

export const metadata: Metadata = {
  title: 'Reloaded Tour',
  description: 'Tour 3D fotorealistico generato con Reloaded.',
};

export default function RootLayout({ children }: { children: ReactNode }): JSX.Element {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
