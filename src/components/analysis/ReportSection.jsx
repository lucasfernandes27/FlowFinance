import { useMemo, useState } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { categoryTotals, filterReportRows, formatReportSummary, reportTotals } from '@/lib/report';
import { formatCurrency, formatDate } from '@/lib/format';
import { downloadReportPdf } from '@/lib/pdfReport';
import { downloadXlsx } from '@/lib/xlsx';
import { FileDown, FileSpreadsheet, AlertTriangle, Loader2, Search } from 'lucide-react';

const TYPE_OPTIONS = [
  { value: 'despesas', label: 'Despesas' },
  { value: 'receitas', label: 'Receitas' },
  { value: 'todas', label: 'Tudo' },
];

const BASE_OPTIONS = [
  { value: 'competencia', label: 'Competência' },
  { value: 'caixa', label: 'Caixa realizado' },
];

const BASE_HINT = {
  competencia: 'parcelas de fatura contam no mês do vencimento.',
  caixa: 'contas contam na data de quitação e faturas na data de pagamento.',
};

const SOURCE_LABEL = { cartao: 'cartão', conta: 'conta', fatura: 'fatura' };

export default function ReportSection({ rows = [], cashRows = [], periodLabel = '', periodKey = 'periodo' }) {
  const [base, setBase] = useState('competencia');
  const [type, setType] = useState('despesas');
  const [category, setCategory] = useState('todas');
  const [term, setTerm] = useState('');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');

  const baseRows = base === 'caixa' ? cashRows : rows;

  const filtered = useMemo(
    () => filterReportRows(baseRows, { type, category, term }),
    [baseRows, type, category, term],
  );
  const totals = useMemo(() => reportTotals(filtered), [filtered]);
  const chartData = useMemo(() => categoryTotals(filtered).slice(0, 6), [filtered]);
  const categories = useMemo(() => categoryTotals(baseRows).map(item => item.name), [baseRows]);

  const exportPdf = () => {
    if (busy) return;
    setError('');
    setBusy('pdf');
    try {
      downloadReportPdf({
        title: `Relatório de ${periodLabel}`,
        subtitle: `Base: ${base === 'caixa' ? 'caixa realizado' : 'competência'} · Filtro: ${type === 'todas' ? 'tudo' : type}${category !== 'todas' ? ` · ${category}` : ''}${term ? ` · busca "${term}"` : ''}`,
        summary: formatReportSummary(totals),
        rows: filtered.map(row => ({
          date: formatDate(row.date),
          description: row.description,
          category: row.category,
          amount: formatCurrency(row.amount),
        })),
        filename: `relatorio-${periodKey}.pdf`,
      });
    } catch (err) {
      setError(err?.message || 'Não foi possível gerar o PDF.');
    } finally {
      setBusy(null);
    }
  };

  const exportXlsx = () => {
    if (busy) return;
    setError('');
    setBusy('xlsx');
    try {
      const header = ['Data', 'Descrição', 'Categoria', 'Tipo', 'Origem', 'Valor (R$)'].map(text => ({ v: text, type: 'text' }));
      const body = filtered.map(row => [
        { v: row.date, type: 'text' },
        { v: row.description, type: 'text' },
        { v: row.category, type: 'text' },
        { v: row.type, type: 'text' },
        { v: SOURCE_LABEL[row.source] ? SOURCE_LABEL[row.source] : 'Lançamento', type: 'text' },
        { v: row.amount, type: 'number' },
      ]);
      const totalRow = [
        { v: 'Total', type: 'text' },
        { v: '', type: 'text' },
        { v: '', type: 'text' },
        { v: '', type: 'text' },
        { v: `${totals.count} lançamentos`, type: 'text' },
        { v: type === 'receitas' ? totals.incomeTotal : totals.expenseTotal, type: 'number' },
      ];
      downloadXlsx({
        filename: `relatorio-${periodKey}.xlsx`,
        sheetName: periodLabel || 'Relatório',
        rows: [header, ...body, totalRow],
      });
    } catch (err) {
      setError(err?.message || 'Não foi possível gerar a planilha.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700">Relatórios do período</h2>
        <span className="text-xs text-slate-400">{totals.count} lançamento(s)</span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 p-4 space-y-3">
        <div className="flex bg-slate-100 rounded-xl p-1">
          {BASE_OPTIONS.map(option => (
            <button
              key={option.value}
              onClick={() => setBase(option.value)}
              aria-pressed={base === option.value}
              className={`flex-1 min-h-[44px] rounded-lg text-xs font-medium ${base === option.value ? 'bg-white text-primary shadow-sm' : 'text-slate-500'}`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400">
          {base === 'caixa' ? 'Caixa realizado' : 'Competência'}: {BASE_HINT[base]}
        </p>

        <div className="flex bg-slate-100 rounded-xl p-1">
          {TYPE_OPTIONS.map(option => (
            <button
              key={option.value}
              onClick={() => setType(option.value)}
              aria-pressed={type === option.value}
              className={`flex-1 min-h-[44px] rounded-lg text-xs font-medium ${type === option.value ? 'bg-white text-primary shadow-sm' : 'text-slate-500'}`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Buscar no período"
            aria-label="Buscar no período"
            className="w-full pl-9 pr-3 py-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 min-h-[44px]"
          />
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setCategory('todas')}
            aria-pressed={category === 'todas'}
            className={`min-h-[44px] px-3 rounded-xl text-xs font-medium border whitespace-nowrap ${category === 'todas' ? 'bg-primary text-primary-foreground border-primary' : 'bg-white text-slate-600 border-slate-200'}`}
          >
            Todas
          </button>
          {categories.map(name => (
            <button
              key={name}
              onClick={() => setCategory(name === category ? 'todas' : name)}
              aria-pressed={category === name}
              className={`min-h-[44px] px-3 rounded-xl text-xs font-medium border whitespace-nowrap ${category === name ? 'bg-primary text-primary-foreground border-primary' : 'bg-white text-slate-600 border-slate-200'}`}
            >
              {name}
            </button>
          ))}
        </div>

        {baseRows.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-slate-400">Nenhum lançamento neste período</p>
            <p className="text-xs text-slate-400 mt-1">Registre gastos ou compras no cartão para gerar relatórios.</p>
          </div>
        ) : chartData.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-slate-400">Nenhum lançamento com esses filtros</p>
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-400">Toque em uma barra para filtrar a categoria</p>
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 4, right: 12, top: 4, bottom: 4 }}>
                  <XAxis type="number" hide />
                  <YAxis type="category" dataKey="name" width={82} tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip formatter={(value) => formatCurrency(value)} />
                  <Bar
                    dataKey="value"
                    radius={[0, 6, 6, 0]}
                    onClick={(entry) => {
                      const name = entry?.name || entry?.payload?.name;
                      if (name) setCategory(name === category ? 'todas' : name);
                    }}
                  >
                    {chartData.map(item => (
                      <Cell key={item.name} fill={item.name === category ? '#2463EB' : '#93B4F7'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="divide-y divide-slate-100">
              {filtered.slice(0, 40).map(row => (
                <div key={row.id} className="flex items-center gap-2 py-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-700 truncate">{row.description}</p>
                    <p className="text-xs text-slate-400 truncate">
                      {formatDate(row.date)} · {row.category}
                      {SOURCE_LABEL[row.source] ? ` · ${SOURCE_LABEL[row.source]}` : ''}
                    </p>
                  </div>
                  <span className={`text-sm font-medium ${row.type === 'receita' ? 'text-green-600' : 'text-slate-900'}`}>
                    {row.type === 'receita' ? '+' : '-'} {formatCurrency(row.amount)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <span className="text-xs text-slate-500">Total do filtro</span>
              <span className="text-sm font-bold text-slate-900">
                {formatCurrency(type === 'receitas' ? totals.incomeTotal : type === 'todas' ? totals.balance : totals.expenseTotal)}
              </span>
            </div>
          </>
        )}

        {error && (
          <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-100 rounded-xl">
            <AlertTriangle size={16} className="text-red-500 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-red-600">{error}</p>
          </div>
        )}

        <div className="flex gap-2">
          <button
            onClick={exportPdf}
            disabled={Boolean(busy) || filtered.length === 0}
            className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-sm font-medium text-slate-700 flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            {busy === 'pdf' ? <Loader2 size={16} className="animate-spin" /> : <FileDown size={16} />}
            PDF
          </button>
          <button
            onClick={exportXlsx}
            disabled={Boolean(busy) || filtered.length === 0}
            className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-sm font-medium text-slate-700 flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            {busy === 'xlsx' ? <Loader2 size={16} className="animate-spin" /> : <FileSpreadsheet size={16} />}
            Excel
          </button>
        </div>
      </div>
    </div>
  );
}