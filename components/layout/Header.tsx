import { siteConfig } from '@/lib/config';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Settings } from 'lucide-react'; // Usaremos un ícono de Lucide para la configuración

export function Header() {
  return (
    <header className='mb-6 p-4 border-b'>
      <Card className='border-none shadow-none bg-transparent'>
        <CardHeader className='pb-2 pt-0'>
          <div className='flex justify-between items-center'>
            {/* Título de la App. Usamos un color distintivo (simulando River Plate) */}
            <CardTitle className='text-2xl font-extrabold tracking-tight text-red-700 dark:text-red-600'>{siteConfig.name}</CardTitle>
            {/* Icono de Configuración (Wireframe A, post-MVP) [cite: 164, 165] */}
            <Settings className='h-6 w-6 text-gray-400 hover:text-gray-600 cursor-pointer' />
          </div>
        </CardHeader>
        <CardContent className='pt-0'>
          {/* Subtítulo con la propuesta de valor [cite: 166] */}
          <CardDescription className='text-gray-600 dark:text-gray-400'>{siteConfig.description}</CardDescription>
        </CardContent>
      </Card>
    </header>
  );
}
