import React from 'react';
import { motion } from 'motion/react';

interface LoadingStateProps {
  message?: string;
}

export default function LoadingState({ message = "Loading content..." }: LoadingStateProps) {
  return (
    <div className="flex flex-col items-center justify-center p-12 h-full w-full">
      <div className="relative w-12 h-12 mb-6">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="absolute inset-0 border-2 border-slate-700 rounded-full"
        />
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
          className="absolute inset-0 border-2 border-transparent border-t-indigo-500 rounded-full"
        />
      </div>
      <p className="text-sm font-medium text-slate-400 animate-pulse">{message}</p>
      
      {/* Optional Skeleton structure */}
      <div className="w-full max-w-2xl mt-12 space-y-4">
        <div className="h-8 bg-slate-800/50 rounded-lg w-1/3 animate-pulse" />
        <div className="h-32 bg-slate-800/30 rounded-xl w-full animate-pulse" />
        <div className="grid grid-cols-3 gap-4">
          <div className="h-24 bg-slate-800/30 rounded-xl animate-pulse" />
          <div className="h-24 bg-slate-800/30 rounded-xl animate-pulse" />
          <div className="h-24 bg-slate-800/30 rounded-xl animate-pulse" />
        </div>
      </div>
    </div>
  );
}
