import { jsPDF } from 'jspdf';

const truncate = (value, max) => {
  const text = String(value ?? '');
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
};

// Relatório em PDF com resumo e tabela de lançamentos.
export function downloadReportPdf({ title, subtitle, summary = [], rows = [], filename = 'relatorio.pdf' }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 40;
  const right = 555;
  let y = margin + 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(15, 23, 41);
  doc.text(truncate(title, 60), margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(110, 118, 133);
  doc.text(truncate(subtitle, 90), margin, y);
  y += 22;

  doc.setTextColor(30, 41, 59);
  summary.forEach(item => {
    doc.setFontSize(11);
    doc.text(`${item.label}: ${item.value}`, margin, y);
    y += 16;
  });

  y += 10;
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text('Data', margin, y);
  doc.text('Descrição', margin + 60, y);
  doc.text('Categoria', margin + 300, y);
  doc.text('Valor', right, y, { align: 'right' });
  y += 8;
  doc.setDrawColor(220, 224, 230);
  doc.line(margin, y, right, y);
  y += 14;

  doc.setTextColor(30, 41, 59);
  rows.forEach(row => {
    if (y > 780) {
      doc.addPage();
      y = margin;
    }
    doc.text(truncate(row.date, 12), margin, y);
    doc.text(truncate(row.description, 44), margin + 60, y);
    doc.text(truncate(row.category, 30), margin + 300, y);
    doc.text(truncate(row.amount, 16), right, y, { align: 'right' });
    y += 14;
  });

  if (rows.length === 0) {
    doc.setTextColor(120);
    doc.text('Nenhum lançamento no filtro selecionado.', margin, y);
  }

  doc.save(filename);
}