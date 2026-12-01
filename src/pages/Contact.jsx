import { useState } from 'react';
import { Link } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import PublicFooter from '@/components/layout/PublicFooter';
import { CheckCircle2, Wallet } from 'lucide-react';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setStatus('sending');
    try {
      await base44.entities.ContactMessage.create({
        name: form.name.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
      });
      setStatus('sent');
      setForm({ name: '', email: '', message: '' });
    } catch {
      setStatus('idle');
      setError('Não foi possível enviar agora. Tente novamente em instantes.');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-5 pt-8 pb-10">
        <header className="flex items-center gap-2 mb-8">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary">
            <Wallet size={18} className="text-primary-foreground" aria-hidden="true" />
          </div>
          <Link to="/" className="font-semibold text-foreground">
            FlowFinanças
          </Link>
        </header>

        <h1 className="text-2xl font-bold text-foreground">Fale com a gente</h1>
        <p className="mt-2 text-sm text-slate-600">
          Dúvidas, sugestões ou problemas com a sua conta? Envie uma mensagem e respondemos por e-mail.
        </p>

        {status === 'sent' ? (
          <div className="mt-6 flex items-start gap-3 p-4 bg-green-50 border border-green-100 rounded-2xl">
            <CheckCircle2 size={20} className="text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-green-700">Mensagem enviada</p>
              <p className="text-xs text-green-700 mt-0.5">
                Obrigado pelo contato. Vamos responder no e-mail informado.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-medium text-slate-500 mb-1">
                Nome
              </label>
              <input
                id="contact-name"
                required
                value={form.name}
                onChange={update('name')}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-card text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="contact-email" className="block text-xs font-medium text-slate-500 mb-1">
                E-mail
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={form.email}
                onChange={update('email')}
                className="w-full min-h-[44px] px-3 rounded-xl border border-slate-200 bg-card text-sm outline-none focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="contact-message" className="block text-xs font-medium text-slate-500 mb-1">
                Mensagem
              </label>
              <textarea
                id="contact-message"
                required
                rows={5}
                value={form.message}
                onChange={update('message')}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-card text-sm outline-none focus:border-primary resize-none"
              />
            </div>

            {error && <p className="text-xs text-red-600">{error}</p>}

            <button
              type="submit"
              disabled={status === 'sending'}
              className="w-full min-h-[44px] rounded-xl bg-primary text-primary-foreground text-sm font-medium disabled:opacity-60"
            >
              {status === 'sending' ? 'Enviando...' : 'Enviar mensagem'}
            </button>
          </form>
        )}

        <PublicFooter />
      </div>
    </div>
  );
}