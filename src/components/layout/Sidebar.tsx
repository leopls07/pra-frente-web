import { NavLink, useNavigate } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import { useAuthStore } from '../../store/useAuthStore';

const NAV_ITEMS = [
  { to: '/', icon: 'home', label: 'Dashboard' },
  { to: '/corridas', icon: 'car', label: 'Corridas' },
  { to: '/abastecimentos', icon: 'fuel', label: 'Abastecimento' },
  { to: '/relatorios', icon: 'stats', label: 'Relatórios' },
  { to: '/metas', icon: 'target', label: 'Metas' },
];

export function Sidebar() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const initials = user?.name
    ? user.name.split(' ').map((p) => p[0]).slice(0, 2).join('')
    : '?';

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-name">PRA<span>FRENTE</span></div>
      </div>

      <div className="nav-group-label">Painel</div>
      <nav className="nav">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <span className="nav-icon"><Icon name={item.icon} size={17} /></span>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="nav-group-label">Conta</div>
      <nav className="nav">
        <NavLink
          to="/configuracoes"
          className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
        >
          <span className="nav-icon"><Icon name="settings" size={17} /></span>
          Configurações
        </NavLink>
        <button className="nav-item" onClick={handleLogout} style={{ color: 'var(--cost)' }}>
          <span className="nav-icon" style={{ color: 'var(--cost)' }}><Icon name="logout" size={17} /></span>
          Sair
        </button>
      </nav>

      <div className="user-card">
        <div className="user-avatar">{initials}</div>
        <div style={{ overflow: 'hidden', flex: 1 }}>
          <div className="user-name">{user?.name}</div>
          <div className="user-mail" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {user?.email}
          </div>
        </div>
      </div>
    </aside>
  );
}
