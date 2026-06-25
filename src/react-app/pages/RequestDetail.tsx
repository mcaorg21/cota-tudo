import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useAuth } from '@/react-app/auth';
import { QuotationRequestDetail } from '@/shared/types';
import { Loader2, Download, CheckCircle, Clock, FileText, DollarSign, Calendar } from 'lucide-react';
import DashboardLayout from '@/react-app/components/DashboardLayout';

export default function RequestDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [request, setRequest] = useState<QuotationRequestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState(false);

  useEffect(() => {
    if (!user) {
      navigate('/');
      return;
    }
    checkSubscription();
    fetchRequest();
  }, [id, user, navigate]);

  const checkSubscription = async () => {
    try {
      const response = await fetch('/api/profile');
      if (response.ok) {
        const profile = await response.json();
        if (!profile || profile.subscription_status !== 'active') {
          navigate('/subscription-blocked');
          return;
        }
      } else {
        navigate('/subscription-blocked');
      }
    } catch (error) {
      console.error('Failed to check subscription:', error);
      navigate('/subscription-blocked');
    }
  };

  const fetchRequest = async () => {
    try {
      const response = await fetch(`/api/requests/${id}`);
      if (response.ok) {
        const data = await response.json();
        setRequest(data);
      } else {
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('Failed to fetch request:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadFile = async (fileId: number, filename: string) => {
    try {
      const response = await fetch(`/api/files/${fileId}`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to download file:', error);
    }
  };

  const handleDownloadQuoteFile = async (quoteId: number, filename: string) => {
    try {
      const response = await fetch(`/api/quotes/${quoteId}/file`);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to download quote file:', error);
    }
  };

  const handleSelectQuote = async (quoteId: number) => {
    if (!confirm('Tem certeza que deseja selecionar este orçamento? Isso fechará a solicitação.')) {
      return;
    }

    setSelecting(true);
    try {
      await fetch(`/api/requests/${id}/select-quote`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quote_id: quoteId }),
      });
      fetchRequest();
    } catch (error) {
      console.error('Failed to select quote:', error);
    } finally {
      setSelecting(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </DashboardLayout>
    );
  }

  if (!request) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-slate-600">Solicitação não encontrada</p>
        </div>
      </DashboardLayout>
    );
  }

  const getStatusBadge = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-amber-100 text-amber-800 border-amber-200',
      under_evaluation: 'bg-blue-100 text-blue-800 border-blue-200',
      quotes_received: 'bg-green-100 text-green-800 border-green-200',
      closed: 'bg-slate-100 text-slate-800 border-slate-200',
      cancelled: 'bg-red-100 text-red-800 border-red-200',
    };

    const labels: Record<string, string> = {
      pending: 'Pendente',
      under_evaluation: 'Em Avaliação',
      quotes_received: 'Orçamentos Recebidos',
      closed: 'Fechado',
      cancelled: 'Cancelado',
    };

    return (
      <span className={`px-3 py-1 rounded-full border text-sm font-medium ${colors[status] || colors.pending}`}>
        {labels[status] || status}
      </span>
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(amount);
  };

  const responseDeadline = (request as any).response_deadline_days;

  return (
    <DashboardLayout>
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">{request.title}</h1>
            <p className="text-slate-600 mt-1">
              Criado em {new Date(request.created_at).toLocaleDateString('pt-BR')}
            </p>
          </div>
          {getStatusBadge(request.status)}
        </div>

        {request.status === 'under_evaluation' && responseDeadline && (
          <div className="bg-blue-50 rounded-xl border border-blue-200 p-4 mb-6">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="w-5 h-5 text-blue-600" />
              <h3 className="font-semibold text-blue-900">Em Análise</h3>
            </div>
            <p className="text-blue-800">
              Sua solicitação está sendo avaliada. Os orçamentos serão enviados em até{' '}
              <span className="font-bold">{responseDeadline} {responseDeadline === 1 ? 'dia' : 'dias'}</span>.
            </p>
          </div>
        )}

        {request.description && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
            <h2 className="text-sm font-semibold text-slate-900 mb-2">Descrição</h2>
            <p className="text-slate-700 whitespace-pre-wrap">{request.description}</p>
          </div>
        )}

        {(request as any).delivery_address && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-3">Endereço de Entrega</h2>
            <div className="text-slate-700">
              {(request as any).delivery_address.address_name && (
                <p className="font-medium mb-1">{(request as any).delivery_address.address_name}</p>
              )}
              <p>{(request as any).delivery_address.street}, {(request as any).delivery_address.number}</p>
              {(request as any).delivery_address.complement && (
                <p>{(request as any).delivery_address.complement}</p>
              )}
              <p>{(request as any).delivery_address.neighborhood}</p>
              <p>{(request as any).delivery_address.city}/{(request as any).delivery_address.state}</p>
              <p className="text-sm text-slate-600 mt-1">CEP: {(request as any).delivery_address.cep}</p>
            </div>
          </div>
        )}

        {request.files.length > 0 && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Documentos Enviados</h2>
            <div className="grid gap-3">
              {request.files.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between bg-slate-50 rounded-lg p-4 border border-slate-200 hover:bg-slate-100 transition-colors"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <FileText className="w-5 h-5 text-blue-600 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-slate-900 truncate">{file.filename}</p>
                      <p className="text-xs text-slate-500">
                        {file.file_size ? `${(file.file_size / 1024).toFixed(1)} KB` : 'Unknown size'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDownloadFile(file.id, file.filename)}
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm flex-shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    Baixar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {request.quotes.length > 0 ? (
          <div>
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Orçamentos ({request.quotes.length})</h2>
            <div className="grid md:grid-cols-3 gap-4">
              {request.quotes.map((quote) => (
                <div
                  key={quote.id}
                  className={`bg-white rounded-xl border-2 p-6 transition-all ${
                    request.selected_quote_id === quote.id
                      ? 'border-green-500 shadow-lg'
                      : 'border-slate-200 hover:border-blue-300 hover:shadow-md'
                  }`}
                >
                  {request.selected_quote_id === quote.id && (
                    <div className="flex items-center gap-2 text-green-600 font-semibold mb-3">
                      <CheckCircle className="w-5 h-5" />
                      Orçamento Selecionado
                    </div>
                  )}
                  
                  <h3 className="text-lg font-semibold text-slate-900 mb-4">{quote.supplier_name}</h3>
                  
                  <div className="space-y-3 mb-6">
                    <div className="flex items-start gap-3">
                      <DollarSign className="w-5 h-5 text-slate-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm text-slate-600">Preço</p>
                        <p className="text-2xl font-bold text-slate-900">{formatCurrency(quote.price)}</p>
                      </div>
                    </div>
                    
                    {quote.delivery_days && (
                      <div className="flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-slate-400 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-slate-600">Entrega</p>
                          <p className="text-sm font-semibold text-slate-900">{quote.delivery_days} dias</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {quote.conditions && (
                    <div className="mb-6">
                      <p className="text-sm font-semibold text-slate-900 mb-1">Condições</p>
                      <p className="text-sm text-slate-700">{quote.conditions}</p>
                    </div>
                  )}

                  {quote.filename && (
                    <div className="mb-6 bg-blue-50 rounded-lg p-3 border border-blue-200">
                      <p className="text-xs font-semibold text-blue-900 mb-2">Orçamento Anexado</p>
                      <button
                        onClick={() => handleDownloadQuoteFile(quote.id, quote.filename!)}
                        className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm w-full"
                      >
                        <FileText className="w-4 h-4 flex-shrink-0" />
                        <span className="truncate flex-1 text-left">{quote.filename}</span>
                        <Download className="w-4 h-4 flex-shrink-0" />
                      </button>
                    </div>
                  )}

                  {request.status === 'quotes_received' && !request.selected_quote_id && (
                    <button
                      onClick={() => handleSelectQuote(quote.id)}
                      disabled={selecting}
                      className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {selecting ? 'Selecionando...' : 'Selecionar Este Orçamento'}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <Clock className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-900 mb-2">Aguardando orçamentos</h3>
            <p className="text-slate-600">
              Nossa equipe está revisando sua solicitação e fornecerá orçamentos em breve
            </p>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
