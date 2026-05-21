import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StoreProvider } from './lib/store.jsx';
import Layout from './components/Layout.jsx';
import { useShareMode } from './lib/shareMode.js';
import Dashboard from './pages/Dashboard.jsx';
import Setup from './pages/Setup.jsx';
import Fixtures from './pages/Fixtures.jsx';
import Admin from './pages/Admin.jsx';

function GuardedRoute({ children }) {
  const shareMode = useShareMode();
  if (shareMode) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/fixtures" element={<Fixtures />} />
            <Route path="/setup" element={<GuardedRoute><Setup /></GuardedRoute>} />
            <Route path="/admin" element={<GuardedRoute><Admin /></GuardedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </HashRouter>
    </StoreProvider>
  );
}
