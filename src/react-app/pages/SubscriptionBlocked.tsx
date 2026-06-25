import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/react-app/auth';
import { Lock, CheckCircle, CreditCard, MessageCircle, Tag, Loader2, AlertCircle } from 'lucide-react';

export default function SubscriptionBlocked() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [couponCode, setCouponCode] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMessage, setCouponMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [hasActiveSubscription, setHasActiveSubscription] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(true);

  useEffect(() => {
    checkSubscription();
  }, []);

  const checkSubscription = async () => {
    try {
      const response = await fetch('/api/profile');
      if (response.ok) {
        const profile = await response.json();
        if (profile && profile.subscription_status === 'active') {
          setHasActiveSubscription(true);
          // Redirect to dashboard after a brief moment
          setTimeout(() => {
            navigate('/dashboard');
          }, 500);
        }
      }
    } catch (error) {
      console.error('Failed to check subscription:', error);
    } finally {
      setCheckingSubscription(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleRedeemCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    setCouponLoading(true);
    setCouponMessage(null);

    try {
      const response = await fetch('/api/coupons/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: couponCode.trim() }),
      });

      const data = await response.json();

      if (response.ok) {
        setCouponMessage({ text: data.message, type: 'success' });
        setCouponCode('');
        
        // Navigate to dashboard after successful redemption
        setTimeout(() => {
          navigate('/dashboard');
        }, 1500);
      } else {
        setCouponMessage({ text: data.error || 'Erro ao resgatar cupom', type: 'error' });
      }
    } catch (error) {
      setCouponMessage({ text: 'Erro ao processar cupom. Tente novamente.', type: 'error' });
    } finally {
      setCouponLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center px-4 py-8">
      {checkingSubscription ? (
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-blue-600 mx-auto mb-4" />
          <p className="text-slate-600">Verificando sua conta...</p>
        </div>
      ) : hasActiveSubscription ? (
        <div className="text-center">
          <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Redirecionando...</h2>
          <p className="text-slate-600">Você já possui um plano ativo.</p>
        </div>
      ) : (
      <div className="max-w-4xl w-full">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-6">
            <img 
              src="/logo.png" 
              alt="Cota Tudo" 
              className="h-16"
            />
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Bem-vindo ao Cota Tudo!</h1>
          <p className="text-slate-600 text-lg">Sua conta foi criada com sucesso</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 shadow-lg mb-6 border-2 border-green-200">
          <div className="flex items-center gap-3 mb-4">
            <div className="bg-green-500 p-2 rounded-lg">
              <Tag className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-lg">Tem um Cupom Promocional?</h3>
              <p className="text-slate-600 text-sm">Resgate consultas gratuitas agora mesmo</p>
            </div>
          </div>

          <form onSubmit={handleRedeemCoupon} className="space-y-3">
            <div className="flex gap-3">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="Digite o código do cupom"
                className="flex-1 px-4 py-3 border-2 border-green-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none font-mono text-lg"
                disabled={couponLoading}
              />
              <button
                type="submit"
                disabled={couponLoading || !couponCode.trim()}
                className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {couponLoading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Resgatando...</span>
                  </>
                ) : (
                  <span>Resgatar</span>
                )}
              </button>
            </div>

            {couponMessage && (
              <div className={`flex items-start gap-3 p-4 rounded-lg ${
                couponMessage.type === 'success' 
                  ? 'bg-green-100 border border-green-300 text-green-800' 
                  : 'bg-red-100 border border-red-300 text-red-800'
              }`}>
                {couponMessage.type === 'success' ? (
                  <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                )}
                <p className="font-medium">{couponMessage.text}</p>
              </div>
            )}
          </form>
        </div>

        <div className="bg-white rounded-2xl border-2 border-blue-200 p-8 shadow-xl mb-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="bg-amber-100 p-3 rounded-xl">
              <Lock className="w-8 h-8 text-amber-600" />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-slate-900 mb-2">Escolha seu Plano</h2>
              <p className="text-slate-600 leading-relaxed">
                Para começar a usar a plataforma e criar suas solicitações de cotação, escolha um dos nossos planos.
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6 mb-6">
            {/* Plano Avulso */}
            <div className="bg-gradient-to-br from-slate-500 to-slate-600 rounded-xl p-6 text-white">
              <h3 className="text-2xl font-bold mb-4">Plano Avulso</h3>
              
              <div className="flex items-baseline gap-2 mb-6">
                <CreditCard className="w-5 h-5" />
                <span className="text-4xl font-bold">R$ 14</span>
                <span className="text-xl">,90</span>
                <span className="text-slate-200 text-sm">/mês</span>
              </div>
              
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>1 cotação simples</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Até 3 orçamentos por solicitação</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Painel Administrativo</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Suporte Dedicado</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Sem taxa de cancelamento</span>
                </li>
              </ul>
            </div>

            {/* Plano Prata */}
            <div className="bg-gradient-to-br from-slate-600 to-slate-700 rounded-xl p-6 text-white">
              <h3 className="text-2xl font-bold mb-4">Plano Prata</h3>
              
              <div className="flex items-baseline gap-2 mb-6">
                <CreditCard className="w-5 h-5" />
                <span className="text-4xl font-bold">R$ 39</span>
                <span className="text-xl">,90</span>
                <span className="text-slate-200 text-sm">/mês</span>
              </div>
              
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Até 3 cotações por semana</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Até 3 orçamentos por solicitação</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Painel Administrativo</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Suporte Dedicado</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Sem taxa de cancelamento</span>
                </li>
              </ul>
            </div>

            {/* Plano Ouro */}
            <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl p-6 text-white border-2 border-yellow-400">
              <div className="inline-block bg-white text-yellow-700 px-3 py-1 rounded-full text-xs font-bold mb-3">
                MAIS POPULAR
              </div>
              
              <h3 className="text-2xl font-bold mb-4">Plano Ouro</h3>
              
              <div className="flex items-baseline gap-2 mb-6">
                <CreditCard className="w-5 h-5" />
                <span className="text-4xl font-bold">R$ 59</span>
                <span className="text-xl">,90</span>
                <span className="text-yellow-100 text-sm">/mês</span>
              </div>
              
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Até 5 cotações por semana</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Até 3 orçamentos por solicitação</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Painel Administrativo</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Suporte Dedicado</span>
                </li>
                <li className="flex items-start gap-3">
                  <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                  <span>Sem taxa de cancelamento</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
            <h3 className="font-bold text-slate-900 mb-3 text-lg">Como Ativar sua Assinatura:</h3>
            <ol className="space-y-3 text-slate-700">
              <li className="flex gap-3">
                <span className="font-bold text-blue-600 flex-shrink-0">1.</span>
                <span>
                  Entre em contato com nossa equipe pelo{' '}
                  <a 
                    href="https://api.whatsapp.com/send?phone=553180477144&text=Estou%20com%20d%C3%BAvidas%20no%20plano%20da%20Cota%20Tudo"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 underline font-semibold"
                  >
                    WhatsApp
                  </a>
                  {' '}ou{' '}
                  <a 
                    href="mailto:contato@cotatudo.app"
                    className="text-blue-600 hover:text-blue-800 underline font-semibold"
                  >
                    e-mail
                  </a>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-blue-600 flex-shrink-0">2.</span>
                <span>Informe seu e-mail cadastrado: <strong className="text-slate-900">{user?.email}</strong></span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-blue-600 flex-shrink-0">3.</span>
                <span>Escolha o plano desejado (Avulso, Prata ou Ouro)</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-blue-600 flex-shrink-0">4.</span>
                <span>Realize o pagamento via PIX ou cartão de crédito</span>
              </li>
              <li className="flex gap-3">
                <span className="font-bold text-blue-600 flex-shrink-0">5.</span>
                <span>Aguarde a confirmação e liberação do acesso (em até 1 hora)</span>
              </li>
            </ol>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-lg mb-6">
          <h3 className="font-bold text-slate-900 mb-4">Formas de Contato:</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <a 
              href="https://api.whatsapp.com/send?phone=553180477144&text=Estou%20com%20d%C3%BAvidas%20no%20plano%20da%20Cota%20Tudo" 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-green-50 rounded-lg p-4 border border-green-200 hover:bg-green-100 transition-colors block"
            >
              <p className="text-sm text-slate-600 mb-1">WhatsApp</p>
              <div className="flex items-center gap-2">
                <p className="font-bold text-slate-900 text-lg">(31) 8047-7144</p>
                <MessageCircle className="w-5 h-5 text-green-600" />
              </div>
            </a>
            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
              <p className="text-sm text-slate-600 mb-1">E-mail</p>
              <p className="font-bold text-slate-900 text-lg">contato@cotatudo.app</p>
            </div>
          </div>
        </div>

        <div className="text-center">
          <button
            onClick={handleLogout}
            className="text-slate-600 hover:text-slate-900 font-medium transition-colors"
          >
            Sair da Conta
          </button>
        </div>
      </div>
      )}
    </div>
  );
}
