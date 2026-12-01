import { Link } from 'react-router-dom';
import PublicFooter from '@/components/layout/PublicFooter';
import { Wallet } from 'lucide-react';

export default function About() {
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

        <h1 className="text-2xl font-bold text-foreground">Sobre o FlowFinanças</h1>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-600">
          <p>
            O FlowFinanças é um aplicativo de controle financeiro pessoal feito para quem quer entender
            para onde o dinheiro vai sem passar horas em planilhas. Em poucos toques você registra despesas
            e receitas, organiza tudo por categorias e acompanha no painel inicial o saldo do mês, as
            receitas, as despesas e o quanto ainda resta do seu orçamento.
          </p>
          <p>
            O app reúne recursos que se complementam: limites de gastos por categoria com alertas ao
            atingir 80% e 100%, orçamentos planejados com itens previstos, metas de economia com aportes,
            contas recorrentes que entram automaticamente na data de vencimento e resumos periódicos
            gerados com apoio de inteligência artificial. Com a integração de Open Finance, você conecta
            suas contas bancárias e as movimentações passam a ser importadas e categorizadas
            automaticamente, com isolamento total: cada pessoa vê apenas as próprias contas e lançamentos.
          </p>
          <p>
            O FlowFinanças é pensado para quem quer clareza no dia a dia: pessoas organizando as finanças
            pela primeira vez, famílias que precisam acompanhar os gastos do mês e quem já usa planilhas,
            mas quer algo mais rápido e visual. A interface é mobile-first, funciona bem em qualquer tela e
            oferece modo claro e escuro.
          </p>
          <p>
            O aplicativo é desenvolvido e mantido por uma equipe independente de produto e engenharia
            dedicada a finanças pessoais, que evolui o app continuamente a partir do retorno de quem usa.
          </p>
        </div>

        <div className="mt-8">
          <Link
            to="/contato"
            className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-xl bg-primary text-primary-foreground text-sm font-medium"
          >
            Falar com a equipe
          </Link>
        </div>

        <PublicFooter />
      </div>
    </div>
  );
}