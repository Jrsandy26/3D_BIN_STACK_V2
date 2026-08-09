import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { AlertCircle, Lock, ShieldAlert, Clock, ServerCrash, WifiOff, RotateCcw, Home, Loader2 } from 'lucide-react';
import { ErrorType } from '../../services/ErrorService';
import Card from './ErrorCard';
import NetworkCard from './network';

interface GenericErrorPageProps {
  type: ErrorType;
  title?: string;
  message?: string;
}

export default function GenericErrorPage({ type, title, message }: GenericErrorPageProps) {
  const navigate = useNavigate();
  const [isRetrying, setIsRetrying] = useState(false);
  const [showToast, setShowToast] = useState('');

  const handleRetry = () => {
    setIsRetrying(true);
    setTimeout(() => {
      setIsRetrying(false);
      setShowToast('Action simulated. In a real app, this would retry or redirect.');
      setTimeout(() => setShowToast(''), 3000);
    }, 1500);
  };

  const getErrorConfig = () => {
    switch (type) {
      case ErrorType.HTTP_401:
        return {
          code: '401',
          defaultTitle: 'Authentication Required',
          defaultMessage: 'Your session has expired or you need to log in to access this page.',
        };
      case ErrorType.HTTP_403:
        return {
          code: '403',
          defaultTitle: 'Access Denied',
          defaultMessage: 'You do not have permission to view this resource. Contact your administrator.',
        };
      case ErrorType.HTTP_429:
        return {
          code: '429',
          defaultTitle: 'Too Many Requests',
          defaultMessage: 'You have hit the rate limit. Please wait a moment before trying again.',
        };
      case ErrorType.HTTP_500:
        return {
          code: '500',
          defaultTitle: 'Internal Server Error',
          defaultMessage: 'Something went wrong on our end. Our engineering team has been notified.',
        };
      case ErrorType.HTTP_503:
        return {
          code: '503',
          defaultTitle: 'Service Unavailable',
          defaultMessage: 'We are currently undergoing scheduled maintenance. We will be back online shortly.',
        };
      case ErrorType.NETWORK:
        return {
          code: 'OFFLINE',
          defaultTitle: 'No Internet Connection',
          defaultMessage: 'It seems you are offline. Please check your network connection and try again.',
        };
      default:
        return {
          code: 'ERROR',
          defaultTitle: 'Unexpected Error',
          defaultMessage: 'An unknown error has occurred.',
        };
    }
  };

  const config = getErrorConfig();
  const isNetworkOrServerError = type === ErrorType.NETWORK || type === ErrorType.HTTP_500;

  if (isNetworkOrServerError) {
    return (
      <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center p-6 font-sans text-slate-300">
        <div className="scale-95 sm:scale-100 transition-transform duration-300">
          <NetworkCard
            code={config.code}
            title={title || config.defaultTitle}
            message={message || config.defaultMessage}
          />
        </div>
        <div className="mt-8 flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={handleRetry}
            disabled={isRetrying}
            className="flex items-center gap-2 px-5 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 hover:border-rose-500/50 text-rose-400 rounded-xl text-xs font-mono font-bold transition-all disabled:opacity-50 pointer-events-auto cursor-pointer shadow-lg"
          >
            {isRetrying ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5 animate-pulse" />
            )}
            Retry Connection
          </button>
          <a
            href="/"
            className="flex items-center gap-2 px-5 py-2.5 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-300 rounded-xl text-xs font-mono font-bold transition-all shadow-md"
          >
            <Home className="w-3.5 h-3.5" />
            Return Home
          </a>
        </div>
        
        {showToast && (
          <div className="fixed bottom-6 bg-slate-950 border border-slate-800 text-slate-300 px-4 py-2.5 rounded-lg text-xs font-mono shadow-xl animate-fade-in z-50">
            {showToast}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6 font-sans text-slate-300">
      <Card
        code={config.code}
        message={message || title || config.defaultMessage}
        buttonText="Return Home"
        buttonHref="/"
      />
    </div>
  );
}
