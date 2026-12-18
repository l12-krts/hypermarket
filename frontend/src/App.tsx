import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router';
import { motion } from 'motion/react';
import { useMe } from './lib/queries';
import { Shell } from './components/Shell';
import { ProductSheetProvider } from './components/ProductSheet';
import { Login } from './pages/Login';
import { Home } from './pages/Home';
import { Deals } from './pages/Deals';
import { Wallet } from './pages/Wallet';
import { ListPage } from './pages/List';
import { Watch } from './pages/Watch';
import { Settings } from './pages/Settings';
import { pageFade } from './lib/motion';

const Admin = lazy(() => import('./pages/Admin'));

/** /product/:id (used by notifications) → home with the product sheet open. */
function ProductRedirect() {
  const { id } = useParams();
  return <Navigate to={`/?p=${id}`} replace />;
}

export function App() {
  const me = useMe();
  const location = useLocation();

  if (me.isLoading) return <Splash />;
  if (me.isError || !me.data) {
    return (
      <Routes>
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }

  return (
    <ProductSheetProvider>
      <Shell>
        {/* Tabs switch constantly: no exit wait, just a short fade-in of the new screen. */}
        <motion.div key={location.pathname} initial={{ opacity: 0 }} animate={{ opacity: 1, transition: pageFade }}>
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/deals" element={<Deals />} />
              <Route path="/wallet" element={<Wallet />} />
              <Route path="/list" element={<ListPage />} />
              <Route path="/watch" element={<Watch />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/admin" element={<Suspense fallback={null}><Admin /></Suspense>} />
              <Route path="/product/:id" element={<ProductRedirect />} />
              <Route path="/login" element={<Navigate to="/" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </motion.div>
      </Shell>
    </ProductSheetProvider>
  );
}

function Splash() {
  return (
    <div className="grid h-dvh place-items-center">
      <img src="/icon.svg" alt="" className="size-16 animate-pulse rounded-[18px]" />
    </div>
  );
}
