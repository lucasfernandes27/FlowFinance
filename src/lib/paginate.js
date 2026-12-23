/**
 * Percorre todas as páginas de uma consulta por cursor até o fim.
 * Erro explícito quando `has_more` vem sem `next_cursor` ou quando o cursor se repete.
 * @param {(options: {limit: number, cursor?: string, sort?: string}) => Promise<{items?: Array<object>, has_more?: boolean, next_cursor?: string|null}>} fetchPage
 * @param {{sort?: string, pageSize?: number, maxPages?: number}} [options]
 * @returns {Promise<Array<object>>}
 */
export async function fetchAllPages(fetchPage, { sort, pageSize = 200, maxPages = 500 } = {}) {
  const items = [];
  const usedCursors = new Set();
  let cursor;

  for (let page = 0; page < maxPages; page += 1) {
    const options = { limit: pageSize };
    if (sort) options.sort = sort;
    if (cursor) options.cursor = cursor;

    const result = await fetchPage(options);
    items.push(...(result?.items || []));

    if (!result?.has_more) return items;

    const next = result.next_cursor;
    if (!next) {
      throw new Error('A consulta informou mais páginas sem o cursor seguinte. Atualize a lista.');
    }
    if (usedCursors.has(next)) {
      throw new Error('A paginação repetiu o mesmo cursor e foi interrompida para não entrar em laço.');
    }
    usedCursors.add(next);
    cursor = next;
  }

  throw new Error('A paginação excedeu o número máximo de páginas. Refine o período consultado.');
}