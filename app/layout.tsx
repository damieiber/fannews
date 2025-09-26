import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Header } from '@/components/layout/Header'; // Importamos el Header

const inter = Inter({ subsets: ['latin'] });

// Metadatos adaptados al MVP (River Plate) [cite: 6, 31]
export const metadata: Metadata = {
  title: 'AI-Powered Fan Hub - River Plate MVP',
  description: 'Tu portal de noticias y contenido curado por IA para el hincha de River Plate.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang='es'>
      <body className={inter.className}>
        <div className='min-h-screen flex flex-col items-center bg-gray-50 dark:bg-gray-900'>
          {/* max-w-4xl: Contenedor centrado para que se vea bien en desktop [cite: 161] */}
          <div className='w-full max-w-4xl'>
            <Header />
            <main className='flex-grow p-4'>
              {children} {/* Aquí se renderizarán las páginas (como page.tsx) */}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
