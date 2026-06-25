import { useNavigate } from 'react-router';
import { ArrowLeft, Target, Award, Users, Heart } from 'lucide-react';

export default function AboutUs() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
              <img 
                src="/logo.png" 
                alt="Cota Tudo" 
                className="h-16"
              />
            </div>
            <button
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="hidden sm:inline">Voltar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h1 className="text-5xl md:text-6xl font-bold text-slate-900 mb-6">
              Quem Somos
            </h1>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto font-light">
              Facilitamos o processo de cotação na construção civil, conectando profissionais com os melhores fornecedores
            </p>
          </div>

          {/* Mission Card */}
          <div className="bg-white rounded-3xl p-8 md:p-12 shadow-lg border border-slate-200 mb-8">
            <div className="flex items-start gap-4 mb-6">
              <div className="bg-blue-100 p-3 rounded-2xl">
                <Target className="w-8 h-8 text-blue-600" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-slate-900 mb-4">Nossa Missão</h2>
                <p className="text-lg text-slate-600 leading-relaxed font-light">
                  O Cota Tudo é uma plataforma digital desenvolvida para simplificar e otimizar o processo de cotação de materiais e serviços de construção. Nossa missão é conectar profissionais da construção civil com fornecedores qualificados, proporcionando economia de tempo e dinheiro através de um processo transparente e eficiente.
                </p>
              </div>
            </div>
          </div>

          {/* What We Do Card */}
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-3xl p-8 md:p-12 mb-8 border border-blue-200">
            <div className="flex items-start gap-4 mb-6">
              <div className="bg-white p-3 rounded-2xl shadow-sm">
                <Award className="w-8 h-8 text-blue-600" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-slate-900 mb-4">O Que Fazemos</h2>
                <p className="text-lg text-slate-700 leading-relaxed mb-6 font-light">
                  Facilitamos a busca por orçamentos competitivos ao conectar você com até 3 fornecedores verificados para cada solicitação.
                </p>
              </div>
            </div>
            
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-5 border border-blue-200/50">
                <p className="text-slate-700 font-light">✓ Envie solicitações de forma rápida e prática</p>
              </div>
              <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-5 border border-blue-200/50">
                <p className="text-slate-700 font-light">✓ Receba múltiplas propostas em até 48 horas</p>
              </div>
              <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-5 border border-blue-200/50">
                <p className="text-slate-700 font-light">✓ Compare preços e condições em um único lugar</p>
              </div>
              <div className="bg-white/60 backdrop-blur-sm rounded-2xl p-5 border border-blue-200/50">
                <p className="text-slate-700 font-light">✓ Gerencie todas suas cotações de forma organizada</p>
              </div>
            </div>
          </div>

          {/* Values Section */}
          <div className="bg-white rounded-3xl p-8 md:p-12 shadow-lg border border-slate-200 mb-8">
            <div className="flex items-start gap-4 mb-8">
              <div className="bg-purple-100 p-3 rounded-2xl">
                <Heart className="w-8 h-8 text-purple-600" />
              </div>
              <div>
                <h2 className="text-3xl font-bold text-slate-900 mb-2">Nossos Valores</h2>
              </div>
            </div>

            <div className="space-y-6">
              <div className="border-l-4 border-blue-500 pl-6 py-2">
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Transparência</h3>
                <p className="text-slate-600 leading-relaxed font-light">
                  Acreditamos em processos claros e abertos. Você tem total visibilidade sobre fornecedores, preços e condições.
                </p>
              </div>

              <div className="border-l-4 border-green-500 pl-6 py-2">
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Qualidade</h3>
                <p className="text-slate-600 leading-relaxed font-light">
                  Trabalhamos apenas com fornecedores qualificados e verificados para garantir a melhor experiência.
                </p>
              </div>

              <div className="border-l-4 border-purple-500 pl-6 py-2">
                <h3 className="text-xl font-semibold text-slate-900 mb-2">Eficiência</h3>
                <p className="text-slate-600 leading-relaxed font-light">
                  Otimizamos o processo de cotação para economizar seu tempo e recursos, permitindo que você foque no que realmente importa.
                </p>
              </div>
            </div>
          </div>

          {/* Contact Card */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 md:p-12 text-white">
            <div className="flex items-start gap-4 mb-4">
              <div className="bg-white/10 p-3 rounded-2xl">
                <Users className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-3xl font-bold mb-4">Contato</h2>
                <p className="text-slate-300 leading-relaxed font-light text-lg">
                  Tem alguma dúvida ou sugestão? Entre em contato conosco através do painel de suporte dentro da plataforma. Nossa equipe está sempre pronta para ajudar você a aproveitar ao máximo o Cota Tudo.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm text-slate-500 font-light">
            © 2025 Cota Tudo. Todos os direitos reservados.
          </p>
        </div>
      </footer>
    </div>
  );
}
