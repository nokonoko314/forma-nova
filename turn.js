// ページをめくる動きの準備。最初の描画より前に要るので、head で読み込む。
(() => {
  const root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const isHome = url => /\/(index\.html)?$/.test(new URL(url, location.href).pathname);
  const get = () => { try { return JSON.parse(sessionStorage.getItem('fn-turn')); } catch { return null; } };

  // 押した場所を次のページへ渡す。キーボードのときはリンクの中央
  addEventListener('click', e => {
    const a = e.target.closest?.('a[href]');
    if (!a || a.origin !== location.origin) return;
    const r = a.getBoundingClientRect();
    const x = e.detail ? e.clientX : r.left + r.width / 2, y = e.detail ? e.clientY : r.top + r.height / 2;
    try { sessionStorage.setItem('fn-turn', JSON.stringify([Math.round(x), Math.round(y)])); } catch {}
  }, true);

  const place = () => {
    const at = get();
    if (!at) return;
    root.style.setProperty('--tx', at[0] + 'px');
    root.style.setProperty('--ty', at[1] + 'px');
  };
  const enter = () => { if (!isHome(location.href)) { place(); root.classList.add('enter'); } };

  if (!('onpagereveal' in window)) return enter();
  addEventListener('pagereveal', e => {
    if (!e.viewTransition) { if (e.persisted !== true) enter(); return; }
    place();
    root.classList.remove('enter');
    const back = isHome(location.href);
    root.classList.toggle('back', back);
    e.viewTransition.finished.finally(() => root.classList.remove('back'));
  });
})();
