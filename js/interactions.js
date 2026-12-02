/**
 * 点赞 / 戳一戳 交互引擎
 * - playEffect: 在指定特效层播放 APNG（用时间戳强制重载以支持重复播放）
 * - react: 点赞时播放人物鞠躬动画
 * - vibrate: navigator.vibrate 的兼容封装，不支持时静默降级，绝不抛出异常阻塞主流程
 */
(function (global) {
  'use strict';

  var DATA = global.APP_DATA;
  var effectTimers = new WeakMap();
  var effectRun = 0;
  var reducedMotion = global.matchMedia('(prefers-reduced-motion: reduce)');

  function vibrate(pattern) {
    try {
      if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch (err) {
      // iOS Safari 等不支持震动 API，静默忽略
    }
  }

  /**
   * 播放一次 APNG 特效
   * @param {HTMLElement} layerEl 容器元素，内部需要（或会自动创建）一个 <img>
   * @param {string} src APNG 资源路径
   * @param {number} duration 自动隐藏前的播放时长（ms）
   */
  function playEffect(layerEl, src, duration) {
    if (!layerEl || reducedMotion.matches) return;
    clearTimeout(effectTimers.get(layerEl));
    layerEl.classList.remove('is-active');

    var img = document.createElement('img');
    img.className = 'effect-img';
    img.alt = '';
    img.addEventListener('load', function () {
      if (img.parentNode !== layerEl || !layerEl.isConnected) return;
      layerEl.classList.add('is-active');
      effectTimers.set(layerEl, setTimeout(function () {
        layerEl.classList.remove('is-active');
        img.remove();
      }, duration));
    }, { once: true });
    layerEl.replaceChildren(img);
    img.src = src + '?t=' + Date.now() + '-' + (++effectRun);
  }

  /** @param {HTMLElement} targetEl */
  function react(targetEl) {
    if (!targetEl) return;
    var cls = 'anim-bow';
    targetEl.classList.remove(cls);
    // 强制 reflow，保证连续快速点击时动画也能从头重新播放
    // eslint-disable-next-line no-unused-expressions
    void targetEl.offsetWidth;
    targetEl.classList.add(cls);

    function onEnd(evt) {
      if (evt && evt.target !== targetEl) return;
      targetEl.classList.remove(cls);
      targetEl.removeEventListener('animationend', onEnd);
    }
    targetEl.addEventListener('animationend', onEnd);
  }

  /**
   * 点赞：播放点赞特效 + 人物鞠躬 + 轻震动
   * @param {HTMLElement} effectLayerEl 特效层（覆盖在点赞 icon / 人物图上方）
   * @param {HTMLElement} charEl 人物媒体元素（会被加鞠躬动画）
   */
  function triggerLike(effectLayerEl, charEl) {
    playEffect(effectLayerEl, DATA.EFFECTS.like, DATA.EFFECTS.likeDuration);
    react(charEl);
    vibrate(15);
  }

  function triggerPoke(effectLayerEl) {
    playEffect(effectLayerEl, DATA.EFFECTS.poke, DATA.EFFECTS.pokeDuration);
    vibrate([10, 25, 10]);
  }

  global.Interactions = {
    vibrate: vibrate,
    playEffect: playEffect,
    react: react,
    triggerLike: triggerLike,
    triggerPoke: triggerPoke
  };
})(window);
