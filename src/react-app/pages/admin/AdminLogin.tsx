import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Building2, Loader2, AlertCircle, Lock, Mail, Shield } from 'lucide-react';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (response.ok) {
        navigate('/admin/dashboard');
      } else {
        const data = await response.json();
        setError(data.error || 'Login failed');
      }
    } catch {
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-indigo-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-1/2 -left-40 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute bottom-0 right-1/3 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>

      {/* Left Side - Visual/Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center p-12">
        <div className="relative z-10 max-w-lg">
          <div className="mb-8">
            <img 
              src="/logo.png" 
              alt="Cota Tudo" 
              className="h-20 brightness-0 invert drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]"
            />
          </div>
          
          <h1 className="text-3xl font-bold text-white mb-4 leading-tight">
            <span className="block text-2xl font-normal text-slate-400">ADMIN</span>
          </h1>
          
          <p className="text-lg text-slate-300 mb-8 leading-relaxed">
            Gerencie solicitações, usuários e orçamentos em uma plataforma centralizada e eficiente.
          </p>

          <div className="space-y-4">
            <div className="flex items-start gap-4">
              <div className="bg-indigo-500/10 backdrop-blur-sm p-3 rounded-xl border border-indigo-500/20">
                <Shield className="w-6 h-6 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold mb-1">Acesso Seguro</h3>
                <p className="text-slate-400 text-sm">Autenticação protegida e criptografada</p>
              </div>
            </div>
            
            <div className="flex items-start gap-4">
              <div className="bg-purple-500/10 backdrop-blur-sm p-3 rounded-xl border border-purple-500/20">
                <Building2 className="w-6 h-6 text-purple-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold mb-1">Controle Total</h3>
                <p className="text-slate-400 text-sm">Gerencie todos os aspectos da plataforma</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 lg:p-12 relative z-10">
        <div className="w-full max-w-md">
          {/* Mobile Logo */}
          <div className="lg:hidden text-center mb-8">
            <div className="mb-4">
              <img 
                src="/logo.png" 
                alt="Cota Tudo" 
                className="h-16 brightness-0 invert drop-shadow-[0_0_20px_rgba(255,255,255,0.3)] mx-auto"
              />
            </div>
            <h1 className="text-2xl font-bold text-white mb-1">ADMIN</h1>
            <p className="text-slate-400">Cota Tudo</p>
          </div>

          {/* Glass Morphism Card */}
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-br from-slate-800/50 to-slate-900/50 rounded-2xl blur-xl"></div>
            <div className="relative bg-slate-900/40 backdrop-blur-2xl border border-slate-700/50 rounded-2xl p-8 shadow-2xl">
              <div className="mb-6">
                <h2 className="text-2xl font-bold text-white mb-2">Bem-vindo</h2>
                <p className="text-slate-400">Entre com suas credenciais de acesso</p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div className="bg-red-500/10 backdrop-blur-sm border border-red-500/30 rounded-xl p-4 flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                    <p className="text-red-300 text-sm">{error}</p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">
                    E-mail
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-12 pr-4 py-3.5 bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 outline-none transition-all"
                      placeholder="admin@example.com"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-300 mb-2">
                    Senha
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-500" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-12 pr-4 py-3.5 bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl text-white placeholder-slate-500 focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 outline-none transition-all"
                      placeholder="••••••••"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full relative group mt-6"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 rounded-xl blur-lg group-hover:blur-xl transition-all opacity-70 group-hover:opacity-100"></div>
                  <div className="relative bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 text-white px-6 py-4 rounded-xl font-semibold shadow-lg hover:shadow-2xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                    {loading ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Entrando...
                      </>
                    ) : (
                      <>
                        <Shield className="w-5 h-5" />
                        Acessar Painel
                      </>
                    )}
                  </div>
                </button>
              </form>

              <div className="mt-6 pt-6 border-t border-slate-700/50">
                <p className="text-center text-slate-500 text-sm">
                  <Lock className="w-4 h-4 inline mr-1" />
                  Acesso restrito ao pessoal autorizado
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
