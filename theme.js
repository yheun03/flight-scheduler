(() => {
    let preference = 'system';
    try { preference = localStorage.getItem('ui:theme') || 'system'; } catch {}
    document.documentElement.dataset.theme = preference === 'dark' || (preference !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    const connection = navigator.connection;
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) document.documentElement.setAttribute('data-system-fonts', '');
})();
