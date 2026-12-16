import { Link, NavLink } from 'react-router-dom';
import { Clapperboard, Menu, Ticket, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header">
      <div className="header-inner container">
        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark"><Clapperboard size={19} /></span>
          <span>NOIR<span className="brand-dot">.</span></span>
        </Link>
        <button className="mobile-menu-button icon-button" onClick={() => setMenuOpen((value) => !value)} aria-label="Открыть меню">
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`}>
          <NavLink to="/" end onClick={closeMenu}>Главная</NavLink>
          <NavLink to="/catalog" onClick={closeMenu}>Фильмы</NavLink>
          <NavLink to="/schedule" onClick={closeMenu}>Сеансы</NavLink>
          {user && <NavLink to="/tickets" onClick={closeMenu}>Мои билеты</NavLink>}
          {user?.role === 'admin' && <NavLink to="/admin" onClick={closeMenu}>Управление</NavLink>}
          {user ? (
            <div className="nav-user">
              <span className="nav-user-name"><UserRound size={15} /> {user.name}</span>
              <button className="button button-ghost button-small" onClick={() => { logout(); closeMenu(); }}>Выйти</button>
            </div>
          ) : (
            <Link to="/auth" className="button button-primary button-small nav-login" onClick={closeMenu}><Ticket size={15} /> Войти</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
