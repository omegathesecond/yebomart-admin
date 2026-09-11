import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, AlertCircle } from 'lucide-react';
import YeboLogo from '../components/YeboLogo';
import Button from '../components/Button';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    const result = await login(email, password);
    setIsLoading(false);

    if (result.success) {
      navigate(from, { replace: true });
    } else {
      setError(result.error || 'Login failed');
    }
  };

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="mb-8 text-center">
          <YeboLogo suffix="Mart" chip="Admin" />
          <h1 className="mt-5 text-[26px] font-semibold tracking-[-0.03em]">Staff sign in</h1>
          <p className="mt-2 text-[14px] text-mute">This dashboard manages every shop on YeboMart.</p>
        </div>

        {/* Login Form */}
        <div className="rounded-sharp border border-line-strong bg-cream p-6">
          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-sharp border border-bad bg-cream p-3 text-[13px] text-bad">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="eyebrow mb-2 block">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-mute" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@yebomart.com"
                  required
                  className="input pl-11"
                />
              </div>
            </div>

            <div>
              <label className="eyebrow mb-2 block">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[17px] w-[17px] -translate-y-1/2 text-mute" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="input pl-11"
                />
              </div>
            </div>

            <Button
              type="submit"
              isLoading={isLoading}
              className="w-full"
              size="lg"
            >
              Sign In
            </Button>
          </form>
        </div>

        <p className="m mt-6 text-center text-[11px] uppercase tracking-[0.1em] text-mist">
          &copy; {new Date().getFullYear()} YeboMart. All rights reserved.
        </p>
      </div>
    </div>
  );
}
