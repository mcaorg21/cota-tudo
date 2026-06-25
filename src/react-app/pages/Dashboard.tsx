import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/react-app/auth';
import { QuotationRequest } from '@/shared/types';
import { Loader2, Plus, FileText, Clock, CheckCircle, XCircle, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import DashboardLayout from '@/react-app/components/DashboardLayout';
import AlertModal from '@/react-app/components/AlertModal';

export default function Dashboard() {
  const { user, isPending } = useAuth();
  const navigate = useNavigate();
  const [requests, setRequests] = useState<QuotationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [showDateFilter, setShowDateFilter] = useState<boolean>(false);
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'info' | 'warning' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });
  const [quota, setQuota] = useState<{
    limit: number;
    used: number;
    remaining: number;
    extra_quota?: number;
    next_reset?: string;
    type?: 'weekly' | 'lifetime';
  } | null>(null);
  const [subscriptionPlan, setSubscriptionPlan] = useState<string | null>(null);

  useEffect(() => {
    if (!isPending && !user) {
      navigate('/');
    }
  }, [user, isPending, navigate]);

  useEffect(() => {
    if (user) {
      checkSubscription();
    }
  }, [user]);

  const checkSubscription = async () => {
    try {
      const response = await fetch('/api/profile');
      if (response.ok) {
        const profile = await response.json();
        // Profile should always exist now, but check just in case
        if (!profile || profile.subscription_status !== 'active') {
          navigate('/subscription-blocked');
          return;
        }
        // Set quota info
        if (profile.quota) {
          setQuota(profile.quota);
        }
        // Set subscription plan
        if (profile.subscription_plan) {
          setSubscriptionPlan(profile.subscription_plan);
        }
      } else {
        // If profile fetch fails, redirect to subscription blocked
        navigate('/subscription-blocked');
      }
    } catch (error) {
      console.error('Failed to check subscription:', error);
      navigate('/subscription-blocked');
    }
  };

  useEffect(() => {
    if (user) {
      fetchRequests();
    }
  }, [user]);

  const fetchRequests = async () => {
    try {
      const response = await fetch('/api/requests');
      const data = await response.json();
      setRequests(data);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNewRequest = async () => {
    try {
      const response = await fetch('/api/profile');
      if (response.ok) {
        const profile = await response.json();
        
        // Check quota
        if (profile.quota && profile.quota.remaining <= 0) {
          let message = '';
          if (profile.quota.type === 'lifetime') {
            message = `Você já utilizou sua cotação do Plano Avulso. Para criar mais cotações, faça upgrade para o Plano Prata ou Ouro.`;
          } else if (profile.quota.next_reset) {
            const nextReset = new Date(profile.quota.next_reset);
            message = `Você atingiu o limite de ${profile.quota.limit} cotações por semana. O limite será renovado em ${nextReset.toLocaleDateString('pt-BR')}.`;
          }
          setAlertModal({
            isOpen: true,
            message,
            type: 'warning'
          });
          return;
        }
        
        if (!profile.customer_type) {
          setAlertModal({
            isOpen: true,
            message: 'Por favor, complete seus dados cadastrais antes de criar uma solicitação.',
            type: 'warning'
          });
          return;
        }

        const isIndividual = profile.customer_type === 'individual';
        const isBusiness = profile.customer_type === 'business';
        
        if (isIndividual) {
          if (!profile.full_name || !profile.tax_id || !profile.phone) {
            setAlertModal({
              isOpen: true,
              message: 'Por favor, complete seus dados pessoais (nome, CPF e telefone) antes de criar uma solicitação.',
              type: 'warning'
            });
            return;
          }
        }

        if (isBusiness) {
          if (!profile.company_name || !profile.tax_id || !profile.phone) {
            setAlertModal({
              isOpen: true,
              message: 'Por favor, complete seus dados empresariais (nome da empresa, CNPJ e telefone) antes de criar uma solicitação.',
              type: 'warning'
            });
            return;
          }
        }

        navigate('/requests/new');
      }
    } catch (error) {
      console.error('Failed to check profile:', error);
    }
  };

  const handleAlertClose = () => {
    const shouldNavigateToProfile = alertModal.message.includes('dados cadastrais') || 
                                     alertModal.message.includes('dados pessoais') || 
                                     alertModal.message.includes('dados empresariais');
    setAlertModal({ isOpen: false, message: '', type: 'info' });
    if (shouldNavigateToProfile) {
      navigate('/profile');
    }
  };

  if (isPending || !user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
      </div>
    );
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-amber-600" />;
      case 'under_evaluation':
        return <FileText className="w-5 h-5 text-blue-600" />;
      case 'quotes_received':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'closed':
        return <XCircle className="w-5 h-5 text-slate-600" />;
      case 'cancelled':
        return <XCircle className="w-5 h-5 text-red-600" />;
      default:
        return null;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Pendente';
      case 'under_evaluation':
        return 'Em Avaliação';
      case 'quotes_received':
        return 'Orçamentos Recebidos';
      case 'closed':
        return 'Fechado';
      case 'cancelled':
        return 'Cancelado';
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'under_evaluation':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'quotes_received':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'closed':
        return 'bg-slate-100 text-slate-800 border-slate-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const filteredRequests = requests.filter((req) => {
    // Status filter
    if (statusFilter !== 'all' && req.status !== statusFilter) {
      return false;
    }

    // Date filter
    const createdDate = new Date(req.created_at);
    if (dateFrom) {
      const fromDate = new Date(dateFrom);
      fromDate.setHours(0, 0, 0, 0);
      if (createdDate < fromDate) {
        return false;
      }
    }
    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setHours(23, 59, 59, 999);
      if (createdDate > toDate) {
        return false;
      }
    }

    return true;
  });

  const statusCounts = {
    all: requests.length,
    pending: requests.filter((r) => r.status === 'pending').length,
    under_evaluation: requests.filter((r) => r.status === 'under_evaluation').length,
    quotes_received: requests.filter((r) => r.status === 'quotes_received').length,
    closed: requests.filter((r) => r.status === 'closed').length,
    cancelled: requests.filter((r) => r.status === 'cancelled').length,
  };

  return (
    <>
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={handleAlertClose}
        message={alertModal.message}
        type={alertModal.type}
        title="Atenção"
      />
      <DashboardLayout>
      {quota && (
        <div className="mb-6 bg-slate-100 border border-slate-200 rounded-lg p-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <div className="text-xl font-bold text-slate-700">{quota.remaining}</div>
              {subscriptionPlan !== 'coupon' && (
                <div className="text-slate-500 text-xs">/ {quota.limit}</div>
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="bg-slate-200 rounded-full h-1.5 overflow-hidden mb-1">
                <div 
                  className="bg-slate-400 h-full rounded-full transition-all"
                  style={{ width: `${(quota.remaining / quota.limit) * 100}%` }}
                />
              </div>
              <p className="text-slate-600 text-xs whitespace-nowrap overflow-hidden text-ellipsis">
                {subscriptionPlan === 'coupon'
                  ? 'Consultas Disponíveis'
                  : quota.type === 'lifetime' 
                    ? `Consultas Disponíveis${quota.extra_quota && quota.extra_quota > 0 ? '' : ' (Cupom)'}${quota.extra_quota && quota.extra_quota > 0 ? ' + ' + quota.extra_quota + ' extras' : ''}` 
                    : `Consultas Disponíveis${quota.extra_quota && quota.extra_quota > 0 ? ' (inclui ' + quota.extra_quota + ' extras)' : ''} • Renova ${quota.next_reset ? new Date(quota.next_reset).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : ''}`
                }
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="mb-8 flex flex-col gap-4 md:flex-row md:justify-between md:items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Minhas Solicitações</h1>
          <p className="text-slate-600 mt-1">Gerencie suas solicitações de cotação</p>
        </div>
        <button
          onClick={handleNewRequest}
          className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg font-semibold shadow-md hover:shadow-lg hover:from-blue-700 hover:to-blue-800 transition-all flex items-center justify-center gap-2 w-full md:w-auto"
        >
          <Plus className="w-5 h-5" />
          Nova Solicitação
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        <button
          onClick={() => setStatusFilter('all')}
          className={`p-4 rounded-xl border-2 transition-all text-left ${
            statusFilter === 'all'
              ? 'border-blue-500 bg-blue-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <p className="text-2xl font-bold text-slate-900">{statusCounts.all}</p>
          <p className="text-sm text-slate-600 mt-1">Todas</p>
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
          onClick={() => setStatusFilter('under_evaluation')}
          className={`p-4 rounded-xl border-2 transition-all text-left ${
            statusFilter === 'under_evaluation'
              ? 'border-blue-500 bg-blue-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <p className="text-2xl font-bold text-blue-800">{statusCounts.under_evaluation}</p>
          <p className="text-sm text-slate-600 mt-1">Em Avaliação</p>
        </button>

        <button
          onClick={() => setStatusFilter('quotes_received')}
          className={`p-4 rounded-xl border-2 transition-all text-left ${
            statusFilter === 'quotes_received'
              ? 'border-green-500 bg-green-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <p className="text-2xl font-bold text-green-800">{statusCounts.quotes_received}</p>
          <p className="text-sm text-slate-600 mt-1">Com Orçamentos</p>
        </button>

        <button
          onClick={() => setStatusFilter('closed')}
          className={`p-4 rounded-xl border-2 transition-all text-left ${
            statusFilter === 'closed'
              ? 'border-slate-500 bg-slate-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <p className="text-2xl font-bold text-slate-800">{statusCounts.closed}</p>
          <p className="text-sm text-slate-600 mt-1">Fechadas</p>
        </button>

        <button
          onClick={() => setStatusFilter('cancelled')}
          className={`p-4 rounded-xl border-2 transition-all text-left ${
            statusFilter === 'cancelled'
              ? 'border-red-500 bg-red-50'
              : 'border-slate-200 bg-white hover:border-slate-300'
          }`}
        >
          <p className="text-2xl font-bold text-red-800">{statusCounts.cancelled}</p>
          <p className="text-sm text-slate-600 mt-1">Canceladas</p>
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 mb-6">
        <button
          onClick={() => setShowDateFilter(!showDateFilter)}
          className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors rounded-xl"
        >
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-slate-600" />
            <h3 className="text-lg font-semibold text-slate-900">Filtrar por Data</h3>
            {(dateFrom || dateTo) && (
              <span className="ml-2 px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                Ativo
              </span>
            )}
          </div>
          {showDateFilter ? (
            <ChevronUp className="w-5 h-5 text-slate-600" />
          ) : (
            <ChevronDown className="w-5 h-5 text-slate-600" />
          )}
        </button>
        {showDateFilter && (
          <div className="px-6 pb-6">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Data Inicial
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Data Final
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                />
              </div>
            </div>
            {(dateFrom || dateTo) && (
              <button
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
                className="mt-4 text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                Limpar filtros de data
              </button>
            )}
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-slate-900 mb-2">
            {requests.length === 0 ? 'Nenhuma solicitação ainda' : 'Nenhuma solicitação encontrada'}
          </h3>
          <p className="text-slate-600 mb-6">
            {requests.length === 0 
              ? 'Comece criando sua primeira solicitação de cotação' 
              : 'Tente ajustar os filtros para ver mais resultados'}
          </p>
          {requests.length === 0 && (
            <button
              onClick={handleNewRequest}
              className="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              Criar Solicitação
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredRequests.map((request) => (
            <div
              key={request.id}
              onClick={() => navigate(`/requests/${request.id}`)}
              className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-md transition-shadow cursor-pointer"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-slate-900 mb-1">{request.title}</h3>
                  {request.description && (
                    <p className="text-slate-600 text-sm line-clamp-2">{request.description}</p>
                  )}
                </div>
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full border text-sm font-medium ${getStatusColor(request.status)}`}>
                  {getStatusIcon(request.status)}
                  {getStatusLabel(request.status)}
                </div>
              </div>
              <div className="text-sm text-slate-500">
                Criado em {new Date(request.created_at).toLocaleDateString('pt-BR')}
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
    </>
  );
}
