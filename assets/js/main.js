(function () {
  'use strict';

  var sections = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var progressLinks = Array.prototype.slice.call(document.querySelectorAll('.progress-nav a'));
  var pageCount = document.getElementById('page-count');
  var hudCrumb = document.getElementById('hud-crumb');
  var themeColor = document.querySelector('meta[name="theme-color"]');
  var pageBg = document.querySelector('.page-bg');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var currentIndex = 0;
  var lastHash = window.location.hash;
  var lenis = null;
  var toastTimer = null;
  var wipeTimeline = null;
  var pagePanel = null;

  document.body.classList.add('nav-ready');

  var hasGsap = Boolean(window.gsap && window.ScrollTrigger);
  var motionOK = hasGsap && !reduceMotion.matches;
  var gsap = window.gsap;
  var ScrollTrigger = window.ScrollTrigger;

  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  function pad(number) { return String(number).padStart(2, '0'); }

  function indexFromHash() {
    var id = window.location.hash.slice(1);
    var index = sections.findIndex(function (section) { return section.id === id; });
    return index === -1 ? 0 : index;
  }

  function updateActive(index, updateHash) {
    if (index < 0 || index >= sections.length) return;
    var changed = index !== currentIndex;
    currentIndex = index;
    var section = sections[index];

    pageCount.textContent = pad(index + 1) + ' / ' + pad(sections.length);
    if (hudCrumb) hudCrumb.textContent = pad(index + 1) + ' — ' + (section.dataset.crumb || '');
    document.body.dataset.section = section.id;
    themeColor.setAttribute('content', section.dataset.bg);

    progressLinks.forEach(function (link, linkIndex) {
      if (linkIndex === index) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    if (pageBg) {
      if (motionOK && changed) {
        gsap.to(pageBg, { backgroundColor: section.dataset.bg, duration: .9, ease: 'power2.out', overwrite: true });
      } else if (!motionOK) {
        pageBg.style.backgroundColor = section.dataset.bg;
      }
    }

    if (updateHash) {
      var hash = '#' + section.id;
      if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
      lastHash = hash;
    }
  }

  function sectionTarget(index) {
    return sections[index].offsetTop;
  }

  function scrollToValue(value, immediate) {
    if (lenis && !reduceMotion.matches) {
      lenis.scrollTo(value, {
        duration: immediate ? 0 : 1.05,
        immediate: Boolean(immediate),
        force: true,
        lock: !immediate,
        easing: function (t) { return 1 - Math.pow(1 - t, 4); }
      });
    } else {
      window.scrollTo({ top: value, behavior: immediate || reduceMotion.matches ? 'auto' : 'smooth' });
    }
  }

  var wipe = document.getElementById('wipe');
  var wipeNo = document.getElementById('wipe-no');

  function playWipe(index, done) {
    var section = sections[index];
    wipe.style.backgroundColor = section.dataset.bg;
    wipe.style.color = section.id === 'now' ? '#f4efe8' : '#201e1f';
    wipeNo.textContent = pad(index + 1);

    if (wipeTimeline) wipeTimeline.kill();
    wipeTimeline = gsap.timeline();
    wipeTimeline
      .set(wipe, { clipPath: 'inset(0% 0% 100% 0%)' })
      .fromTo(wipeNo, { yPercent: 55, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .4, ease: 'power3.out' }, .1)
      .to(wipe, { clipPath: 'inset(0% 0% 0% 0%)', duration: .42, ease: 'power3.inOut' }, 0)
      .add(done)
      .to(wipe, { clipPath: 'inset(100% 0% 0% 0%)', duration: .52, ease: 'power3.inOut' }, '+=.08')
      .set(wipe, { clipPath: 'inset(0% 0% 100% 0%)' });
  }

  function goTo(index, options) {
    options = options || {};
    index = Math.max(0, Math.min(sections.length - 1, index));

    var commit = function () {
      var hash = '#' + sections[index].id;
      updateActive(index, false);
      if (window.location.hash !== hash) {
        if (options.push) window.history.pushState(null, '', hash);
        else window.history.replaceState(null, '', hash);
      }
      lastHash = hash;
      scrollToValue(sectionTarget(index), options.immediate);
    };

    if (options.wipe && motionOK && !reduceMotion.matches && wipe) playWipe(index, commit);
    else commit();
  }

  document.addEventListener('click', function (event) {
    var link = event.target.closest('a[data-nav]');
    if (!link) return;
    var id = link.getAttribute('href').slice(1);
    var index = sections.findIndex(function (section) { return section.id === id; });
    if (index === -1) return;

    event.preventDefault();
    if (pagePanel && pagePanel.hasAttribute('open')) closePanel(false);
    goTo(index, { push: true, wipe: true });
  });

  function syncNavigationFromHash() {
    if (window.location.hash === lastHash) return;
    lastHash = window.location.hash;
    goTo(indexFromHash(), {});
  }

  window.addEventListener('popstate', syncNavigationFromHash);
  window.addEventListener('hashchange', syncNavigationFromHash);

  /* ============ INDEX 面板 ============ */
  var pagePanelEl = document.getElementById('index-panel');
  var panelOpen = document.getElementById('index-open');
  var panelClose = document.getElementById('index-close');
  var restorePanelFocus = true;
  pagePanel = pagePanelEl;

  function openPanel(event) {
    if (event) event.preventDefault();
    restorePanelFocus = true;
    if (typeof pagePanelEl.showModal === 'function') pagePanelEl.showModal();
    else pagePanelEl.setAttribute('open', '');
    document.body.classList.add('panel-open');
    if (lenis) lenis.stop();
    panelClose.focus({ preventScroll: true });
  }

  function closePanel(restoreFocus) {
    restorePanelFocus = restoreFocus !== false;
    if (typeof pagePanelEl.close === 'function') pagePanelEl.close();
    else {
      pagePanelEl.removeAttribute('open');
      document.body.classList.remove('panel-open');
      if (lenis) lenis.start();
    }
  }

  panelOpen.addEventListener('click', openPanel);
  panelClose.addEventListener('click', function () { closePanel(true); });
  pagePanelEl.addEventListener('close', function () {
    document.body.classList.remove('panel-open');
    if (lenis) lenis.start();
    if (restorePanelFocus) panelOpen.focus({ preventScroll: true });
  });
  pagePanelEl.addEventListener('cancel', function () { restorePanelFocus = true; });

  /* ============ 键盘翻屏 ============ */
  document.addEventListener('keydown', function (event) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (pagePanelEl.hasAttribute('open')) return;
    if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (event.target.closest('[data-drag]')) return;

    var target = null;
    if (event.key === 'ArrowDown' || event.key === 'PageDown') target = currentIndex + 1;
    if (event.key === 'ArrowUp' || event.key === 'PageUp') target = currentIndex - 1;
    if (event.key === ' ' && !event.target.closest('a, button')) target = event.shiftKey ? currentIndex - 1 : currentIndex + 1;
    if (event.key === 'Home') target = 0;
    if (event.key === 'End') target = sections.length - 1;

    if (target !== null) {
      event.preventDefault();
      goTo(target, { push: true, wipe: true });
    }
  });

  /* ============ 邮箱复制 ============ */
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
      showToast('邮箱已复制 / ' + email);
      window.setTimeout(function () { copyHint.textContent = '点击复制邮箱地址'; }, 2600);
    } catch (error) {
      copyHint.textContent = '复制失败，请手动选择邮箱地址';
      showToast('复制失败，请手动复制邮箱');
    }
  });

  /* ============ 技能贴纸拖拽 ============ */
  var stickerBoard = document.getElementById('sticker-board');
  var stickers = Array.prototype.slice.call(document.querySelectorAll('[data-drag]'));
  var canDrag = window.matchMedia('(min-width: 761px)');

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
      if (!canDrag.matches || (event.pointerType === 'mouse' && event.button !== 0)) return;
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
      if (!canDrag.matches) return;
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
    if (!canDrag.matches) return;
    stickers.forEach(function (sticker) {
      moveSticker(sticker, Number(sticker.dataset.dx || 0), Number(sticker.dataset.dy || 0));
    });
  }, { passive: true });

  /* ============ 头像占位 ============ */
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

  /* ============ 动效 ============ */
  var ENTRY_SELECTOR = [
    '.section-head', '.statement', '.kicker', '.serif-line', '.identity', '.cover-claim', '.cover-meta',
    '.about-copy > p', '.field-note', '.ticket', '.skills-aside', '.sticker-board', '.projects-aside',
    '.project-card', '.now-intro', '.next-list', '.terminal-card', '.contact-sub', '.envelope',
    '.contact-links', '.index-list', '.raw-file', '.index-footer', '.scroll-cue', '.portrait-collage',
    '.mini-frame', '.cover-star', '.cover-arrow', '.pencil-note', '.cover-badge'
  ].join(', ');

  function maskTitleLines(scope) {
    return Array.prototype.slice.call(scope.querySelectorAll('.title-line')).map(function (line) {
      if (line.dataset.masked === 'true') return line.querySelector('.line-inner');
      var inner = document.createElement('span');
      inner.className = 'line-inner';
      while (line.firstChild) inner.appendChild(line.firstChild);
      line.appendChild(inner);
      line.dataset.masked = 'true';
      line.classList.add('line-masked');
      return inner;
    });
  }

  function splitCoverName() {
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

  if (window.Lenis && !reduceMotion.matches) {
    lenis = new window.Lenis({
      duration: 1.05,
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: .92,
      touchMultiplier: 1
    });

    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      gsap.ticker.lagSmoothing(0);
    } else {
      var rafLenis = function (time) {
        lenis.raf(time);
        window.requestAnimationFrame(rafLenis);
      };
      window.requestAnimationFrame(rafLenis);
    }
  }

  if (motionOK) {
    document.body.classList.add('motion-ready');
    pageBg.style.backgroundColor = sections[0].dataset.bg;

    var characters = splitCoverName();

    sections.forEach(function (section, index) {
      var inner = section.querySelector('.slide-inner');
      var masks = maskTitleLines(section);
      var propsLayer = section.querySelector('.slide-props');
      var ghost = section.querySelector('.ghost-folio');
      var items = Array.prototype.slice.call(inner.querySelectorAll(ENTRY_SELECTOR)).filter(function (element) {
        return !element.closest('[aria-hidden="true"]') && !element.classList.contains('title-line');
      });

      if (index === 0) {
        items = items.filter(function (element) { return !element.classList.contains('serif-line'); });
      }

      /* 入场：随滚动推进的遮罩出场 */
      var entryTrigger = { trigger: section, start: 'top 88%', end: 'top 28%', scrub: .6 };

      if (index > 0) {
        gsap.fromTo(masks,
          { yPercent: 108 },
          { yPercent: 0, stagger: .06, ease: 'power3.out', scrollTrigger: entryTrigger }
        );

        gsap.fromTo(items,
          { y: 46, opacity: 0 },
          { y: 0, opacity: 1, stagger: .04, ease: 'power2.out', scrollTrigger: entryTrigger }
        );

        if (propsLayer) {
          gsap.fromTo(propsLayer,
            { y: 70, opacity: 0 },
            { y: 0, opacity: 1, ease: 'power2.out', scrollTrigger: entryTrigger }
          );
        }
      }

      /* 镜头：整屏内容在穿过视口时做轻微推拉 */
      gsap.fromTo(inner,
        { yPercent: 3.2, scale: .985 },
        {
          yPercent: -3.2,
          scale: 1,
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: .9 }
        }
      );

      /* 道具层与描边大字以不同速度漂移，形成纵深 */
      if (propsLayer) {
        gsap.to(propsLayer, {
          yPercent: -18,
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: .8 }
        });
      }

      if (ghost) {
        gsap.fromTo(ghost,
          { yPercent: 8 },
          {
            yPercent: -16,
            ease: 'none',
            scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: 1.1 }
          }
        );
      }

      ScrollTrigger.create({
        trigger: section,
        start: 'top center',
        end: 'bottom center',
        onToggle: function (self) { if (self.isActive) updateActive(index, true); }
      });
    });

    /* 首屏：打开即有一次完整出场 */
    var cover = document.getElementById('cover');
    var coverItems = Array.prototype.slice.call(cover.querySelectorAll(ENTRY_SELECTOR)).filter(function (element) {
      return !element.closest('[aria-hidden="true"]') && !element.classList.contains('title-line');
    });
    var coverMasks = maskTitleLines(cover);

    gsap.timeline({ delay: .12, defaults: { ease: 'power3.out' } })
      .fromTo(coverMasks, { yPercent: 108 }, { yPercent: 0, duration: .95, stagger: .09 }, 0)
      .fromTo(characters, { yPercent: 120 }, { yPercent: 0, duration: 1.05, stagger: .09 }, .05)
      .fromTo(coverItems, { y: 44, opacity: 0 }, { y: 0, opacity: 1, duration: .85, stagger: .06 }, .16);

    /* 封面随鼠标轻微视差，像镜头扫过 */
    if (finePointer.matches) {
      var parallaxTargets = [
        { el: document.querySelector('.portrait-collage'), x: 14, y: 10 },
        { el: document.querySelector('.cover-copy'), x: -8, y: -6 }
      ].filter(function (item) { return item.el; });

      window.addEventListener('pointermove', function (event) {
        var dx = (event.clientX / window.innerWidth - .5) * 2;
        var dy = (event.clientY / window.innerHeight - .5) * 2;
        parallaxTargets.forEach(function (item) {
          gsap.to(item.el, { x: dx * item.x, y: dy * item.y, duration: 1.1, ease: 'power2.out', overwrite: 'auto' });
        });
      }, { passive: true });
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    }
    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
  } else {
    sections.forEach(function (section, index) {
      if (!ScrollTrigger) return;
      ScrollTrigger.create({
        trigger: section,
        start: 'top center',
        end: 'bottom center',
        onToggle: function (self) { if (self.isActive) updateActive(index, true); }
      });
    });
  }

  function fallbackDetect() {
    var threshold = window.scrollY + window.innerHeight * .5;
    var index = 0;
    sections.forEach(function (section, sectionIndex) {
      if (section.getBoundingClientRect().top + window.scrollY <= threshold) index = sectionIndex;
    });
    updateActive(index, true);
  }

  if (!motionOK) {
    var fallbackQueued = false;
    window.addEventListener('scroll', function () {
      if (fallbackQueued) return;
      fallbackQueued = true;
      window.requestAnimationFrame(function () {
        fallbackQueued = false;
        fallbackDetect();
      });
    }, { passive: true });
  }

  /* ============ 自定义光标 ============ */
  if (finePointer.matches && !reduceMotion.matches) {
    document.body.classList.add('cursor-on');
    var dot = document.querySelector('.cursor-dot');
    var ring = document.querySelector('.cursor-ring');
    var label = document.getElementById('cursor-label');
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

    function labelFor(element) {
      if (element.closest('#copy-email')) return 'COPY';
      if (element.closest('[data-drag]')) return 'DRAG';
      if (element.closest('.project-card')) return 'FILE';
      if (element.closest('a, button')) return 'OPEN';
      return '';
    }

    document.addEventListener('pointerover', function (event) {
      var target = event.target.closest('a, button, [data-drag], .project-card');
      if (!target) {
        ring.classList.remove('is-hovering', 'has-label');
        label.textContent = '';
        return;
      }
      var text = labelFor(target);
      ring.classList.add('is-hovering');
      label.textContent = text;
      ring.classList.toggle('has-label', Boolean(text));
    });
  }

  if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  var initialIndex = indexFromHash();
  if (!window.location.hash || window.location.hash === '#') window.history.replaceState(null, '', '#cover');
  lastHash = window.location.hash;
  updateActive(initialIndex, false);

  window.requestAnimationFrame(function () {
    goTo(initialIndex, { immediate: true });
    if (motionOK) ScrollTrigger.refresh();
  });
})();
