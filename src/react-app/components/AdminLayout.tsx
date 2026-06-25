import { useNavigate } from 'react-router';
import { LogOut, LayoutDashboard, Users, Tag } from 'lucide-react';

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
      navigate('/admin/login');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-slate-100 to-slate-50">
      <nav className="bg-slate-900 border-b border-slate-800 sticky top-0 z-10">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/admin/dashboard')}>
              <img 
                src="/logo.png" 
                alt="Cota Tudo" 
                className="h-8"
              />
              <div>
                <span className="ml-3 text-xs text-slate-400 font-semibold uppercase tracking-wide">ADMIN</span>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <button
                onClick={() => navigate('/admin/dashboard')}
                className="flex items-center gap-2 text-slate-300 hover:text-white font-medium transition-colors"
              >
                <LayoutDashboard className="w-5 h-5" />
                <span className="hidden sm:inline">Painel</span>
              </button>

              <button
                onClick={() => navigate('/admin/users')}
                className="flex items-center gap-2 text-slate-300 hover:text-white font-medium transition-colors"
              >
                <Users className="w-5 h-5" />
                <span className="hidden sm:inline">Usuários</span>
              </button>

              <button
                onClick={() => navigate('/admin/coupons')}
                className="flex items-center gap-2 text-slate-300 hover:text-white font-medium transition-colors"
              >
                <Tag className="w-5 h-5" />
                <span className="hidden sm:inline">Cupons</span>
              </button>

              <button
                onClick={handleLogout}
                className="flex items-center gap-2 text-slate-400 hover:text-red-400 transition-colors"
                title="Sign out"
              >
                <LogOut className="w-5 h-5" />
                <span className="hidden sm:inline">Sair</span>
              </button>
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
