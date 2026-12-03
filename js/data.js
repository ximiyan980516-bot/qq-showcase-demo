/**
 * QQ秀 穿搭广场 交互 Demo —— 演示数据与资源路径集中声明
 * 后续若要把人物/背景替换为视频素材，只需修改这里的 scene / char / heroChar 等字段，
 * 或在渲染层把对应 <img class="char-media"> 换成 <video class="char-media" autoplay muted loop playsinline>。
 */
(function (global) {
  'use strict';

  // ---------------------------------------------------------------------
  // 资源根路径
  // ---------------------------------------------------------------------
  var ASSET_ROOT = 'assets/CodeBuddyAssets/121_101251/';
  function asset(name) {
    return ASSET_ROOT + name;
  }

  function displayAsset(name) {
    return asset('display-3x/' + name + '.webp');
  }

  // 点赞 / 戳一戳 APNG 特效资源（已验证为标准多帧 APNG，可用 <img> 原生播放）
  var EFFECTS = {
    like: 'apng资源/点赞效果-原地输出_00000_iSpt.png',
    poke: 'apng资源/戳一戳效果_00000_iSpt.png',
    likeDuration: 1000,
    pokeDuration: 800
  };

  // 通用图标
  var ICONS = {
    back: asset('5.svg'),
    heart: asset('6.svg'),
    chevron: asset('7.svg'),
    online: asset('93.svg'),
    qqshowLead: asset('101.svg'),
    qqshowChevron: asset('102.svg'),
    statHeart: asset('103.svg'),
    statGrab: asset('104.svg'),
    avatarFallback: asset('92.svg')
  };

  // ---------------------------------------------------------------------
  // 广场流卡片数据（好友 / 群友 / 达人 三个 Tab 共用同一套演示数据）
  // ---------------------------------------------------------------------
  var squareCardsBase = [
    // 第一张卡片直接使用鞠躬动画的第一帧作为静态形象，点击后播放动画再回到该静态帧
    ['c1', '高能泡泡', '153.svg', '刚刚更新', [179, 163], [150, -25, -34, 248, 378], ['bowIdle', 15.96, 5.16, 174.55, 212.96], null, 'bowIdle'],
    ['c4', 'COCO', '154.svg', '3小时前更新', [181, 165], [198, -135, -32, 464, 380], [204, 0, 27, 197, 197], [66.90, 213.99, 75.32, 10.01]],
    ['c2', '咕噜杏仁', '8.svg', '昨天更新', [180, 164], [134, -13, -6, 217, 331], [193, 32.08, 36.73, 126.07, 189.10], [62.79, 213.68, 69.52, 9.24]],
    ['c5', '海底星明', '155.svg', '昨天更新', [182, 166], [203, -8, 0, 214, 328], [207, 50.37, 32.10, 98.89, 197.59], [66.10, 214.95, 70.29, 9.34]],
    ['c3', '吹泡泡的爆米花', '173.png', '刚刚更新', [189, 178, 'png'], [200, -99, -20, 396, 324], [145, 40, 12, 119, 212]],
    ['c6', '海底星明', '173.png', '昨天更新', [189, 178, 'png'], [133, -129.43, -34, 457.43, 389], [197, 42.23, 28.69, 113.54, 201.85]]
  ].map(function (row) {
    var badgeExtension = row[4][2] || 'svg';
    var sourceArt = row[0] !== 'c2' ? 'source-art/' + row[0] : null;
    var useBowIdle = row[8] === 'bowIdle';
    return {
      id: row[0], name: row[1], avatar: asset(row[2]), updateText: row[3],
      updateActive: row[3] !== '昨天更新', likeCount: 1250, pieces: 12,
      badgeFigure: asset(row[4][0] + '.' + badgeExtension),
      badgeBase: asset(row[4][1] + '.' + badgeExtension),
      badgeAlternate: badgeExtension === 'png',
      scene: row[5], character: row[6], shadow: row[7],
      sceneHd: sourceArt ? asset(sourceArt + '-background.webp') : displayAsset(row[5][0]),
      sceneHdBounds: sourceArt ? [0, 0, 198, 264] : null,
      characterHd: sourceArt && !useBowIdle ? asset(sourceArt + '-character.webp') : displayAsset(row[6][0]),
      useBowIdle: useBowIdle,
      liked: false
    };
  });

  // 复制一份（id 加后缀）填充列表，方便在 demo 中体验更长的滑动
  var squareCards = squareCardsBase.concat(
    squareCardsBase.map(function (c) {
      return Object.assign({}, c, { id: c.id + '-b' });
    })
  );

  // ---------------------------------------------------------------------
  // 他人展柜数据
  // ---------------------------------------------------------------------
  var showcase = {
    defaultOwnerName: '咕噜杏仁',
    // 第 5 格为可动人物：静态时显示站立帧，点赞后播放一次鞠躬动画并回到站立态
    pieces: [
      [121, 29.99, 123.95, 93, 198], [122, 163.99, 128.95, 94, 198], [123, 281, 132, 141.98, 191.03],
      [124, 14, 362, 133.94, 195.42], ['bow', 133, 347, 164, 200], [126, 297.94, 360.81, 101.82, 200.39],
      [127, 32.24, 604.12, 96.13, 183.48], [128, 157, 593, 106, 209], [129, 294.62, 589.44, 108, 213]
    ],
    bowCharacter: {
      idle: '人物_站立.png',
      bow: '人物_鞠躬一次.png',
      bowDuration: 4200
    },
    lights: [
      [41, 86, 143, 357], [42, 95, 143, 338], [43, 172.94, 119, 184],
      [44, 86, 365, 357], [45, 95, 365, 338], [46, 172.94, 341, 184],
      [47, 86, 600, 357], [48, 95, 600, 338], [49, 172.94, 576, 184]
    ]
  };

  // ---------------------------------------------------------------------
  // 客态半屏数据
  // ---------------------------------------------------------------------
  var halfSheet = {
    nickname: '咕噜杏仁',
    onlineText: '5G在线',
    scene: asset('134.png'),
    sceneHd: displayAsset('134-half'),
    heroChar: 'apng资源/人物害羞首帧.png',
    shyChar: 'apng资源/人物害羞一次.png',
    shyDuration: 2834,
    statPrimary: '124',
    followerBadge: '20',
    // 戳一戳后的随机气泡
    bubbles: ['气泡1.png', '气泡2.png', '气泡3.png', '气泡4.png', '气泡5.png'],
    bubbleDuration: 1800
  };

  global.APP_DATA = {
    ASSET_ROOT: ASSET_ROOT,
    asset: asset,
    EFFECTS: EFFECTS,
    ICONS: ICONS,
    squareCards: squareCards,
    showcase: showcase,
    halfSheet: halfSheet
  };
})(window);
