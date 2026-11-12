import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const BATCH = 500;
const LIST_LIMIT = 2000;

function chunk(items, size) {
  const parts = [];
  for (let i = 0; i < items.length; i += size) parts.push(items.slice(i, i + size));
  return parts;
}

function lastDayOfMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

// Migração idempotente: pode rodar quantas vezes quiser sem duplicar nem perder dados.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);

    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const report = {
      categoriesKind: 0,
      transactionsType: 0,
      transactionsCategory: 0,
      budgetItemsCategory: 0,
      summariesMigrated: 0,
      summariesExisting: 0,
      errors: [],
    };

    // ---------- 1. Category.kind ----------
    try {
      const categories = await base44.asServiceRole.entities.Category.list('-created_date', LIST_LIMIT);
      const updates = categories.filter((c) => !c.kind).map((c) => ({ id: c.id, kind: 'despesa' }));
      for (const part of chunk(updates, BATCH)) {
        await base44.asServiceRole.entities.Category.bulkUpdate(part);
      }
      report.categoriesKind = updates.length;
    } catch (error) {
      report.errors.push({ step: 'category_kind', error: error.message });
    }

    // ---------- 2 e 3. Transaction.type e Transaction.category_id ----------
    try {
      const categories = await base44.asServiceRole.entities.Category.list('-created_date', LIST_LIMIT);
      const transactions = await base44.asServiceRole.entities.Transaction.list('-date', LIST_LIMIT);

      const byUserAndName = new Map();
      categories.forEach((cat) => {
        const key = `${cat.created_by_id}::${(cat.name || '').toLowerCase()}`;
        if (!byUserAndName.has(key)) byUserAndName.set(key, cat);
      });

      const updates = [];
      transactions.forEach((txn) => {
        const patch = {};
        if (!txn.type) patch.type = 'despesa';
        if (!txn.category_id && txn.category_name) {
          const match = byUserAndName.get(`${txn.created_by_id}::${txn.category_name.toLowerCase()}`);
          if (match) patch.category_id = match.id;
        }
        if (Object.keys(patch).length > 0) updates.push({ id: txn.id, ...patch });
      });

      for (const part of chunk(updates, BATCH)) {
        await base44.asServiceRole.entities.Transaction.bulkUpdate(part);
      }
      report.transactionsType = updates.filter((u) => u.type).length;
      report.transactionsCategory = updates.filter((u) => u.category_id).length;
    } catch (error) {
      report.errors.push({ step: 'transaction_backfill', error: error.message });
    }

    // ---------- 4. BudgetItem.category_id ----------
    try {
      const categories = await base44.asServiceRole.entities.Category.list('-created_date', LIST_LIMIT);
      const items = await base44.asServiceRole.entities.BudgetItem.list('-created_date', LIST_LIMIT);
      const byUserAndName = new Map();
      categories.forEach((cat) => {
        const key = `${cat.created_by_id}::${(cat.name || '').toLowerCase()}`;
        if (!byUserAndName.has(key)) byUserAndName.set(key, cat);
      });

      const updates = [];
      items.forEach((item) => {
        if (item.category_id || !item.category_name) return;
        const match = byUserAndName.get(`${item.created_by_id}::${item.category_name.toLowerCase()}`);
        if (match) updates.push({ id: item.id, category_id: match.id });
      });

      for (const part of chunk(updates, BATCH)) {
        await base44.asServiceRole.entities.BudgetItem.bulkUpdate(part);
      }
      report.budgetItemsCategory = updates.length;
    } catch (error) {
      report.errors.push({ step: 'budget_item_backfill', error: error.message });
    }

    // A migração MonthlySummary -> Summary já foi executada e a entidade foi removida.

    return Response.json({ success: true, report });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}