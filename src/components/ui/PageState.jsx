import { RefreshCw } from 'lucide-react';

export function LoadingState() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-8 h-8 border-4 border-slate-200 border-t-primary rounded-full animate-spin"></div>
    </div>
  );
}

export function ErrorState({ onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen gap-3">
      <p className="text-sm text-slate-400">Erro ao carregar dados</p>
      {onRetry && (
        <button onClick={onRetry} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm">
          <RefreshCw size={16} /> Tentar novamente
        </button>
      )}
    </div>
  );
}