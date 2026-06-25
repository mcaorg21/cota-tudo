import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { QuotationRequestDetail } from '@/shared/types';
import { Loader2, Download, FileText, Plus, Trash2, Save, Upload, X, Clock } from 'lucide-react';
import AdminLayout from '@/react-app/components/AdminLayout';

interface QuoteForm {
  supplier_name: string;
  price: string;
  delivery_days: string;
  conditions: string;
  file: File | null;
}

export default function AdminRequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [request, setRequest] = useState<QuotationRequestDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [quoteForm, setQuoteForm] = useState<QuoteForm>({
    supplier_name: '',
    price: '',
    delivery_days: '',
    conditions: '',
    file: null,
  });
  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [showCancellationModal, setShowCancellationModal] = useState(false);
  const [cancellationReason, setCancellationReason] = useState('');
  const [responseDeadline, setResponseDeadline] = useState<number | null>(null);
  const [savingDeadline, setSavingDeadline] = useState(false);

  useEffect(() => {
    fetchRequest();
  }, [id]);

  const fetchRequest = async () => {
    try {
      const response = await fetch(`/api/admin/requests/${id}`);
      if (response.status === 401) {
        navigate('/admin/login');
        return;
      }
      if (response.ok) {
        const data = await response.json();
        setRequest(data);
        setResponseDeadline((data as any).response_deadline_days || null);
      } else {
        navigate('/admin/dashboard');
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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        alert('O arquivo deve ter no máximo 10MB');
        return;
      }
      setQuoteForm({ ...quoteForm, file });
    }
  };

  const handleAddQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!request || request.quotes.length >= 3) return;

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('supplier_name', quoteForm.supplier_name);
      formData.append('price', quoteForm.price);
      if (quoteForm.delivery_days) {
        formData.append('delivery_days', quoteForm.delivery_days);
      }
      if (quoteForm.conditions) {
        formData.append('conditions', quoteForm.conditions);
      }
      if (quoteForm.file) {
        formData.append('file', quoteForm.file);
      }

      await fetch(`/api/admin/requests/${id}/quotes`, {
        method: 'POST',
        body: formData,
      });

      setQuoteForm({
        supplier_name: '',
        price: '',
        delivery_days: '',
        conditions: '',
        file: null,
      });
      setShowQuoteForm(false);
      fetchRequest();
    } catch (error) {
      console.error('Failed to add quote:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteQuote = async (quoteId: number) => {
    if (!confirm('Tem certeza que deseja excluir este orçamento?')) return;

    try {
      await fetch(`/api/admin/quotes/${quoteId}`, {
        method: 'DELETE',
      });
      fetchRequest();
    } catch (error) {
      console.error('Failed to delete quote:', error);
    }
  };

  const handleStatusChange = (newStatus: string) => {
    if (newStatus === 'cancelled') {
      setShowCancellationModal(true);
    } else {
      handleUpdateStatus(newStatus);
    }
  };

  const handleUpdateStatus = async (newStatus: string, reason?: string) => {
    try {
      await fetch(`/api/admin/requests/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          status: newStatus,
          cancellation_reason: reason || null
        }),
      });
      fetchRequest();
      setShowCancellationModal(false);
      setCancellationReason('');
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const handleUpdateDeadline = async () => {
    if (!responseDeadline || responseDeadline < 1 || responseDeadline > 30) return;
    
    setSavingDeadline(true);
    try {
      await fetch(`/api/admin/requests/${id}/deadline`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ response_deadline_days: responseDeadline }),
      });
      fetchRequest();
    } catch (error) {
      console.error('Failed to update deadline:', error);
    } finally {
      setSavingDeadline(false);
    }
  };

  const handleCancellationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancellationReason.trim()) return;
    handleUpdateStatus('cancelled', cancellationReason);
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      </AdminLayout>
    );
  }

  if (!request) {
    return (
      <AdminLayout>
        <div className="text-center py-12">
          <p className="text-slate-600">Solicitação não encontrada</p>
        </div>
      </AdminLayout>
    );
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(amount);
  };

  const canAddQuotes = request.status === 'under_evaluation';

  return (
    <AdminLayout>
      {showCancellationModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Cancelar Solicitação</h2>
            <form onSubmit={handleCancellationSubmit}>
              <div className="mb-4">
                <label className="block text-sm font-semibold text-slate-900 mb-2">
                  Motivo do Cancelamento *
                </label>
                <textarea
                  value={cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                  rows={4}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                  placeholder="Digite o motivo do cancelamento..."
                  required
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowCancellationModal(false);
                    setCancellationReason('');
                  }}
                  className="flex-1 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!cancellationReason.trim()}
                  className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Confirmar Cancelamento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-4">{request.title}</h1>
        
        {(request as any).customer_email && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Informações do Cliente</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-slate-600 mb-1">E-mail</p>
                <p className="text-slate-900 font-medium">{(request as any).customer_email}</p>
              </div>
              {(request as any).customer_type === 'individual' && (request as any).full_name && (
                <div>
                  <p className="text-sm text-slate-600 mb-1">Nome Completo</p>
                  <p className="text-slate-900 font-medium">{(request as any).full_name}</p>
                </div>
              )}
              {(request as any).customer_type === 'business' && (request as any).company_name && (
                <div>
                  <p className="text-sm text-slate-600 mb-1">Empresa</p>
                  <p className="text-slate-900 font-medium">{(request as any).company_name}</p>
                </div>
              )}
              {(request as any).tax_id && (
                <div>
                  <p className="text-sm text-slate-600 mb-1">{(request as any).customer_type === 'individual' ? 'CPF' : 'CNPJ'}</p>
                  <p className="text-slate-900 font-medium">{(request as any).tax_id}</p>
                </div>
              )}
              {(request as any).phone && (
                <div>
                  <p className="text-sm text-slate-600 mb-1">Telefone</p>
                  <p className="text-slate-900 font-medium">{(request as any).phone}</p>
                </div>
              )}
              {((request as any).street || (request as any).city) && (
                <div className="md:col-span-2">
                  <p className="text-sm text-slate-600 mb-1">Endereço</p>
                  <p className="text-slate-900 font-medium">
                    {(request as any).street && `${(request as any).street}${(request as any).number ? `, ${(request as any).number}` : ''}`}
                    {(request as any).complement && ` - ${(request as any).complement}`}
                    {(request as any).neighborhood && (request as any).street && <br />}
                    {(request as any).neighborhood && `${(request as any).neighborhood}`}
                    {(request as any).city && ` - ${(request as any).city}`}
                    {(request as any).state && `/${(request as any).state}`}
                    {(request as any).cep && ` - CEP: ${(request as any).cep}`}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
        
        <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900">Status da Solicitação</h2>
            <select
              value={request.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              className="px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            >
              <option value="pending">Pendente</option>
              <option value="under_evaluation">Em Avaliação</option>
              <option value="quotes_received">Orçamentos Recebidos</option>
              <option value="closed">Fechado</option>
              <option value="cancelled">Cancelado</option>
            </select>
          </div>
          <p className="text-slate-600 text-sm">
            Criado em {new Date(request.created_at).toLocaleDateString('pt-BR')}
          </p>
        </div>

        {request.status === 'under_evaluation' && (
          <div className="bg-blue-50 rounded-xl border border-blue-200 p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <Clock className="w-5 h-5 text-blue-600" />
              <h2 className="text-lg font-semibold text-slate-900">Prazo de Resposta</h2>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <label className="block text-sm font-semibold text-slate-900 mb-2">
                  Dias para enviar orçamentos
                </label>
                <select
                  value={responseDeadline || ''}
                  onChange={(e) => setResponseDeadline(e.target.value ? parseInt(e.target.value) : null)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                >
                  <option value="">Selecione o prazo</option>
                  {Array.from({ length: 30 }, (_, i) => i + 1).map((day) => (
                    <option key={day} value={day}>
                      {day} {day === 1 ? 'dia' : 'dias'}
                    </option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleUpdateDeadline}
                disabled={!responseDeadline || savingDeadline}
                className="mt-7 flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-4 h-4" />
                {savingDeadline ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
            {responseDeadline && (
              <p className="text-sm text-blue-700 mt-3">
                O cliente será informado que os orçamentos serão enviados em até {responseDeadline} {responseDeadline === 1 ? 'dia' : 'dias'}.
              </p>
            )}
          </div>
        )}

        {request.description && (
          <div className="bg-white rounded-xl border border-slate-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-3">Descrição</h2>
            <p className="text-slate-700 whitespace-pre-wrap">{request.description}</p>
          </div>
        )}

        {request.status === 'cancelled' && request.cancellation_reason && (
          <div className="bg-red-50 rounded-xl border border-red-200 p-6 mb-6">
            <h2 className="text-lg font-semibold text-red-900 mb-3">Motivo do Cancelamento</h2>
            <p className="text-red-800 whitespace-pre-wrap">{request.cancellation_reason}</p>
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
                  className="flex items-center justify-between bg-slate-50 rounded-lg p-4 border border-slate-200"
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
                    className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
                  >
                    <Download className="w-4 h-4" />
                    Baixar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900">
              Orçamentos ({request.quotes.length}/3)
            </h2>
            {canAddQuotes && request.quotes.length < 3 && request.status !== 'closed' && request.status !== 'cancelled' && (
              <button
                onClick={() => setShowQuoteForm(!showQuoteForm)}
                className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Adicionar Orçamento
              </button>
            )}
          </div>

          {!canAddQuotes && request.status === 'pending' && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6">
              <p className="text-sm text-amber-800">
                Altere o status para "Em Avaliação" para poder adicionar orçamentos.
              </p>
            </div>
          )}

          {showQuoteForm && canAddQuotes && (
            <form onSubmit={handleAddQuote} className="bg-slate-50 rounded-lg p-6 mb-6 border border-slate-200">
              <h3 className="font-semibold text-slate-900 mb-4">Novo Orçamento</h3>
              <div className="grid md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Nome do Fornecedor *
                  </label>
                  <input
                    type="text"
                    value={quoteForm.supplier_name}
                    onChange={(e) => setQuoteForm({ ...quoteForm, supplier_name: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Preço (BRL) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={quoteForm.price}
                    onChange={(e) => setQuoteForm({ ...quoteForm, price: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Prazo de Entrega (dias)
                  </label>
                  <input
                    type="number"
                    value={quoteForm.delivery_days}
                    onChange={(e) => setQuoteForm({ ...quoteForm, delivery_days: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  />
                </div>
              </div>
              <div className="mb-4">
                <label className="block text-sm font-semibold text-slate-900 mb-2">
                  Condições
                </label>
                <textarea
                  value={quoteForm.conditions}
                  onChange={(e) => setQuoteForm({ ...quoteForm, conditions: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                  placeholder="Forma de pagamento, garantias, etc."
                />
              </div>
              <div className="mb-4">
                <label className="block text-sm font-semibold text-slate-900 mb-2">
                  Anexar Orçamento (opcional)
                </label>
                <div className="relative">
                  <input
                    type="file"
                    id="quote-file"
                    onChange={handleFileSelect}
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    className="hidden"
                  />
                  <label
                    htmlFor="quote-file"
                    className="flex items-center justify-center gap-2 w-full px-4 py-3 border-2 border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <Upload className="w-5 h-5 text-slate-400" />
                    <span className="text-slate-600">
                      {quoteForm.file ? quoteForm.file.name : 'Selecionar arquivo (PDF, JPG, PNG, DOC - Máx. 10MB)'}
                    </span>
                  </label>
                  {quoteForm.file && (
                    <button
                      type="button"
                      onClick={() => setQuoteForm({ ...quoteForm, file: null })}
                      className="absolute top-2 right-2 bg-red-100 text-red-600 p-1 rounded-full hover:bg-red-200"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowQuoteForm(false)}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  {saving ? 'Salvando...' : 'Salvar Orçamento'}
                </button>
              </div>
            </form>
          )}

          {request.quotes.length > 0 ? (
            <div className="grid md:grid-cols-3 gap-4">
              {request.quotes.map((quote) => (
                <div
                  key={quote.id}
                  className={`bg-slate-50 rounded-lg p-6 border-2 ${
                    request.selected_quote_id === quote.id
                      ? 'border-green-500'
                      : 'border-slate-200'
                  }`}
                >
                  {request.selected_quote_id === quote.id && (
                    <div className="text-green-600 font-semibold mb-3 text-sm">
                      ✓ Selecionado pelo Cliente
                    </div>
                  )}
                  <h3 className="text-lg font-semibold text-slate-900 mb-3">{quote.supplier_name}</h3>
                  <div className="space-y-2 mb-4">
                    <div>
                      <p className="text-sm text-slate-600">Preço</p>
                      <p className="text-xl font-bold text-slate-900">{formatCurrency(quote.price)}</p>
                    </div>
                    {quote.delivery_days && (
                      <div>
                        <p className="text-sm text-slate-600">Entrega</p>
                        <p className="text-sm font-semibold text-slate-900">{quote.delivery_days} dias</p>
                      </div>
                    )}
                    {quote.conditions && (
                      <div>
                        <p className="text-sm text-slate-600">Condições</p>
                        <p className="text-sm text-slate-700">{quote.conditions}</p>
                      </div>
                    )}
                    {quote.filename && (
                      <div className="pt-2 border-t border-slate-200">
                        <button
                          onClick={() => handleDownloadQuoteFile(quote.id, quote.filename!)}
                          className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
                        >
                          <FileText className="w-4 h-4" />
                          <span className="truncate">{quote.filename}</span>
                          <Download className="w-4 h-4 ml-auto flex-shrink-0" />
                        </button>
                      </div>
                    )}
                  </div>
                  {request.status !== 'closed' && request.status !== 'cancelled' && (
                    <button
                      onClick={() => handleDeleteQuote(quote.id)}
                      className="flex items-center gap-2 text-red-600 hover:text-red-700 font-medium text-sm"
                    >
                      <Trash2 className="w-4 h-4" />
                      Excluir
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-slate-600">Nenhum orçamento adicionado ainda</p>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
