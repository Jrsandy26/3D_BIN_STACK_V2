import React from 'react';
import { ErrorBoundary as ReactErrorBoundary, FallbackProps } from 'react-error-boundary';
import Card from './ErrorCard';

const ErrorFallback = ({ error, resetErrorBoundary }: FallbackProps) => {
  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6 font-sans text-slate-200">
      <Card 
        code="CRASH"
        message={error instanceof Error ? error.message : String(error)}
        buttonText="Try Again"
        onButtonClick={resetErrorBoundary}
      />
    </div>
  );
};

export const GlobalErrorBoundary = ({ children }: { children: React.ReactNode }) => {
  return (
    <ReactErrorBoundary FallbackComponent={ErrorFallback} onReset={() => window.location.href = '/'}>
      {children}
    </ReactErrorBoundary>
  );
};
