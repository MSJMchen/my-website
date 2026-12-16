(() => {
  'use strict';

  const scenes = Array.from(document.querySelectorAll('.L'));
  const N = scenes.length;
  if (!N) return;

  const track = document.getElementById('scroll-track');
  const dots = Array.from(document.querySelectorAll('.progress i'));
  const panel = document.getElementById('index-panel');
  const indexBtn = document.getElementById('index');
  const watchBtn = document.getElementById('watch');
  const scrollPill = document.getElementById('scroll-pill');
  const pillLabel = scrollPill ? scrollPill.querySelector('span') : null;
  const cursor = document.querySelector('.cursor');
  const bar = document.querySelector('.progress-bar i');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // 每屏生成巨型描边章节数字，填补画面留白
  scenes.forEach((s) => {
    const ghost = document.createElement('span');
    ghost.className = 'L-ghost';
    ghost.setAttribute('aria-hidden', 'true');
    ghost.textContent = s.dataset.ch || '';
    s.appendChild(ghost);
  });

  // 装饰符号：每屏 1–2 个，位置错开，避免压住正文
  const SHAPES = {
    star: '<path d="M12 1.6 14.5 9.2 22 12 14.5 14.8 12 22.4 9.5 14.8 2 12 9.5 9.2Z"/>',
    plus: '<path d="M12 3v18M3 12h18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    ring: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/>'
  };
  const DECO = [
    [0, 'star', 74, 22, 24], [0, 'ring', 48, 62, 32],
    [1, 'plus', 78, 20, 22], [1, 'star', 52, 70, 18],
    [2, 'ring', 78, 26, 28], [2, 'star', 50, 66, 16],
    [3, 'star', 70, 30, 20], [3, 'ring', 50, 78, 26],
    [4, 'plus', 78, 28, 18], [4, 'ring', 52, 72, 26],
    [5, 'star', 76, 34, 18], [5, 'ring', 50, 22, 24],
    [6, 'plus', 72, 38, 20],
    [7, 'ring', 74, 24, 26], [7, 'star', 42, 74, 18]
  ];

  DECO.forEach(([idx, shape, x, y, size], k) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    el.setAttribute('viewBox', '0 0 24 24');
    el.setAttribute('class', 'deco');
    el.setAttribute('aria-hidden', 'true');
    el.style.left = x + '%';
    el.style.top = y + '%';
    el.style.width = size + 'px';
    el.style.height = size + 'px';
    el.style.animationDelay = ((k % 5) * 0.8).toFixed(1) + 's';
    el.dataset.shape = shape;
    el.innerHTML = SHAPES[shape];
    scenes[idx].appendChild(el);
  });

  let current = 0;
  let ticking = false;
  let rafScroll = 0;
  let autoTimer = null;

  /* ---------- 入场 ---------- */
  const reveal = () => document.body.classList.remove('is-loading');
  if (document.readyState === 'complete') {
    requestAnimationFrame(reveal);
  } else {
    window.addEventListener('load', () => requestAnimationFrame(reveal), { once: true });
  }
  setTimeout(reveal, 2600); // 兜底：外部资源慢时不至于白屏

  /* ---------- 位置换算 ---------- */
  const maxScroll = () => Math.max(1, track.offsetHeight - window.innerHeight);
  const indexAt = () => Math.min(N - 1, Math.max(0, Math.floor(window.scrollY / maxScroll() * N)));
  const yFor = (i) => Math.round(maxScroll() * ((i + 0.5) / N));

  /* ---------- 界面同步 ---------- */
  const paintChrome = (i) => {
    const el = scenes[i];

    dots.forEach((d, k) => d.classList.toggle('on', k === i));

    const fg = getComputedStyle(el).getPropertyValue('--fg').trim();
    if (fg) document.documentElement.style.setProperty('--hud-fg', fg);

    const last = i === N - 1;
    if (scrollPill) {
      scrollPill.classList.toggle('is-last', last);
      if (pillLabel) pillLabel.textContent = last ? 'top' : 'scroll';
      scrollPill.setAttribute('aria-label', last ? '回到开头' : '转到下一屏');
    }

    if (history.replaceState) history.replaceState(null, '', '#' + el.id);
  };

  const activate = (i, wipe) => {
    if (i === current) return;
    const prev = scenes[current];
    const next = scenes[i];

    prev.classList.remove('is-on');
    prev.classList.add('is-prev');
    next.classList.remove('is-prev', 'is-enter');
    next.dataset.wipe = String(i % 6); // 六种转场轮换
    void next.offsetWidth; // 重启入场动画
    next.classList.add('is-on');
    if (wipe) next.classList.add('is-enter');

    current = i;
    window.setTimeout(() => {
      prev.classList.remove('is-prev');
      next.classList.remove('is-enter');
    }, 960);

    paintChrome(i);
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      activate(indexAt(), true);
      paintProgress();
    });
  };

  const goTo = (i) => {
    const target = yFor(Math.min(N - 1, Math.max(0, i)));
    window.scrollTo({ top: target, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  };

  /* ---------- 进度条与视差 ---------- */
  const paintProgress = () => {
    const max = maxScroll();
    const prog = Math.min(1, Math.max(0, window.scrollY / max));

    if (bar) bar.style.width = (prog * 100).toFixed(2) + '%';
    if (reduceMotion.matches) return;

    const band = prog * N;
    const local = band - Math.floor(band);
    const el = scenes[Math.min(N - 1, Math.floor(band))];
    if (el) el.style.setProperty('--p', (local - 0.5).toFixed(3));
  };

  /* ---------- 鼠标景深：各层按不同幅度随指针偏移 ---------- */
  let mX = 0;
  let mY = 0;
  let mouseRaf = 0;
  const paintMouse = () => {
    mouseRaf = 0;
    const el = scenes[Math.min(N - 1, Math.max(0, current))];
    if (!el) return;
    el.style.setProperty('--mx', mX.toFixed(3));
    el.style.setProperty('--my', mY.toFixed(3));
  };
  if (!reduceMotion.matches) {
    window.addEventListener('pointermove', (e) => {
      mX = (e.clientX / window.innerWidth - 0.5) * 2;
      mY = (e.clientY / window.innerHeight - 0.5) * 2;
      if (mouseRaf) return;
      mouseRaf = requestAnimationFrame(paintMouse);
    }, { passive: true });
  }

  /* ---------- 初始化 ---------- */
  const hashId = decodeURIComponent(location.hash.replace('#', ''));
  const startIndex = Math.max(0, scenes.findIndex((s) => s.id === hashId));

  scenes.forEach((s, k) => s.classList.toggle('is-on', k === startIndex));
  current = startIndex;
  paintChrome(startIndex);
  paintProgress();

  if (startIndex > 0) {
    window.scrollTo(0, yFor(startIndex));
    paintProgress();
  }

  window.addEventListener('scroll', onScroll, { passive: true });

  let resizeRaf = 0;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(() => {
      window.scrollTo(0, yFor(current));
      paintProgress();
    });
  });

  /* ---------- 索引面板 ---------- */
  const setPanel = (open) => {
    if (!panel || !indexBtn) return;
    panel.hidden = !open;
    indexBtn.setAttribute('aria-expanded', String(open));
    indexBtn.textContent = open ? '×' : 'index';
    if (open) panel.scrollTop = 0;
  };

  if (indexBtn) {
    indexBtn.addEventListener('click', () => setPanel(panel.hidden));
  }

  if (panel) {
    panel.addEventListener('click', (e) => {
      const link = e.target.closest('a[data-go]');
      if (link) {
        e.preventDefault();
        const idx = Number(link.dataset.go);
        link.classList.add('is-picked');
        window.setTimeout(() => {
          link.classList.remove('is-picked');
          setPanel(false);
          window.scrollTo({ top: yFor(idx), behavior: 'auto' });
          activate(idx, true);
        }, 300);
        return;
      }
      if (e.target === panel) setPanel(false);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setPanel(false);
    if (e.key === 'Home') {
      e.preventDefault();
      goTo(0);
    }
    if (e.key === 'End') {
      e.preventDefault();
      goTo(N - 1);
    }
  });

  /* ---------- watch：自动巡场 ---------- */
  const stopAuto = () => {
    if (autoTimer) window.clearInterval(autoTimer);
    autoTimer = null;
    if (watchBtn) {
      watchBtn.setAttribute('aria-pressed', 'false');
      watchBtn.textContent = 'watch';
    }
  };

  const startAuto = () => {
    if (reduceMotion.matches) return;
    if (watchBtn) {
      watchBtn.setAttribute('aria-pressed', 'true');
      watchBtn.textContent = 'pause';
    }
    autoTimer = window.setInterval(() => {
      if (current >= N - 1) {
        stopAuto();
        return;
      }
      goTo(current + 1);
    }, 4200);
  };

  if (watchBtn) {
    watchBtn.addEventListener('click', () => (autoTimer ? stopAuto() : startAuto()));
  }

  ['wheel', 'touchstart', 'keydown'].forEach((evt) => {
    window.addEventListener(evt, () => { if (autoTimer) stopAuto(); }, { passive: true });
  });

  /* ---------- 底部按钮 ---------- */
  if (scrollPill) {
    scrollPill.addEventListener('click', () => {
      if (current >= N - 1) goTo(0);
      else goTo(current + 1);
    });
  }

  /* ---------- 品牌标识回到首屏 ---------- */
  const brand = document.querySelector('.brand');
  if (brand) {
    brand.addEventListener('click', (e) => {
      e.preventDefault();
      goTo(0);
    });
  }

  /* ---------- 光标 ---------- */
  if (cursor && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    let tx = x;
    let ty = y;

    window.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
    }, { passive: true });

    const follow = () => {
      x += (tx - x) * 0.18;
      y += (ty - y) * 0.18;
      cursor.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
      requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);

    document.addEventListener('pointerover', (e) => {
      cursor.classList.toggle('is-hot', !!(e.target.closest && e.target.closest('a, button')));
    });
  }
})();
