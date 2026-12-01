function applyToData(data, updater) {
  if (Array.isArray(data)) return updater(data);
  if (data && Array.isArray(data.items)) return { ...data, items: updater(data.items) };
  return data;
}

export async function optimisticUpdateList(queryClient, queryKey, updater, mutation) {
  const key = { queryKey };
  await queryClient.cancelQueries(key);
  const snapshot = queryClient.getQueriesData(key);
  queryClient.setQueriesData(key, (old) => applyToData(old, updater));
  try {
    return await mutation();
  } catch (error) {
    snapshot.forEach(([cacheKey, data]) => queryClient.setQueryData(cacheKey, data));
    throw error;
  }
}

export function removeById(id) {
  return (items) => items.filter(item => item.id !== id);
}

export function patchById(id, patch) {
  return (items) => items.map(item => (item.id === id ? { ...item, ...patch } : item));
}