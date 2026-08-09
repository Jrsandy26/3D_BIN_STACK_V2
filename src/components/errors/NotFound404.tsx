import React from 'react';
import ErrorCard from './ErrorCard';

export default function NotFound404() {
  return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-6 font-sans text-slate-300">
      <ErrorCard 
        code="404"
        message="Nothing to see here."
        buttonText="Go Home"
        buttonHref="/"
      />
    </div>
  );
}
