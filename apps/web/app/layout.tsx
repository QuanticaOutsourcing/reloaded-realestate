import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Toaster } from 'sonner';

import './globals.css';

export const metadata: Metadata = {
  title: 'Reloaded',
  description: 'Tour 3D fotorealistici da smartphone, per agenzie immobiliari e B&B.',
};

export default function RootLayout({ children }: { children: ReactNode }): JSX.Element {
  return (
    <html lang="it">
      <body>
        {children}
        <Toaster position="top-right" />
      </body>
    </html>
  );
}
