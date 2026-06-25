import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/react-app/auth';
import { Loader2, FileText, CheckCircle, Clock, Shield, TrendingDown, Users, Zap, ArrowRight, DollarSign } from 'lucide-react';

export default function Home() {
  const { user, isPending, redirectToLogin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isPending && user) {
      navigate('/dashboard');
    }
  }, [user, isPending, navigate]);

  if (isPending) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="animate-spin">
          <Loader2 className="w-10 h-10 text-blue-600" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header Navigation */}
      <header className="absolute top-0 left-0 right-0 z-50">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img 
                src="/logo.png" 
                alt="Cota Tudo" 
                className="h-16 brightness-0 invert drop-shadow-[0_0_20px_rgba(255,255,255,0.5)] hover:drop-shadow-[0_0_30px_rgba(255,255,255,0.8)] transition-all duration-300 hover:scale-105"
              />
            </div>
            <button
              onClick={redirectToLogin}
              className="bg-white/10 backdrop-blur-md hover:bg-white/20 text-white px-6 py-2.5 rounded-lg font-semibold transition-all border border-white/30"
            >
              Entrar
            </button>
          </div>
        </div>
      </header>

      {/* Hero Banner Section */}
      <section className="relative bg-slate-900 text-white overflow-hidden min-h-[600px] md:min-h-[700px] flex items-center">
        {/* Background Image with Overlay */}
        <div className="absolute inset-0">
          <img 
            src="https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1920&h=1080&fit=crop" 
            alt="Construção e materiais"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-900/95 via-blue-900/85 to-slate-900/95"></div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-slate-900/50"></div>
        </div>
        
        {/* Content */}
        <div className="relative container mx-auto px-4 py-32 md:py-40">
          <div className="max-w-5xl mx-auto text-center">
            
            
            <h1 className="text-5xl md:text-8xl font-black mb-8 leading-none tracking-tight">
              <span className="block mb-3">Um só lugar para</span>
              <span className="block bg-gradient-to-r from-yellow-300 via-orange-400 to-yellow-300 bg-clip-text text-transparent drop-shadow-2xl animate-gradient">
                cotar seus orçamentos
              </span>
            </h1>
            
            <p className="text-xl md:text-2xl text-slate-200 mb-12 max-w-3xl mx-auto leading-relaxed font-light">
              Receba as 3 melhores propostas para seu projeto, material ou serviço.
            </p>
            
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={redirectToLogin}
                className="group bg-gradient-to-r from-blue-500 to-blue-600 text-white px-12 py-6 rounded-2xl font-bold text-xl shadow-2xl hover:shadow-blue-500/50 hover:scale-105 transition-all inline-flex items-center gap-3 border border-blue-400"
              >
                Começar Agora
                <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
              </button>
              
              <div className="bg-white/10 backdrop-blur-md px-8 py-6 rounded-2xl border border-white/20">
                <p className="text-sm text-slate-300 mb-1">A partir de</p>
                <p className="text-3xl font-bold text-white">R$ 14,90</p>
              </div>
            </div>
            
            <p className="text-blue-200 mt-6 text-sm font-medium">
              ✓ CPF ou CNPJ  •  ✓ Sem taxa de adesão  •  ✓ Cancele quando quiser
            </p>
          </div>
        </div>
        
        {/* Wave Separator */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
            <path d="M0 120L60 110C120 100 240 80 360 70C480 60 600 60 720 65C840 70 960 80 1080 80C1200 80 1320 70 1380 65L1440 60V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z" fill="white"/>
          </svg>
        </div>

        <style>{`
          @keyframes gradient {
            0%, 100% {
              background-position: 0% 50%;
            }
            50% {
              background-position: 100% 50%;
            }
          }
          .animate-gradient {
            background-size: 200% auto;
            animation: gradient 3s ease infinite;
          }
        `}</style>
      </section>

      {/* Benefits Section */}
      <section className="py-24 bg-slate-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-6">
              Por que escolher o Cota Tudo?
            </h2>
            <p className="text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed">
              Plataforma profissional para gestão de cotações que conecta você aos melhores fornecedores do mercado
            </p>
          </div>

          <div className="max-w-7xl mx-auto">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {/* Economia Garantida */}
              <div className="bg-white rounded-lg p-8 border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all group">
                <div className="mb-6">
                  <div className="w-14 h-14 bg-blue-600 rounded-lg flex items-center justify-center group-hover:bg-blue-700 transition-colors">
                    <TrendingDown className="w-7 h-7 text-white" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Economia Garantida</h3>
                <p className="text-slate-600 leading-relaxed">
                  Compare até 3 orçamentos simultaneamente e escolha a melhor opção custo-benefício para seu projeto
                </p>
              </div>

              {/* Ganhe Tempo */}
              <div className="bg-white rounded-lg p-8 border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all group">
                <div className="mb-6">
                  <div className="w-14 h-14 bg-blue-600 rounded-lg flex items-center justify-center group-hover:bg-blue-700 transition-colors">
                    <Clock className="w-7 h-7 text-white" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Ganhe Tempo</h3>
                <p className="text-slate-600 leading-relaxed">
                  Esqueça ligações intermináveis. Envie uma solicitação e receba orçamentos sem esforço
                </p>
              </div>

              {/* Fornecedores Qualificados */}
              <div className="bg-white rounded-lg p-8 border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all group">
                <div className="mb-6">
                  <div className="w-14 h-14 bg-blue-600 rounded-lg flex items-center justify-center group-hover:bg-blue-700 transition-colors">
                    <Shield className="w-7 h-7 text-white" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Fornecedores Qualificados</h3>
                <p className="text-slate-600 leading-relaxed">
                  Trabalhamos apenas com fornecedores verificados e com histórico comprovado de qualidade
                </p>
              </div>

              {/* Respostas Rápidas */}
              <div className="bg-white rounded-lg p-8 border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all group">
                <div className="mb-6">
                  <div className="w-14 h-14 bg-blue-600 rounded-lg flex items-center justify-center group-hover:bg-blue-700 transition-colors">
                    <Zap className="w-7 h-7 text-white" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Respostas Rápidas</h3>
                <p className="text-slate-600 leading-relaxed">
                  Receba seus orçamentos em até 48 horas após o envio da solicitação
                </p>
              </div>

              {/* Gestão Simplificada */}
              <div className="bg-white rounded-lg p-8 border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all group">
                <div className="mb-6">
                  <div className="w-14 h-14 bg-blue-600 rounded-lg flex items-center justify-center group-hover:bg-blue-700 transition-colors">
                    <FileText className="w-7 h-7 text-white" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Gestão Simplificada</h3>
                <p className="text-slate-600 leading-relaxed">
                  Centralize todas suas cotações em um único painel intuitivo e organizado
                </p>
              </div>

              {/* Suporte Dedicado */}
              <div className="bg-white rounded-lg p-8 border border-slate-200 hover:border-blue-300 hover:shadow-lg transition-all group">
                <div className="mb-6">
                  <div className="w-14 h-14 bg-blue-600 rounded-lg flex items-center justify-center group-hover:bg-blue-700 transition-colors">
                    <Users className="w-7 h-7 text-white" />
                  </div>
                </div>
                <h3 className="text-xl font-bold text-slate-900 mb-3">Suporte Dedicado</h3>
                <p className="text-slate-600 leading-relaxed">
                  Nossa equipe está sempre disponível para ajudar você a encontrar as melhores soluções
                </p>
              </div>
            </div>

            {/* Card destaque */}
            <div className="mt-6 bg-gradient-to-r from-blue-600 to-blue-700 rounded-lg p-8 text-white">
              <div className="flex items-start gap-6">
                <div className="flex-shrink-0">
                  <div className="w-14 h-14 bg-white/20 rounded-lg flex items-center justify-center backdrop-blur-sm">
                    <DollarSign className="w-7 h-7 text-white" />
                  </div>
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold mb-3">Otimização Financeira</h3>
                  <p className="text-blue-50 leading-relaxed text-lg">
                    Reduza custos financeiros gerados por compras erradas. Compare propostas detalhadas e tome decisões informadas que impactam diretamente na rentabilidade do seu projeto.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-gradient-to-br from-slate-50 to-blue-50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
              Como Funciona?
            </h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">
              Em apenas 3 passos simples você tem acesso aos melhores orçamentos
            </p>
          </div>

          <div className="max-w-5xl mx-auto">
            <div className="grid md:grid-cols-3 gap-8 mb-12">
              <div className="relative">
                <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all border-2 border-blue-200">
                  <div className="absolute -top-6 left-8">
                    <div className="bg-gradient-to-br from-blue-600 to-blue-700 text-white w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl shadow-lg">
                      1
                    </div>
                  </div>
                  <div className="mt-4 mb-6">
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3">Envie sua Solicitação</h3>
                  <p className="text-slate-600 leading-relaxed">
                    Descreva o que você precisa, anexe plantas e documentos do projeto
                  </p>
                </div>
              </div>

              <div className="relative">
                <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all border-2 border-green-200">
                  <div className="absolute -top-6 left-8">
                    <div className="bg-gradient-to-br from-green-600 to-green-700 text-white w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl shadow-lg">
                      2
                    </div>
                  </div>
                  <div className="mt-4 mb-6">
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3">Receba Orçamentos</h3>
                  <p className="text-slate-600 leading-relaxed">
                    Até 3 fornecedores qualificados enviarão propostas competitivas
                  </p>
                </div>
              </div>

              <div className="relative">
                <div className="bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all border-2 border-purple-200">
                  <div className="absolute -top-6 left-8">
                    <div className="bg-gradient-to-br from-purple-600 to-purple-700 text-white w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl shadow-lg">
                      3
                    </div>
                  </div>
                  <div className="mt-4 mb-6">
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mb-3">Compare e Aprove</h3>
                  <p className="text-slate-600 leading-relaxed">
                    Escolha a melhor opção e confirme digitalmente. Pronto!
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-8 shadow-xl border border-slate-200">
              <div className="aspect-video bg-gradient-to-br from-slate-100 to-blue-100 rounded-xl overflow-hidden">
                <img 
                  src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=1200" 
                  alt="Equipe de profissionais colaborando em projeto"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-slate-900 mb-4">
              Escolha o Plano Ideal
            </h2>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto">
              Planos flexíveis para atender diferentes necessidades de cotação
            </p>
          </div>

          <div className="max-w-6xl mx-auto grid md:grid-cols-3 gap-8">
            {/* Plano Avulso */}
            <div className="bg-gradient-to-br from-slate-500 to-slate-600 rounded-3xl p-10 shadow-2xl text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>
              
              <div className="relative">
                <h3 className="text-3xl font-bold mb-8">Plano Avulso</h3>
                
                <div className="mb-8">
                  <div className="flex items-baseline gap-2">
                    <span className="text-6xl font-bold">R$ 14</span>
                    <span className="text-2xl">,90</span>
                  </div>
                </div>

                <ul className="space-y-4 mb-10">
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">1 cotação simples</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Até 3 orçamentos por solicitação</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Painel Administrativo</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Suporte Dedicado</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Sem taxa de cancelamento</span>
                  </li>
                </ul>

                <button
                  onClick={redirectToLogin}
                  className="w-full bg-white text-slate-700 px-8 py-5 rounded-xl font-bold text-lg shadow-xl hover:shadow-2xl hover:scale-105 transition-all"
                >
                  Começar Agora
                </button>
                
                <p className="text-center text-slate-200 mt-4 text-sm">
                  Ideal para projetos pontuais
                </p>
              </div>
            </div>

            {/* Plano Prata */}
            <div className="bg-gradient-to-br from-slate-600 to-slate-700 rounded-3xl p-10 shadow-2xl text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>
              
              <div className="relative">
                <h3 className="text-3xl font-bold mb-8">Plano Prata</h3>
                
                <div className="mb-8">
                  <div className="flex items-baseline gap-2">
                    <span className="text-6xl font-bold">R$ 39</span>
                    <span className="text-2xl">,90</span>
                    <span className="text-slate-200 text-lg">/mês</span>
                  </div>
                </div>

                <ul className="space-y-4 mb-10">
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Até 3 cotações por semana</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Até 3 orçamentos por solicitação</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Painel Administrativo</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Suporte Dedicado</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Sem taxa de cancelamento</span>
                  </li>
                </ul>

                <button
                  onClick={redirectToLogin}
                  className="w-full bg-white text-slate-700 px-8 py-5 rounded-xl font-bold text-lg shadow-xl hover:shadow-2xl hover:scale-105 transition-all"
                >
                  Começar Agora
                </button>
                
                <p className="text-center text-slate-200 mt-4 text-sm">
                  Ideal para pequenos projetos
                </p>
              </div>
            </div>

            {/* Plano Ouro */}
            <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-3xl p-10 shadow-2xl text-white relative overflow-hidden border-4 border-yellow-400">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32"></div>
              <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24"></div>
              
              <div className="relative">
                <div className="inline-block bg-white text-yellow-700 px-4 py-1 rounded-full text-sm font-bold mb-6">
                  MAIS POPULAR
                </div>
                
                <h3 className="text-3xl font-bold mb-8">Plano Ouro</h3>
                
                <div className="mb-8">
                  <div className="flex items-baseline gap-2">
                    <span className="text-6xl font-bold">R$ 59</span>
                    <span className="text-2xl">,90</span>
                    <span className="text-yellow-100 text-lg">/mês</span>
                  </div>
                </div>

                <ul className="space-y-4 mb-10">
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Até 5 cotações por semana</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Até 3 orçamentos por solicitação</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Painel Administrativo</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Suporte Dedicado</span>
                  </li>
                  <li className="flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-400 flex-shrink-0 mt-0.5" />
                    <span className="text-lg">Sem taxa de cancelamento</span>
                  </li>
                </ul>

                <button
                  onClick={redirectToLogin}
                  className="w-full bg-white text-yellow-700 px-8 py-5 rounded-xl font-bold text-lg shadow-xl hover:shadow-2xl hover:scale-105 transition-all"
                >
                  Começar Agora
                </button>
                
                <p className="text-center text-yellow-100 mt-4 text-sm">
                  Ideal para médios e grandes projetos
                </p>
              </div>
            </div>
          </div>

          <p className="text-center text-slate-600 mt-8 text-sm">
            * Plano Avulso: 1 cotação simples • Planos Prata e Ouro: cotações não cumulativas, limite renova semanalmente
          </p>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-20 bg-gradient-to-br from-slate-900 to-slate-800 text-white">
        <div className="container mx-auto px-4 text-center">
          <div className="max-w-3xl mx-auto">
            <img 
              src="/logo.png" 
              alt="Cota Tudo" 
              className="h-20 mx-auto mb-6 brightness-0 invert"
            />
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Pronto para Economizar em sua Obra?
            </h2>
            <p className="text-xl text-slate-300 mb-10 leading-relaxed">
              Junte-se a centenas de profissionais que já estão economizando tempo e dinheiro com o Cota Tudo
            </p>
            <button
              onClick={redirectToLogin}
              className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-12 py-5 rounded-xl font-bold text-lg shadow-2xl hover:shadow-3xl hover:scale-105 transition-all inline-flex items-center gap-3"
            >
              Criar Conta Grátis
              <ArrowRight className="w-6 h-6" />
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-12 border-t border-slate-800">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-2 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <img 
                  src="/logo.png" 
                  alt="Cota Tudo" 
                  className="h-10"
                />
              </div>
              <p className="text-slate-400 max-w-md">
                Plataforma digital de cotações para materiais e serviços de construção.
              </p>
            </div>
            <div>
              <h3 className="text-white font-semibold mb-4">Links Úteis</h3>
              <div className="flex flex-col gap-2">
                <a href="/about" className="text-slate-400 hover:text-white transition-colors">
                  Quem Somos
                </a>
                <a href="/privacy" className="text-slate-400 hover:text-white transition-colors">
                  Política de Privacidade
                </a>
                <a href="/terms" className="text-slate-400 hover:text-white transition-colors">
                  Termos de Uso
                </a>
              </div>
            </div>
          </div>
          <div className="border-t border-slate-800 pt-8 text-center">
            <p className="text-sm">
              © 2025 Cota Tudo. Todos os direitos reservados.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
