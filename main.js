// Forma Nova の動き。ライブラリは使っていない。
// スクロールの位置を読んで見た目を変えるだけで、スクロールの速さや行き先には手を加えない。
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = v => Math.min(1, Math.max(0, v));
  const inOut = v => v < .5 ? 2 * v * v : 1 - (2 - 2 * v) ** 2 / 2;

  // 見出しを1文字ずつに分ける。読み上げには元の文をそのまま渡す
  const split = (el, wrap) => {
    let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType !== 3) return n.nodeName === 'BR' || walk(n);
      n.replaceWith(...[...n.textContent.trim()].map(ch => {
        const s = document.createElement('span');
        s.style.setProperty('--i', i++);
        s.textContent = ch === ' ' ? '\u00a0' : ch;
        if (!wrap) return s;
        const box = document.createElement('span');
        box.className = 'c';
        box.append(s);
        return box;
      }));
    });
    const text = el.textContent.trim();
    walk(el);
    const box = document.createElement('span');
    box.setAttribute('aria-hidden', 'true');
    box.append(...el.childNodes);
    el.setAttribute('aria-label', text);
    el.append(box);
  };
  $$('.copy').forEach(el => { split(el, true); el.classList.add('cut'); });
  $$('.name').forEach(el => split(el, false));
  $$('.origin h2').forEach(el => { split(el, true); el.dataset.c = ''; });
  $$('.span').forEach(svg => $$('g', svg).forEach((g, i) => g.style.setProperty('--i', i)));
  $$('.sign path').forEach((p, i) => p.style.setProperty('--i', i));

  const top = $('.top'), foot = $('footer'), cover = $('.cover'), name = $('.name');
  const stages = $$('.stage').map(el => {
    const items = $$('.steps > li', el), bar = document.createElement('div');
    bar.className = 'bar';
    $('.steps', el).after(bar);
    el.style.setProperty('--n', items.length - 1);
    return { el, items, bar, wide: el.classList.contains('wide'), at: -1 };
  });
  stages.forEach(s => $('.steps', s.el).append(s.bar));

  // アプリ名を、画面の幅いっぱいの大きさにする
  const fit = () => {
    if (!name) return;
    name.style.fontSize = '100px';
    const w = name.firstElementChild.getBoundingClientRect().width;
    const room = cover.clientWidth - 2 * parseFloat(getComputedStyle(cover).paddingLeft);
    name.style.fontSize = Math.min(room / w * 100, innerHeight * .56, 520) + 'px';
  };

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let on = false, end = 0, vh = 0, cur = 0, last = 0, raf = 0, prevY = scrollY;

  const pageTop = el => { let y = 0; for (; el; el = el.offsetParent) y += el.offsetTop; return y; };
  const measure = () => {
    fit();
    const want = !calm.matches && innerHeight >= 600;
    if (want !== on) { on = want; root.classList.toggle('motion', on); }
    vh = innerHeight;
    end = root.scrollHeight - vh;
    stages.forEach(s => { s.top = pageTop(s.el); s.h = s.el.offsetHeight; });
    cur = scrollY; draw();
  };

  const draw = () => {
    if (!on) return;
    // 結びは本文の裏で待っているので、見え始めてから文字を出す
    foot?.classList.toggle('in', end - cur < vh * .62);
    stages.forEach(s => {
      const run = s.h - vh, q = clamp((cur - s.top) / run), n = s.items.length;
      s.bar.style.setProperty('--q', q);
      if (s.wide) s.el.style.setProperty('--pan', inOut(clamp((q - .03) / .24)));
      if (cur > s.top - vh * .55) s.el.classList.add('seen');
      const at = Math.min(n - 1, Math.floor(q * n));
      if (at === s.at) return;
      s.at = at;
      s.items.forEach((li, i) => {
        li.classList.toggle('on', i === at);
        li.classList.toggle('past', i < at);
        li.classList.toggle('next', i > at);
      });
    });
  };

  // 目標の位置へ少し遅れて追いつかせ、動きの角を取る。追いついたら止まる
  const tick = t => {
    const dt = Math.min(64, t - last || 16);
    last = t;
    cur += (scrollY - cur) * (1 - Math.exp(-dt / 85));
    if (Math.abs(scrollY - cur) < .4) cur = scrollY;
    draw();
    raf = cur === scrollY ? 0 : requestAnimationFrame(tick);
  };
  addEventListener('scroll', () => {
    const y = scrollY;
    if (Math.abs(y - prevY) > 6) { top.classList.toggle('away', on && !!cover && y > prevY && y > vh * .3); prevY = y; }
    if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }, { passive: true });

  // 画面に入ったら1度だけ動くもの
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .35 });
  $$('[data-c]').forEach(el => io.observe(el));

  // 結びは本文の裏にあるので、Tabキーで移ったら一番下まで送る
  document.addEventListener('focusin', e => {
    if (!on || !e.target.matches(':focus-visible')) return;
    if (foot?.contains(e.target)) scrollTo({ top: end, behavior: 'instant' });
  });

  // ボタンは、触れた場所から色が広がる
  const spot = e => {
    const a = e.target.closest?.('.go a');
    if (!a) return;
    const r = a.getBoundingClientRect();
    a.style.setProperty('--x', e.clientX - r.left + 'px');
    a.style.setProperty('--y', e.clientY - r.top + 'px');
  };
  addEventListener('pointerover', spot, { passive: true });
  addEventListener('pointerdown', spot, { passive: true });

  // 一覧の画面：アプリを選ぶとプレビューが開き、もう一度押すとページへ移る
  const hero = $('.hero');
  if (hero) {
    const mark = $('.mark'), items = $$('.index > li');
    items.forEach(li => $('.row', li).append(document.createElement('i')));

    // 窓が開く中心（新星の位置）と、画面を覆う大きさを測る
    const aim = () => {
      const h = hero.getBoundingClientRect(), m = mark.getBoundingClientRect();
      const x = m.left + m.width / 2 - h.left, y = m.top + m.height / 2 - h.top;
      const r = Math.hypot(Math.max(x, h.width - x) / .86, Math.max(y, h.height - y)) * 1.02;
      const low = h.bottom - $('.index').getBoundingClientRect().top;
      Object.entries({ x, y, r, low }).forEach(([k, v]) => hero.style.setProperty('--' + k, Math.ceil(v) + 'px'));
    };
    aim(); addEventListener('resize', aim); document.fonts?.ready.then(aim);

    const pick = li => {
      hero.classList.toggle('sel', !!li);
      items.forEach(x => x.classList.toggle('on', x === li));
      try { li ? sessionStorage.setItem('fn-pick', $('.to', li).getAttribute('href')) : sessionStorage.removeItem('fn-pick'); } catch {}
    };
    let wait = 0, touch = false;
    addEventListener('pointerdown', e => { touch = e.pointerType === 'touch'; }, { passive: true, capture: true });
    items.forEach(li => {
      const row = $('.row', li);
      // マウスは乗せるだけで選べる。通りすぎただけのときは開かない
      row.addEventListener('pointerenter', e => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(wait);
        wait = setTimeout(pick, 110, li);
      });
      row.addEventListener('pointerleave', () => clearTimeout(wait));
      row.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) pick(li); });
      // 指では、1回目で選び、2回目でページへ移る
      $('.to', li).addEventListener('click', e => {
        if (touch && !li.classList.contains('on')) { e.preventDefault(); pick(li); }
      });
    });
    // 何もない所を押すか Esc で、ロゴに戻る
    hero.addEventListener('click', e => { if (!e.target.closest('a')) pick(null); });
    addEventListener('keydown', e => { if (e.key === 'Escape') pick(null); });

    // ブラウザの「戻る」で来たら、選んでいたアプリを開いたままにする
    if (performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
      let href; try { href = sessionStorage.getItem('fn-pick'); } catch {}
      const li = items.find(x => $('.to', x).getAttribute('href') === href);
      if (li) pick(li);
    }

    // ロゴに触れると、新星が少し強く灯って戻る
    const glow = () => { mark.classList.add('lit'); setTimeout(() => mark.classList.remove('lit'), 520); };
    mark.addEventListener('pointerenter', glow);
    mark.addEventListener('pointerdown', glow);
  }

  measure();
  document.fonts?.ready.then(measure);
  let w = innerWidth, h = innerHeight;
  addEventListener('resize', () => {
    // スマホでアドレス欄が出入りしただけなら測り直さない
    if (innerWidth === w && Math.abs(innerHeight - h) < 120) return;
    w = innerWidth; h = innerHeight; measure();
  });
  calm.addEventListener('change', measure);
  addEventListener('load', measure);
})();
