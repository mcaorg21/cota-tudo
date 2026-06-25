import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '@/react-app/auth';
import { Loader2 } from 'lucide-react';

export default function AuthCallback() {
  const { exchangeCodeForSessionToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let isMounted = true;

    const handleCallback = async () => {
      try {
        await exchangeCodeForSessionToken();
        if (isMounted) {
          navigate('/dashboard');
        }
      } catch (error) {
        console.error('Authentication failed:', error);
        if (isMounted) {
          navigate('/');
        }
      }
    };

    handleCallback();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="animate-spin mb-4">
        <Loader2 className="w-10 h-10 text-blue-600" />
      </div>
      <p className="text-slate-600">Concluindo login...</p>
    </div>
  );
}
