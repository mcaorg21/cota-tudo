import { useNavigate } from 'react-router';
import { Building2, ArrowLeft, FileText, CreditCard, AlertCircle, Scale, Shield, Ban } from 'lucide-react';

export default function TermsOfService() {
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

      {/* Hero */}
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-2xl mb-6">
              <FileText className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-5xl md:text-6xl font-bold text-slate-900 mb-4">
              Termos de Uso
            </h1>
            <p className="text-slate-500 font-light">Última atualização: 16 de novembro de 2025</p>
          </div>

          {/* Acceptance */}
          <div className="bg-white rounded-3xl p-8 md:p-10 shadow-lg border border-slate-200 mb-6">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Aceitação dos Termos</h2>
            <p className="text-slate-600 leading-relaxed font-light">
              Ao acessar e usar a plataforma Cota Tudo, você concorda em cumprir e estar vinculado a estes Termos de Uso. Se você não concordar com qualquer parte destes termos, não deve usar nossa plataforma.
            </p>
          </div>

          {/* Service Description */}
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-3xl p-8 md:p-10 mb-6 border border-blue-200">
            <div className="flex items-start gap-4">
              <div className="bg-white p-3 rounded-2xl shadow-sm">
                <Building2 className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Descrição do Serviço</h2>
                <p className="text-slate-700 font-light mb-4">
                  O Cota Tudo é uma plataforma digital que conecta profissionais da construção civil com fornecedores de materiais e serviços.
                </p>
                <div className="space-y-3">
                  <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-blue-200/50">
                    <p className="text-slate-700 font-light">✓ Envie solicitações para múltiplos fornecedores</p>
                  </div>
                  <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-blue-200/50">
                    <p className="text-slate-700 font-light">✓ Receba e compare propostas qualificadas</p>
                  </div>
                  <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-blue-200/50">
                    <p className="text-slate-700 font-light">✓ Gerencie cotações de forma centralizada</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Account */}
          <div className="bg-white rounded-3xl p-8 md:p-10 shadow-lg border border-slate-200 mb-6">
            <div className="flex items-start gap-4">
              <div className="bg-purple-100 p-3 rounded-2xl">
                <Shield className="w-6 h-6 text-purple-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Cadastro e Conta</h2>
                <p className="text-slate-600 font-light mb-4">Para usar a plataforma, você deve:</p>
                <div className="space-y-2">
                  <p className="text-slate-600 font-light">• Fornecer informações verdadeiras e precisas</p>
                  <p className="text-slate-600 font-light">• Manter suas informações atualizadas</p>
                  <p className="text-slate-600 font-light">• Proteger suas credenciais de acesso</p>
                  <p className="text-slate-600 font-light">• Notificar sobre uso não autorizado</p>
                </div>
              </div>
            </div>
          </div>

          {/* Payment */}
          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-3xl p-8 md:p-10 mb-6 border border-green-200">
            <div className="flex items-start gap-4">
              <div className="bg-white p-3 rounded-2xl shadow-sm">
                <CreditCard className="w-6 h-6 text-green-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Assinatura e Pagamento</h2>
                <p className="text-slate-700 font-light mb-4">
                  O acesso à plataforma requer uma assinatura mensal de <span className="font-semibold">R$ 79,90</span>:
                </p>
                <div className="space-y-3">
                  <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-green-200/50">
                    <p className="text-slate-700 font-light">✓ Pagamentos processados mensalmente de forma recorrente</p>
                  </div>
                  <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-green-200/50">
                    <p className="text-slate-700 font-light">✓ Renovação automática a cada mês</p>
                  </div>
                  <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-green-200/50">
                    <p className="text-slate-700 font-light">✓ Cancelamento sem multas a qualquer momento</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Acceptable Use */}
          <div className="bg-white rounded-3xl p-8 md:p-10 shadow-lg border border-slate-200 mb-6">
            <div className="flex items-start gap-4">
              <div className="bg-amber-100 p-3 rounded-2xl">
                <AlertCircle className="w-6 h-6 text-amber-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Uso Aceitável</h2>
                <p className="text-slate-600 font-light mb-4">É proibido:</p>
                <div className="space-y-2">
                  <p className="text-slate-600 font-light">✗ Usar para atividades ilegais ou não autorizadas</p>
                  <p className="text-slate-600 font-light">✗ Violar direitos de propriedade intelectual</p>
                  <p className="text-slate-600 font-light">✗ Enviar conteúdo falso ou enganoso</p>
                  <p className="text-slate-600 font-light">✗ Interferir nos sistemas sem autorização</p>
                </div>
              </div>
            </div>
          </div>

          {/* Liability */}
          <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-3xl p-8 md:p-10 mb-6 border border-red-200">
            <div className="flex items-start gap-4">
              <div className="bg-white p-3 rounded-2xl shadow-sm">
                <Ban className="w-6 h-6 text-red-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Limitação de Responsabilidade</h2>
                <p className="text-slate-700 font-light mb-4">
                  A Cota Tudo atua apenas como intermediária na conexão entre usuários e fornecedores:
                </p>
                <div className="space-y-2">
                  <p className="text-slate-700 font-light">• Não garantimos qualidade, preço ou prazos dos fornecedores</p>
                  <p className="text-slate-700 font-light">• Não garantimos a execução dos contratos firmados</p>
                  <p className="text-slate-700 font-light">• Fornecemos a plataforma "como está"</p>
                </div>
              </div>
            </div>
          </div>

          {/* Law */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 md:p-10 text-white mb-6">
            <div className="flex items-start gap-4">
              <div className="bg-white/10 p-3 rounded-2xl">
                <Scale className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold mb-4">Lei Aplicável</h2>
                <p className="text-slate-300 font-light leading-relaxed">
                  Estes Termos de Uso são regidos pelas leis da República Federativa do Brasil. Quaisquer disputas serão resolvidas no foro da comarca onde o usuário reside.
                </p>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="bg-white rounded-3xl p-8 md:p-10 shadow-lg border border-slate-200">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Contato</h2>
            <p className="text-slate-600 leading-relaxed font-light">
              Para dúvidas sobre estes Termos de Uso, entre em contato através do painel de suporte dentro da plataforma.
            </p>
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
