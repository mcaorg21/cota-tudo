import { useNavigate } from 'react-router';
import { useAuth } from '@/react-app/auth';
import { LogOut, Home, User } from 'lucide-react';

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-10 backdrop-blur-sm bg-white/90">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/dashboard')}>
              <img 
                src="/logo.png" 
                alt="Cota Tudo" 
                className="h-8"
              />
            </div>

            <div className="flex items-center gap-6">
              <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium transition-colors"
              >
                <Home className="w-5 h-5" />
                <span className="hidden sm:inline">Painel</span>
              </button>

              <button
                onClick={() => navigate('/profile')}
                className="flex items-center gap-2 text-slate-600 hover:text-slate-900 font-medium transition-colors"
              >
                <User className="w-5 h-5" />
                <span className="hidden sm:inline">Meus Dados</span>
              </button>

              <div className="flex items-center gap-3">
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-semibold text-slate-900">
                    {user?.google_user_data.name?.split(' ')[0] || user?.email}
                  </p>
                  <p className="text-xs text-slate-500">{user?.email}</p>
                </div>
                {user?.google_user_data.picture && (
                  <img
                    src={user.google_user_data.picture}
                    alt="Profile"
                    className="w-10 h-10 rounded-full border-2 border-slate-200"
                  />
                )}
                <button
                  onClick={handleLogout}
                  className="text-slate-600 hover:text-red-600 transition-colors p-2"
                  title="Sign out"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  );
}
