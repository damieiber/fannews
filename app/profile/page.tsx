import { redirect } from 'next/navigation';
import { supabase } from '@/lib/supabaseService';
import ProfileForm from '@/components/profile/ProfileForm';

export default async function ProfilePage() {
  // Get the current session server-side
  const { data: { session } } = await supabase.auth.getSession();

  // Redirect to login if not authenticated
  if (!session) {
    redirect('/login');
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mi Perfil</h1>
          <p className="text-muted-foreground mt-2">
            Configurá tus preferencias y personalizá tu experiencia
          </p>
        </div>

        <ProfileForm userId={session.user.id} />
      </div>
    </div>
  );
}
