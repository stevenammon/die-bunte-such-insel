export function showErrorBanner(message: string): void {
  const el = document.getElementById('error-banner');
  if (!el) return;
  el.textContent = message;
  el.style.display = 'block';
}

export function hideErrorBanner(): void {
  const el = document.getElementById('error-banner');
  if (!el) return;
  el.style.display = 'none';
}

export function installGlobalErrorHandlers(): void {
  window.addEventListener('error', (event) => {
    const msg = event.message || 'Unbekannter Laufzeitfehler';
    showErrorBanner(`Fehler: ${msg}`);
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason =
      event.reason instanceof Error
        ? event.reason.message
        : String(event.reason || 'Unbekannter Fehler');
    showErrorBanner(`Fehler: ${reason}`);
  });
}
