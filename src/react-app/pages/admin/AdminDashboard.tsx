import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { QuotationRequest } from '@/shared/types';
import { Loader2, FileText, Clock, CheckCircle, XCircle, Eye, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import AdminLayout from '@/react-app/components/AdminLayout';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<QuotationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [showDateFilter, setShowDateFilter] = useState<boolean>(false);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const response = await fetch('/api/admin/requests');
      if (response.status === 401) {
        navigate('/admin/login');
        return;
      }
      const data = await response.json();
      setRequests(data);
    } catch (error) {
      console.error('Failed to fetch requests:', error);
    } finally {
      setLoading(false);
    }
  };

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
    <AdminLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Todas as Solicitações</h1>
        <p className="text-slate-600 mt-1">Gerencie solicitações de cotação e adicione orçamentos</p>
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
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Nenhuma solicitação encontrada</h3>
          <p className="text-slate-600">
            {requests.length === 0 
              ? 'Ainda não há solicitações de cotação' 
              : `${statusFilter === 'all' ? 'Tente ajustar os filtros para ver mais resultados' : `Nenhuma solicitação ${getStatusLabel(statusFilter).toLowerCase()}`}`}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredRequests.map((request) => (
            <div
              key={request.id}
              className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-slate-900 mb-1">{request.title}</h3>
                  {(request as any).customer_email && (
                    <p className="text-slate-500 text-sm mb-1">
                      Cliente: {(request as any).full_name || (request as any).company_name || (request as any).customer_email}
                    </p>
                  )}
                  {request.description && (
                    <p className="text-slate-600 text-sm line-clamp-2">{request.description}</p>
                  )}
                </div>
                <div className={`flex items-center gap-2 px-3 py-1 rounded-full border text-sm font-medium ${getStatusColor(request.status)}`}>
                  {getStatusIcon(request.status)}
                  {getStatusLabel(request.status)}
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="text-sm text-slate-500">
                  Criado em {new Date(request.created_at).toLocaleDateString('pt-BR')}
                </div>
                <button
                  onClick={() => navigate(`/admin/requests/${request.id}`)}
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold text-sm"
                >
                  <Eye className="w-4 h-4" />
                  Ver Detalhes
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
