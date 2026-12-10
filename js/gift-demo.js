(function () {
  'use strict';

  var root = 'assets/CodeBuddyAssets/312_397317/';
  var diamond = 'assets/gift-demo/design/小尺寸钻石_02aa04c4.svg';
  var oldRoot = 'assets/CodeBuddyAssets/121_101251/';
  var friends = [
    { id: 'almond', name: '咕噜杏仁', figure: root + '583.png', mascot: root + '566.png' },
    { id: 'coco', name: 'COCO', figure: oldRoot + 'showcase-hd/123.webp' },
    { id: 'popcorn', name: '吹泡泡的爆米花', figure: oldRoot + 'showcase-hd/127.webp' }
  ];
  var products = [
    { id: 'snow', name: '雪境小狼', type: '形象', label: '套装', price: 300, image: root + '584.png', tags: ['萌宠', '套装'] },
    { id: 'berry', name: '莓莓甜心', type: '形象', label: '套装', price: 320, image: 'assets/gift-demo/design/berry-crop.png', tags: ['套装'] },
    { id: 'star-eye', name: '星光眼眸', type: '形象', label: '眼睛', price: 120, image: 'assets/gift-demo/design/Mask_group_02aa579b.png', tags: ['萌宠'] },
    { id: 'moon', name: '月夜旅人', type: '形象', label: '套装', price: 180, image: root + '587.png', vip: true, tags: ['古风', '套装'] },
    { id: 'dance', name: '灵蝶轻舞', type: '动作', label: '动作', price: 180, image: 'assets/gift-demo/design/dance-crop.png', fresh: true, tags: ['古风', '动作'] },
    { id: 'cloud', name: '云端漫步', type: '动作', label: '动作', price: 180, image: root + '589.png', tags: ['古风', '动作'] },
    { id: 'hair', name: '银月短发', type: '形象', label: '发型', price: 60, image: root + '590.png', vip: true, fresh: true, tags: ['萌宠'] },
    { id: 'forest', name: '森系精灵', type: '形象', label: '套装', price: 240, image: root + '591.png', tags: ['萌宠', '套装'] },
    { id: 'garden', name: '梦幻花园', type: '背景', label: '背景', price: 180, image: root + '592.png', tags: ['古风'] },
    { id: 'gold-eye', name: '琥珀眼眸', type: '形象', label: '眼睛', price: 60, image: 'assets/gift-demo/design/gold-eye-crop.png', vip: true, tags: ['萌宠'] },
    { id: 'violet-eye', name: '紫晶眼眸', type: '形象', label: '眼睛', price: 60, image: root + '593.png', vip: true, tags: ['古风'] },
    { id: 'rose-eye', name: '蔷薇眼眸', type: '形象', label: '眼睛', price: 60, image: root + '610.png', vip: true, tags: ['萌宠'] },
    { id: 'silver-hair', name: '银白长发', type: '形象', label: '发型', price: 60, image: root + '594.png', vip: true, tags: ['古风'] },
    { id: 'rose', name: '玫瑰序曲', type: '形象', label: '套装', price: 240, image: root + '595.png', tags: ['套装'] },
    { id: 'dream', name: '梦境背景', type: '背景', label: '背景', price: 180, image: root + '596.png', tags: ['古风'] }
  ];
  var defaultNote = '你穿这个一定好看！一点心意，请查收～';
  var requestedScheme = new URLSearchParams(location.search).get('scheme');
  var state = {
    friend: friends[0], selected: new Set(['dance']), category: '精选', filter: '全部',
    scheme: requestedScheme === 'B1' ? 'B1' : 'A1', note: defaultNote, noteTitle: '生日快乐～',
    balance: 1280, cartIds: [], modal: null, view: 'shop', editing: false,
    payPending: false, transaction: null, draftBefore: null
  };
  var $ = function (id) { return document.getElementById(id); };
  var app = $('app');
  var shop = $('shop');
  var checkoutSheet = $('checkout-sheet');
  var noteInput = $('note-input');
  var noteTitleInput = $('note-title-input');
  var payButton = $('pay-button');
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var motionId = 0;
  var activeAnimations = new Set();
  var pendingDelays = new Map();
  var confettiFrame = 0;
  var toastTimer;
  var bagTimer;
  var lastFocus;
  var viewportBase = window.innerHeight;
  var icon = function (name) { return '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; };
  var getProduct = function (id) { return products.find(function (p) { return p.id === id; }); };
  var selectedProducts = function () { return products.filter(function (p) { return state.selected.has(p.id); }); };
  var total = function () { return selectedProducts().reduce(function (sum, p) { return sum + p.price; }, 0); };

  function toast(message) {
    window.clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').hidden = false;
    toastTimer = window.setTimeout(function () { $('toast').hidden = true; }, 2600);
  }

  function syncFriend(recipient) {
    var friend = recipient || state.friend;
    document.querySelectorAll('[data-friend-name]').forEach(function (node) {
      node.textContent = friend.name;
      node.title = friend.name;
    });
    document.querySelectorAll('[data-friend-figure]').forEach(function (node) {
      node.src = friend.figure;
      node.alt = friend.name + '的当前 QQ 秀';
    });
    document.querySelectorAll('[data-note-mascot]').forEach(function (node) {
      node.src = friend.mascot || friend.figure;
    });
  }

  function renderProducts() {
    var visible = products.filter(function (p) {
      return (state.category === '精选' || p.type === state.category) &&
        (state.filter === '全部' || p.tags.indexOf(state.filter) !== -1);
    });
    $('product-grid').innerHTML = visible.map(function (p) {
      var selected = state.selected.has(p.id);
      return '<button type="button" class="product' + (selected ? ' selected' : '') + '" data-product="' + p.id + '" aria-pressed="' + selected + '" aria-label="' + p.name + '，' + p.price + ' 钻石">' +
        '<span class="product-art"><img src="' + p.image + '" alt="' + p.name + '" loading="lazy"><span class="product-check">' + icon('check') + '</span></span>' +
        '<span class="product-price"><img src="' + diamond + '" alt="钻石">' + p.price + (p.vip ? '<span class="product-vip">SVIP 免费</span>' : '') + '</span></button>';
    }).join('');
    if (!visible.length) $('product-grid').innerHTML = '<p class="catalog-note">这个分类暂无礼物</p>';
  }

  function syncSummary() {
    var amount = total();
    var count = state.selected.size;
    $('bag-count').textContent = count;
    $('gift-list-count').textContent = count;
    $('open-bag').setAttribute('aria-label', '查看已选 ' + count + ' 件礼物，共 ' + amount + ' 钻石');
    $('shop-total').textContent = amount;
    $('checkout-total').textContent = amount;
    $('checkout-button').disabled = !count;
    document.querySelectorAll('[data-balance]').forEach(function (node) { node.textContent = state.balance; });
    payButton.disabled = !count || state.payPending || amount > state.balance;
    payButton.textContent = state.payPending ? '支付中…' : (amount > state.balance ? '演示余额不足' : '支付并赠送');
    $('close-checkout').disabled = state.payPending;
    $('edit-note').disabled = state.payPending;
    $('edit-note-button').disabled = state.payPending;
    $('save-note').disabled = state.payPending;
    syncScheme();
  }

  function syncScheme() {
    app.dataset.scheme = state.scheme;
    checkoutSheet.dataset.scheme = state.scheme;
    document.querySelectorAll('button[data-scheme]').forEach(function (button) {
      var active = button.dataset.scheme === state.scheme;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
      button.disabled = state.view !== 'shop' || state.payPending || state.modal === 'friends';
    });
  }

  function bumpBag() {
    var bag = document.querySelector('.bag-icon');
    window.clearTimeout(bagTimer);
    bag.classList.remove('bump');
    void bag.offsetWidth;
    bag.classList.add('bump');
    bagTimer = window.setTimeout(function () { bag.classList.remove('bump'); }, 380);
  }

  function renderCart() {
    $('gift-list').innerHTML = state.cartIds.map(function (id) {
      var p = getProduct(id);
      var selected = state.selected.has(id);
      return '<div class="gift-row' + (selected ? '' : ' unchecked') + '">' +
        '<button type="button" class="gift-toggle' + (selected ? ' checked' : '') + '" data-cart-product="' + p.id + '" aria-pressed="' + selected + '" aria-label="' + (selected ? '取消选择' : '选择') + p.name + '"' + (state.payPending ? ' disabled' : '') + '><span>' + (selected ? icon('check') : '') + '</span></button>' +
        '<img class="gift-thumb" src="' + p.image + '" alt="' + p.name + '"><div class="gift-detail"><strong>' + p.label + '</strong>' + (p.fresh ? '<span class="new-tag">新品</span>' : '') +
        (p.vip ? '<p class="vip-detail">对方已是 SVIP，赠送后转为永久装扮</p>' : '') + '</div><span class="gift-row-price"><img src="' + diamond + '" alt="钻石">' + p.price + (p.vip ? '<span class="product-vip">SVIP 免费</span>' : '') + '</span></div>';
    }).join('');
  }

  function syncNote() {
    $('note-preview').textContent = state.note || '给 TA 留句话';
    $('note-preview').classList.toggle('note-placeholder', !state.note);
  }

  function saveDraft() {
    state.note = noteInput.value.trim().slice(0, 32);
    state.noteTitle = noteTitleInput.value.trim().slice(0, 16);
    syncNote();
  }

  function setEditing(editing, focusInput) {
    var underlay = $('checkout-underlay');
    underlay.replaceChildren();
    underlay.hidden = !editing;
    if (!underlay.hidden) {
      var sheetBounds = checkoutSheet.getBoundingClientRect();
      var layerBounds = $('checkout-layer').getBoundingClientRect();
      var expansion = state.scheme === 'A1' ? Math.min(44, sheetBounds.top - layerBounds.top) : 0;
      underlay.style.top = (sheetBounds.top - layerBounds.top - expansion) + 'px';
      underlay.style.height = (sheetBounds.height + expansion) + 'px';
      underlay.style.bottom = 'auto';
      var snapshot = checkoutSheet.cloneNode(true);
      snapshot.removeAttribute('id');
      snapshot.removeAttribute('role');
      snapshot.removeAttribute('aria-modal');
      snapshot.removeAttribute('tabindex');
      snapshot.setAttribute('aria-hidden', 'true');
      snapshot.querySelector('.gift-list-heading h3').textContent = '礼物清单';
      snapshot.querySelector('#close-checkout').remove();
      snapshot.querySelectorAll('[id]').forEach(function (node) { node.removeAttribute('id'); });
      snapshot.querySelectorAll('label[for]').forEach(function (node) { node.removeAttribute('for'); });
      snapshot.inert = true;
      underlay.appendChild(snapshot);
    }
    state.editing = editing;
    checkoutSheet.classList.toggle('editing', editing);
    $('note-editor').hidden = !editing;
    $('edit-note').hidden = editing;
    if (editing) {
      state.draftBefore = { note: state.note, title: state.noteTitle };
      noteInput.value = state.note;
      noteTitleInput.value = state.noteTitle;
      syncCounter();
      if (focusInput !== false) noteInput.focus({ preventScroll: true });
    } else {
      noteInput.blur();
      noteTitleInput.blur();
      checkoutSheet.classList.remove('keyboard-open');
      syncNote();
    }
    $('checkout-scroll').scrollTop = 0;
    syncViewport();
  }

  function syncCounter() { $('note-counter').textContent = '字数 ' + noteInput.value.length + '/32'; }

  function hideModals(restoreFocus) {
    if (state.modal === 'checkout' && state.view === 'shop') shop.scrollTop = state.shopScroll || 0;
    if (state.editing) setEditing(false);
    ['checkout-layer', 'friend-layer', 'receive-layer'].forEach(function (id) { $(id).hidden = true; });
    state.modal = null;
    shop.inert = state.view !== 'shop';
    $('chat-screen').inert = state.view !== 'chat';
    if (restoreFocus && lastFocus && lastFocus.getClientRects().length && !lastFocus.closest('[inert]')) lastFocus.focus({ preventScroll: true });
  }

  function activateView(view) {
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
    state.view = view;
    hideModals(false);
    var views = { shop: shop, pack: $('pack-screen'), success: $('success-screen'), chat: $('chat-screen') };
    Object.keys(views).forEach(function (name) { views[name].hidden = name !== view; views[name].inert = name !== view; });
    app.dataset.view = view;
    syncScheme();
    if (view !== 'shop') views[view].focus({ preventScroll: true });
  }

  function openCheckout(fromHistory) {
    if (!state.selected.size || state.modal || state.payPending) return;
    lastFocus = document.activeElement;
    state.shopScroll = shop.scrollTop;
    shop.scrollTop = 0;
    state.cartIds = Array.from(state.selected);
    state.modal = 'checkout';
    renderCart();
    syncSummary();
    syncNote();
    $('checkout-layer').hidden = false;
    shop.inert = true;
    $('checkout-scroll').scrollTop = 0;
    checkoutSheet.focus({ preventScroll: true });
    if (!fromHistory) history.pushState({ giftDemo: 'checkout' }, '');
  }

  function openFriends(fromHistory) {
    if (state.modal || state.payPending || state.view !== 'shop') return;
    lastFocus = document.activeElement;
    $('friend-list').innerHTML = friends.map(function (friend) {
      return '<button type="button" class="friend-option" data-friend="' + friend.id + '" aria-pressed="' + (friend.id === state.friend.id) + '"><strong>' + friend.name + '</strong>' + icon(friend.id === state.friend.id ? 'check' : 'arrow') + '</button>';
    }).join('');
    state.modal = 'friends';
    $('friend-layer').hidden = false;
    shop.inert = true;
    $('friend-layer').querySelector('section').focus({ preventScroll: true });
    syncScheme();
    if (!fromHistory) history.pushState({ giftDemo: 'friends' }, '');
  }

  function closeModal() {
    if (state.payPending || !state.modal) return;
    if (state.editing) {
      if (state.scheme === 'B1' || window.matchMedia('(max-width: 600px), (hover: none) and (pointer: coarse)').matches) saveDraft();
      setEditing(false);
      $('edit-note').focus({ preventScroll: true });
      return;
    }
    if (state.modal === 'receive') cancelMotion();
    hideModals(true);
    syncScheme();
    if (history.state && ['checkout', 'friends', 'receive'].indexOf(history.state.giftDemo) !== -1) history.back();
  }

  function cancelMotion() {
    motionId += 1;
    activeAnimations.forEach(function (animation) { animation.cancel(); });
    activeAnimations.clear();
    pendingDelays.forEach(function (resolve, timer) { window.clearTimeout(timer); resolve(false); });
    pendingDelays.clear();
    window.cancelAnimationFrame(confettiFrame);
    $('confetti').hidden = true;
    $('flying-gifts').replaceChildren();
    $('receive-flying-gifts').replaceChildren();
    $('receive-scene').hidden = true;
    $('receive-stage-title').hidden = true;
    $('pack-top-card').hidden = true;
    return motionId;
  }

  function delay(duration) {
    return new Promise(function (resolve) {
      var timer = window.setTimeout(function () { pendingDelays.delete(timer); resolve(true); }, duration);
      pendingDelays.set(timer, resolve);
    });
  }

  function animate(node, frames, duration, easing, animationDelay) {
    var animation = node.animate(frames, {
      duration: reducedMotion.matches ? 1 : duration,
      delay: reducedMotion.matches ? 0 : (animationDelay || 0),
      easing: easing || 'cubic-bezier(.22,.75,.24,1)', fill: 'both'
    });
    activeAnimations.add(animation);
    return animation.finished.then(function () { return true; }, function () { return false; });
  }

  function renderReceipt(container, items) {
    container.innerHTML = items.map(function (p) {
      return '<div class="packing-item"><img src="' + p.image + '" alt="' + p.name + '"><span>' + p.label + '</span></div>';
    }).join('');
  }

  function renderTopCards(transaction) {
    document.querySelectorAll('.top-card-content').forEach(function (content) {
      var note = document.createElement('div');
      note.className = 'top-card-note';
      var title = document.createElement('strong');
      title.className = 'top-card-title';
      title.textContent = '你的专属QQ秀礼物';
      var from = document.createElement('span');
      from.className = 'top-card-from';
      from.textContent = '给 ' + transaction.friend.name + '\n来自 沙拉酱';
      note.append(title, from);
      content.replaceChildren(note);
    });
    document.querySelectorAll('.pack-tag-to').forEach(function (tag) { tag.textContent = '给 ' + transaction.friend.name; });
  }

  function boxMouth(scene, container) {
    var mouth = scene.querySelector('.box-mouth').getBoundingClientRect();
    var bounds = container.getBoundingClientRect();
    return { x: mouth.left - bounds.left, y: mouth.top - bounds.top };
  }

  function createFlyingGift(container, product, size) {
    var card = document.createElement('div');
    card.className = 'flying-gift';
    card.style.cssText = 'left:0;top:0;width:' + size + 'px;height:' + size + 'px;';
    var image = document.createElement('img');
    image.src = product.image;
    image.alt = '';
    card.appendChild(image);
    container.appendChild(card);
    return card;
  }

  function stagger(index, count, span) {
    return count > 1 ? index * span / (count - 1) : 0;
  }

  function flightFrames(start, end, bend) {
    return Array.from({ length: 33 }, function (_, index) {
      var t = index / 32;
      var u = 1 - t;
      var x = u * u * start.x + 2 * u * t * bend.x + t * t * end.x;
      var y = u * u * start.y + 2 * u * t * bend.y + t * t * end.y;
      var scale = start.scale + (end.scale - start.scale) * t;
      var angle = start.angle + (end.angle - start.angle) * t;
      var fadeEnd = end.fadeEnd || 1;
      var fadeStart = end.fadeStart === undefined ? .86 : end.fadeStart;
      var opacity = Math.max(0, Math.min(start.opacity === 0 ? t / .16 : 1,
        end.opacity === 0 ? (fadeEnd - t) / (fadeEnd - fadeStart) : 1));
      return { offset: t, opacity: opacity,
        transform: 'perspective(900px) translate(' + x + 'px,' + y + 'px) rotateZ(' + angle + 'deg) rotateY(' + (index === 0 || index === 32 ? 0 : Math.sin(t * Math.PI) * 8) + 'deg) scale(' + scale + ')' };
    });
  }

  async function morphGift(scene, card, toCard, fastPacking) {
    var box = scene.querySelector('.morph-box');
    card.hidden = false;
    var boxRect = box.getBoundingClientRect();
    var cardRect = card.getBoundingClientRect();
    var dx = boxRect.left + boxRect.width / 2 - cardRect.left - cardRect.width / 2;
    var dy = boxRect.top + boxRect.height / 2 - cardRect.top - cardRect.height / 2;
    var sx = boxRect.width * .82 / cardRect.width;
    var sy = boxRect.height * .82 / cardRect.height;
    var cardFrames = [];
    var boxFrames = [];
    for (var index = 0; index <= 48; index += 1) {
      var t = index / 48;
      var progress = 1 + 1.6 * Math.pow(t - 1, 3) + .6 * Math.pow(t - 1, 2);
      var p = toCard ? progress : 1 - progress;
      var blend = Math.max(0, Math.min(1, (p - .12) / .48));
      blend = blend * blend * (3 - 2 * blend);
      var arc = Math.sin(Math.max(0, Math.min(1, p)) * Math.PI) * 22;
      cardFrames.push({ offset: t, opacity: blend,
        transform: 'perspective(1000px) translate(' + (dx * (1 - p)) + 'px,' + (dy * (1 - p) - arc) + 'px) rotateX(' + (58 * (1 - p)) + 'deg) rotateZ(' + (-14 * (1 - p)) + 'deg) scale(' + (sx + (1 - sx) * p) + ',' + (sy + (1 - sy) * p) + ')' });
      boxFrames.push({ offset: t, opacity: 1 - blend,
        transform: 'perspective(1000px) translate(' + (-dx * p) + 'px,' + (-dy * p - arc) + 'px) rotateX(' + (48 * p) + 'deg) rotateZ(' + (-14 * p) + 'deg) scale(' + (1 - p * .18) + ')' });
    }
    var content = card.querySelector('.top-card-note');
    var duration = fastPacking ? 560 : (toCard ? 1040 : 940);
    animate(content, toCard ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 1 }, { opacity: 0 }], fastPacking ? 280 : (toCard ? 500 : 260), 'cubic-bezier(.16,1,.3,1)', toCard ? (fastPacking ? 170 : 360) : 0);
    scene.querySelectorAll('.rainbow-beams, .rainbow-ribbon').forEach(function (node, index) {
      animate(node, toCard ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], fastPacking ? 300 : (toCard ? 520 : 740), 'cubic-bezier(.16,1,.3,1)', toCard ? index * 30 : 180 + index * 70);
    });
    var results = await Promise.all([
      animate(card, cardFrames, duration, 'linear'),
      animate(box, boxFrames, duration, 'linear')
    ]);
    return results.every(Boolean);
  }

  function setReceiptNote(prefix, transaction) {
    $(prefix + '-note-title').textContent = transaction.noteTitle;
    $(prefix + '-note-title').hidden = !transaction.noteTitle;
    $(prefix + '-note').textContent = transaction.note;
    $(prefix + '-note').hidden = !transaction.note;
  }

  async function pay() {
    if (state.payPending || state.view !== 'shop' || state.modal !== 'checkout' || !state.selected.size || total() > state.balance) return;
    if (state.editing) { saveDraft(); setEditing(false); }
    var transaction = { products: selectedProducts(), amount: total(), note: state.note, noteTitle: state.noteTitle, friend: state.friend, opened: false, thanked: false };
    var token = cancelMotion();
    state.payPending = true;
    renderCart();
    syncSummary();
    if (!await delay(reducedMotion.matches ? 100 : 420) || token !== motionId) return;
    state.balance -= transaction.amount;
    state.selected.clear();
    state.transaction = transaction;
    renderTopCards(transaction);
    state.payPending = false;
    state.note = '';
    state.noteTitle = '';
    renderProducts();
    syncSummary();
    $('pack-screen').dataset.stage = 'burst';
    activateView('pack');
    $('pack-title').textContent = '支付成功！你的礼物正在打包中';
    history.replaceState({ giftDemo: 'success' }, '');
    await runPacking(token, transaction);
  }

  async function finishWrapping(scene, screen, token, transaction) {
    var title = $('pack-title');
    scene.querySelector('.pack-tag-to').textContent = '给 ' + transaction.friend.name;
    screen.dataset.stage = 'ribbon';
    title.textContent = '为你的礼物系上丝带';
    animate(scene.querySelector('.pack-wrap-back'), [{ opacity: 0 }, { opacity: 1 }], 100);
    var ribbonJobs = [animate(scene.querySelector('.pack-wrap-back .pack-ribbon-path'), [
      { strokeDashoffset: '1' }, { strokeDashoffset: '0' }
    ], 420, 'cubic-bezier(.4,0,.2,1)')];
    scene.querySelectorAll('.pack-ribbon-run').forEach(function (ribbon, index) {
      ribbonJobs.push(animate(ribbon, [
        { transform: 'perspective(600px) translateY(-12px) rotateY(' + (index ? -24 : 24) + 'deg)' },
        { transform: 'perspective(600px) translateY(0) rotateY(0deg)' }
      ], 430, 'cubic-bezier(.16,1,.3,1)', 120 + index * 120));
      ribbon.querySelectorAll('.pack-ribbon-path').forEach(function (path) {
        ribbonJobs.push(animate(path, [{ strokeDashoffset: '1' }, { strokeDashoffset: '0' }], 430, 'cubic-bezier(.4,0,.2,1)', 100 + index * 120));
      });
    });
    if (!(await Promise.all(ribbonJobs)).every(Boolean) || token !== motionId) return false;

    screen.dataset.stage = 'seal';
    title.textContent = '封好礼盒，收紧丝带';
    var sealJobs = [
      animate(scene.querySelector('.gift-box-art'), [{ opacity: 1 }, { opacity: 0 }], 240, 'ease-in-out'),
      animate(scene.querySelector('.pack-wrap-back'), [{ opacity: 1 }, { opacity: 0 }], 160),
      animate(scene.querySelector('.pack-closed-box'), [{ opacity: 0 }, { opacity: 1 }], 240, 'ease-in-out'),
      animate(scene.querySelector('.pack-ribbon-top'), [
        { opacity: 0, transform: 'perspective(600px) translateY(-18px) rotateX(-35deg)' },
        { opacity: 1, transform: 'perspective(600px) translateY(0) rotateX(0deg)' }
      ], 260, 'cubic-bezier(.16,1,.3,1)', 120),
      animate(scene.querySelector('.pack-bow'), [
        { opacity: 0, transform: 'perspective(600px) translateY(-20px) rotateX(32deg) scale(.4)' },
        { offset: .7, opacity: 1, transform: 'perspective(600px) translateY(-2px) rotateX(12deg) scale(1.1)' },
        { opacity: 1, transform: 'perspective(600px) translateY(0) rotateX(18deg) scale(1)' }
      ], 340, 'cubic-bezier(.16,1,.3,1)', 120),
      animate(scene.querySelector('.pack-seal'), [
        { opacity: 0, transform: 'perspective(600px) translateZ(45px) scale(1.5) rotate(-18deg)' },
        { offset: .7, opacity: 1, transform: 'perspective(600px) translateZ(0) scale(.9) rotate(0deg)' },
        { opacity: 1, transform: 'perspective(600px) translateZ(0) scale(1) rotate(0deg)' }
      ], 230, 'cubic-bezier(.22,.8,.24,1)', 220)
    ];
    scene.querySelectorAll('.pack-lid-face, .pack-lid-edge').forEach(function (lid) {
      sealJobs.push(animate(lid, [
        { transform: 'perspective(600px) translateY(-22px) rotateX(-58deg)' },
        { offset: .78, transform: 'perspective(600px) translateY(1px) rotateX(3deg)' },
        { transform: 'perspective(600px) translateY(0) rotateX(0deg)' }
      ], 300, 'cubic-bezier(.22,.8,.24,1)'));
    });
    scene.querySelectorAll('.pack-bow-loop').forEach(function (loop, index) {
      sealJobs.push(animate(loop, [
        { transform: 'perspective(300px) rotateY(' + (index ? 68 : -68) + 'deg) scale(.5)' },
        { transform: 'perspective(300px) rotateY(0deg) scale(1)' }
      ], 280, 'cubic-bezier(.16,1,.3,1)', 170));
    });
    if (!(await Promise.all(sealJobs)).every(Boolean) || token !== motionId) return false;

    screen.dataset.stage = 'tag';
    title.textContent = '挂上专属标签';
    var tagResults = await Promise.all([
      animate(scene.querySelector('.pack-string-path'), [{ strokeDashoffset: '1' }, { strokeDashoffset: '0' }], 200, 'ease-in-out'),
      animate(scene.querySelector('.pack-tag-paper'), [
        { opacity: 0, transform: 'perspective(500px) translate(14px,-18px) rotateY(-48deg) rotateZ(-20deg)' },
        { offset: .4, opacity: 1, transform: 'perspective(500px) translate(0,3px) rotateY(12deg) rotateZ(15deg)' },
        { offset: .72, opacity: 1, transform: 'perspective(500px) translate(0,0) rotateY(-8deg) rotateZ(-7deg)' },
        { opacity: 1, transform: 'perspective(500px) translate(0,0) rotateY(-12deg) rotateZ(5deg)' }
      ], 420, 'ease-out', 70)
    ]);
    if (!tagResults.every(Boolean) || token !== motionId) return false;
    title.textContent = '礼物打包好啦';
    burstConfetti(32);
    return await delay(100) && token === motionId;
  }

  async function runPacking(token, transaction) {
    var screen = $('pack-screen');
    var scene = $('pack-scene');
    if (reducedMotion.matches) {
      if (await delay(180) && token === motionId) showSuccess(false);
      return;
    }
    var bounds = screen.getBoundingClientRect();
    var size = transaction.products.length > 6 ? 50 : 70;
    var cards = transaction.products.map(function (product, index) {
      var x = Math.min(bounds.width - size - 16, bounds.width * [.1, .67, .38][index % 3]);
      var y = bounds.height * (.18 + Math.floor(index / 3) * .06);
      var angle = [-14, 13, -8][index % 3];
      return { node: createFlyingGift($('flying-gifts'), product, size), x: x, y: y, angle: angle };
    });
    animate(scene, [{ opacity: .35 }, { opacity: 1 }], 180, 'cubic-bezier(.16,1,.3,1)');
    await Promise.all(cards.map(function (card, i) {
      return animate(card.node, [
        { opacity: 0, transform: 'translate(' + card.x + 'px,' + (card.y + 26) + 'px) rotate(' + (card.angle * 1.8) + 'deg) scale(.35)' },
        { offset: .68, opacity: 1, transform: 'translate(' + card.x + 'px,' + (card.y - 6) + 'px) rotate(' + card.angle + 'deg) scale(1.12)' },
        { opacity: 1, transform: 'translate(' + card.x + 'px,' + card.y + 'px) rotate(' + card.angle + 'deg) scale(1)' }
      ], 280, 'cubic-bezier(.16,1,.3,1)', stagger(i, cards.length, 80));
    }));
    if (token !== motionId) return;
    screen.dataset.stage = 'gather';
    var mouth = boxMouth(scene, screen);
    await Promise.all(cards.map(function (card, i) {
      return animate(card.node, flightFrames(
        { x: card.x, y: card.y, scale: 1, angle: card.angle, opacity: 1 },
        { x: mouth.x - size / 2, y: mouth.y - size / 2, scale: .06, angle: 0, opacity: 0 },
        { x: mouth.x - size / 2 + card.angle * 2, y: card.y + (mouth.y - card.y) * .12 }
      ), 430, 'cubic-bezier(.58,0,.86,.38)', stagger(i, cards.length, 90));
    }));
    if (token !== motionId) return;
    screen.dataset.stage = 'impact';
    $('pack-title').textContent = '礼物已入盒，开始包装';
    await animate(scene.querySelector('.morph-box'), [
      { transform: 'scale(1)' },
      { offset: .36, transform: 'scale(1.09,.94)' },
      { offset: .72, transform: 'scale(.98,1.03)' },
      { transform: 'scale(1)' }
    ], 180, 'cubic-bezier(.22,.8,.24,1)');
    if (token !== motionId) return;
    if (!await finishWrapping(scene, screen, token, transaction) || token !== motionId) return;
    screen.dataset.stage = 'morph';
    animate($('pack-title'), [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-10px)' }], 180);
    if (!await morphGift(scene, $('pack-top-card'), true, true) || token !== motionId) return;
    showSuccess(false);
  }

  function showSuccess(withArrival) {
    if (!state.transaction) return;
    cancelMotion();
    activateView('success');
    syncFriend(state.transaction.friend);
    history.replaceState({ giftDemo: 'success' }, '');
    if (!reducedMotion.matches) {
      if (withArrival) animate($('success-screen').querySelector('.delivery-card'), [
        { opacity: 0, transform: 'translateY(24px) rotate(2deg) scale(.96)' },
        { opacity: 1, transform: 'translateY(0) rotate(0deg) scale(1)' }
      ], 620, 'cubic-bezier(.16,1,.3,1)');
      animate($('success-screen').querySelector('.delivery-copy'), [
        { opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }
      ], 540, 'cubic-bezier(.16,1,.3,1)', 70);
      animate($('success-screen').querySelector('.success-footer'), [
        { opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }
      ], 480, 'cubic-bezier(.16,1,.3,1)', 180);
    }
  }

  function returnToShop() {
    cancelMotion();
    state.payPending = false;
    activateView('shop');
    syncFriend();
    renderProducts();
    syncSummary();
    syncNote();
    history.replaceState({ giftDemo: 'shop' }, '');
    $('checkout-button').focus({ preventScroll: true });
  }

  function showChat(fromHistory) {
    if (!state.transaction) return;
    cancelMotion();
    activateView('chat');
    syncFriend(state.transaction.friend);
    $('thanks-message').hidden = !state.transaction.thanked;
    $('chat-gift-status').textContent = state.transaction.opened ? 'QQ秀礼物 · 已拆开' : 'QQ秀礼物';
    if (!fromHistory) history.pushState({ giftDemo: 'chat' }, '');
  }

  function renderCelebration() {
    var container = $('receive-celebration');
    if (container.childElementCount) return;
    var colors = ['#FFCC4D', '#FFA4D4', '#83E7F0', '#B798F8'];
    var pieces = [
      [8, -10, -24], [27, -12, 19], [48, -8, 36], [66, -11, -18],
      [100, 8, 30], [-2, 25, -35], [100, 26, 22], [0, 40, 12],
      [100, 54, -26], [0, 70, 32], [100, 85, -12], [7, 98, -28],
      [21, 103, 17], [44, 105, -32], [68, 102, 24], [92, 99, -16]
    ];
    pieces.forEach(function (piece, index) {
      var node = document.createElement('i');
      node.className = index % 3 === 0 ? 'celebration-streamer' : 'celebration-confetti';
      node.style.cssText = '--piece-x:' + piece[0] + '%;--piece-y:' + piece[1] + '%;--piece-turn:' + piece[2] + 'deg;--piece-color:' + colors[index % colors.length] + ';--piece-delay:' + index * 12 + 'ms;';
      container.appendChild(node);
    });
  }

  function showReceive(fromHistory) {
    if (!state.transaction || state.modal) return;
    cancelMotion();
    lastFocus = document.activeElement;
    state.modal = 'receive';
    var opened = state.transaction.opened;
    $('receive-dialog').dataset.phase = opened ? 'opened' : 'closed';
    $('receive-present').hidden = opened;
    $('receive-card').hidden = !opened;
    $('unwrap-gift').disabled = false;
    $('thank-friend').disabled = !opened;
    $('try-gift').disabled = !opened;
    renderTopCards(state.transaction);
    renderCelebration();
    renderReceipt($('receive-gifts'), state.transaction.products);
    $('receive-gifts').scrollTop = 0;
    setReceiptNote('receive', state.transaction);
    $('receive-layer').hidden = false;
    $('chat-screen').inert = true;
    $('receive-dialog').focus({ preventScroll: true });
    if (!fromHistory) history.pushState({ giftDemo: 'receive' }, '');
  }

  function initReceiveBox() {
    var box = $('pack-scene').querySelector('.morph-box').cloneNode(true);
    var ids = {};
    box.querySelectorAll('[id]').forEach(function (node) {
      ids[node.id] = node.id.replace(/^pack-/, 'receive-');
      node.id = ids[node.id];
    });
    box.querySelectorAll('*').forEach(function (node) {
      Array.from(node.attributes).forEach(function (attribute) {
        var value = attribute.value;
        Object.keys(ids).forEach(function (id) {
          value = value.replace('url(#' + id + ')', 'url(#' + ids[id] + ')');
          if (value === '#' + id) value = '#' + ids[id];
        });
        if (value !== attribute.value) node.setAttribute(attribute.name, value);
      });
    });
    box.style.setProperty('--ribbon-satin', "url('#receive-satin')");
    $('receive-scene').querySelector('.morph-box').replaceWith(box);
  }

  async function releaseWrapping(scene, dialog, token) {
    var title = $('receive-stage-title');
    dialog.dataset.phase = 'untag';
    title.textContent = '取下专属标签';
    var untagResults = await Promise.all([
      animate(scene.querySelector('.pack-tag-paper'), [
        { opacity: 1, transform: 'perspective(500px) rotateY(-12deg) rotateZ(5deg)' },
        { offset: .45, opacity: 1, transform: 'perspective(500px) translate(7px,-8px) rotateY(28deg) rotateZ(-12deg)' },
        { opacity: 0, transform: 'perspective(500px) translate(34px,-35px) rotateY(58deg) rotateZ(-25deg)' }
      ], 330, 'cubic-bezier(.4,0,.2,1)'),
      animate(scene.querySelector('.pack-string-path'), [{ strokeDashoffset: '0' }, { strokeDashoffset: '1' }], 230, 'ease-in-out', 70),
      animate(scene.querySelector('.pack-seal'), [
        { opacity: 1, transform: 'perspective(500px) translate(0,0) rotateY(0deg)' },
        { opacity: 0, transform: 'perspective(500px) translate(-20px,-16px) rotateY(-65deg) rotateZ(-18deg)' }
      ], 290, 'cubic-bezier(.4,0,.2,1)', 100)
    ]);
    if (!untagResults.every(Boolean) || token !== motionId || state.modal !== 'receive') return false;

    dialog.dataset.phase = 'untie';
    title.textContent = '轻轻解开蝴蝶结';
    var bowJobs = [animate(scene.querySelector('.pack-bow'), [
      { opacity: 1, transform: 'perspective(600px) rotateX(18deg) scale(1)' },
      { offset: .45, opacity: 1, transform: 'perspective(600px) translateY(-4px) rotateX(32deg) scale(1.16,.72)' },
      { opacity: 0, transform: 'perspective(600px) translateY(-18px) rotateX(54deg) scale(.78,.3)' }
    ], 480, 'cubic-bezier(.4,0,.2,1)')];
    scene.querySelectorAll('.pack-bow-loop').forEach(function (loop, index) {
      bowJobs.push(animate(loop, [
        { transform: 'perspective(300px) rotateY(0deg) scaleX(1)' },
        { offset: .42, transform: 'perspective(300px) rotateY(' + (index ? 24 : -24) + 'deg) scaleX(1.08)' },
        { transform: 'perspective(300px) rotateY(' + (index ? 78 : -78) + 'deg) scaleX(.12)' }
      ], 430, 'cubic-bezier(.4,0,.2,1)'));
    });
    scene.querySelectorAll('.pack-bow-tail').forEach(function (tail, index) {
      bowJobs.push(animate(tail, [
        { transform: 'translate(0,0) rotate(0deg)' },
        { transform: 'translate(' + (index ? 14 : -14) + 'px,8px) rotate(' + (index ? -28 : 28) + 'deg)' }
      ], 350, 'ease-in-out', 80));
    });
    if (!(await Promise.all(bowJobs)).every(Boolean) || token !== motionId || state.modal !== 'receive') return false;

    dialog.dataset.phase = 'unribbon';
    title.textContent = '丝带松开，惊喜将揭晓';
    var ribbonJobs = [
      animate(scene.querySelector('.pack-ribbon-top'), [
        { opacity: 1, transform: 'perspective(600px) translate(0,0) rotateY(0deg)' },
        { offset: .38, opacity: 1, transform: 'perspective(600px) translate(12px,-14px) rotateY(-24deg) rotateZ(8deg)' },
        { opacity: 0, transform: 'perspective(600px) translate(66px,-58px) rotateY(-58deg) rotateZ(24deg)' }
      ], 580, 'cubic-bezier(.4,0,.2,1)'),
      animate(scene.querySelector('.pack-wrap-back'), [
        { opacity: 0, transform: 'translateY(0)' },
        { offset: .3, opacity: 1, transform: 'translateY(-7px)' },
        { opacity: 0, transform: 'translateY(-32px)' }
      ], 440, 'ease-in-out', 100),
      animate(scene.querySelector('.pack-wrap-back .pack-ribbon-path'), [{ strokeDashoffset: '0' }, { strokeDashoffset: '-1' }], 440, 'ease-in-out', 100)
    ];
    scene.querySelectorAll('.pack-ribbon-run').forEach(function (ribbon, index) {
      var direction = index ? -1 : 1;
      ribbonJobs.push(animate(ribbon, [
        { opacity: 1, transform: 'perspective(600px) translate(0,0) rotateY(0deg)' },
        { offset: .35, opacity: 1, transform: 'perspective(600px) translate(' + (direction * 12) + 'px,-8px) rotateY(' + (direction * 22) + 'deg)' },
        { opacity: 0, transform: 'perspective(600px) translate(' + (direction * 60) + 'px,-44px) rotateY(' + (direction * 60) + 'deg) rotateZ(' + (direction * 18) + 'deg)' }
      ], 520, 'cubic-bezier(.4,0,.2,1)', index * 70));
      ribbon.querySelectorAll('.pack-ribbon-path').forEach(function (path) {
        ribbonJobs.push(animate(path, [{ strokeDashoffset: '0' }, { strokeDashoffset: '-1' }], 500, 'cubic-bezier(.4,0,.2,1)', index * 70));
      });
    });
    if (!(await Promise.all(ribbonJobs)).every(Boolean) || token !== motionId || state.modal !== 'receive') return false;

    dialog.dataset.phase = 'unlid';
    title.textContent = '打开礼盒';
    var lidJobs = [
      animate(scene.querySelector('.pack-closed-box'), [{ opacity: 1 }, { opacity: 0 }], 280, 'ease-in-out', 80),
      animate(scene.querySelector('.gift-box-art'), [{ opacity: 0 }, { opacity: 1 }], 320, 'ease-in-out', 40)
    ];
    scene.querySelectorAll('.pack-lid-face, .pack-lid-edge').forEach(function (lid) {
      lidJobs.push(animate(lid, [
        { transform: 'perspective(600px) translateY(0) rotateX(0deg)' },
        { transform: 'perspective(600px) translateY(-24px) rotateX(-65deg)' }
      ], 360, 'cubic-bezier(.16,1,.3,1)'));
    });
    return (await Promise.all(lidJobs)).every(Boolean) && token === motionId && state.modal === 'receive';
  }

  async function unwrapGift() {
    if (!state.transaction || state.transaction.opened || $('receive-dialog').dataset.phase !== 'closed') return;
    var token = cancelMotion();
    var dialog = $('receive-dialog');
    var scene = $('receive-scene');
    var receipt = $('receive-card');
    $('unwrap-gift').disabled = true;
    if (reducedMotion.matches) {
      finishOpening();
      return;
    }
    dialog.dataset.phase = 'morph';
    $('receive-stage-title').hidden = false;
    $('receive-stage-title').textContent = '正在拆开你的礼物';
    scene.hidden = false;
    if (!await morphGift(scene, $('receive-top-card'), false) || token !== motionId || state.modal !== 'receive') return;
    $('receive-present').hidden = true;
    if (!await releaseWrapping(scene, dialog, token) || token !== motionId || state.modal !== 'receive') return;
    dialog.dataset.phase = 'fly';
    $('receive-stage-title').textContent = '你的礼物来啦';
    var bounds = dialog.getBoundingClientRect();
    var mouth = boxMouth(scene, dialog);
    var size = state.transaction.products.length > 6 ? 50 : 70;
    var startX = mouth.x - size / 2;
    var startY = mouth.y - size / 2;
    var cards = state.transaction.products.map(function (product, i) {
      return { node: createFlyingGift($('receive-flying-gifts'), product, size),
        x: bounds.width * [.1, .67, .38][i % 3],
        y: bounds.height * (.18 + Math.floor(i / 3) * .06), angle: [-11, 10, -6][i % 3] };
    });
    burstConfetti(70);
    await Promise.all(cards.map(function (card, i) {
      return animate(card.node, flightFrames(
        { x: startX, y: startY, scale: .06, angle: 0, opacity: 0 },
        { x: card.x, y: card.y, scale: 1, angle: card.angle, opacity: 1 },
        { x: startX + card.angle * 3, y: card.y - 40 }
      ), 900, 'cubic-bezier(.16,1,.3,1)', stagger(i, cards.length, 200));
    }));
    if (!await delay(180) || token !== motionId || state.modal !== 'receive') return;
    dialog.dataset.phase = 'reveal';
    receipt.hidden = false;
    var gridRect = $('receive-gifts').getBoundingClientRect();
    var tiles = Array.from($('receive-gifts').children);
    var destinations = tiles.map(function (tile) {
      var rect = tile.querySelector('img').getBoundingClientRect();
      return { x: rect.left - bounds.left + (rect.width - size) / 2,
        y: Math.min(rect.top - bounds.top + (rect.height - size) / 2, gridRect.bottom - bounds.top - size),
        scale: rect.width / size, visible: rect.top < gridRect.bottom && rect.bottom > gridRect.top };
    });
    animate(scene, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(22px)' }], 640, 'cubic-bezier(.4,0,.2,1)');
    var reveals = [animate(receipt, [
      { opacity: 0, transform: 'perspective(1000px) translateY(26px) rotateX(4deg) scale(.97)' },
      { opacity: 1, transform: 'perspective(1000px) translateY(0) rotateX(0deg) scale(1)' }
    ], 700, 'cubic-bezier(.16,1,.3,1)')];
    receipt.querySelectorAll('.receipt-heading, .receive-note, .receipt-signature, .receive-actions').forEach(function (node, i) {
      reveals.push(animate(node, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }],
        460, 'cubic-bezier(.16,1,.3,1)', 160 + i * 100));
    });
    tiles.forEach(function (tile, i) {
      reveals.push(animate(tile, [{ opacity: 0 }, { opacity: 1 }], 220, 'ease-out', 620 + stagger(i, tiles.length, 160)));
    });
    await Promise.all(reveals.concat(cards.map(function (card, i) {
      var target = destinations[i];
      return animate(card.node, flightFrames(
        { x: card.x, y: card.y, scale: 1, angle: card.angle, opacity: 1 },
        { x: target.x, y: target.y, scale: target.scale, angle: 0, opacity: 0,
          fadeStart: target.visible ? .86 : .3, fadeEnd: target.visible ? 1 : .65 },
        { x: target.x + card.angle * 2, y: Math.min(card.y, target.y) - 20 }
      ), 860, 'cubic-bezier(.4,0,.2,1)', stagger(i, cards.length, 160));
    })));
    if (token !== motionId || state.modal !== 'receive') return;
    $('receive-flying-gifts').replaceChildren();
    scene.hidden = true;
    finishOpening();
  }

  function finishOpening() {
    $('receive-stage-title').hidden = true;
    state.transaction.opened = true;
    $('receive-dialog').dataset.phase = 'opened';
    $('receive-present').hidden = true;
    $('receive-card').hidden = false;
    $('chat-gift-status').textContent = 'QQ秀礼物 · 已拆开';
    $('thank-friend').disabled = false;
    $('try-gift').disabled = false;
    $('thank-friend').focus({ preventScroll: true });
  }

  function burstConfetti(count) {
    if (reducedMotion.matches) return;
    window.cancelAnimationFrame(confettiFrame);
    var canvas = $('confetti');
    var context = canvas.getContext('2d');
    if (!context) return;
    var bounds = app.getBoundingClientRect();
    var scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(bounds.width * scale);
    canvas.height = Math.round(bounds.height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    canvas.hidden = false;
    var colors = ['#FFCC4D', '#FFA4D4', '#83E7F0', '#B798F8', '#FFFFFF'];
    var particles = Array.from({ length: count }, function (_, i) {
      return { x: bounds.width * .5, y: bounds.height * .46,
        vx: (Math.random() - .5) * 13, vy: -5 - Math.random() * 11,
        angle: Math.random() * Math.PI, spin: (Math.random() - .5) * .2,
        width: 4 + Math.random() * 5, color: colors[i % colors.length] };
    });
    var start = performance.now();
    var previous = start;
    function draw(now) {
      var delta = Math.min((now - previous) / 16.67, 2);
      previous = now;
      context.clearRect(0, 0, bounds.width, bounds.height);
      particles.forEach(function (p) {
        p.x += p.vx * delta;
        p.y += p.vy * delta;
        p.vy += .19 * delta;
        p.angle += p.spin * delta;
        context.save();
        context.globalAlpha = Math.max(0, 1 - (now - start) / 1900);
        context.translate(p.x, p.y);
        context.rotate(p.angle);
        context.fillStyle = p.color;
        context.fillRect(-p.width / 2, -3, p.width, 5);
        context.restore();
      });
      if (now - start < 1900) confettiFrame = window.requestAnimationFrame(draw);
      else { canvas.hidden = true; context.clearRect(0, 0, bounds.width, bounds.height); }
    }
    confettiFrame = window.requestAnimationFrame(draw);
  }

  function updateTabState() {
    document.querySelectorAll('[data-category]').forEach(function (button) {
      var active = button.dataset.category === state.category;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('[data-filter]').forEach(function (button) {
      var active = button.dataset.filter === state.filter;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  document.querySelector('.scheme-switch').addEventListener('click', function (event) {
    var button = event.target.closest('button[data-scheme]');
    if (!button || button.disabled || button.dataset.scheme === state.scheme) return;
    if (state.editing) { saveDraft(); setEditing(false); }
    state.scheme = button.dataset.scheme;
    syncScheme();
    if (state.modal === 'checkout') checkoutSheet.focus({ preventScroll: true });
  });
  $('product-grid').addEventListener('click', function (event) {
    var button = event.target.closest('[data-product]');
    if (!button || state.payPending) return;
    var id = button.dataset.product;
    if (state.selected.has(id)) state.selected.delete(id);
    else state.selected.add(id);
    button.classList.toggle('selected', state.selected.has(id));
    button.setAttribute('aria-pressed', String(state.selected.has(id)));
    syncSummary();
    bumpBag();
  });
  $('category-tabs').addEventListener('click', function (event) {
    var button = event.target.closest('[data-category]');
    if (!button) return;
    state.category = button.dataset.category;
    state.filter = '全部';
    updateTabState();
    renderProducts();
  });
  $('filter-tabs').addEventListener('click', function (event) {
    var button = event.target.closest('[data-filter]');
    if (!button) return;
    state.filter = button.dataset.filter;
    updateTabState();
    renderProducts();
  });
  $('checkout-button').addEventListener('click', function () { openCheckout(false); });
  $('open-bag').addEventListener('click', function () { openCheckout(false); });
  $('close-checkout').addEventListener('click', closeModal);
  $('checkout-backdrop').addEventListener('click', closeModal);
  $('change-friend').addEventListener('click', function () { openFriends(false); });
  $('close-friends').addEventListener('click', closeModal);
  $('friend-backdrop').addEventListener('click', closeModal);
  $('friend-list').addEventListener('click', function (event) {
    var button = event.target.closest('[data-friend]');
    if (!button) return;
    var friend = friends.find(function (f) { return f.id === button.dataset.friend; });
    if (friend.id !== state.friend.id) {
      state.friend = friend;
      state.note = defaultNote;
      state.noteTitle = '生日快乐～';
      syncFriend();
      syncNote();
    }
    closeModal();
  });
  ['edit-note', 'edit-note-button'].forEach(function (id) {
    $(id).addEventListener('click', function () {
      if (state.payPending) return;
      setEditing(true);
    });
  });
  noteInput.addEventListener('input', function () {
    syncCounter();
    if (state.scheme === 'B1' || window.matchMedia('(max-width: 600px), (hover: none) and (pointer: coarse)').matches) saveDraft();
  });
  noteTitleInput.addEventListener('input', function () {
    if (state.scheme === 'B1' || window.matchMedia('(max-width: 600px), (hover: none) and (pointer: coarse)').matches) saveDraft();
  });
  $('save-note').addEventListener('click', function () { saveDraft(); setEditing(false); $('edit-note').focus({ preventScroll: true }); });
  $('cancel-note').addEventListener('click', function () {
    if (state.draftBefore) { state.note = state.draftBefore.note; state.noteTitle = state.draftBefore.title; }
    setEditing(false);
    $('edit-note').focus({ preventScroll: true });
  });
  $('gift-list').addEventListener('click', function (event) {
    var button = event.target.closest('[data-cart-product]');
    if (!button || state.payPending) return;
    var id = button.dataset.cartProduct;
    if (state.selected.has(id)) state.selected.delete(id);
    else state.selected.add(id);
    renderCart();
    renderProducts();
    syncSummary();
    var next = $('gift-list').querySelector('[data-cart-product="' + id + '"]');
    if (next) next.focus({ preventScroll: true });
  });
  payButton.addEventListener('click', pay);
  $('skip-packing').addEventListener('click', function () { showSuccess(true); });
  $('close-success').addEventListener('click', returnToShop);
  $('go-chat').addEventListener('click', function () { showChat(false); });
  $('chat-back').addEventListener('click', function () {
    if (history.state && history.state.giftDemo === 'chat') history.back();
    else showSuccess(false);
  });
  $('chat-gift').addEventListener('click', function () { showReceive(false); });
  $('close-receive').addEventListener('click', closeModal);
  $('receive-backdrop').addEventListener('click', closeModal);
  $('unwrap-gift').addEventListener('click', unwrapGift);
  $('thank-friend').addEventListener('click', function () {
    if (!state.transaction || state.transaction.thanked) { closeModal(); return; }
    state.transaction.thanked = true;
    $('thank-friend').disabled = true;
    $('thanks-message').hidden = false;
    closeModal();
  });
  $('try-gift').addEventListener('click', function () { toast('试穿仅作演示，未替换当前 QQ 秀'); });
  $('my-gifts').addEventListener('click', function () {
    if (state.transaction) showChat(false);
    else toast('还没有送出的礼物，先为好友挑一份吧');
  });
  document.querySelectorAll('.balance-add').forEach(function (button) {
    button.addEventListener('click', function () {
      if (state.payPending) return;
      state.balance += 1000;
      syncSummary();
      toast('模拟余额 +1000，不会发生真实充值');
    });
  });
  $('catalog-search').addEventListener('click', function () {
    toast('可使用分类和主题筛选礼物');
  });

  app.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') {
      if (state.view === 'pack') { event.preventDefault(); showSuccess(false); return; }
      if (state.modal) { event.preventDefault(); closeModal(); }
      return;
    }
    if (!state.modal || event.key !== 'Tab') return;
    var dialog = state.modal === 'checkout' ? checkoutSheet : (state.modal === 'receive' ? $('receive-dialog') : $('friend-layer').querySelector('section'));
    var focusables = Array.from(dialog.querySelectorAll('button:not(:disabled), textarea, input, [tabindex="0"]')).filter(function (node) { return node.getClientRects().length; });
    if (!focusables.length) { event.preventDefault(); dialog.focus(); return; }
    var first = focusables[0];
    var last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog)) { event.preventDefault(); first.focus(); }
  });

  window.addEventListener('popstate', function (event) {
    cancelMotion();
    if (state.payPending) { state.payPending = false; renderCart(); syncSummary(); }
    var route = event.state && event.state.giftDemo;
    if (route === 'success' && state.transaction) { showSuccess(false); return; }
    if ((route === 'chat' || route === 'receive') && state.transaction) {
      showChat(true);
      if (route === 'receive') showReceive(true);
      return;
    }
    activateView('shop');
    syncFriend();
    syncSummary();
    if (route === 'checkout' && state.selected.size) openCheckout(true);
    else if (route === 'friends') openFriends(true);
    else $('checkout-button').focus({ preventScroll: true });
  });

  function syncViewport() {
    var height = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    var availableHeight = Math.max(0, height - Math.max(0, app.getBoundingClientRect().top));
    app.style.setProperty('--visual-height', availableHeight + 'px');
    var inputFocused = document.activeElement === noteInput || document.activeElement === noteTitleInput;
    checkoutSheet.classList.toggle('keyboard-open', state.editing && inputFocused && viewportBase - height > 120);
  }
  if (window.visualViewport) window.visualViewport.addEventListener('resize', syncViewport);
  window.addEventListener('resize', function () {
    if (!state.editing) viewportBase = window.innerHeight;
    syncViewport();
  });
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', function () {
    if (!reducedMotion.matches) return;
    if (state.view === 'pack') showSuccess(false);
    else if (state.modal === 'receive' && ['closed', 'opened'].indexOf($('receive-dialog').dataset.phase) === -1) { cancelMotion(); finishOpening(); }
  });
  document.querySelectorAll('[data-letter-date]').forEach(function (node) { node.textContent = new Date().toLocaleDateString('zh-CN').replace(/\//g, '.'); });
  $('demo-controls').open = !window.matchMedia('(max-width: 600px)').matches;
  history.replaceState({ giftDemo: 'shop' }, '');
  initReceiveBox();
  syncFriend();
  renderProducts();
  syncSummary();
  syncNote();
  syncViewport();
})();
