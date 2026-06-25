import { useNavigate } from 'react-router';
import { ArrowLeft, Shield, Lock, Eye, UserCheck, Database, Bell } from 'lucide-react';

export default function PrivacyPolicy() {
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
              <Shield className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-5xl md:text-6xl font-bold text-slate-900 mb-4">
              Política de Privacidade
            </h1>
            <p className="text-slate-500 font-light">Última atualização: 16 de novembro de 2025</p>
          </div>

          {/* Introduction */}
          <div className="bg-white rounded-3xl p-8 md:p-10 shadow-lg border border-slate-200 mb-6">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Introdução</h2>
            <p className="text-slate-600 leading-relaxed font-light">
              A Cota Tudo está comprometida em proteger sua privacidade. Esta Política de Privacidade explica como coletamos, usamos, divulgamos e protegemos suas informações pessoais quando você utiliza nossa plataforma.
            </p>
          </div>

          {/* Information Collection */}
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-3xl p-8 md:p-10 mb-6 border border-blue-200">
            <div className="flex items-start gap-4 mb-6">
              <div className="bg-white p-3 rounded-2xl shadow-sm">
                <Database className="w-6 h-6 text-blue-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Informações que Coletamos</h2>
                <p className="text-slate-700 font-light mb-4">Coletamos as seguintes informações:</p>
                <div className="space-y-3">
                  <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-blue-200/50">
                    <p className="text-slate-700 font-light">• Dados cadastrais: nome, e-mail, telefone, CPF/CNPJ</p>
                  </div>
                  <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-blue-200/50">
                    <p className="text-slate-700 font-light">• Dados de endereço: CEP, rua, número, bairro, cidade, estado</p>
                  </div>
                  <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-blue-200/50">
                    <p className="text-slate-700 font-light">• Informações de solicitações de cotação e propostas recebidas</p>
                  </div>
                  <div className="bg-white/60 backdrop-blur-sm rounded-xl p-4 border border-blue-200/50">
                    <p className="text-slate-700 font-light">• Dados de navegação e uso da plataforma</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* How We Use */}
          <div className="bg-white rounded-3xl p-8 md:p-10 shadow-lg border border-slate-200 mb-6">
            <div className="flex items-start gap-4 mb-6">
              <div className="bg-green-100 p-3 rounded-2xl">
                <Eye className="w-6 h-6 text-green-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Como Usamos suas Informações</h2>
                <div className="space-y-3">
                  <p className="text-slate-600 font-light">✓ Processar e gerenciar suas solicitações de cotação</p>
                  <p className="text-slate-600 font-light">✓ Conectar você com fornecedores qualificados</p>
                  <p className="text-slate-600 font-light">✓ Processar pagamentos e gerenciar sua assinatura</p>
                  <p className="text-slate-600 font-light">✓ Melhorar nossos serviços e experiência do usuário</p>
                  <p className="text-slate-600 font-light">✓ Cumprir obrigações legais e regulatórias</p>
                </div>
              </div>
            </div>
          </div>

          {/* Sharing Information */}
          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-3xl p-8 md:p-10 mb-6 border border-purple-200">
            <div className="flex items-start gap-4">
              <div className="bg-white p-3 rounded-2xl shadow-sm">
                <UserCheck className="w-6 h-6 text-purple-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Compartilhamento de Informações</h2>
                <p className="text-slate-700 font-light mb-4">Compartilhamos suas informações apenas quando necessário:</p>
                <div className="space-y-3">
                  <p className="text-slate-700 font-light">• Com fornecedores qualificados para processar suas cotações</p>
                  <p className="text-slate-700 font-light">• Com processadores de pagamento para gerenciar transações</p>
                  <p className="text-slate-700 font-light">• Com autoridades quando exigido por lei</p>
                </div>
                <div className="mt-4 p-4 bg-white/60 backdrop-blur-sm rounded-xl border border-purple-200/50">
                  <p className="text-slate-700 font-semibold">Nunca vendemos suas informações pessoais a terceiros.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Security */}
          <div className="bg-white rounded-3xl p-8 md:p-10 shadow-lg border border-slate-200 mb-6">
            <div className="flex items-start gap-4">
              <div className="bg-red-100 p-3 rounded-2xl">
                <Lock className="w-6 h-6 text-red-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-slate-900 mb-4">Segurança dos Dados</h2>
                <p className="text-slate-600 leading-relaxed font-light">
                  Implementamos medidas de segurança técnicas e organizacionais para proteger suas informações contra acesso não autorizado, alteração, divulgação ou destruição. Isso inclui criptografia, controle de acesso e auditorias regulares de segurança.
                </p>
              </div>
            </div>
          </div>

          {/* Your Rights */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 md:p-10 text-white mb-6">
            <div className="flex items-start gap-4">
              <div className="bg-white/10 p-3 rounded-2xl">
                <Bell className="w-6 h-6 text-white" />
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold mb-4">Seus Direitos (LGPD)</h2>
                <p className="text-slate-300 font-light mb-4">De acordo com a Lei Geral de Proteção de Dados, você tem direito a:</p>
                <div className="space-y-3">
                  <p className="text-slate-300 font-light">✓ Acessar suas informações pessoais</p>
                  <p className="text-slate-300 font-light">✓ Corrigir dados incompletos ou inexatos</p>
                  <p className="text-slate-300 font-light">✓ Solicitar a exclusão de seus dados</p>
                  <p className="text-slate-300 font-light">✓ Revogar consentimento para tratamento</p>
                  <p className="text-slate-300 font-light">✓ Solicitar portabilidade de dados</p>
                </div>
              </div>
            </div>
          </div>

          {/* Contact */}
          <div className="bg-white rounded-3xl p-8 md:p-10 shadow-lg border border-slate-200">
            <h2 className="text-2xl font-bold text-slate-900 mb-4">Contato</h2>
            <p className="text-slate-600 leading-relaxed font-light">
              Para dúvidas sobre esta Política de Privacidade ou para exercer seus direitos, entre em contato através do painel de suporte dentro da plataforma.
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
