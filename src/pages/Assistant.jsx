import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTransactionsByMonth, useCategories, useBudget } from '@/hooks/useFinanceData';
import { useCardsAndBills } from '@/hooks/useCardsData';
import { buildForecast } from '@/lib/forecast';
import { answerQuestion, ASSISTANT_SUGGESTIONS } from '@/lib/assistant';
import { getMonthNameFull, sumAmounts } from '@/lib/format';
import { ChevronLeft, Send, Sparkles, ShieldCheck } from 'lucide-react';

export default function Assistant() {
  const navigate = useNavigate();
  const [now] = useState(() => new Date());
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);

  const { data: monthTransactions = [] } = useTransactionsByMonth(now.getFullYear(), now.getMonth());
  const { data: categories = [] } = useCategories();
  const { data: budget = null } = useBudget();
  const { cards, purchases, bills, recurring } = useCardsAndBills();

  const monthLabel = `${getMonthNameFull(now.getMonth())} de ${now.getFullYear()}`;

  const context = useMemo(() => {
    const expenses = monthTransactions.filter(txn => txn.type !== 'receita');
    const incomes = monthTransactions.filter(txn => txn.type === 'receita');
    const cashCents = Math.round(sumAmounts([
      ...incomes.map(txn => txn.amount),
      ...expenses.map(txn => -txn.amount),
    ]) * 100);
    return {
      transactions: monthTransactions,
      categories,
      budget,
      monthLabel,
      forecast: buildForecast({ balanceCents: cashCents, bills, cards, purchases, recurring }),
    };
  }, [monthTransactions, categories, budget, monthLabel, bills, cards, purchases, recurring]);

  const ask = (text) => {
    const value = String(text ?? question).trim();
    if (!value) return;
    const result = answerQuestion(value, context);
    setMessages(prev => [
      ...prev,
      { role: 'user', text: value },
      { role: 'assistant', text: result.answer, details: result.details },
    ]);
    setQuestion('');
  };

  return (
    <div className="px-4 pt-6 pb-8 space-y-4">
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate(-1)}
          aria-label="Voltar"
          className="flex items-center justify-center w-11 h-11 -ml-2 text-slate-600"
        >
          <ChevronLeft size={24} />
        </button>
        <h1 className="text-lg font-semibold text-slate-900">Assistente</h1>
        <div className="w-11" />
      </div>

      <div className="flex items-start gap-2 p-3 bg-white border border-slate-100 rounded-2xl">
        <ShieldCheck size={16} className="text-green-600 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-slate-500">
          As respostas são calculadas no seu aparelho com os seus dados de {monthLabel}. Nada é enviado para
          fora do app.
        </p>
      </div>

      {messages.length === 0 && (
        <div className="text-center py-6 bg-white rounded-2xl border border-slate-100">
          <Sparkles size={28} className="mx-auto text-primary mb-2" />
          <p className="text-sm text-slate-600 font-medium">Pergunte sobre suas finanças</p>
          <p className="text-xs text-slate-400 mt-1 px-8">
            Gastos, categorias, orçamento e projeção do mês — sempre com números do seu histórico.
          </p>
        </div>
      )}

      <div className="space-y-3">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 ${
                message.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-white border border-slate-100 text-slate-700'
              }`}
            >
              <p className="text-sm leading-snug">{message.text}</p>
              {message.details?.length > 0 && (
                <div className="mt-2 space-y-1 border-t border-slate-100 pt-2">
                  {message.details.map(detail => (
                    <div key={detail.label} className="flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-400 truncate">{detail.label}</span>
                      <span className="text-xs font-medium text-slate-700">{detail.value}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 flex-wrap">
        {ASSISTANT_SUGGESTIONS.map(suggestion => (
          <button
            key={suggestion}
            onClick={() => ask(suggestion)}
            className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs text-slate-600"
          >
            {suggestion}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <input
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') ask();
          }}
          placeholder="Escreva sua pergunta"
          aria-label="Pergunta para o assistente"
          className="flex-1 px-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
        />
        <button
          onClick={() => ask()}
          disabled={!question.trim()}
          aria-label="Enviar pergunta"
          className="min-w-11 min-h-[44px] px-4 rounded-xl bg-primary text-primary-foreground flex items-center justify-center disabled:opacity-40"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}