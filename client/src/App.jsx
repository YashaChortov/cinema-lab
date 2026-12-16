import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import MovieDetails from './pages/MovieDetails';
import Schedule from './pages/Schedule';
import MyTickets from './pages/MyTickets';
import Admin from './pages/Admin';
import AuthPage from './pages/AuthPage';
import OAuthSuccess from './pages/OAuthSuccess';

function ProtectedRoute({ admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="route-loading">Проверяем сессию…</div>;
  if (!user) return <Navigate to="/auth" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return <Outlet />;
}


function SiteLayout() {
  return <><Navbar /><Outlet /><Footer /></>;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="/movies/:id" element={<MovieDetails />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/oauth-success" element={<OAuthSuccess />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/tickets" element={<MyTickets />} />
          </Route>
          <Route element={<ProtectedRoute admin />}>
            <Route path="/admin" element={<Admin />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
