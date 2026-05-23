import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authApi } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { Icon } from '../components/ui/Icon';

export function ConfiguracoesPage() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (novaSenha !== confirmar) { setError('As senhas não coincidem.'); return; }
    if (novaSenha.length < 6) { setError('A nova senha deve ter pelo menos 6 caracteres.'); return; }
    setSaving(true);
    try {
      await authApi.changePassword(senhaAtual, novaSenha);
      setSuccess('Senha alterada com sucesso!');
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmar('');
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || 'Erro ao alterar senha.');
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <>
      <header className="page-head">
        <div className="greet">
          <h1>Configurações</h1>
          <p>Gerencie sua conta</p>
        </div>
      </header>

      <div style={{ maxWidth: 520 }}>
        {/* Profile card */}
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-head">
            <h3 className="card-title">Perfil</h3>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{
              width: 52, height: 52, borderRadius: '50%',
              background: 'var(--primary)', color: 'var(--text)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 800, fontSize: 20, flexShrink: 0,
            }}>
              {user?.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16 }}>{user?.name}</div>
              <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 2 }}>{user?.email}</div>
            </div>
          </div>
        </div>

        {/* Change password */}
        <div className="card" style={{ marginBottom: 18 }}>
          <div className="card-head">
            <h3 className="card-title">Alterar senha</h3>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <form onSubmit={handleChangePassword}>
            <div className="form-group">
              <label>Senha atual</label>
              <div style={{ position: 'relative' }}>
                <input
                  className="form-input"
                  type={showPwd ? 'text' : 'password'}
                  value={senhaAtual}
                  onChange={(e) => setSenhaAtual(e.target.value)}
                  placeholder="••••••••"
                  required
                  style={{ paddingRight: 42 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-2)', padding: 0 }}
                >
                  <Icon name={showPwd ? 'eyeOff' : 'eye'} size={18} />
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>Nova senha</label>
              <input
                className="form-input"
                type={showPwd ? 'text' : 'password'}
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
              />
            </div>

            <div className="form-group">
              <label>Confirmar nova senha</label>
              <input
                className="form-input"
                type={showPwd ? 'text' : 'password'}
                value={confirmar}
                onChange={(e) => setConfirmar(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Salvando…' : 'Alterar senha'}
            </button>
          </form>
        </div>

        {/* Logout */}
        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Sessão</h3>
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 0 }}>
            Ao sair, você precisará fazer login novamente para acessar o dashboard.
          </p>
          <button className="btn btn-danger" onClick={handleLogout}>
            <Icon name="logout" size={15} />Sair da conta
          </button>
        </div>
      </div>
    </>
  );
}
