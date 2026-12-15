(function () {
  'use strict';

  var sections = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var progressLinks = Array.prototype.slice.call(document.querySelectorAll('.progress-nav a'));
  var pageCount = document.getElementById('page-count');
  var pageBg = document.querySelector('.page-bg');
  var themeColor = document.querySelector('meta[name="theme-color"]');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var desktopDrag = window.matchMedia('(min-width: 761px)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var currentIndex = 0;
  document.body.classList.add('nav-ready');
  var lastHash = window.location.hash;
  var lenis = null;
  var scrollQueued = false;
  var toastTimer = null;

  function indexFromHash() {
    var id = window.location.hash.slice(1);
    var index = sections.findIndex(function (section) { return section.id === id; });
    return index === -1 ? 0 : index;
  }

  function updateActive(index, updateHash) {
    if (index < 0 || index >= sections.length) return;
    var changed = index !== currentIndex;
    currentIndex = index;

    var number = String(index + 1).padStart(2, '0');
    pageCount.textContent = number + ' / 08';
    document.body.dataset.section = sections[index].id;
    themeColor.setAttribute('content', sections[index].dataset.bg);

    progressLinks.forEach(function (link, linkIndex) {
      if (linkIndex === index) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    if (pageBg) {
      if (window.gsap && document.body.classList.contains('motion-ready') && !reduceMotion.matches) {
        window.gsap.to(pageBg, { backgroundColor: sections[index].dataset.bg, duration: changed ? .65 : 0, ease: 'power2.out', overwrite: true });
      } else {
        pageBg.style.backgroundColor = sections[index].dataset.bg;
      }
    }

    if (updateHash) {
      var hash = '#' + sections[index].id;
      if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
      lastHash = hash;
    }
  }

  function goTo(index, pushHistory, immediate) {
    index = Math.max(0, Math.min(sections.length - 1, index));
    var section = sections[index];
    var hash = '#' + section.id;

    updateActive(index, false);
    if (pushHistory && window.location.hash !== hash) window.history.pushState(null, '', hash);
    else if (!window.location.hash) window.history.replaceState(null, '', hash);
    lastHash = hash;

    if (lenis && !reduceMotion.matches) {
      lenis.scrollTo(section, {
        duration: immediate ? 0 : 1.05,
        immediate: Boolean(immediate),
        force: true,
        lock: !immediate,
        easing: function (t) { return 1 - Math.pow(1 - t, 4); }
      });
    } else {
      section.scrollIntoView({ behavior: immediate || reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function detectActiveSection() {
    scrollQueued = false;
    var center = window.innerHeight * .5;
    var nextIndex = currentIndex;

    for (var i = 0; i < sections.length; i += 1) {
      var rect = sections[i].getBoundingClientRect();
      if (rect.top <= center && rect.bottom > center) {
        nextIndex = i;
        break;
      }
    }
    updateActive(nextIndex, true);
  }

  function queueActiveCheck() {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(detectActiveSection);
  }

  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[data-nav]');
    if (!link) return;
    var id = link.getAttribute('href').slice(1);
    var index = sections.findIndex(function (section) { return section.id === id; });
    if (index === -1) return;

    event.preventDefault();
    if (panel && panel.hasAttribute('open')) closePanel(false);
    goTo(index, true, false);
  });

  function syncNavigationFromHash() {
    if (window.location.hash === lastHash) return;
    lastHash = window.location.hash;
    goTo(indexFromHash(), false, false);
  }

  window.addEventListener('popstate', syncNavigationFromHash);
  window.addEventListener('hashchange', syncNavigationFromHash);
  window.addEventListener('scroll', queueActiveCheck, { passive: true });
  window.addEventListener('resize', queueActiveCheck, { passive: true });

  /* INDEX 面板使用原生 dialog 提供焦点约束与 Esc 关闭。 */
  var panel = document.getElementById('index-panel');
  var panelOpen = document.getElementById('index-open');
  var panelClose = document.getElementById('index-close');
  var restorePanelFocus = true;

  function openPanel(event) {
    if (event) event.preventDefault();
    restorePanelFocus = true;
    if (typeof panel.showModal === 'function') panel.showModal();
    else panel.setAttribute('open', '');
    document.body.classList.add('panel-open');
    if (lenis) lenis.stop();
    panelClose.focus({ preventScroll: true });
  }

  function closePanel(restoreFocus) {
    restorePanelFocus = restoreFocus !== false;
    if (typeof panel.close === 'function') panel.close();
    else {
      panel.removeAttribute('open');
      document.body.classList.remove('panel-open');
      if (lenis) lenis.start();
    }
  }

  panelOpen.addEventListener('click', openPanel);
  panelClose.addEventListener('click', function () { closePanel(true); });
  panel.addEventListener('close', function () {
    document.body.classList.remove('panel-open');
    if (lenis) lenis.start();
    if (restorePanelFocus) panelOpen.focus({ preventScroll: true });
  });
  panel.addEventListener('cancel', function () { restorePanelFocus = true; });

  document.addEventListener('keydown', function (event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (panel.hasAttribute('open')) return;
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (event.target.closest('[data-drag]') && desktopDrag.matches) return;

    var target = null;
    if (event.key === 'ArrowDown' || event.key === 'PageDown') target = currentIndex + 1;
    if (event.key === 'ArrowUp' || event.key === 'PageUp') target = currentIndex - 1;
    if (event.key === ' ' && !event.target.closest('a, button')) target = event.shiftKey ? currentIndex - 1 : currentIndex + 1;
    if (event.key === 'Home') target = 0;
    if (event.key === 'End') target = sections.length - 1;

    if (target !== null) {
      event.preventDefault();
      goTo(target, true, false);
    }
  });

  /* 邮箱复制：HTTP 部署时回退到 execCommand。 */
  var copyButton = document.getElementById('copy-email');
  var copyHint = document.getElementById('copy-hint');
  var toast = document.getElementById('toast');

  function showToast(message) {
    window.clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = window.setTimeout(function () { toast.classList.remove('show'); }, 2600);
  }

  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    var copied = document.execCommand('copy');
    textarea.remove();
    if (!copied) throw new Error('copy failed');
  }

  copyButton.addEventListener('click', async function () {
    var email = copyButton.dataset.email;
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(email);
      else fallbackCopy(email);
      copyHint.textContent = '已复制，可以去粘贴了';
      copyButton.dataset.copied = 'true';
      showToast('邮箱已复制 / ' + email);
      window.setTimeout(function () { copyHint.textContent = '点击复制邮箱地址'; }, 2600);
    } catch (error) {
      copyButton.dataset.copied = 'false';
      copyHint.textContent = '复制失败，请手动选择邮箱地址';
      showToast('复制失败，请手动复制邮箱');
    }
  });

  /* 技能贴纸：Pointer Events 拖拽，方向键也能移动。 */
  var stickerBoard = document.getElementById('sticker-board');
  var stickers = Array.prototype.slice.call(document.querySelectorAll('[data-drag]'));

  function moveSticker(sticker, x, y) {
    var maxX = stickerBoard.clientWidth - sticker.offsetWidth - 8 - sticker.offsetLeft;
    var maxY = stickerBoard.clientHeight - sticker.offsetHeight - 8 - sticker.offsetTop;
    var minX = 8 - sticker.offsetLeft;
    var minY = 8 - sticker.offsetTop;
    x = Math.max(minX, Math.min(maxX, x));
    y = Math.max(minY, Math.min(maxY, y));
    sticker.dataset.dx = String(x);
    sticker.dataset.dy = String(y);
    sticker.style.setProperty('--drag-x', x + 'px');
    sticker.style.setProperty('--drag-y', y + 'px');
  }

  stickers.forEach(function (sticker) {
    var dragging = false;
    var pointerId = null;
    var startX = 0;
    var startY = 0;
    var baseX = 0;
    var baseY = 0;

    sticker.addEventListener('pointerdown', function (event) {
      if (!desktopDrag.matches || (event.pointerType === 'mouse' && event.button !== 0)) return;
      dragging = true;
      pointerId = event.pointerId;
      startX = event.clientX;
      startY = event.clientY;
      baseX = Number(sticker.dataset.dx || 0);
      baseY = Number(sticker.dataset.dy || 0);
      sticker.classList.add('dragging');
      sticker.setPointerCapture(pointerId);
      event.preventDefault();
    });

    sticker.addEventListener('pointermove', function (event) {
      if (!dragging || event.pointerId !== pointerId) return;
      moveSticker(sticker, baseX + event.clientX - startX, baseY + event.clientY - startY);
    });

    function stopDragging(event) {
      if (!dragging || (event.pointerId !== undefined && event.pointerId !== pointerId)) return;
      dragging = false;
      sticker.classList.remove('dragging');
      if (pointerId !== null && sticker.hasPointerCapture(pointerId)) sticker.releasePointerCapture(pointerId);
      pointerId = null;
    }

    sticker.addEventListener('pointerup', stopDragging);
    sticker.addEventListener('pointercancel', stopDragging);
    sticker.addEventListener('lostpointercapture', stopDragging);

    sticker.addEventListener('keydown', function (event) {
      if (!desktopDrag.matches) return;
      var step = event.shiftKey ? 24 : 8;
      var x = Number(sticker.dataset.dx || 0);
      var y = Number(sticker.dataset.dy || 0);
      if (event.key === 'ArrowLeft') x -= step;
      else if (event.key === 'ArrowRight') x += step;
      else if (event.key === 'ArrowUp') y -= step;
      else if (event.key === 'ArrowDown') y += step;
      else if (event.key === 'Home') { x = 0; y = 0; }
      else return;
      event.preventDefault();
      event.stopPropagation();
      moveSticker(sticker, x, y);
    });
  });

  window.addEventListener('resize', function () {
    if (!desktopDrag.matches) return;
    stickers.forEach(function (sticker) {
      moveSticker(sticker, Number(sticker.dataset.dx || 0), Number(sticker.dataset.dy || 0));
    });
  }, { passive: true });

  /* 照片不存在时始终保留“范”字占位，不展示破图。 */
  var portrait = document.querySelector('.portrait-image');
  if (portrait) {
    var probe = new Image();
    probe.onload = function () {
      portrait.src = portrait.dataset.src;
      portrait.hidden = false;
      document.querySelector('.portrait-fallback').hidden = true;
    };
    probe.src = portrait.dataset.src;
  }

  function splitName() {
    var element = document.querySelector('[data-split]');
    if (!element) return [];
    var text = element.textContent.trim();
    element.setAttribute('aria-label', text);
    element.textContent = '';
    return Array.from(text).map(function (character) {
      var span = document.createElement('span');
      span.className = 'char';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = character;
      element.appendChild(span);
      return span;
    });
  }

  var hasGsap = Boolean(window.gsap && window.ScrollTrigger);
  var shouldAnimate = hasGsap && !reduceMotion.matches;

  if (window.Lenis && !reduceMotion.matches) {
    lenis = new window.Lenis({
      duration: 1.05,
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: .9,
      touchMultiplier: 1
    });

    if (hasGsap) {
      lenis.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      var rafLenis = function (time) {
        lenis.raf(time);
        window.requestAnimationFrame(rafLenis);
      };
      window.requestAnimationFrame(rafLenis);
    }
  }

  if (shouldAnimate) {
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
    document.body.classList.add('motion-ready');

    var characters = splitName();
    var coverTimeline = gsap.timeline({ defaults: { ease: 'power3.out' } });
    coverTimeline
      .from('#cover .kicker', { y: 22, opacity: 0, duration: .65 })
      .from('#cover .mega-title .md-prefix', { opacity: 0, x: -25, duration: .55 }, '-=.35')
      .from(characters, { yPercent: 115, opacity: 0, rotate: 5, stagger: .1, duration: .9 }, '-=.4')
      .from('#cover .serif-line, #cover .identity, #cover .cover-claim', { y: 35, opacity: 0, stagger: .11, duration: .7 }, '-=.55')
      .from('#cover .portrait-collage', { x: 90, opacity: 0, rotate: 9, duration: 1 }, '-=.9')
      .from('#cover .scroll-cue', { opacity: 0, y: 15, duration: .5 }, '-=.35');

    sections.slice(1).forEach(function (section) {
      var inner = section.querySelector('.slide-inner');
      var lines = section.querySelectorAll('.title-line');
      var items = section.querySelectorAll('[data-reveal]');
      var trigger = { trigger: section, start: 'top 70%', once: true };

      gsap.fromTo(inner,
        { clipPath: 'inset(9% 0 0 0)', opacity: .35 },
        { clipPath: 'inset(0% 0 0 0)', opacity: 1, duration: .9, ease: 'power3.out', scrollTrigger: trigger,
          onComplete: function () { gsap.set(inner, { clearProps: 'clipPath,opacity' }); } }
      );

      gsap.from(lines, {
        y: 65,
        opacity: 0,
        stagger: .09,
        duration: .8,
        ease: 'power3.out',
        scrollTrigger: { trigger: section, start: 'top 68%', once: true },
        onComplete: function () { gsap.set(lines, { clearProps: 'transform,opacity' }); }
      });

      gsap.from(items, {
        y: 42,
        opacity: 0,
        stagger: .08,
        duration: .75,
        ease: 'power3.out',
        scrollTrigger: { trigger: section, start: 'top 62%', once: true },
        onComplete: function () { gsap.set(items, { clearProps: 'transform,opacity' }); }
      });
    });

    document.querySelectorAll('.parallax').forEach(function (element) {
      var speed = Number(element.dataset.speed || 12);
      gsap.to(element, {
        yPercent: speed,
        ease: 'none',
        scrollTrigger: {
          trigger: element.closest('.slide'),
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1
        }
      });
    });
  }

  /* 自定义光标只在精确指针设备启用。 */
  if (finePointer.matches && !reduceMotion.matches) {
    document.body.classList.add('cursor-on');
    var dot = document.querySelector('.cursor-dot');
    var ring = document.querySelector('.cursor-ring');
    var mouseX = -100;
    var mouseY = -100;
    var ringX = -100;
    var ringY = -100;

    window.addEventListener('pointermove', function (event) {
      mouseX = event.clientX;
      mouseY = event.clientY;
      dot.style.transform = 'translate3d(' + mouseX + 'px,' + mouseY + 'px,0) translate(-50%,-50%)';
    }, { passive: true });

    function renderCursor() {
      ringX += (mouseX - ringX) * .16;
      ringY += (mouseY - ringY) * .16;
      ring.style.transform = 'translate3d(' + ringX + 'px,' + ringY + 'px,0) translate(-50%,-50%)';
      window.requestAnimationFrame(renderCursor);
    }
    window.requestAnimationFrame(renderCursor);

    document.querySelectorAll('a, button, [data-drag]').forEach(function (element) {
      element.addEventListener('pointerenter', function () { ring.classList.add('is-hovering'); });
      element.addEventListener('pointerleave', function () { ring.classList.remove('is-hovering'); });
    });
  }

  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  var initialIndex = indexFromHash();
  if (!window.location.hash || window.location.hash === '#') window.history.replaceState(null, '', '#cover');
  lastHash = window.location.hash;
  updateActive(initialIndex, false);

  window.requestAnimationFrame(function () {
    goTo(initialIndex, false, true);
    if (shouldAnimate) window.ScrollTrigger.refresh();
    queueActiveCheck();
  });
})();
