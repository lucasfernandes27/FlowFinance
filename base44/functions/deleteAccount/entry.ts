import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const USER_ENTITIES = [
  'Transaction',
  'Category',
  'Budget',
  'BudgetItem',
  'PlannedBudget',
  'Summary',
  'Goal',
  'Recurring',
  'Place',
  'BankTransaction',
  'BankConnection',
  'Card',
  'CardPurchase',
  'Bill',
];

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // Best effort: revoke the bank consents before anything else is removed.
    const { items: connections } = await base44.entities.BankConnection.filter({}, { limit: 20 });
    await Promise.allSettled(
      connections.map((connection) =>
        base44.functions.invoke('bankDisconnect', { connectionId: connection.id }),
      ),
    );

    // The account record goes first: if it cannot be removed, no data is lost.
    try {
      await base44.asServiceRole.entities.User.delete(user.id);
    } catch (error) {
      return Response.json(
        { error: 'Não foi possível excluir a conta agora. Nenhum dado foi removido.' },
        { status: 500 },
      );
    }

    const results = await Promise.allSettled(
      USER_ENTITIES.map((name) =>
        base44.asServiceRole.entities[name].deleteMany({ created_by_id: user.id }),
      ),
    );

    const failed = results.filter((result) => result.status === 'rejected');
    if (failed.length) {
      return Response.json({ success: true, warning: 'Alguns dados podem não ter sido removidos.' });
    }

    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}