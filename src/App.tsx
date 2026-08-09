import React, { useState, useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { GlobalErrorBoundary } from './components/errors/ErrorBoundary';
import { ErrorType } from './services/ErrorService';
import { Settings } from 'lucide-react';

// Lazy-load heavy pages and layout modules for optimized performance
const Dashboard = lazy(() => import('./pages/Dashboard'));
const NotFound404 = lazy(() => import('./components/errors/NotFound404'));
const GenericErrorPage = lazy(() => import('./components/errors/GenericErrorPage'));

// TVS Branded Sleek Industrial Loading Indicator
const TvsSleekLoading = () => (
  <div className="min-h-screen bg-[#080c15] text-slate-100 flex flex-col items-center justify-center font-sans">
    <div className="flex flex-col items-center gap-4">
      <div className="relative w-12 h-12">
        <div className="absolute inset-0 border-2 border-blue-500/20 rounded-full"></div>
        <div className="absolute inset-0 border-2 border-t-blue-500 border-r-blue-500 rounded-full animate-spin"></div>
      </div>
      <div className="flex flex-col items-center text-center">
        <h2 className="text-sm font-semibold tracking-wider text-slate-300 uppercase font-mono">TVS Motor Company</h2>
        <p className="text-xs text-slate-500 mt-1 font-mono">Loading Logistics Optimization Platform...</p>
      </div>
    </div>
  </div>
);

const MaintenanceBypass = ({ setIsAdmin }: { setIsAdmin: (val: boolean) => void }) => {
  return (
    <button 
      onClick={() => {
        localStorage.setItem('isAdmin', 'true');
        setIsAdmin(true);
      }}
      className="fixed bottom-4 right-4 bg-slate-900 border border-slate-700 text-slate-400 hover:text-white px-4 py-2 rounded-lg text-xs font-mono shadow-xl flex items-center gap-2 opacity-30 hover:opacity-100 transition-opacity z-50"
    >
      <Settings className="w-3 h-3" />
      Admin Bypass
    </button>
  );
};

function ErrorButton() {
  return (
    <button
      onClick={() => {
        throw new Error('This is your first error!');
      }}
      className="fixed bottom-4 left-4 z-50 rounded-lg border border-red-500/30 bg-red-950/80 px-4 py-2 text-xs font-mono text-red-100 shadow-xl transition hover:bg-red-900"
    >
      Break the world
    </button>
  );
}

export default function App() {
  const [isMaintenance, setIsMaintenance] = useState(localStorage.getItem('maintenanceMode') === 'true');
  const [isAdmin, setIsAdmin] = useState(localStorage.getItem('isAdmin') === 'true');

  useEffect(() => {
    const checkState = () => {
      setIsMaintenance(localStorage.getItem('maintenanceMode') === 'true');
      setIsAdmin(localStorage.getItem('isAdmin') === 'true');
    };
    
    window.addEventListener('storage', checkState);
    window.addEventListener('maintenance-toggled', checkState);
    window.addEventListener('admin-toggled', checkState);
    
    return () => {
      window.removeEventListener('storage', checkState);
      window.removeEventListener('maintenance-toggled', checkState);
      window.removeEventListener('admin-toggled', checkState);
    };
  }, []);

  if (isMaintenance && !isAdmin) {
    return (
      <GlobalErrorBoundary>
        <BrowserRouter>
          <Suspense fallback={<TvsSleekLoading />}>
            <GenericErrorPage 
              type={ErrorType.HTTP_503} 
              title="System Maintenance"
              message="We are currently upgrading our systems to improve performance. The platform will be back online shortly."
            />
          </Suspense>
          <MaintenanceBypass setIsAdmin={setIsAdmin} />
        </BrowserRouter>
      </GlobalErrorBoundary>
    );
  }

  return (
    <GlobalErrorBoundary>
      <BrowserRouter>
        {isMaintenance && isAdmin && (
          <div className="fixed top-0 left-0 w-full bg-amber-600 text-amber-50 text-xs font-bold text-center py-1 z-[100] flex justify-center items-center gap-2 shadow-md">
            ⚠️ SYSTEM IS IN MAINTENANCE MODE (Admin Bypass Active)
            <button 
              onClick={() => {
                localStorage.removeItem('isAdmin');
                setIsAdmin(false);
                window.dispatchEvent(new Event('admin-toggled'));
              }}
              className="underline ml-2 hover:text-white font-normal"
            >
              Revoke Admin Status
            </button>
          </div>
        )}
        <Suspense fallback={<TvsSleekLoading />}>
          <Routes>
            <Route path="/" element={<><Dashboard /><ErrorButton /></>} />
            
            {/* Demonstration routes for Error Pages */}
            <Route path="/401" element={<GenericErrorPage type={ErrorType.HTTP_401} />} />
            <Route path="/403" element={<GenericErrorPage type={ErrorType.HTTP_403} />} />
            <Route path="/429" element={<GenericErrorPage type={ErrorType.HTTP_429} />} />
            <Route path="/500" element={<GenericErrorPage type={ErrorType.HTTP_500} />} />
            <Route path="/503" element={<GenericErrorPage type={ErrorType.HTTP_503} />} />
            <Route path="/network-error" element={<GenericErrorPage type={ErrorType.NETWORK} />} />
            
            <Route path="*" element={<NotFound404 />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </GlobalErrorBoundary>
  );
}
