// Switch to a complete release only on the home screen, never during a drill.
if ('serviceWorker' in navigator) {
  const workers = navigator.serviceWorker;
  let controlled = !!workers.controller;
  let pending = false;
  function applyUpdate() {
    if (pending && !document.hidden && document.querySelector('#app.home-page:not([inert])')) {
      location.reload();
    }
  }
  workers.addEventListener('controllerchange', () => {
    if (!workers.controller) return;
    if (controlled) {
      pending = true;
      applyUpdate();
    } else {
      controlled = true;
      toast('听阶已可离线使用');
    }
  });
  window.addEventListener('popstate', applyUpdate);
  function offlineFailed() {
    if (!controlled) toast('离线准备未完成，请联网后重新打开');
  }
  workers.register('./sw.js', { updateViaCache: 'none' }).then(registration => {
    const installing = registration.installing;
    if (installing && !controlled) {
      installing.addEventListener('statechange', () => {
        if (installing.state === 'redundant') offlineFailed();
      });
    }
    const check = () => registration.update().catch(() => {});
    window.addEventListener('online', check);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      if (pending) applyUpdate();
      else if (navigator.onLine) check();
    });
  }).catch(offlineFailed);
}
