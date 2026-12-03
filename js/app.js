/**
 * 视图路由与渲染逻辑
 * - 广场流：Tab 切换 + 卡片渲染（点赞 icon / 人物图 / "N件"徽标 三个独立热区）
 * - 他人展柜：静态服装网格 + 中央人物点赞
 * - 客态半屏：遮罩 + 面板，人物图任意位置点击 = 戳一戳；点击遮罩 / 下滑 / 点手柄 = 关闭
 */
(function () {
  'use strict';

  var DATA = window.APP_DATA;
  var FX = window.Interactions;

  var state = {
    activeTab: 'friend',
    halfsheetOpen: false
  };

  // -----------------------------------------------------------------
  // 工具
  // -----------------------------------------------------------------
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var toastTimer = null;
  function showToast(text) {
    var el = qs('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 1600);
  }

  // -----------------------------------------------------------------
  // 广场流
  // -----------------------------------------------------------------
  var sqGrid = qs('#sq-grid');
  var sqTabs = qs('#sq-tabs');
  var cardTpl = qs('#tpl-square-card');

  function imageLayer(file, className) {
    var image = document.createElement('img');
    if (file) image.src = DATA.asset(file);
    image.className = className;
    image.alt = '';
    return image;
  }

  function setDisplayImage(image, original, hd, onFallback) {
    if (hd) {
      image.onerror = function () {
        if (image.classList.contains('is-bowing')) return;
        image.onerror = null;
        image.src = original;
        if (onFallback) onFallback(image.src);
      };
    }
    image.src = hd || original;
  }

  function placeLayer(element, bounds, width, height) {
    element.style.left = (bounds[0] / width * 100) + '%';
    element.style.top = (bounds[1] / height * 100) + '%';
    if (bounds[2] != null) element.style.width = (bounds[2] / width * 100) + '%';
    if (bounds[3] != null) element.style.height = (bounds[3] / height * 100) + '%';
    return element;
  }

  function renderSquareGrid() {
    var frag = document.createDocumentFragment();
    DATA.squareCards.forEach(function (card) {
      var node = cardTpl.content.firstElementChild.cloneNode(true);
      node.dataset.id = card.id;
      var visual = qs('.card-visual', node);
      var badge = qs('.pieces-badge', node);
      var scene = imageLayer(null, 'card-scene char-media');
      var sceneBounds = card.scene.slice(1);
      placeLayer(scene, card.sceneHdBounds || sceneBounds, 198, 264);
      setDisplayImage(scene, DATA.asset(card.scene[0] + '.png'), card.sceneHd, function () {
        placeLayer(scene, sceneBounds, 198, 264);
      });
      visual.insertBefore(scene, badge);
      if (card.shadow) {
        var shadow = document.createElement('div');
        shadow.className = 'card-shadow';
        visual.insertBefore(placeLayer(shadow, card.shadow, 198, 264), badge);
      }
      var character = imageLayer(null, 'card-char char-media');
      var original = card.useBowIdle ? DATA.showcase.bowCharacter.idle : DATA.asset(card.character[0] + '.png');
      setDisplayImage(character, original, card.characterHd, function (src) {
        character.dataset.idleSrc = src;
      });
      character.dataset.idleSrc = character.src;
      visual.insertBefore(placeLayer(character, card.character.slice(1), 198, 264), badge);

      qs('.pieces-base', badge).src = card.badgeBase;
      qs('.pieces-figure', badge).src = card.badgeFigure;
      badge.classList.toggle('pieces-badge--alternate', card.badgeAlternate);
      qs('.pieces-text', badge).textContent = card.pieces + '件';

      var updateEl = qs('.card-update', node);
      updateEl.textContent = card.updateText;
      updateEl.classList.toggle('is-active', card.updateActive);
      var avatar = qs('.card-avatar', node);
      avatar.src = card.avatar;
      avatar.hidden = false;
      qs('.card-name-text', node).textContent = card.name;
      qs('.like-icon', node).src = DATA.asset(card.liked ? '6.svg' : '9.svg');
      qs('.like-count', node).textContent = card.likeCount;
      frag.appendChild(node);
    });
    sqGrid.innerHTML = '';
    sqGrid.appendChild(frag);
  }

  function bindSquareEvents() {
    sqTabs.addEventListener('click', function (e) {
      var btn = e.target.closest('.sq-tab');
      if (!btn) return;
      qsa('.sq-tab', sqTabs).forEach(function (t) { t.classList.remove('is-active'); });
      btn.classList.add('is-active');
      state.activeTab = btn.getAttribute('data-tab');
      // 三个 Tab 共用同一套演示数据，这里仅做重渲染以体验切换/滑动
      renderSquareGrid();
      qs('#sq-scroll').scrollTop = 0;
    });

    sqGrid.addEventListener('click', function (e) {
      var card = e.target.closest('.card');
      if (!card) return;
      var cardId = card.getAttribute('data-id');
      var cardData = DATA.squareCards.find(function (c) { return c.id === cardId; });

      var likeBtn = e.target.closest('[data-action="like"]');
      if (likeBtn) {
        e.stopPropagation();
        var layer = qs('[data-effect="like"]', card);
        var charEl = qs('.card-char', card);
        if (cardData && cardData.useBowIdle) {
          // 该卡片本身就是动画角色：切换成 APNG 鞠躬，播完回到静态首帧
          FX.triggerLike(layer, null);
          replayBow(charEl);
        } else {
          // 其余角色没有各自的鞠躬素材，用 CSS 前倾动作，不替换人物
          FX.triggerLike(layer, charEl);
        }
        cardData.liked = true;
        cardData.likeCount += 1;
        qs('.like-icon', likeBtn).src = DATA.asset('6.svg');
        qs('.like-count', likeBtn).textContent = cardData.likeCount;
        return;
      }

      var piecesBtn = e.target.closest('[data-action="open-showcase"]');
      if (piecesBtn) {
        e.stopPropagation();
        openShowcase(cardData);
        return;
      }

      var visual = e.target.closest('.card-visual');
      if (visual) openHalfsheet(cardData, qs('.card-open', visual));
    });
  }

  // -----------------------------------------------------------------
  // 他人展柜
  // -----------------------------------------------------------------
  var viewSquare = qs('#view-square');
  var viewShowcase = qs('#view-showcase');
  var scGrid = qs('#sc-grid');
  var scCabinet = qs('#sc-cabinet');
  var scLikeTemplate = qs('#tpl-showcase-like');
  var scBody = qs('.sc-body');
  var sqScroll = qs('#sq-scroll');
  var squareScrollTop = 0;

  function addCabinetLayer(parent, shape, bounds, file, hdFile) {
    var element = file ? imageLayer(hdFile ? null : file, shape) : document.createElement('div');
    if (hdFile) setDisplayImage(element, DATA.asset(file), DATA.asset(hdFile));
    element.className = shape;
    parent.appendChild(placeLayer(element, [bounds[0], bounds[1] - 88, bounds[2], bounds[3]], 428, 838));
    return element;
  }

  /**
   * 播放一次鞠躬动画，结束后回到人物原来的静态图
   * APNG 已是只播放一轮，这里再用定时器兜底，避免个别浏览器忽略循环次数
   * @param {HTMLImageElement} character 人物图，需带 dataset.idleSrc
   */
  var bowReady = false;
  var bowRun = 0;

  function replayBow(character) {
    var cfg = DATA.showcase.bowCharacter;
    var idleSrc = character.dataset.idleSrc;
    if (!idleSrc) return;
    clearTimeout(character.bowTimer);

    function swap() {
      // 换一个 URL 片段即可让浏览器重新从第 0 帧解码播放；
      // 片段不会发给服务器，仍然命中缓存，不会重复下载
      character.classList.add('is-bowing');
      character.src = cfg.bow + '#' + (++bowRun);
      character.bowTimer = setTimeout(function () {
        character.src = idleSrc;
        character.classList.remove('is-bowing');
      }, cfg.bowDuration);
    }

    // 动画体积较大：未加载完先下载，避免人物出现空白，加载完再切换
    if (bowReady) {
      swap();
      return;
    }
    var probe = new Image();
    probe.onload = function () {
      bowReady = true;
      swap();
    };
    probe.src = cfg.bow;
  }

  /** 首屏渲染完成后在空闲时段预热鞠躬动画，减少首次点赞的等待 */
  function warmUpBow() {
    var run = function () {
      var img = new Image();
      img.onload = function () { bowReady = true; };
      img.src = DATA.showcase.bowCharacter.bow;
    };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(run, { timeout: 2500 });
    else setTimeout(run, 1200);
  }

  function renderShowcaseGrid() {
    addCabinetLayer(scCabinet, 'sc-shadow', [-1, 716, 429, 109]);
    addCabinetLayer(scCabinet, 'sc-glass', [14, 104, 400, 702]);
    addCabinetLayer(scCabinet, 'sc-glow', [26, 105, 374, 680]);
    addCabinetLayer(scCabinet, 'sc-liner', [17, 100, 394, 713]);
    [118, 340, 562].forEach(function (y, i) {
      addCabinetLayer(scCabinet, 'sc-backboard sc-backboard--' + i, [39, y, 349, i === 2 ? 212 : 222]);
    });
    addCabinetLayer(scCabinet, 'sc-trim', [17, 103, 394, 693], '29.svg');
    [305, 540].forEach(function (y, i) {
      addCabinetLayer(scCabinet, 'sc-shelf', [21, y, 386, 23], (30 + i) + '.svg');
      addCabinetLayer(scCabinet, 'sc-shelf-edge', [21, y + 23, 385.66, 12]);
    });
    DATA.showcase.pieces.forEach(function (piece, i) {
      var column = i % 3;
      var row = Math.floor(i / 3);
      var x = 37 + column * 134;
      var y = 309 + row * 234;
      addCabinetLayer(scCabinet, 'sc-base-back', [x, y + 5.45, 82, 10.35]);
      addCabinetLayer(scCabinet, 'sc-base', [x, y + 5.17, 82, 11], (32 + i) + '.svg');
      addCabinetLayer(scCabinet, 'sc-base-top', [x, y, 82, 10.35]);
    });
    DATA.showcase.lights.forEach(function (light) {
      addCabinetLayer(scCabinet, 'sc-light', light.slice(1), light[0] + '.svg');
    });
    addCabinetLayer(scCabinet, 'sc-trim', [10, 96, 409, 714], '50.svg');
    [536.01, 770].forEach(function (y) {
      addCabinetLayer(scCabinet, 'sc-gold-base', [167.83, y, 88.17, 27.57], '120.png');
    });

    DATA.showcase.pieces.forEach(function (piece, i) {
      var animated = piece[0] === 'bow';
      var character;
      if (animated) {
        character = document.createElement('img');
        character.className = 'sc-character sc-character--bow char-media';
        character.alt = '';
        character.src = DATA.showcase.bowCharacter.idle;
        character.dataset.idleSrc = DATA.showcase.bowCharacter.idle;
        // 与柜体图层一致：设计稿坐标以整屏（含 88px 顶栏）为原点，需减去顶栏高度
        var b = piece.slice(1);
        scGrid.appendChild(placeLayer(character, [b[0], b[1] - 88, b[2], b[3]], 428, 838));
      } else {
        character = addCabinetLayer(scGrid, 'sc-character char-media', piece.slice(1),
          piece[0] + '.png', 'showcase-hd/' + piece[0] + '.webp');
      }
      character.dataset.characterSlot = 'showcase-' + (i + 1);

      var button = scLikeTemplate.content.firstElementChild.cloneNode(true);
      var icon = qs('img', button);
      var layer = qs('[data-effect="like"]', button);
      icon.src = DATA.asset('75.svg');
      scGrid.appendChild(placeLayer(button, [63 + (i % 3) * 138, 318 - 88 + Math.floor(i / 3) * 235, 22, 22], 428, 838));
      button.addEventListener('click', function () {
        icon.src = DATA.asset('58.svg');
        if (animated) {
          // 该人物自带鞠躬动画：只播特效，不再叠加 CSS 动作
          FX.triggerLike(layer, null);
          replayBow(character);
        } else {
          FX.triggerLike(layer, character);
        }
      });
    });
  }

  function preloadBowCharacter() {
    var cfg = DATA.showcase.bowCharacter;
    [cfg.idle, cfg.bow].forEach(function (src) {
      var preload = new Image();
      preload.src = src;
    });
  }

  function openShowcase(cardData) {
    if (!scGrid.childElementCount) {
      renderShowcaseGrid();
      preloadBowCharacter();
    }
    var ownerName = (cardData && cardData.name) || DATA.showcase.defaultOwnerName;
    qs('#sc-title').textContent = ownerName + '的展柜';
    qs('#sc-pill-owner span').textContent = ownerName;
    qs('#sc-pill-owner img').src = cardData && cardData.id.split('-')[0] !== 'c2' ? cardData.avatar : DATA.asset('52.svg');
    qsa('.sc-like img.like-icon', scGrid).forEach(function (icon) {
      icon.src = DATA.asset('75.svg');
    });
    squareScrollTop = sqScroll.scrollTop;
    viewSquare.classList.remove('is-active');
    viewShowcase.classList.add('is-active');
    scBody.scrollTop = 0;
  }

  function closeShowcase() {
    viewShowcase.classList.remove('is-active');
    viewSquare.classList.add('is-active');
    sqScroll.scrollTop = squareScrollTop;
  }

  qs('#sc-back-btn').addEventListener('click', closeShowcase);
  qs('#sc-pill-mine').addEventListener('click', function () {
    showToast('Demo 暂未接入「我的展柜」');
  });

  // -----------------------------------------------------------------
  // 客态半屏
  // -----------------------------------------------------------------
  var halfsheet = qs('#view-halfsheet');
  var hsPanel = qs('#halfsheet-panel');
  var hsMask = qs('#halfsheet-mask');
  var hsHandle = qs('#halfsheet-handle');
  var hsStage = qs('#hs-stage');
  var hsLike = qs('#hs-like-btn');
  var hsLikeIcon = qs('.hs-stat-icon', hsLike);
  var hsLikedOwners = new Set();
  var hsOwnerId;
  var halfsheetInited = false;
  var halfsheetOpener;
  var hsReduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var hsShyAsset;
  var hsShyPlayback;
  var hsShyRun = 0;

  function preloadHalfsheetShy() {
    if (!hsShyAsset) {
      hsShyAsset = fetch(DATA.halfSheet.shyChar).then(function (response) {
        if (!response.ok) throw new Error('无法加载害羞动画');
        return response.blob();
      }).catch(function () {
        hsShyAsset = null;
        return null;
      });
    }
    return hsShyAsset;
  }

  function stopHalfsheetShy() {
    hsShyRun++;
    if (!hsShyPlayback) return;
    clearTimeout(hsShyPlayback.timer);
    hsShyPlayback.image.remove();
    URL.revokeObjectURL(hsShyPlayback.url);
    hsShyPlayback = null;
    hsStage.classList.remove('is-shy');
  }

  function playHalfsheetShy() {
    if (hsReduceMotion.matches) return;
    stopHalfsheetShy();
    var run = hsShyRun;
    preloadHalfsheetShy().then(function (blob) {
      if (!blob || run !== hsShyRun || !state.halfsheetOpen) return;
      var image = new Image();
      image.className = 'hs-hero-img hs-shy-img';
      image.alt = '';
      var playback = hsShyPlayback = { image: image, url: URL.createObjectURL(blob) };
      image.onload = function () {
        if (hsShyPlayback !== playback) return;
        hsStage.appendChild(image);
        hsStage.classList.add('is-shy');
        playback.timer = setTimeout(stopHalfsheetShy, DATA.halfSheet.shyDuration);
      };
      image.onerror = function () {
        if (hsShyPlayback === playback) stopHalfsheetShy();
      };
      image.src = playback.url;
    });
  }

  function renderHalfsheetLike() {
    var liked = hsLikedOwners.has(hsOwnerId);
    hsLikeIcon.src = liked ? DATA.ICONS.heart : DATA.ICONS.statHeart;
    hsLike.setAttribute('aria-pressed', String(liked));
  }

  function openHalfsheet(cardData, opener) {
    if (!halfsheetInited) {
      setDisplayImage(qs('#hs-scene-img'), DATA.halfSheet.scene, DATA.halfSheet.sceneHd);
      qs('#hs-hero-img').src = DATA.halfSheet.heroChar;
      qs('#hs-stat-primary').textContent = DATA.halfSheet.statPrimary;
      qs('#hs-follow-count').textContent = DATA.halfSheet.followerBadge;
      halfsheetInited = true;
    }
    var nickname = (cardData && cardData.name) || DATA.halfSheet.nickname;
    hsOwnerId = cardData ? cardData.id.replace(/-b$/, '') : 'default';
    renderHalfsheetLike();
    qs('#hs-name').textContent = nickname;
    qs('#hs-online-text').textContent = DATA.halfSheet.onlineText;

    state.halfsheetOpen = true;
    halfsheetOpener = opener || document.activeElement;
    halfsheet.classList.add('is-open');
    halfsheet.setAttribute('aria-hidden', 'false');
    hsHandle.focus({ preventScroll: true });
    if (!hsReduceMotion.matches) preloadHalfsheetShy();
  }

  function closeHalfsheet() {
    if (!state.halfsheetOpen) return;
    state.halfsheetOpen = false;
    stopHalfsheetShy();
    if (halfsheetOpener) halfsheetOpener.focus({ preventScroll: true });
    halfsheet.classList.remove('is-open');
    halfsheet.setAttribute('aria-hidden', 'true');
    hsPanel.style.transform = '';
    hsPanel.classList.remove('is-dragging');
  }

  hsMask.addEventListener('click', closeHalfsheet);
  hsHandle.addEventListener('click', closeHalfsheet);
  hsLike.addEventListener('click', function () {
    if (!state.halfsheetOpen) return;
    hsLikedOwners.add(hsOwnerId);
    renderHalfsheetLike();
    FX.triggerLike(qs('.effect-layer', hsLike), null);
  });
  qs('#hs-grab-btn').addEventListener('click', function () {
    if (state.halfsheetOpen) FX.vibrate(35);
  });
  halfsheet.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeHalfsheet();
    if (e.key !== 'Tab') return;
    var buttons = qsa('button', hsPanel);
    var edge = e.shiftKey ? buttons[0] : buttons[buttons.length - 1];
    if (document.activeElement !== edge) return;
    e.preventDefault();
    (e.shiftKey ? buttons[buttons.length - 1] : buttons[0]).focus();
  });

  // 下滑手势关闭（跟手位移 + 回弹 / 超阈值关闭）
  (function bindSwipeToClose() {
    var startY = 0;
    var currentDy = 0;
    var dragging = false;
    var CLOSE_THRESHOLD = 90;

    hsPanel.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      currentDy = 0;
      startY = e.touches[0].clientY;
      dragging = true;
      hsPanel.classList.add('is-dragging');
    }, { passive: true });

    hsPanel.addEventListener('touchcancel', function () {
      dragging = false;
      currentDy = 0;
      hsPanel.classList.remove('is-dragging');
      hsPanel.style.transform = '';
    });

    hsPanel.addEventListener('touchmove', function (e) {
      if (!dragging) return;
      currentDy = e.touches[0].clientY - startY;
      if (currentDy < 0) currentDy = currentDy / 4; // 向上拖拽时加阻尼
      hsPanel.style.transform = 'translateY(' + currentDy + 'px)';
    }, { passive: true });

    hsPanel.addEventListener('touchend', function () {
      if (!dragging) return;
      dragging = false;
      hsPanel.classList.remove('is-dragging');
      if (currentDy > CLOSE_THRESHOLD) {
        closeHalfsheet();
      } else {
        hsPanel.style.transform = '';
      }
      currentDy = 0;
    });
  })();

  // 戳一戳：点击半屏人物图任意位置（需与拖拽手势区分，避免拖动结束误触发）
  (function bindPokeOnCharacter() {
    var touchMoved = false;
    var startX = 0, startY = 0;
    var MOVE_TOLERANCE = 10;

    hsStage.addEventListener('touchstart', function (e) {
      touchMoved = false;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });

    hsStage.addEventListener('touchmove', function (e) {
      var dx = Math.abs(e.touches[0].clientX - startX);
      var dy = Math.abs(e.touches[0].clientY - startY);
      if (dx > MOVE_TOLERANCE || dy > MOVE_TOLERANCE) touchMoved = true;
    }, { passive: true });

    hsStage.addEventListener('click', function (e) {
      if (!state.halfsheetOpen || (e.detail !== 0 && touchMoved)) return;
      var layer = qs('#hs-effect-poke');
      var scene = layer.parentElement.getBoundingClientRect();
      var x = e.clientX;
      var y = e.clientY;
      if (e.detail === 0) {
        var character = hsStage.getBoundingClientRect();
        x = character.left + character.width / 2;
        y = character.top + character.height / 2;
      }
      layer.style.left = (x - scene.left) + 'px';
      layer.style.top = (y - scene.top) + 'px';
      FX.triggerPoke(layer);
      showRandomBubble();
      playHalfsheetShy();
    });
  })();

  var bubbleEl = qs('#hs-bubble');
  var bubbleTimer = null;
  var lastBubble = -1;

  /** 每次被戳随机换一条气泡，避免连续两次完全相同 */
  function showRandomBubble() {
    var list = DATA.halfSheet.bubbles;
    var index = Math.floor(Math.random() * list.length);
    if (list.length > 1 && index === lastBubble) index = (index + 1) % list.length;
    lastBubble = index;

    clearTimeout(bubbleTimer);
    bubbleEl.classList.remove('is-show');
    bubbleEl.src = list[index];
    // 等一帧再加 is-show，保证连续点击也能重新播放弹出动画
    requestAnimationFrame(function () {
      bubbleEl.classList.add('is-show');
    });
    bubbleTimer = setTimeout(function () {
      bubbleEl.classList.remove('is-show');
    }, DATA.halfSheet.bubbleDuration);
  }

  // -----------------------------------------------------------------
  // 初始化
  // -----------------------------------------------------------------
  renderSquareGrid();
  bindSquareEvents();
  warmUpBow();
})();
