import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/react-app/auth';
import { Loader2, User, Building2, Save, Calendar, CheckCircle, Clock, XCircle, AlertCircle } from 'lucide-react';
import DashboardLayout from '@/react-app/components/DashboardLayout';
import AlertModal from '@/react-app/components/AlertModal';

interface ProfileData {
  customer_type: 'individual' | 'business' | null;
  full_name: string;
  tax_id: string;
  phone: string;
  company_name: string;
  cep: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  subscription_status: 'pending' | 'active' | 'expired' | 'cancelled';
  subscription_plan: 'one_time' | 'silver' | 'gold' | 'coupon' | null;
  subscription_start_date: string | null;
  subscription_end_date: string | null;
}

export default function Profile() {
  const { user, isPending } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadingCep, setLoadingCep] = useState(false);
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'success' | 'error' }>({
    isOpen: false,
    message: '',
    type: 'success'
  });
  const [profileData, setProfileData] = useState<ProfileData>({
    customer_type: null,
    full_name: '',
    tax_id: '',
    phone: '',
    company_name: '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
    subscription_status: 'pending',
    subscription_plan: null,
    subscription_start_date: null,
    subscription_end_date: null,
  });

  useEffect(() => {
    if (!isPending && !user) {
      navigate('/');
    }
  }, [user, isPending, navigate]);

  useEffect(() => {
    if (user) {
      fetchProfile();
    }
  }, [user]);

  const fetchProfile = async () => {
    try {
      const response = await fetch('/api/profile');
      if (response.ok) {
        const data = await response.json();
        if (data) {
          setProfileData({
            customer_type: data.customer_type,
            full_name: data.full_name || '',
            tax_id: data.tax_id || '',
            phone: data.phone || '',
            company_name: data.company_name || '',
            cep: data.cep || '',
            street: data.street || '',
            number: data.number || '',
            complement: data.complement || '',
            neighborhood: data.neighborhood || '',
            city: data.city || '',
            state: data.state || '',
            subscription_status: data.subscription_status || 'pending',
            subscription_plan: data.subscription_plan || null,
            subscription_start_date: data.subscription_start_date || null,
            subscription_end_date: data.subscription_end_date || null,
          });
        }
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPhone = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 2) return numbers;
    if (numbers.length <= 7) return `(${numbers.slice(0, 2)}) ${numbers.slice(2)}`;
    if (numbers.length <= 11) {
      return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7)}`;
    }
    return `(${numbers.slice(0, 2)}) ${numbers.slice(2, 7)}-${numbers.slice(7, 11)}`;
  };

  const formatCPF = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 3) return numbers;
    if (numbers.length <= 6) return `${numbers.slice(0, 3)}.${numbers.slice(3)}`;
    if (numbers.length <= 9) return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6)}`;
    return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9, 11)}`;
  };

  const formatCNPJ = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 2) return numbers;
    if (numbers.length <= 5) return `${numbers.slice(0, 2)}.${numbers.slice(2)}`;
    if (numbers.length <= 8) return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5)}`;
    if (numbers.length <= 12) {
      return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8)}`;
    }
    return `${numbers.slice(0, 2)}.${numbers.slice(2, 5)}.${numbers.slice(5, 8)}/${numbers.slice(8, 12)}-${numbers.slice(12, 14)}`;
  };

  const formatCEP = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 5) return numbers;
    return `${numbers.slice(0, 5)}-${numbers.slice(5, 8)}`;
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhone(e.target.value);
    setProfileData({ ...profileData, phone: formatted });
  };

  const handleTaxIdChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = profileData.customer_type === 'individual' 
      ? formatCPF(e.target.value)
      : formatCNPJ(e.target.value);
    setProfileData({ ...profileData, tax_id: formatted });
  };

  const handleCepChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCEP(e.target.value);
    setProfileData({ ...profileData, cep: formatted });

    const numbers = formatted.replace(/\D/g, '');
    if (numbers.length === 8) {
      setLoadingCep(true);
      try {
        const response = await fetch(`https://viacep.com.br/ws/${numbers}/json/`);
        const data = await response.json();
        
        if (!data.erro) {
          setProfileData(prev => ({
            ...prev,
            cep: formatted,
            street: data.logradouro || '',
            neighborhood: data.bairro || '',
            city: data.localidade || '',
            state: data.uf || '',
          }));
        }
      } catch (error) {
        console.error('Failed to fetch CEP:', error);
      } finally {
        setLoadingCep(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData),
      });
      
      setAlertModal({
        isOpen: true,
        message: 'Perfil atualizado com sucesso!',
        type: 'success'
      });
    } catch (error) {
      console.error('Failed to save profile:', error);
      setAlertModal({
        isOpen: true,
        message: 'Erro ao salvar perfil. Tente novamente.',
        type: 'error'
      });
    } finally {
      setSaving(false);
    }
  };

  const getSubscriptionDisplay = () => {
    const status = profileData.subscription_status;
    
    switch (status) {
      case 'active':
        return {
          icon: <CheckCircle className="w-6 h-6" />,
          color: 'bg-green-50 border-green-200',
          iconColor: 'text-green-600',
          textColor: 'text-green-900',
          label: 'Assinatura Ativa',
          showEndDate: true,
        };
      case 'pending':
        return {
          icon: <Clock className="w-6 h-6" />,
          color: 'bg-amber-50 border-amber-200',
          iconColor: 'text-amber-600',
          textColor: 'text-amber-900',
          label: 'Assinatura Pendente',
          showEndDate: false,
        };
      case 'expired':
        return {
          icon: <XCircle className="w-6 h-6" />,
          color: 'bg-red-50 border-red-200',
          iconColor: 'text-red-600',
          textColor: 'text-red-900',
          label: 'Assinatura Expirada',
          showEndDate: true,
        };
      case 'cancelled':
        return {
          icon: <XCircle className="w-6 h-6" />,
          color: 'bg-slate-50 border-slate-200',
          iconColor: 'text-slate-600',
          textColor: 'text-slate-900',
          label: 'Assinatura Cancelada',
          showEndDate: false,
        };
      default:
        return {
          icon: <AlertCircle className="w-6 h-6" />,
          color: 'bg-slate-50 border-slate-200',
          iconColor: 'text-slate-600',
          textColor: 'text-slate-900',
          label: 'Status Desconhecido',
          showEndDate: false,
        };
    }
  };

  const getDaysUntilExpiration = () => {
    if (!profileData.subscription_end_date) return null;
    
    const endDate = new Date(profileData.subscription_end_date);
    const today = new Date();
    const diffTime = endDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    return diffDays;
  };

  if (isPending || loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </DashboardLayout>
    );
  }

  const subscriptionDisplay = getSubscriptionDisplay();
  const daysUntilExpiration = getDaysUntilExpiration();

  return (
    <>
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ isOpen: false, message: '', type: 'success' })}
        message={alertModal.message}
        type={alertModal.type}
        title={alertModal.type === 'success' ? 'Sucesso' : 'Erro'}
      />
      <DashboardLayout>
      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Meus Dados</h1>
          <p className="text-slate-600 mt-1">Gerencie suas informações pessoais ou profissionais</p>
        </div>

        <div className={`mb-6 rounded-xl border-2 p-6 ${subscriptionDisplay.color}`}>
          <div className="flex items-start gap-4">
            <div className={`${subscriptionDisplay.iconColor} flex-shrink-0`}>
              {subscriptionDisplay.icon}
            </div>
            <div className="flex-1">
              <h3 className={`text-lg font-bold ${subscriptionDisplay.textColor} mb-1`}>
                {subscriptionDisplay.label}
              </h3>
              
              {profileData.subscription_status === 'active' && subscriptionDisplay.showEndDate && profileData.subscription_end_date && (
                <div className="space-y-2">
                  {profileData.subscription_plan && (
                    <div className="mb-2">
                      <span className="inline-flex items-center gap-2 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-bold">
                        {profileData.subscription_plan === 'gold' ? '⭐ Plano Ouro' : 
                         profileData.subscription_plan === 'one_time' ? '📋 Plano Avulso' : 
                         profileData.subscription_plan === 'coupon' ? '🎟️ Plano Cupom' : '🥈 Plano Prata'}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-sm">
                    <Calendar className="w-4 h-4 text-green-600" />
                    <span className="text-green-800">
                      Válida até: <strong>{new Date(profileData.subscription_end_date).toLocaleDateString('pt-BR')}</strong>
                    </span>
                  </div>
                  {daysUntilExpiration !== null && (
                    <p className="text-sm text-green-700">
                      {daysUntilExpiration > 0 
                        ? `${daysUntilExpiration} ${daysUntilExpiration === 1 ? 'dia restante' : 'dias restantes'}`
                        : 'Vence hoje'}
                    </p>
                  )}
                </div>
              )}

              {profileData.subscription_status === 'expired' && subscriptionDisplay.showEndDate && profileData.subscription_end_date && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-red-600" />
                  <span className="text-red-800">
                    Expirou em: <strong>{new Date(profileData.subscription_end_date).toLocaleDateString('pt-BR')}</strong>
                  </span>
                </div>
              )}

              {profileData.subscription_status === 'pending' && (
                <p className="text-sm text-amber-700">
                  Entre em contato conosco para ativar sua assinatura e começar a usar a plataforma.
                </p>
              )}

              {profileData.subscription_status === 'cancelled' && (
                <p className="text-sm text-slate-700">
                  Sua assinatura foi cancelada. Entre em contato para reativar.
                </p>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Tipo de Cadastro</h2>
            
            <div className="grid grid-cols-2 gap-4 mb-6">
              <button
                type="button"
                onClick={() => setProfileData({ ...profileData, customer_type: 'individual', company_name: '', tax_id: '' })}
                className={`p-4 rounded-lg border-2 transition-all ${
                  profileData.customer_type === 'individual'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <User className="w-6 h-6 mx-auto mb-2 text-blue-600" />
                <p className="font-semibold text-slate-900">Pessoa Física</p>
                <p className="text-xs text-slate-600 mt-1">CPF</p>
              </button>

              <button
                type="button"
                onClick={() => setProfileData({ ...profileData, customer_type: 'business', full_name: '', tax_id: '' })}
                className={`p-4 rounded-lg border-2 transition-all ${
                  profileData.customer_type === 'business'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Building2 className="w-6 h-6 mx-auto mb-2 text-blue-600" />
                <p className="font-semibold text-slate-900">Pessoa Jurídica</p>
                <p className="text-xs text-slate-600 mt-1">CNPJ</p>
              </button>
            </div>

            {profileData.customer_type && (
              <div className="space-y-4">
                {profileData.customer_type === 'individual' ? (
                  <>
                    <div>
                      <label className="block text-sm font-semibold text-slate-900 mb-2">
                        Nome Completo *
                      </label>
                      <input
                        type="text"
                        value={profileData.full_name}
                        onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                        placeholder="Digite seu nome completo"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-900 mb-2">
                        CPF *
                      </label>
                      <input
                        type="text"
                        value={profileData.tax_id}
                        onChange={handleTaxIdChange}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                        placeholder="000.000.000-00"
                        maxLength={14}
                        required
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <label className="block text-sm font-semibold text-slate-900 mb-2">
                        Nome da Empresa *
                      </label>
                      <input
                        type="text"
                        value={profileData.company_name}
                        onChange={(e) => setProfileData({ ...profileData, company_name: e.target.value })}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                        placeholder="Digite o nome da empresa"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-900 mb-2">
                        CNPJ *
                      </label>
                      <input
                        type="text"
                        value={profileData.tax_id}
                        onChange={handleTaxIdChange}
                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                        placeholder="00.000.000/0000-00"
                        maxLength={18}
                        required
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Telefone *
                  </label>
                  <input
                    type="text"
                    value={profileData.phone}
                    onChange={handlePhoneChange}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="(00) 00000-0000"
                    maxLength={15}
                    required
                  />
                </div>
              </div>
            )}
          </div>

          {profileData.customer_type && (
            <div className="bg-white rounded-xl border border-slate-200 p-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Endereço</h2>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    CEP *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={profileData.cep}
                      onChange={handleCepChange}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      placeholder="00000-000"
                      maxLength={9}
                      required
                    />
                    {loadingCep && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Rua *
                  </label>
                  <input
                    type="text"
                    value={profileData.street}
                    onChange={(e) => setProfileData({ ...profileData, street: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="Nome da rua"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 mb-2">
                      Número *
                    </label>
                    <input
                      type="text"
                      value={profileData.number}
                      onChange={(e) => setProfileData({ ...profileData, number: e.target.value })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      placeholder="Nº"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-900 mb-2">
                      Complemento
                    </label>
                    <input
                      type="text"
                      value={profileData.complement}
                      onChange={(e) => setProfileData({ ...profileData, complement: e.target.value })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      placeholder="Apto, sala, etc"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Bairro *
                  </label>
                  <input
                    type="text"
                    value={profileData.neighborhood}
                    onChange={(e) => setProfileData({ ...profileData, neighborhood: e.target.value })}
                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="Nome do bairro"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-slate-900 mb-2">
                      Cidade *
                    </label>
                    <input
                      type="text"
                      value={profileData.city}
                      onChange={(e) => setProfileData({ ...profileData, city: e.target.value })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      placeholder="Cidade"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-900 mb-2">
                      Estado *
                    </label>
                    <input
                      type="text"
                      value={profileData.state}
                      onChange={(e) => setProfileData({ ...profileData, state: e.target.value.toUpperCase() })}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      placeholder="UF"
                      maxLength={2}
                      required
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {profileData.customer_type && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => navigate('/dashboard')}
                className="px-6 py-3 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 transition-colors"
                disabled={saving}
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg font-semibold shadow-md hover:shadow-lg hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Salvando...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Salvar Dados
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      </div>
    </DashboardLayout>
    </>
  );
}
