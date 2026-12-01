import { Link } from 'react-router-dom';

export default function PublicFooter() {
  return (
    <footer className="mt-10 text-center">
      <nav aria-label="Páginas públicas" className="flex items-center justify-center gap-2">
        <Link
          to="/sobre"
          className="inline-flex items-center min-h-[44px] px-3 text-xs font-medium text-slate-500 hover:text-primary"
        >
          Sobre
        </Link>
        <span className="text-xs text-slate-300" aria-hidden="true">
          ·
        </span>
        <Link
          to="/contato"
          className="inline-flex items-center min-h-[44px] px-3 text-xs font-medium text-slate-500 hover:text-primary"
        >
          Contato
        </Link>
      </nav>
      <p className="text-xs text-slate-500">FlowFinanças · Controle financeiro pessoal</p>
    </footer>
  );
}