const SCRIPT_URL = 'https://cdn.pluggy.ai/pluggy-connect/v2.1.0/pluggy-connect.js';

let loading = null;

function loadScript() {
  if (window.PluggyConnect) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = SCRIPT_URL;
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => {
      loading = null;
      reject(new Error('Não foi possível carregar a janela segura do Open Finance.'));
    };
    document.head.appendChild(el);
  });
  return loading;
}

// Abre a janela segura do provedor: as credenciais bancárias nunca passam pelo app.
export async function openConnectWidget({ accessToken, onSuccess, onError, onClose }) {
  await loadScript();
  if (!window.PluggyConnect) throw new Error('Janela do Open Finance indisponível.');

  const widget = new window.PluggyConnect({
    connectToken: accessToken,
    includeSandbox: false,
    onSuccess,
    onError: (error) => onError?.(error),
    onClose: () => onClose?.(),
  });
  widget.init();
}