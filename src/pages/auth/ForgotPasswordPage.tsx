import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../../services/api';
import { Icon } from '../../components/ui/Icon';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSuccess('Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha.');
    } catch {
      setError('Algo deu errado. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <button
          onClick={() => navigate('/login')}
          style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-2)', marginBottom: 20, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          <Icon name="arrowUp" size={14} stroke={2} color="var(--text-2)" />
          Voltar para login
        </button>

        <div className="auth-logo">
          <div className="auth-logo-name">PRA<span>FRENTE</span></div>
        </div>

        <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800 }}>Esqueceu a senha?</h2>
        <p style={{ margin: '0 0 24px', fontSize: 13, color: 'var(--text-2)' }}>
          Informe seu e-mail e enviaremos um link para redefinir sua senha.
        </p>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        {!success && (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>E-mail</label>
              <input
                className="form-input"
                type="email"
                placeholder="seu@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%', justifyContent: 'center', padding: '11px 16px', fontSize: 14 }}
            >
              {loading ? 'Enviando…' : 'Enviar link'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
