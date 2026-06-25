import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/react-app/auth';
import { Upload, X, FileText, Loader2, MapPin, Plus } from 'lucide-react';
import DashboardLayout from '@/react-app/components/DashboardLayout';
import AlertModal from '@/react-app/components/AlertModal';

interface DeliveryAddress {
  id: number;
  address_name: string | null;
  cep: string;
  street: string;
  number: string;
  complement: string | null;
  neighborhood: string;
  city: string;
  state: string;
}

export default function NewRequest() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [alertModal, setAlertModal] = useState<{ isOpen: boolean; message: string; type: 'info' | 'warning' }>({
    isOpen: false,
    message: '',
    type: 'info'
  });

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  
  const [savedAddresses, setSavedAddresses] = useState<DeliveryAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [loadingCep, setLoadingCep] = useState(false);
  const [newAddress, setNewAddress] = useState({
    address_name: '',
    cep: '',
    street: '',
    number: '',
    complement: '',
    neighborhood: '',
    city: '',
    state: '',
  });

  useEffect(() => {
    if (user) {
      checkSubscription();
      fetchDeliveryAddresses();
    }
  }, [user]);

  const fetchDeliveryAddresses = async () => {
    try {
      const response = await fetch('/api/delivery-addresses');
      if (response.ok) {
        const data = await response.json();
        setSavedAddresses(data);
        if (data.length > 0) {
          setSelectedAddressId(data[0].id);
          setShowNewAddressForm(false);
        } else {
          // Se não há endereços salvos, mostrar automaticamente o formulário de novo endereço
          setShowNewAddressForm(true);
        }
      }
    } catch (error) {
      console.error('Failed to fetch delivery addresses:', error);
      setShowNewAddressForm(true);
    }
  };

  const checkSubscription = async () => {
    try {
      const response = await fetch('/api/profile');
      if (response.ok) {
        const profile = await response.json();
        if (!profile || profile.subscription_status !== 'active') {
          navigate('/subscription-blocked');
          return;
        }

        const isIndividual = profile.customer_type === 'individual';
        const isBusiness = profile.customer_type === 'business';
        
        if (!profile.customer_type) {
          setAlertModal({
            isOpen: true,
            message: 'Por favor, complete seus dados cadastrais antes de criar uma solicitação.',
            type: 'warning'
          });
          return;
        }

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
      } else {
        navigate('/subscription-blocked');
      }
    } catch (error) {
      console.error('Failed to check subscription:', error);
      navigate('/subscription-blocked');
    }
  };

  const handleAlertClose = () => {
    const shouldNavigateToProfile = alertModal.message.includes('dados cadastrais') || 
                                     alertModal.message.includes('dados pessoais') || 
                                     alertModal.message.includes('dados empresariais');
    const shouldNavigateToDashboard = alertModal.message.includes('limite de');
    
    setAlertModal({ isOpen: false, message: '', type: 'info' });
    
    if (shouldNavigateToProfile) {
      navigate('/profile');
    } else if (shouldNavigateToDashboard) {
      navigate('/dashboard');
    }
  };

  if (!user) {
    navigate('/');
    return null;
  }

  const formatCEP = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 5) return numbers;
    return `${numbers.slice(0, 5)}-${numbers.slice(5, 8)}`;
  };

  const handleCepChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCEP(e.target.value);
    setNewAddress({ ...newAddress, cep: formatted });

    const numbers = formatted.replace(/\D/g, '');
    if (numbers.length === 8) {
      setLoadingCep(true);
      try {
        const response = await fetch(`https://viacep.com.br/ws/${numbers}/json/`);
        const data = await response.json();
        
        if (!data.erro) {
          setNewAddress(prev => ({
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

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setFiles([...files, ...Array.from(e.target.files)]);
    }
  };

  const removeFile = (index: number) => {
    setFiles(files.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    // Validate delivery address
    if (!showNewAddressForm && !selectedAddressId) {
      setAlertModal({
        isOpen: true,
        message: 'Por favor, selecione um endereço de entrega.',
        type: 'warning'
      });
      return;
    }

    if (showNewAddressForm) {
      if (!newAddress.cep || !newAddress.street || !newAddress.number || 
          !newAddress.neighborhood || !newAddress.city || !newAddress.state) {
        setAlertModal({
          isOpen: true,
          message: 'Por favor, preencha todos os campos obrigatórios do endereço de entrega.',
          type: 'warning'
        });
        return;
      }
    }

    setSubmitting(true);

    try {
      const requestBody: {
        title: string;
        description: string;
        delivery_address_id?: number;
        new_delivery_address?: typeof newAddress;
      } = { 
        title, 
        description 
      };

      if (showNewAddressForm) {
        requestBody.new_delivery_address = newAddress;
      } else if (selectedAddressId !== null) {
        requestBody.delivery_address_id = selectedAddressId;
      }

      const response = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const error = await response.json();
        if (response.status === 403 && (error.error === 'Weekly quota exceeded' || error.error === 'Quota exceeded')) {
          setAlertModal({
            isOpen: true,
            message: error.message || 'Você atingiu o limite de cotações do seu plano.',
            type: 'warning'
          });
          setSubmitting(false);
          return;
        }
        throw new Error(error.error || 'Failed to create request');
      }

      const data = await response.json();
      const requestId = data.id;

      for (const file of files) {
        const formData = new FormData();
        formData.append('file', file);

        await fetch(`/api/requests/${requestId}/files`, {
          method: 'POST',
          body: formData,
        });
      }

      navigate(`/requests/${requestId}`);
    } catch (error) {
      console.error('Failed to create request:', error);
      setSubmitting(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const formatAddress = (addr: DeliveryAddress) => {
    const parts: string[] = [];
    if (addr.address_name) parts.push(addr.address_name);
    parts.push(`${addr.street}, ${addr.number}`);
    if (addr.complement) parts.push(addr.complement);
    parts.push(`${addr.neighborhood} - ${addr.city}/${addr.state}`);
    return parts.join(' - ');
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
      <div className="max-w-7xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900">Nova Solicitação de Cotação</h1>
          <p className="text-slate-600 mt-1">Descreva seu projeto e envie os documentos relevantes</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-2">
                  Título da Solicitação *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                  placeholder="ex: Reforma de Escritório - Materiais Elétricos"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-2">
                  Descrição
                </label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={6}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none resize-none"
                  placeholder="Forneça informações detalhadas sobre materiais, serviços, quantidades, especificações e requisitos especiais..."
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-900 mb-2">
                  Documentos do Projeto
                </label>
                <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                  <input
                    type="file"
                    onChange={handleFileChange}
                    multiple
                    className="hidden"
                    id="file-upload"
                    accept=".pdf,.dwg,.docx,.xlsx,.jpg,.jpeg,.png"
                  />
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <Upload className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                    <p className="text-slate-700 font-medium mb-1">Clique para enviar arquivos</p>
                    <p className="text-sm text-slate-500">PDF, DWG, DOCX, imagens, planilhas</p>
                  </label>
                </div>

                {files.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {files.map((file, index) => (
                      <div key={index} className="flex items-center justify-between bg-slate-50 rounded-lg p-3 border border-slate-200">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <FileText className="w-5 h-5 text-blue-600 flex-shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
                            <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="text-slate-400 hover:text-red-600 transition-colors flex-shrink-0"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-600" />
                <h2 className="text-lg font-semibold text-slate-900">Endereço de Entrega *</h2>
              </div>
              {savedAddresses.length > 0 && !showNewAddressForm && (
                <button
                  type="button"
                  onClick={() => setShowNewAddressForm(true)}
                  className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-medium text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Novo Endereço
                </button>
              )}
            </div>

            {savedAddresses.length > 0 && !showNewAddressForm ? (
              <div className="space-y-3">
                {savedAddresses.map((addr) => (
                  <label
                    key={addr.id}
                    className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedAddressId === addr.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="delivery_address"
                      value={addr.id}
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-900">{formatAddress(addr)}</p>
                      <p className="text-xs text-slate-500 mt-1">CEP: {addr.cep}</p>
                    </div>
                  </label>
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    Nome do Endereço (opcional)
                  </label>
                  <input
                    type="text"
                    value={newAddress.address_name}
                    onChange={(e) => setNewAddress({ ...newAddress, address_name: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                    placeholder="ex: Obra Centro, Escritório Principal"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-900 mb-2">
                    CEP *
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={newAddress.cep}
                      onChange={handleCepChange}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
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
                    value={newAddress.street}
                    onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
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
                      value={newAddress.number}
                      onChange={(e) => setNewAddress({ ...newAddress, number: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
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
                      value={newAddress.complement}
                      onChange={(e) => setNewAddress({ ...newAddress, complement: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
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
                    value={newAddress.neighborhood}
                    onChange={(e) => setNewAddress({ ...newAddress, neighborhood: e.target.value })}
                    className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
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
                      value={newAddress.city}
                      onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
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
                      value={newAddress.state}
                      onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value.toUpperCase() })}
                      className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
                      placeholder="UF"
                      maxLength={2}
                      required
                    />
                  </div>
                </div>

                {savedAddresses.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewAddressForm(false);
                      setSelectedAddressId(savedAddresses[0].id);
                    }}
                    className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Usar endereço salvo
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-6 py-3 border border-slate-300 text-slate-700 rounded-lg font-semibold hover:bg-slate-50 transition-colors"
              disabled={submitting}
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!title.trim() || submitting}
              className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-3 rounded-lg font-semibold shadow-md hover:shadow-lg hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Criando...
                </>
              ) : (
                'Enviar Solicitação'
              )}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
    </>
  );
}
