import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Loader2, User, Building2, CheckCircle, Clock, XCircle, Calendar, Mail, Phone, Search } from 'lucide-react';
import AdminLayout from '@/react-app/components/AdminLayout';
import AlertModal from '@/react-app/components/AlertModal';

interface UserProfile {
  id: number;
  user_id: string;
  email: string;
  customer_type: 'individual' | 'business' | null;
  full_name: string | null;
  company_name: string | null;
  tax_id: string | null;
  phone: string | null;
  subscription_status: 'pending' | 'active' | 'expired' | 'cancelled';
  subscription_plan: 'one_time' | 'silver' | 'gold' | 'coupon' | null;
  subscription_start_date: string | null;
  subscription_end_date: string | null;
  created_at: string;
  extra_quota?: number;
  quota?: {
    limit: number;
    used: number;
    remaining: number;
    extra_quota: number;
    type: 'weekly' | 'lifetime';
  };
}

export default function AdminUsers() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [emailSearch, setEmailSearch] = useState<string>('');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<'silver' | 'gold' | 'one_time' | 'coupon'>('silver');
  const [extraQuotaAmount, setExtraQuotaAmount] = useState<number>(1);
  const [alertModal, setAlertModal] = useState<{
    isOpen: boolean;
    type: 'info' | 'success' | 'error' | 'warning';
    title?: string;
    message: string;
    onConfirm?: () => void;
    cancelText?: string;
  }>({
    isOpen: false,
    type: 'info',
    message: '',
  });

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await fetch('/api/admin/users');
      if (response.status === 401) {
        navigate('/admin/login');
        return;
      }
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error('Failed to fetch users:', error);
    } finally {
      setLoading(false);
    }
  };

  const openModal = (user: UserProfile) => {
    setSelectedUser(user);
    // Set the selected plan to the user's current plan if they have one
    if (user.subscription_plan) {
      setSelectedPlan(user.subscription_plan);
    } else {
      setSelectedPlan('silver'); // Default to silver for new activations
    }
    setShowModal(true);
  };

  const handleActivateSubscription = async (userId: string) => {
    setProcessing(true);
    try {
      const response = await fetch(`/api/admin/users/${userId}/subscription`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'activate', plan: selectedPlan }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        console.error('Failed to activate subscription:', error);
        setAlertModal({
          isOpen: true,
          type: 'error',
          title: 'Erro',
          message: 'Erro ao ativar assinatura: ' + (error.error || 'Erro desconhecido'),
        });
        return;
      }
      
      await fetchUsers();
      setShowModal(false);
      setSelectedUser(null);
      setAlertModal({
        isOpen: true,
        type: 'success',
        title: 'Sucesso',
        message: 'Assinatura ativada com sucesso!',
      });
    } catch (error) {
      console.error('Failed to activate subscription:', error);
      setAlertModal({
        isOpen: true,
        type: 'error',
        title: 'Erro',
        message: 'Erro ao ativar assinatura. Verifique o console para mais detalhes.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleUpdatePlan = async (userId: string) => {
    setProcessing(true);
    try {
      const response = await fetch(`/api/admin/users/${userId}/subscription`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_plan', plan: selectedPlan }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        console.error('Failed to update plan:', error);
        setAlertModal({
          isOpen: true,
          type: 'error',
          title: 'Erro',
          message: 'Erro ao atualizar plano: ' + (error.error || 'Erro desconhecido'),
        });
        return;
      }
      
      await fetchUsers();
      setShowModal(false);
      setSelectedUser(null);
      setAlertModal({
        isOpen: true,
        type: 'success',
        title: 'Sucesso',
        message: 'Plano atualizado com sucesso!',
      });
    } catch (error) {
      console.error('Failed to update plan:', error);
      setAlertModal({
        isOpen: true,
        type: 'error',
        title: 'Erro',
        message: 'Erro ao atualizar plano. Verifique o console para mais detalhes.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleReactivateSubscription = async (userId: string) => {
    setProcessing(true);
    try {
      const response = await fetch(`/api/admin/users/${userId}/subscription`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reactivate', plan: selectedPlan }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        console.error('Failed to reactivate subscription:', error);
        setAlertModal({
          isOpen: true,
          type: 'error',
          title: 'Erro',
          message: 'Erro ao reativar assinatura: ' + (error.error || 'Erro desconhecido'),
        });
        return;
      }
      
      await fetchUsers();
      setShowModal(false);
      setSelectedUser(null);
      setAlertModal({
        isOpen: true,
        type: 'success',
        title: 'Sucesso',
        message: 'Assinatura reativada com sucesso!',
      });
    } catch (error) {
      console.error('Failed to reactivate subscription:', error);
      setAlertModal({
        isOpen: true,
        type: 'error',
        title: 'Erro',
        message: 'Erro ao reativar assinatura. Verifique o console para mais detalhes.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelSubscription = async (userId: string) => {
    setAlertModal({
      isOpen: true,
      type: 'warning',
      title: 'Confirmar Cancelamento',
      message: 'Tem certeza que deseja cancelar a assinatura deste usuário?',
      cancelText: 'Não',
      onConfirm: () => performCancelSubscription(userId),
    });
  };

  const performCancelSubscription = async (userId: string) => {
    setProcessing(true);
    try {
      const response = await fetch(`/api/admin/users/${userId}/subscription`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        console.error('Failed to cancel subscription:', error);
        setAlertModal({
          isOpen: true,
          type: 'error',
          title: 'Erro',
          message: 'Erro ao cancelar assinatura: ' + (error.error || 'Erro desconhecido'),
        });
        return;
      }
      
      await fetchUsers();
      setShowModal(false);
      setSelectedUser(null);
      setAlertModal({
        isOpen: true,
        type: 'success',
        title: 'Sucesso',
        message: 'Assinatura cancelada com sucesso!',
      });
    } catch (error) {
      console.error('Failed to cancel subscription:', error);
      setAlertModal({
        isOpen: true,
        type: 'error',
        title: 'Erro',
        message: 'Erro ao cancelar assinatura. Verifique o console para mais detalhes.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleAddExtraQuota = async (userId: string) => {
    setProcessing(true);
    try {
      const response = await fetch(`/api/admin/users/${userId}/subscription`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_extra_quota', amount: extraQuotaAmount }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        console.error('Failed to add extra quota:', error);
        setAlertModal({
          isOpen: true,
          type: 'error',
          title: 'Erro',
          message: 'Erro ao adicionar consultas extras: ' + (error.error || 'Erro desconhecido'),
        });
        return;
      }
      
      await fetchUsers();
      setExtraQuotaAmount(1);
      setShowModal(false);
      setSelectedUser(null);
      setAlertModal({
        isOpen: true,
        type: 'success',
        title: 'Sucesso',
        message: `${extraQuotaAmount} ${extraQuotaAmount === 1 ? 'consulta extra adicionada' : 'consultas extras adicionadas'} com sucesso!`,
      });
    } catch (error) {
      console.error('Failed to add extra quota:', error);
      setAlertModal({
        isOpen: true,
        type: 'error',
        title: 'Erro',
        message: 'Erro ao adicionar consultas extras. Verifique o console para mais detalhes.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleRemoveExtraQuota = async (userId: string) => {
    setProcessing(true);
    try {
      const response = await fetch(`/api/admin/users/${userId}/subscription`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'remove_extra_quota', amount: extraQuotaAmount }),
      });
      
      if (!response.ok) {
        const error = await response.json();
        console.error('Failed to remove extra quota:', error);
        setAlertModal({
          isOpen: true,
          type: 'error',
          title: 'Erro',
          message: 'Erro ao remover consultas extras: ' + (error.error || 'Erro desconhecido'),
        });
        return;
      }
      
      await fetchUsers();
      setExtraQuotaAmount(1);
      setShowModal(false);
      setSelectedUser(null);
      setAlertModal({
        isOpen: true,
        type: 'success',
        title: 'Sucesso',
        message: `${extraQuotaAmount} ${extraQuotaAmount === 1 ? 'consulta extra removida' : 'consultas extras removidas'} com sucesso!`,
      });
    } catch (error) {
      console.error('Failed to remove extra quota:', error);
      setAlertModal({
        isOpen: true,
        type: 'error',
        title: 'Erro',
        message: 'Erro ao remover consultas extras. Verifique o console para mais detalhes.',
      });
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-amber-100 text-amber-800 border-amber-200',
      active: 'bg-green-100 text-green-800 border-green-200',
      expired: 'bg-red-100 text-red-800 border-red-200',
      cancelled: 'bg-slate-100 text-slate-800 border-slate-200',
    };

    const labels: Record<string, string> = {
      pending: 'Pendente',
      active: 'Ativo',
      expired: 'Expirado',
      cancelled: 'Cancelado',
    };

    const icons: Record<string, any> = {
      pending: <Clock className="w-4 h-4" />,
      active: <CheckCircle className="w-4 h-4" />,
      expired: <XCircle className="w-4 h-4" />,
      cancelled: <XCircle className="w-4 h-4" />,
    };

    return (
      <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-sm font-medium ${colors[status] || colors.pending}`}>
        {icons[status]}
        {labels[status] || status}
      </span>
    );
  };

  const filteredUsers = users.filter((user) => {
    // Status filter
    if (statusFilter !== 'all' && user.subscription_status !== statusFilter) {
      return false;
    }
    
    // Email search filter
    if (emailSearch && (!user.email || !user.email.toLowerCase().includes(emailSearch.toLowerCase()))) {
      return false;
    }
    
    return true;
  });

  const statusCounts = {
    all: users.length,
    pending: users.filter((u) => u.subscription_status === 'pending').length,
    active: users.filter((u) => u.subscription_status === 'active').length,
    expired: users.filter((u) => u.subscription_status === 'expired').length,
    cancelled: users.filter((u) => u.subscription_status === 'cancelled').length,
  };

  return (
    <AdminLayout>
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={() => setAlertModal({ ...alertModal, isOpen: false })}
        type={alertModal.type}
        title={alertModal.title}
        message={alertModal.message}
        onConfirm={alertModal.onConfirm}
        cancelText={alertModal.cancelText}
        confirmText={alertModal.onConfirm ? 'Sim' : 'OK'}
      />
      {showModal && selectedUser && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Detalhes do Usuário</h2>
            
            <div className="space-y-4 mb-6">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-600">E-mail</p>
                  <p className="font-semibold text-slate-900">{selectedUser.email}</p>
                </div>
              </div>

              {selectedUser.customer_type === 'individual' && selectedUser.full_name && (
                <div className="flex items-start gap-3">
                  <User className="w-5 h-5 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-slate-600">Nome Completo</p>
                    <p className="font-semibold text-slate-900">{selectedUser.full_name}</p>
                  </div>
                </div>
              )}

              {selectedUser.customer_type === 'business' && selectedUser.company_name && (
                <div className="flex items-start gap-3">
                  <Building2 className="w-5 h-5 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-slate-600">Empresa</p>
                    <p className="font-semibold text-slate-900">{selectedUser.company_name}</p>
                  </div>
                </div>
              )}

              {selectedUser.tax_id && (
                <div className="flex items-start gap-3">
                  <Building2 className="w-5 h-5 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-slate-600">{selectedUser.customer_type === 'individual' ? 'CPF' : 'CNPJ'}</p>
                    <p className="font-semibold text-slate-900">{selectedUser.tax_id}</p>
                  </div>
                </div>
              )}

              {selectedUser.phone && (
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-slate-400 mt-0.5" />
                  <div>
                    <p className="text-sm text-slate-600">Telefone</p>
                    <p className="font-semibold text-slate-900">{selectedUser.phone}</p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3">
                <Calendar className="w-5 h-5 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-600">Data de Cadastro</p>
                  <p className="font-semibold text-slate-900">
                    {new Date(selectedUser.created_at).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 mt-4">
                <p className="text-sm text-slate-600 mb-2">Status da Assinatura</p>
                {getStatusBadge(selectedUser.subscription_status)}
              </div>

              {selectedUser.subscription_plan && selectedUser.subscription_status !== 'pending' && (
                <div>
                  <p className="text-sm text-slate-600">Plano Atual</p>
                  <p className="font-semibold text-slate-900">
                    {selectedUser.subscription_plan === 'one_time' ? 'Avulso (1 cotação simples)' : 
                     selectedUser.subscription_plan === 'silver' ? 'Prata (3 cotações/semana)' : 
                     selectedUser.subscription_plan === 'coupon' ? 'Plano Cupom' : 'Ouro (5 cotações/semana)'}
                  </p>
                </div>
              )}

              {selectedUser.subscription_start_date && (
                <div>
                  <p className="text-sm text-slate-600">Data de Início</p>
                  <p className="font-semibold text-slate-900">
                    {new Date(selectedUser.subscription_start_date).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              )}

              {selectedUser.subscription_end_date && (
                <div>
                  <p className="text-sm text-slate-600">Data de Vencimento</p>
                  <p className="font-semibold text-slate-900">
                    {new Date(selectedUser.subscription_end_date).toLocaleDateString('pt-BR')}
                  </p>
                </div>
              )}

              {selectedUser.quota && selectedUser.subscription_status === 'active' && (
                <div className="border-t border-slate-200 pt-4 mt-4">
                  <p className="text-sm text-slate-600 mb-3">Uso de Consultas</p>
                  <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Utilizadas:</span>
                      <span className="font-semibold text-slate-900">{selectedUser.quota.used}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Limite do Plano:</span>
                      <span className="font-semibold text-slate-900">
                        {selectedUser.quota.limit - selectedUser.quota.extra_quota}
                      </span>
                    </div>
                    {selectedUser.quota.extra_quota > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-600">Consultas Extras:</span>
                        <span className="font-semibold text-blue-600">+{selectedUser.quota.extra_quota}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm pt-2 border-t border-slate-200">
                      <span className="text-slate-600">Total Disponível:</span>
                      <span className="font-semibold text-slate-900">{selectedUser.quota.limit}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-600">Restantes:</span>
                      <span className="font-semibold text-green-600">{selectedUser.quota.remaining}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3">
              {selectedUser.subscription_status === 'pending' && (
                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Selecione o Plano
                  </label>
                  <select
                    value={selectedPlan}
                    onChange={(e) => setSelectedPlan(e.target.value as 'silver' | 'gold' | 'one_time')}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg mb-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-slate-900"
                    disabled={processing}
                  >
                    <option value="one_time">Plano Avulso - R$ 14,90 (1 cotação simples)</option>
                    <option value="silver">Plano Prata - R$ 39,90 (3 cotações/semana)</option>
                    <option value="gold">Plano Ouro - R$ 59,90 (5 cotações/semana)</option>
                  </select>
                  <button
                    onClick={() => handleActivateSubscription(selectedUser.user_id)}
                    disabled={processing}
                    className="w-full bg-green-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
                  >
                    {processing ? 'Ativando...' : 'Ativar Assinatura'}
                  </button>
                </div>
              )}

              {selectedUser.subscription_status === 'active' && (
                <div className="space-y-3">
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    <label className="block text-sm font-semibold text-slate-900 mb-2">
                      Gerenciar Consultas Extras
                    </label>
                    <p className="text-xs text-slate-600 mb-3">
                      Consultas extras ficam disponíveis além do limite do plano e não expiram com a renovação semanal
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        value={extraQuotaAmount}
                        onChange={(e) => setExtraQuotaAmount(Math.max(1, parseInt(e.target.value) || 1))}
                        className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-slate-900 text-center"
                        disabled={processing}
                      />
                      <button
                        onClick={() => handleAddExtraQuota(selectedUser.user_id)}
                        disabled={processing}
                        className="w-12 h-12 bg-green-600 text-white rounded-lg font-bold text-xl hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center"
                        title="Adicionar consultas extras"
                      >
                        +
                      </button>
                      {((selectedUser.extra_quota || 0) > 0 || (selectedUser.quota?.extra_quota || 0) > 0) && (
                        <button
                          onClick={() => handleRemoveExtraQuota(selectedUser.user_id)}
                          disabled={processing}
                          className="w-12 h-12 bg-red-600 text-white rounded-lg font-bold text-xl hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center"
                          title="Remover consultas extras"
                        >
                          −
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-slate-900 mb-2">
                      Alterar Plano
                    </label>
                    <select
                      value={selectedPlan}
                      onChange={(e) => setSelectedPlan(e.target.value as 'silver' | 'gold' | 'one_time')}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-slate-900"
                      disabled={processing}
                    >
                      <option value="one_time">Plano Avulso - R$ 14,90 (1 cotação simples)</option>
                      <option value="silver">Plano Prata - R$ 39,90 (3 cotações/semana)</option>
                      <option value="gold">Plano Ouro - R$ 59,90 (5 cotações/semana)</option>
                    </select>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleUpdatePlan(selectedUser.user_id)}
                      disabled={processing || selectedPlan === selectedUser.subscription_plan}
                      className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
                    >
                      {processing ? 'Atualizando...' : 'Atualizar Plano'}
                    </button>
                    <button
                      onClick={() => handleCancelSubscription(selectedUser.user_id)}
                      disabled={processing}
                      className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-50"
                    >
                      {processing ? 'Cancelando...' : 'Cancelar Assinatura'}
                    </button>
                  </div>
                </div>
              )}

              {selectedUser.subscription_status === 'cancelled' && (
                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Selecione o Plano para Reativação
                  </label>
                  <select
                    value={selectedPlan}
                    onChange={(e) => setSelectedPlan(e.target.value as 'silver' | 'gold' | 'one_time')}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg mb-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-slate-900"
                    disabled={processing}
                  >
                    <option value="one_time">Plano Avulso - R$ 14,90 (1 cotação simples)</option>
                    <option value="silver">Plano Prata - R$ 39,90 (3 cotações/semana)</option>
                    <option value="gold">Plano Ouro - R$ 59,90 (5 cotações/semana)</option>
                  </select>
                  <button
                    onClick={() => handleReactivateSubscription(selectedUser.user_id)}
                    disabled={processing}
                    className="w-full bg-green-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
                  >
                    {processing ? 'Reativando...' : 'Reativar Assinatura'}
                  </button>
                </div>
              )}
              
              <button
                onClick={() => {
                  setShowModal(false);
                  setSelectedUser(null);
                }}
                className="w-full px-4 py-3 border-2 border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 hover:border-slate-400 transition-all"
                disabled={processing}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Gerenciar Usuários</h1>
        <p className="text-slate-600 mt-1">Controle de assinaturas e acessos dos usuários</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por e-mail..."
            value={emailSearch}
            onChange={(e) => setEmailSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none text-slate-900 placeholder-slate-400"
          />
        </div>
        {emailSearch && (
          <button
            onClick={() => setEmailSearch('')}
            className="mt-2 text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Limpar busca
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <button
          onClick={() => setStatusFilter('all')}
          className={`p-4 rounded-xl border-2 transition-all text-left ${
            statusFilter === 'all'
              ? 'border-blue-500 bg-blue-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <p className="text-2xl font-bold text-slate-900">{statusCounts.all}</p>
          <p className="text-sm text-slate-600 mt-1">Todos</p>
        </button>

        <button
          onClick={() => setStatusFilter('pending')}
          className={`p-4 rounded-xl border-2 transition-all text-left ${
            statusFilter === 'pending'
              ? 'border-amber-500 bg-amber-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <p className="text-2xl font-bold text-amber-800">{statusCounts.pending}</p>
          <p className="text-sm text-slate-600 mt-1">Pendentes</p>
        </button>

        <button
          onClick={() => setStatusFilter('active')}
          className={`p-4 rounded-xl border-2 transition-all text-left ${
            statusFilter === 'active'
              ? 'border-green-500 bg-green-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <p className="text-2xl font-bold text-green-800">{statusCounts.active}</p>
          <p className="text-sm text-slate-600 mt-1">Ativos</p>
        </button>

        <button
          onClick={() => setStatusFilter('expired')}
          className={`p-4 rounded-xl border-2 transition-all text-left ${
            statusFilter === 'expired'
              ? 'border-red-500 bg-red-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <p className="text-2xl font-bold text-red-800">{statusCounts.expired}</p>
          <p className="text-sm text-slate-600 mt-1">Expirados</p>
        </button>

        <button
          onClick={() => setStatusFilter('cancelled')}
          className={`p-4 rounded-xl border-2 transition-all text-left ${
            statusFilter === 'cancelled'
              ? 'border-slate-500 bg-slate-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <p className="text-2xl font-bold text-slate-800">{statusCounts.cancelled}</p>
          <p className="text-sm text-slate-600 mt-1">Cancelados</p>
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <User className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Nenhum usuário encontrado</h3>
          <p className="text-slate-600">
            {users.length === 0 ? 'Ainda não há usuários cadastrados' : 'Nenhum usuário com este status'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredUsers.map((user) => (
            <div
              key={user.id}
              className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-lg font-semibold text-slate-900">
                      {user.customer_type === 'individual' ? user.full_name : user.company_name || 'Sem nome'}
                    </h3>
                    {user.customer_type && (
                      <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded-full font-medium">
                        {user.customer_type === 'individual' ? 'Pessoa Física' : 'Pessoa Jurídica'}
                      </span>
                    )}
                  </div>
                  <p className="text-slate-600 text-sm mb-2">{user.email}</p>
                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    <span>Cadastro: {new Date(user.created_at).toLocaleDateString('pt-BR')}</span>
                    {user.subscription_start_date && (
                      <span>Início: {new Date(user.subscription_start_date).toLocaleDateString('pt-BR')}</span>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-3">
                  {getStatusBadge(user.subscription_status)}
                  <button
                    onClick={() => openModal(user)}
                    className="text-blue-600 hover:text-blue-700 font-semibold text-sm"
                  >
                    Ver Detalhes
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
