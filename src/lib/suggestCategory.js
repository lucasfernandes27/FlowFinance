const normalize = (value) =>
  String(value ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const STOP_WORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'com', 'para', 'e', 'a', 'o']);

function tokenize(value) {
  return normalize(value)
    .split(/[^a-z0-9]+/)
    .filter(token => token.length > 2 && !STOP_WORDS.has(token));
}

// Sugere categorias a partir do histórico do próprio usuário (descrição e local).
export function suggestCategories({ description = '', location = '', history = [], categories = [], type = 'despesa' } = {}) {
  const descriptionTokens = new Set(tokenize(description));
  const locationTokens = new Set(tokenize(location));
  if (descriptionTokens.size === 0 && locationTokens.size === 0) return [];

  const categoryById = new Map(categories.map(cat => [cat.id, cat]));
  const scores = new Map();
  const counts = new Map();

  history.forEach(txn => {
    if (!txn.category_id) return;
    if ((txn.type || 'despesa') !== type) return;
    const txnDescription = tokenize(txn.description);
    const txnPlace = tokenize(`${txn.location || ''} ${txn.place_name || ''}`);

    let score = 0;
    txnDescription.forEach(token => {
      if (descriptionTokens.has(token)) score += 2;
    });
    txnPlace.forEach(token => {
      if (locationTokens.has(token)) score += 3;
      else if (descriptionTokens.has(token)) score += 1;
    });

    if (score === 0) return;
    scores.set(txn.category_id, (scores.get(txn.category_id) || 0) + score);
    counts.set(txn.category_id, (counts.get(txn.category_id) || 0) + 1);
  });

  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([categoryId, score]) => {
      const category = categoryById.get(categoryId);
      if (!category) return null;
      const matches = counts.get(categoryId) || 0;
      return {
        category,
        score,
        reason: matches === 1 ? '1 lançamento parecido' : `${matches} lançamentos parecidos`,
      };
    })
    .filter(Boolean);
}