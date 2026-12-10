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
    underlay.hidden = !editing || state.scheme !== 'A1';
    if (!underlay.hidden) {
      var snapshot = checkoutSheet.cloneNode(true);
      snapshot.removeAttribute('id');
      snapshot.removeAttribute('role');
      snapshot.removeAttribute('aria-modal');
      snapshot.removeAttribute('tabindex');
      snapshot.querySelector('#close-checkout').remove();
      snapshot.querySelectorAll('[id]').forEach(function (node) { node.removeAttribute('id'); });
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
      if (state.scheme === 'B1') saveDraft();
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
    state.payPending = false;
    state.note = '';
    state.noteTitle = '';
    renderProducts();
    syncSummary();
    activateView('pack');
    $('pack-screen').dataset.stage = 'list';
    $('pack-title').textContent = '支付成功！你的礼物正在打包中';
    renderReceipt($('packing-gifts'), transaction.products);
    setReceiptNote('pack', transaction);
    history.replaceState({ giftDemo: 'success' }, '');
    await runPacking(token, transaction);
  }

  async function runPacking(token, transaction) {
    var screen = $('pack-screen');
    var receipt = $('packing-receipt');
    if (reducedMotion.matches) {
      if (await delay(300) && token === motionId) showSuccess(false);
      return;
    }
    animate(receipt, [{ opacity: 0, transform: 'translateY(45px) rotate(-3deg)' }, { opacity: 1, transform: 'translateY(0) rotate(-1deg)' }], 650);
    if (!await delay(1400) || token !== motionId) return;
    var bounds = app.getBoundingClientRect();
    var tiles = Array.from($('packing-gifts').children);
    var size = transaction.products.length > 6 ? 50 : 70;
    var cards = transaction.products.map(function (p, index) {
      var rect = tiles[index].getBoundingClientRect();
      var card = document.createElement('div');
      card.className = 'flying-gift';
      card.style.cssText = 'position:absolute;left:0;top:0;width:' + size + 'px;height:' + size + 'px;';
      var image = document.createElement('img');
      image.src = p.image;
      image.alt = '';
      card.appendChild(image);
      $('flying-gifts').appendChild(card);
      return { node: card, x: rect.left - bounds.left, y: rect.top - bounds.top,
        skyX: bounds.width * ([.12, .64, .34][index % 3]),
        skyY: bounds.height * (.13 + Math.floor(index / 3) * .065), angle: [-13, 12, -7][index % 3] };
    });
    screen.dataset.stage = 'lift';
    animate(receipt, [{ opacity: 1, transform: 'translateY(0) rotate(-1deg) scale(1)' }, { opacity: 0, transform: 'translateY(70px) rotate(4deg) scale(.82)' }], 850);
    await Promise.all(cards.map(function (card, i) {
      return animate(card.node, [
        { transform: 'translate(' + card.x + 'px,' + card.y + 'px) rotate(0deg) scale(1)', opacity: 1 },
        { transform: 'translate(' + card.skyX + 'px,-130px) rotate(' + (card.angle * 2) + 'deg) scale(.8)', opacity: .5 }
      ], 850, 'cubic-bezier(.55,0,.8,.45)', i * 30);
    }));
    if (token !== motionId) return;
    screen.dataset.stage = 'fall';
    $('pack-title').textContent = '把心意，一起装进礼盒';
    await Promise.all(cards.map(function (card, i) {
      return animate(card.node, [
        { transform: 'translate(' + card.skyX + 'px,-130px) rotate(' + (card.angle * 2) + 'deg) scale(.8)', opacity: 0 },
        { offset: .7, transform: 'translate(' + card.skyX + 'px,' + (card.skyY + 12) + 'px) rotate(' + card.angle + 'deg) scale(1)', opacity: 1 },
        { transform: 'translate(' + card.skyX + 'px,' + card.skyY + 'px) rotate(' + card.angle + 'deg) scale(1)', opacity: 1 }
      ], 1050, 'cubic-bezier(.18,.7,.28,1)', i * 65);
    }));
    if (!await delay(350) || token !== motionId) return;
    screen.dataset.stage = 'gather';
    var figure = screen.querySelector('.pack-figure');
    var figureRect = figure.getBoundingClientRect();
    var boxX = figureRect.left - bounds.left + figureRect.width * .52 - size / 2;
    var boxY = figureRect.top - bounds.top + figureRect.height * .42 - size / 2;
    await Promise.all(cards.map(function (card, i) {
      return animate(card.node, [
        { transform: 'translate(' + card.skyX + 'px,' + card.skyY + 'px) rotate(' + card.angle + 'deg) scale(1)', opacity: 1 },
        { offset: .55, transform: 'translate(' + ((card.skyX + boxX) / 2) + 'px,' + (boxY - 65) + 'px) rotate(' + (-card.angle) + 'deg) scale(.7)', opacity: 1 },
        { transform: 'translate(' + boxX + 'px,' + boxY + 'px) rotate(0deg) scale(.06)', opacity: 0 }
      ], 780, 'cubic-bezier(.4,0,.25,1)', i * 60);
    }));
    if (token !== motionId) return;
    screen.dataset.stage = 'seal';
    $('pack-title').textContent = '礼物打包好啦';
    animate(figure, [{ transform: 'translateX(-50%) scale(1)' }, { offset: .4, transform: 'translateX(-50%) scale(.94,1.04)' }, { transform: 'translateX(-50%) scale(1)' }], 550);
    burstConfetti(45);
    if (await delay(720) && token === motionId) showSuccess(true);
  }

  function showSuccess(withArrival) {
    if (!state.transaction) return;
    cancelMotion();
    activateView('success');
    syncFriend(state.transaction.friend);
    history.replaceState({ giftDemo: 'success' }, '');
    if (withArrival && !reducedMotion.matches) {
      animate($('success-screen').querySelector('.delivery-card'), [
        { opacity: 0, transform: 'translateY(34px) rotate(4deg) scale(.92)' },
        { opacity: 1, transform: 'translateY(0) rotate(0deg) scale(1)' }
      ], 700);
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
    renderReceipt($('receive-gifts'), state.transaction.products);
    setReceiptNote('receive', state.transaction);
    $('receive-layer').hidden = false;
    $('chat-screen').inert = true;
    $('receive-dialog').focus({ preventScroll: true });
    if (!fromHistory) history.pushState({ giftDemo: 'receive' }, '');
  }

  async function unwrapGift() {
    if (!state.transaction || state.transaction.opened || $('receive-dialog').dataset.phase !== 'closed') return;
    var token = cancelMotion();
    $('unwrap-gift').disabled = true;
    $('receive-dialog').dataset.phase = 'opening';
    var lid = $('receive-present').querySelector('.box-lid');
    var bow = $('receive-present').querySelector('.box-bow');
    animate(bow, [{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: 'translateY(-80px) rotate(25deg) scale(.7)', opacity: 0 }], 750);
    await animate(lid, [
      { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
      { offset: .3, transform: 'translateY(-10px) rotate(-4deg)', opacity: 1 },
      { transform: 'translateY(-95px) rotate(-22deg)', opacity: 0 }
    ], 850);
    if (token !== motionId || state.modal !== 'receive') return;
    $('receive-present').hidden = true;
    $('receive-card').hidden = false;
    burstConfetti(100);
    await animate($('receive-card'), [
      { opacity: 0, transform: 'translateY(80px) scale(.5) rotate(-5deg)' },
      { offset: .75, opacity: 1, transform: 'translateY(-6px) scale(1.025) rotate(1deg)' },
      { opacity: 1, transform: 'translateY(0) scale(1) rotate(0deg)' }
    ], 950);
    if (token !== motionId || state.modal !== 'receive') return;
    finishOpening();
  }

  function finishOpening() {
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
  noteInput.addEventListener('input', function () { syncCounter(); if (state.scheme === 'B1') saveDraft(); });
  noteTitleInput.addEventListener('input', function () { if (state.scheme === 'B1') saveDraft(); });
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
    else if (state.modal === 'receive' && $('receive-dialog').dataset.phase === 'opening') { cancelMotion(); finishOpening(); }
  });
  document.querySelectorAll('[data-letter-date]').forEach(function (node) { node.textContent = new Date().toLocaleDateString('zh-CN').replace(/\//g, '.'); });
  $('demo-controls').open = !window.matchMedia('(max-width: 600px)').matches;
  history.replaceState({ giftDemo: 'shop' }, '');
  syncFriend();
  renderProducts();
  syncSummary();
  syncNote();
  syncViewport();
})();
