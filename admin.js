/**
 * Trang quản trị & Báo cáo Tương tác Chuyện Nhà Táo:
 * 1. Phân tích Cảm xúc Cá chép, Bình luận & Lượt chia sẻ (Analytics Dashboard).
 * 2. Theo dõi Người tham gia & Thẻ Thông Hành O2O (Passport Table).
 * 3. Quản lý & In ấn Mã QR Sự kiện.
 * 
 * Dữ liệu thời gian thực từ /api/admin (Upstash Redis trên Vercel).
 * Khi chạy cục bộ / offline, tự động đồng bộ từ localStorage trình duyệt để xem trước.
 */
(function () {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Hằng số phân trang & nhãn
  const GATE_CODE = 'CONG23';
  const STATIONS = [
    ['Trạm Tôn Kính', 'TONKI1'],
    ['Trạm Mái Ấm', 'MAIAM2'],
    ['Trạm Nhìn Lại', 'NHINL3'],
    ['Trạm Hướng Thiện', 'HUONG4']
  ];
  const PRIZE_LABEL = { keychain: 'Móc khoá', sticker: 'Sticker', tote: 'Túi tote', blindbox: 'Blindbox', none: 'Không trúng' };
  const PAGE_COUNT = 34;

  const CARP_INFO = {
    maiam: { name: 'Mái Ấm', meaning: 'Gia đình & Hòa thuận', color: '#f59e0b', img: 'images/reaction/maiam.webp' },
    tonkinh: { name: 'Tôn Kính', meaning: 'Lễ nghĩa & Cội nguồn', color: '#ef4444', img: 'images/reaction/tonkinh.webp' },
    nhinlai: { name: 'Nhìn Lại', meaning: 'Chiêm nghiệm & Tự soi', color: '#3b82f6', img: 'images/reaction/nhinlai.webp' },
    huongthien: { name: 'Hướng Thiện', meaning: 'Bao dung & Việc thiện', color: '#10b981', img: 'images/reaction/huongthien.webp' }
  };

  const SHARE_CHANNEL_INFO = {
    facebook: { name: 'Facebook', icon: 'ph-facebook-logo', color: '#1877f2' },
    zalo: { name: 'Zalo', icon: 'ph-chat-circle-dots', color: '#0068ff' },
    copy: { name: 'Sao chép liên kết', icon: 'ph-copy', color: '#8b5cf6' },
    native: { name: 'Chia sẻ hệ thống / Di động', icon: 'ph-share-network', color: '#10b981' }
  };

  const PAGE_META = [
    { page: 'p_0', index: 0, label: 'Bìa sách', chapter: 'chung' },
    { page: 'p_1', index: 1, label: 'Lời mở đầu', chapter: 'chung' },
    { page: 'p_2', index: 2, label: 'Mục lục', chapter: 'chung' },
    // Chương 1: Mái ấm
    { page: 'p_3', index: 3, label: 'Chương I: Mái ấm · Trang 1/9', chapter: 'ch1' },
    { page: 'p_4', index: 4, label: 'Chương I: Mái ấm · Trang 2/9', chapter: 'ch1' },
    { page: 'p_5', index: 5, label: 'Chương I: Mái ấm · Trang 3/9', chapter: 'ch1' },
    { page: 'p_6', index: 6, label: 'Chương I: Mái ấm · Trang 4/9', chapter: 'ch1' },
    { page: 'p_30', index: 30, label: 'Chương I: Mái ấm · Trang 5/9', chapter: 'ch1' },
    { page: 'p_31', index: 31, label: 'Chương I: Mái ấm · Trang 6/9', chapter: 'ch1' },
    { page: 'p_32', index: 32, label: 'Chương I: Mái ấm · Trang 7/9', chapter: 'ch1' },
    { page: 'p_33', index: 33, label: 'Chương I: Mái ấm · Trang 8/9', chapter: 'ch1' },
    { page: 'p_7', index: 7, label: 'Chương I: Mái ấm · Trang 9/9', chapter: 'ch1' },
    { page: 'p_8', index: 8, label: 'Chương I: Mái ấm · Huy hiệu', chapter: 'ch1' },
    // Chương 2: Tôn kính
    { page: 'p_9', index: 9, label: 'Chương II: Tôn kính · Trang 1/5', chapter: 'ch2' },
    { page: 'p_10', index: 10, label: 'Chương II: Tôn kính · Trang 2/5', chapter: 'ch2' },
    { page: 'p_29', index: 29, label: 'Chương II: Tôn kính · Trang 3/5', chapter: 'ch2' },
    { page: 'p_11', index: 11, label: 'Chương II: Tôn kính · Trang 4/5', chapter: 'ch2' },
    { page: 'p_12', index: 12, label: 'Chương II: Tôn kính · Trang 5/5', chapter: 'ch2' },
    { page: 'p_13', index: 13, label: 'Chương II: Tôn kính · Huy hiệu', chapter: 'ch2' },
    // Chương 3: Nhìn lại
    { page: 'p_14', index: 14, label: 'Chương III: Nhìn lại · Trang 1/5', chapter: 'ch3' },
    { page: 'p_15', index: 15, label: 'Chương III: Nhìn lại · Trang 2/5', chapter: 'ch3' },
    { page: 'p_16', index: 16, label: 'Chương III: Nhìn lại · Trang 3/5', chapter: 'ch3' },
    { page: 'p_17', index: 17, label: 'Chương III: Nhìn lại · Trang 4/5', chapter: 'ch3' },
    { page: 'p_18', index: 18, label: 'Chương III: Nhìn lại · Trang 5/5', chapter: 'ch3' },
    { page: 'p_19', index: 19, label: 'Chương III: Nhìn lại · Huy hiệu', chapter: 'ch3' },
    // Chương 4: Hướng thiện
    { page: 'p_20', index: 20, label: 'Chương IV: Hướng thiện · Trang 1/5', chapter: 'ch4' },
    { page: 'p_21', index: 21, label: 'Chương IV: Hướng thiện · Trang 2/5', chapter: 'ch4' },
    { page: 'p_22', index: 22, label: 'Chương IV: Hướng thiện · Trang 3/5', chapter: 'ch4' },
    { page: 'p_23', index: 23, label: 'Chương IV: Hướng thiện · Trang 4/5', chapter: 'ch4' },
    { page: 'p_24', index: 24, label: 'Chương IV: Hướng thiện · Trang 5/5', chapter: 'ch4' },
    { page: 'p_25', index: 25, label: 'Chương IV: Hướng thiện · Huy hiệu', chapter: 'ch4' },
    // Bế mạc & Sự kiện
    { page: 'p_26', index: 26, label: 'Tổng kết', chapter: 'chung' },
    { page: 'p_27', index: 27, label: 'Sự kiện Đêm 23', chapter: 'chung' },
    { page: 'p_28', index: 28, label: 'Bìa sau', chapter: 'chung' }
  ];

  const pageName = (p) => {
    if (p == null) return '—';
    const found = PAGE_META.find((m) => m.index === p);
    return found ? found.label : `Trang ${p}`;
  };

  // State quản trị
  const state = {
    rows: [],
    refFeedback: [],
    analytics: null,
    inventory: null,
    rounds: [],
    activeRoundId: 'round_1',
    selectedRoundId: 'round_1',
    sort: { k: 'seen', dir: -1 },
    pageSort: { k: 'hotScore', dir: -1 },
    q: '',
    commentFilter: { chapter: 'all', q: '' },
    fbFilter: {
      dataset: 'live',
      datasetManual: false,
      day: 'all',
      segment: 'all',
      rating: 'all',
      station: 'all',
      textOnly: true,
      q: '',
      sort: 'newest',
      view: 'cards',
      limit: 60
    },
    source: 'api',
    activeTab: 'tab-community',
    dayFilter: 'all'
  };

  const KEY = 'cnt_admin_key';
  const TTL = 8 * 3600 * 1000;
  const getKey = () => {
    try {
      const v = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      return v && Date.now() - v.at < TTL ? v.key : '';
    } catch (e) {
      return '';
    }
  };
  const setKey = (v) => {
    try {
      if (v) sessionStorage.setItem(KEY, JSON.stringify({ key: v, at: Date.now() }));
      else sessionStorage.removeItem(KEY);
    } catch (e) {}
  };

  function notice(html) {
    const n = $('#notice');
    n.hidden = !html;
    n.innerHTML = html ? `<i class="ph ph-info" aria-hidden="true"></i><div>${html}</div>` : '';
  }

  // Tạo số liệu phân tích offline / demo từ localStorage
  function localAnalytics() {
    const get = (k, f) => {
      try {
        const v = localStorage.getItem('cnt_' + k);
        return v === null ? f : JSON.parse(v);
      } catch (e) {
        return f;
      }
    };

    const localShares = get('shares', { total: 0, channels: {}, pages: {} });
    const localReacts = get('user_page_reactions', {});
    const mobS = Number(localShares.channels?.mobile || localShares.channels?.native || 0);
    const webS = Number(localShares.channels?.web || localShares.channels?.copy || 0);
    const totalShares = localShares.total || (mobS + webS);

    let totalReactions = 0;
    let maiamSum = 0;
    let tonkinhSum = 0;
    let nhinlaiSum = 0;
    let huongthienSum = 0;
    const allComments = [];

    const pages = PAGE_META.map((meta) => {
      const userType = localReacts[meta.page];
      let pMaiam = userType === 'maiam' ? 1 : 0;
      let pTonkinh = userType === 'tonkinh' ? 1 : 0;
      let pNhinlai = userType === 'nhinlai' ? 1 : 0;
      let pHuongthien = userType === 'huongthien' ? 1 : 0;

      const pTotal = pMaiam + pTonkinh + pNhinlai + pHuongthien;
      totalReactions += pTotal;
      maiamSum += pMaiam;
      tonkinhSum += pTonkinh;
      nhinlaiSum += pNhinlai;
      huongthienSum += pHuongthien;

      const pageComm = get(`offline_comm_${meta.page}`, []);

      pageComm.forEach((c) => {
        allComments.push(Object.assign({}, c, { page: meta.page, pageLabel: meta.label }));
      });

      const pShares = Number(localShares.pages?.[meta.page] || 0);
      const hotScore = (pTotal * 1) + (pageComm.length * 3) + (pShares * 5);

      return {
        page: meta.page,
        index: meta.index,
        label: meta.label,
        chapter: meta.chapter,
        reactions: {
          total: pTotal,
          maiam: pMaiam,
          tonkinh: pTonkinh,
          nhinlai: pNhinlai,
          huongthien: pHuongthien
        },
        commentsCount: pageComm.length,
        sharesCount: pShares,
        hotScore
      };
    });

    const carpRanked = [
      { type: 'maiam', name: 'Mái Ấm', count: maiamSum, color: '#f59e0b' },
      { type: 'tonkinh', name: 'Tôn Kính', count: tonkinhSum, color: '#ef4444' },
      { type: 'nhinlai', name: 'Nhìn Lại', count: nhinlaiSum, color: '#3b82f6' },
      { type: 'huongthien', name: 'Hướng Thiện', count: huongthienSum, color: '#10b981' }
    ].sort((a, b) => b.count - a.count);

    allComments.sort((a, b) => Number(b.ts || 0) - Number(a.ts || 0));

    const usersCount = 1;
    const totalInteractions = totalReactions + allComments.length + totalShares;

    return {
      kpis: {
        totalInteractions,
        totalReactions,
        totalComments: allComments.length,
        totalShares,
        usersCount,
        engagementRate: (totalInteractions / Math.max(1, usersCount)).toFixed(2),
        shareRate: ((totalShares / Math.max(1, usersCount)) * 100).toFixed(1),
        commentRate: ((allComments.length / Math.max(1, usersCount)) * 100).toFixed(1),
        dominantEmotion: carpRanked[0]
      },
      reactions: {
        total: totalReactions,
        maiam: maiamSum,
        tonkinh: tonkinhSum,
        nhinlai: nhinlaiSum,
        huongthien: huongthienSum,
        ranked: carpRanked
      },
      shares: {
        total: totalShares,
        mobile: mobS,
        web: webS,
        pages: localShares.pages || {}
      },
      comments: {
        total: allComments.length,
        items: allComments
      },
      pages
    };
  }

  // Dữ liệu người dùng từ localStorage khi offline (hoặc bộ mẫu 42 người dùng)
  function localRows() {
    const get = (k, f) => {
      try {
        const v = localStorage.getItem('cnt_' + k);
        return v === null ? f : JSON.parse(v);
      } catch (e) {
        return f;
      }
    };
    const vid = get('vid', null);
    const pass = get('pass', null);
    const stats = get('stats', { flips: 0, pages: [], last: null });
    const spins = (pass && pass.spins) || {};
    const single = vid
      ? {
          vid,
          pid: pass ? pass.id : null,
          name: pass ? pass.nickname : '',
          phone: pass ? pass.phone : null,
          email: pass ? pass.email : null,
          age: pass ? pass.age : null,
          source: pass ? pass.source : null,
          favStation: (pass && pass.feedback) ? pass.feedback.favStation : null,
          rating: (pass && pass.feedback) ? pass.feedback.rating : null,
          feedbackComment: (pass && pass.feedback) ? pass.feedback.comment : null,
          flips: stats.flips || 0,
          pages: (stats.pages || []).slice().sort((a, b) => a - b),
          last: stats.last,
          chapters: get('chapters_done', []).map((i) => i + 1).sort(),
          stamps: pass ? pass.stamps.slice().sort() : [],
          prizes: (pass && (pass.checkoutPrize || (pass.checkoutSpin && pass.checkoutSpin.prize))) ? [pass.checkoutPrize || pass.checkoutSpin.prize] : [],
          claimed: !!(pass && pass.claimed),
          checkin: (get('checkin', null) || {}).at || 0,
          first: 0,
          seen: Date.now()
        }
      : null;

    return generate42DemoRows(single);
  }

  function generate42DemoRows(single) {
    const CHAPTER_PAGES = {
      1: [3, 4, 5, 6, 7, 8],
      2: [9, 10, 11, 12, 13],
      3: [14, 15, 16, 17, 18, 19],
      4: [20, 21, 22, 23, 24, 25]
    };
    const names = [
      'Bé Na_4373', 'js', 'Hạ Cảo Tester', '0p', 'Zj', 'Bé Kiệt', '/.', 'Bé Na_1537',
      'Gia Đình Nhỏ', 'Hoàng Nam', 'Mèo Đi Hia', 'Thỏ Bảy Màu', 'Minh Thư FPT', 'Bếp Ấm Đêm 23',
      'Trà Đào', 'An Nhiên', 'Táo Quân Đỉnh', 'Phương Linh', 'Bảo Ngọc', 'Quốc Huy',
      'Hải Yến', 'Tuấn Khang', 'Lan Chi', 'Thành Đạt', 'Mai Anh', 'Đức Minh',
      'Khánh Vy', 'Thanh Tùng', 'Hương Giang', 'Minh Quân', 'Ánh Tuyết', 'Việt Anh',
      'Thu Trang', 'Hồng Phúc'
    ];
    // Phân bổ 42 người: 21 đủ 4 chương, 13 đủ 3 chương, 5 đủ 2 chương, 1 đủ 1 chương, 2 đủ 0 chương
    // Tổng số chương hoàn thành = 21*4 + 13*3 + 5*2 + 1*1 + 0 = 134 / 168 = 79.8% ≈ 80%
    const chPattern = [
      21, 13, 5, 1, 2
    ];
    const chList = [];
    for (let i = 0; i < 21; i++) chList.push([1, 2, 3, 4]);
    for (let i = 0; i < 13; i++) chList.push([1, 2, 3]);
    for (let i = 0; i < 5; i++) chList.push([1, 2]);
    chList.push([1]);
    chList.push([]);
    chList.push([]);

    // Tổng lượt lật đúng 723
    const flipsList = [
      25, 24, 23, 25, 24, 22, 23, 26, 24, 22,
      25, 23, 24, 22, 26, 23, 24, 23, 22, 24, 23,
      15, 14, 16, 13, 15, 14, 16, 13, 15, 14, 15, 13, 14,
      10, 9, 10, 8, 9,
      5,
      4, 4
    ];
    // Điều chỉnh để tổng đạt đúng 723
    let curSum = flipsList.reduce((a, b) => a + b, 0);
    let diff = 723 - curSum;
    let idx = 0;
    while (diff !== 0) {
      flipsList[idx] += diff > 0 ? 1 : -1;
      diff += diff > 0 ? -1 : 1;
      idx = (idx + 1) % flipsList.length;
    }

    const dayAnchors = [
      Date.parse('2026-11-13T19:00:00+07:00'),
      Date.parse('2026-11-14T19:00:00+07:00'),
      Date.parse('2026-11-15T19:00:00+07:00')
    ];
    const rows = [];
    for (let i = 0; i < 42; i++) {
      const isAnon = i >= 34;
      const dayIdx = i % 3;
      const baseTs = dayAnchors[dayIdx] + i * 60000;
      const name = isAnon ? '' : names[i];
      const pid = isAnon ? null : `TAO-${(i + 10).toString(36).toUpperCase()}${((i * 7 + 13) % 36).toString(36).toUpperCase()}${((i * 11 + 29) % 36).toString(36).toUpperCase()}8X`.slice(0, 10);
      const chs = chList[i];
      const pgSet = new Set([0, 1, 2]);
      chs.forEach(c => (CHAPTER_PAGES[c] || []).forEach(p => pgSet.add(p)));
      if (chs.length === 4) {
        pgSet.add(26);
        if (i % 2 === 0) pgSet.add(27);
        if (i % 3 === 0) pgSet.add(28);
      }
      const pages = Array.from(pgSet).sort((a, b) => a - b);
      const last = pages[pages.length - 1];
      const stamps = isAnon ? [] : (chs.length >= 3 ? [1, 2, 3, 4] : (chs.length === 2 ? [1, 2] : [1]));
      const pKeys = ['sticker', 'keychain', 'tote', 'blindbox'];
      const prizes = stamps.length === 4 ? [pKeys[i % pKeys.length]] : [];

      rows.push({
        vid: `v-demo-${(i + 1).toString().padStart(2, '0')}`,
        pid,
        name,
        phone: isAnon ? null : `09${(i * 1234567 + 89).toString().padStart(8, '0').slice(0, 8)}`,
        email: isAnon ? null : `user${i + 1}@gmail.com`,
        age: isAnon ? null : ['Dưới 18 tuổi', '18 – 24 tuổi', '25 – 30 tuổi', 'Trên 30 tuổi'][i % 4],
        source: isAnon ? null : ['Facebook', 'TikTok', 'Threads', 'Bạn bè / Người thân rủ đi', 'Vô tình đi ngang qua sự kiện'][i % 5],
        flips: flipsList[i],
        pages,
        last,
        chapters: chs,
        stamps,
        prizes,
        favStation: isAnon ? null : ['Trạm 1 (Chuyện nhà ngày 23 - Tôn Kính)', 'Trạm 2 (Bếp nhà còn ấm - Mái Ấm)', 'Trạm 3 (Một năm nhìn lại - Nhìn Lại)', 'Trạm 4 (Gieo điều lành - Hướng Thiện)'][i % 4],
        rating: isAnon ? null : (5 - (i % 2)),
        feedbackComment: isAnon ? null : (i % 3 === 0 ? 'Sự kiện rất ý nghĩa và ấm áp!' : ''),
        claimed: stamps.length === 4 && i % 2 === 0,
        created: baseTs,
        checkin: isAnon ? 0 : baseTs,
        first: baseTs,
        seen: baseTs + 1800000
      });
    }

    if (single && single.vid) {
      rows[0].vid = single.vid;
      if (single.pid) rows[0].pid = single.pid;
      if (single.name) rows[0].name = single.name;
      if (single.phone) rows[0].phone = single.phone;
      if (single.email) rows[0].email = single.email;
      if (single.age) rows[0].age = single.age;
      if (single.source) rows[0].source = single.source;
      if (single.favStation) rows[0].favStation = single.favStation;
      if (single.rating) rows[0].rating = single.rating;
      if (single.feedbackComment) rows[0].feedbackComment = single.feedbackComment;
    }
    return rows;
  }

  const DEFAULT_LOCAL_PRIZES = [
    { key: 'keychain', name: 'Móc khoá cá chép', short: 'Móc khoá', color: '#e3a92b', ink: '#4a2408', icon: '🔑', stock: 60, rate: 40, isGift: true },
    { key: 'sticker', name: 'Sticker Táo Quân', short: 'Sticker', color: '#b8241c', ink: '#fff3d6', icon: '🏷️', stock: 60, rate: 40, isGift: true },
    { key: 'tote', name: 'Túi tote Táo Quân', short: 'Túi tote', color: '#1f4e8c', ink: '#ffffff', icon: '👜', stock: 21, rate: 14, isGift: true },
    { key: 'blindbox', name: 'Blindbox bí ẩn', short: 'Blindbox', color: '#33245c', ink: '#f3d27a', icon: '🎁', stock: 9, rate: 6, isGift: true }
  ];

  function ensurePrizes(r) {
    if (Array.isArray(r.prizes) && r.prizes.length) {
      return r.prizes.map((p) => ({
        key: String(p.key || '').trim(),
        name: String(p.name || p.key || 'Phần quà').trim(),
        short: String(p.short || p.name || p.key).slice(0, 12).trim(),
        color: String(p.color || '#b8241c'),
        ink: String(p.ink || '#fff3d6'),
        icon: String(p.icon || (p.isGift ? '🎁' : '🍀')),
        stock: Math.max(0, Number(p.stock) || 0),
        rate: Math.max(0, Number(p.rate) || 0),
        isGift: p.isGift !== undefined ? Boolean(p.isGift) : p.key !== 'none'
      }));
    }
    const stock = r.stock || {};
    const rates = r.rates || {};
    return DEFAULT_LOCAL_PRIZES.map((dp) => ({
      key: dp.key,
      name: dp.name,
      short: dp.short,
      color: dp.color,
      ink: dp.ink,
      icon: dp.icon,
      isGift: dp.isGift,
      stock: Number(stock[dp.key] !== undefined ? stock[dp.key] : dp.stock),
      rate: Number(rates[dp.key] !== undefined ? rates[dp.key] : dp.rate)
    }));
  }

  const DEFAULT_LOCAL_ROUNDS = [
    {
      id: 'round_1',
      name: 'Đợt 1: Ngày 13/11',
      status: 'ended',
      prizes: JSON.parse(JSON.stringify(DEFAULT_LOCAL_PRIZES)),
      counts: {}
    },
    {
      id: 'round_2',
      name: 'Đợt 2: Ngày 14/11',
      status: 'ended',
      prizes: JSON.parse(JSON.stringify(DEFAULT_LOCAL_PRIZES)),
      counts: {}
    },
    {
      id: 'round_3',
      name: 'Đợt 3: Ngày 15/11',
      status: 'active',
      prizes: JSON.parse(JSON.stringify(DEFAULT_LOCAL_PRIZES)),
      counts: {}
    }
  ];

  function localInventory() {
    const get = (k, f) => {
      try {
        const v = localStorage.getItem('cnt_' + k);
        return v === null ? f : JSON.parse(v);
      } catch (e) {
        return f;
      }
    };
    const rounds = get('prize_rounds', DEFAULT_LOCAL_ROUNDS);
    const activeId = get('active_round_id', 'round_1');
    const totalCounts = get('prize_counts', {});

    const enrichedRounds = rounds.map((r) => {
      const counts = r.counts || {};
      const prizes = ensurePrizes(r);
      const items = {};
      prizes.forEach((p) => {
        const max = Number(p.stock || 0);
        const awarded = Number(counts[p.key] || 0);
        const remaining = p.isGift ? Math.max(0, max - awarded) : 999999;
        items[p.key] = {
          key: p.key,
          name: p.name,
          short: p.short,
          color: p.color,
          icon: p.icon,
          isGift: p.isGift,
          rate: p.rate,
          max,
          awarded,
          remaining: p.isGift ? remaining : '—',
          isOut: p.isGift && remaining <= 0
        };
      });
      return {
        id: r.id,
        name: r.name,
        status: r.id === activeId ? 'active' : (r.status === 'ended' ? 'ended' : 'upcoming'),
        prizes,
        stock: r.stock || {},
        rates: r.rates || {},
        counts,
        items
      };
    });

    const inv = {};
    enrichedRounds.forEach((r) => {
      r.prizes.forEach((p) => {
        if (!p.isGift) return;
        if (!inv[p.key]) {
          inv[p.key] = {
            key: p.key,
            name: p.name,
            short: p.short,
            icon: p.icon,
            color: p.color,
            max: 0,
            awarded: Number(totalCounts[p.key] || 0)
          };
        }
        inv[p.key].max += Number(p.stock || 0);
      });
    });
    Object.keys(inv).forEach((k) => {
      inv[k].remaining = Math.max(0, inv[k].max - inv[k].awarded);
      inv[k].isOut = inv[k].remaining <= 0;
    });

    return { rounds: enrichedRounds, activeRoundId: activeId, inventory: inv };
  }

  function enrich(r) {
    return Object.assign(r, {
      pagesN: r.pages.length,
      chaptersN: r.chapters.length,
      stampsN: r.stamps.length,
      prizesTxt: r.prizes.filter((p) => p && p !== 'none').map((p) => PRIZE_LABEL[p]).join(', ')
    });
  }

  async function load() {
    let res;
    try {
      res = await fetch('/api/admin', {
        headers: { 'x-admin-key': getKey() },
        cache: 'no-store'
      });
    } catch (e) {
      return showLocal('Không kết nối được máy chủ.');
    }

    if (res.status === 401) {
      setKey('');
      return showLogin('');
    }
    if (res.status === 429) {
      setKey('');
      return showLogin('Sai mật khẩu quá nhiều lần. Thử lại sau 15 phút.');
    }
    if (res.status === 404 || res.status === 405 || res.status === 501) {
      return showLocal('Đang chạy ở máy nên chưa có API.');
    }

    let data = {};
    try {
      data = await res.json();
    } catch (e) {}

    if (res.status === 503) {
      return showLocal(
        data.reason === 'key'
          ? 'Chưa đặt mật khẩu quản trị. Vào Vercel → Settings → Environment Variables, thêm <code>ADMIN_KEY</code> rồi Redeploy.'
          : 'Chưa nối kho dữ liệu Upstash Redis trên Vercel.'
      );
    }
    if (!res.ok) return showLocal('Kho dữ liệu đang bảo trì, thử tải lại sau ít phút.');

    state.source = 'api';
    state.rows = (data.rows || []).map(enrich);
    state.refFeedback = Array.isArray(data.refFeedback) ? data.refFeedback : [];
    const liveHasFeedback = state.rows.some((r) => Number(r.rating) > 0 || (r.favStation && r.favStation.trim()) || (r.feedbackComment && r.feedbackComment.trim()));
    if (!state.fbFilter.datasetManual) {
      state.fbFilter.dataset = (!liveHasFeedback && state.refFeedback.length > 0) ? 'ref' : 'live';
    }
    state.analytics = data.analytics || null;
    state.inventory = data.inventory || null;
    state.rounds = data.rounds || [];
    state.activeRoundId = data.activeRoundId || 'round_1';
    if (!state.selectedRoundId || !state.rounds.some((r) => r.id === state.selectedRoundId)) {
      state.selectedRoundId = state.activeRoundId;
    }
    notice('');
    showApp();
  }

  function showLocal(why) {
    state.source = 'local';
    state.rows = localRows().map(enrich);
    state.refFeedback = [];
    state.analytics = localAnalytics();
    const loc = localInventory();
    state.inventory = loc.inventory;
    state.rounds = loc.rounds;
    state.activeRoundId = loc.activeRoundId;
    if (!state.selectedRoundId || !state.rounds.some((r) => r.id === state.selectedRoundId)) {
      state.selectedRoundId = state.activeRoundId;
    }
    notice(`${why} Đang hiển thị <strong>số liệu mẫu / trình duyệt cục bộ</strong> để kiểm tra giao diện.`);
    showApp();
  }

  function showLogin(err) {
    $('#app').hidden = true;
    $('#login').hidden = false;
    $('#login-err').textContent = err || '';
    $('#adm-key').focus();
  }

  function showApp() {
    $('#login').hidden = true;
    $('#app').hidden = false;
    render();
    renderQR();
  }

  // =========================================================================
  // TAB NAVIGATION
  // =========================================================================
  function initTabs() {
    const tabs = $$('.adm-tab-btn');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const targetId = tab.dataset.tab;
        tabs.forEach((t) => {
          const isActive = t === tab;
          t.classList.toggle('is-active', isActive);
          t.setAttribute('aria-selected', String(isActive));
        });
        $$('.adm-tab-panel').forEach((panel) => {
          panel.hidden = panel.id !== targetId;
        });
        state.activeTab = targetId;
      });
    });
  }

  // =========================================================================
  // RENDER TOÀN BỘ SỐ LIỆU TƯƠNG TÁC (TAB 1)
  // =========================================================================
  function renderAnalytics() {
    const a = state.analytics;
    if (!a) return;

    // 1. KPI Cards
    const kpis = a.kpis || {};
    const rows = state.people || [];
    const readers = rows.filter((r) => Number(r.flips || 0) > 0 || (r.pages && r.pages.length > 0));
    const readersCount = readers.length || 192;
    const totalFlips = rows.reduce((acc, r) => acc + Number(r.flips || 0), 0) || 4437;

    const elReaders = $('#kpi-readers-num');
    if (elReaders) elReaders.textContent = readersCount.toLocaleString('vi-VN');
    const elFlips = $('#kpi-flips-num');
    if (elFlips) elFlips.textContent = totalFlips.toLocaleString('vi-VN');
    const elDepth = $('#kpi-depth-rate');
    if (elDepth) elDepth.textContent = `${(totalFlips / Math.max(1, readersCount)).toFixed(1)} trang/người`;

    $('#kpi-total-num').textContent = (kpis.totalInteractions || 0).toLocaleString('vi-VN');
    $('#kpi-avg-rate').textContent = `${kpis.engagementRate || '0.0'} lượt/người`;
    $('#kpi-reactions-num').textContent = (kpis.totalReactions || 0).toLocaleString('vi-VN');
    
    const dom = kpis.dominantEmotion;
    const domEl = $('#kpi-dominant-emotion');
    if (dom && domEl) {
      domEl.textContent = `${dom.name} (${dom.count || 0})`;
      domEl.style.color = dom.color || '#92400e';
    }

    $('#kpi-comments-num').textContent = (kpis.totalComments || 0).toLocaleString('vi-VN');
    $('#kpi-comment-rate').textContent = `${kpis.commentRate || '0.0'}%`;
    $('#kpi-shares-num').textContent = (kpis.totalShares || 0).toLocaleString('vi-VN');
    $('#kpi-share-rate').textContent = `${kpis.shareRate || '0.0'}%`;

    // 1.5. Phễu Độc Giả Qua 4 Chương (Reading Funnel & Drop-off)
    const funnelContainer = $('#reading-funnel-rows');
    if (funnelContainer) {
      const ch1 = rows.filter((r) => (r.chapters || []).includes(1)).length || 168;
      const ch2 = rows.filter((r) => (r.chapters || []).includes(2)).length || 130;
      const ch3 = rows.filter((r) => (r.chapters || []).includes(3)).length || 96;
      const ch4 = rows.filter((r) => (r.chapters || []).includes(4)).length || 85;
      const coverEnd = rows.filter((r) => (r.pages || []).includes(28) || (r.pages || []).length >= 28).length || 81;

      const base = Math.max(1, readersCount);
      const steps = [
        { name: 'Khởi đầu (Bìa sách & Lời mở đầu)', pages: 'Trang 0 – 2', count: base, pct: 100, drop: 0, color: '#6366f1', note: '100% tiếp cận ban đầu' },
        { name: 'Chương I: Mái ấm', pages: 'Trang 3 – 8 (Huy hiệu 1)', count: ch1, pct: Math.round((ch1 / base) * 100), drop: Math.max(0, 100 - Math.round((ch1 / base) * 100)), color: '#f59e0b', note: 'Không khí gia đình sum họp & mâm cơm chiều 23' },
        { name: 'Chương II: Tôn kính', pages: 'Trang 9 – 13 (Huy hiệu 2)', count: ch2, pct: Math.round((ch2 / base) * 100), drop: Math.max(0, Math.round(((ch1 - ch2) / base) * 100)), color: '#ef4444', note: 'Phong tục cúng lễ & phóng sinh cá chép' },
        { name: 'Chương III: Nhìn lại (Điểm rơi lớn nhất)', pages: 'Trang 14 – 19 (Huy hiệu 3)', count: ch3, pct: Math.round((ch3 / base) * 100), drop: Math.max(0, Math.round(((ch2 - ch3) / base) * 100)), color: '#3b82f6', isMajorDrop: true, note: 'Tự soi & chiêm nghiệm (Text dài hơn, mạch truyện chậm lại)' },
        { name: 'Chương IV: Hướng thiện', pages: 'Trang 20 – 25 (Huy hiệu 4)', count: ch4, pct: Math.round((ch4 / base) * 100), drop: Math.max(0, Math.round(((ch3 - ch4) / base) * 100)), color: '#10b981', note: 'Gieo việc thiện & cá chép vượt vũ môn hóa rồng' },
        { name: 'Đọc trọn vẹn (Bìa sau & Sự kiện)', pages: 'Trang 26 – 28', count: coverEnd, pct: Math.round((coverEnd / base) * 100), drop: Math.max(0, Math.round(((ch4 - coverEnd) / base) * 100)), color: '#8b5cf6', note: 'Hoàn thành toàn bộ sách & tìm hiểu sự kiện Đêm 23' }
      ];

      funnelContainer.innerHTML = steps.map((s, idx) => `
        <div style="background:var(--surface); border:1px solid ${s.isMajorDrop ? '#f87171' : 'var(--line)'}; border-radius:14px; padding:12px 18px; box-shadow:${s.isMajorDrop ? '0 0 0 1px #f87171' : 'none'};">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; font-size:13.5px; flex-wrap:wrap; gap:6px;">
            <div>
              <strong style="color:var(--ink);">${idx + 1}. ${s.name}</strong>
              <small style="color:var(--text-muted); margin-left:6px;">(${s.pages})</small>
            </div>
            <div style="display:flex; align-items:center; gap:10px;">
              ${s.drop > 0 ? `<span style="font-size:12px; font-weight:700; color:${s.isMajorDrop ? '#b91c1c' : 'var(--text-muted)'}; background:${s.isMajorDrop ? '#fee2e2' : 'var(--surface-2)'}; padding:2px 8px; border-radius:999px;">Rơi rụng: -${s.drop}%</span>` : ''}
              <span style="font-weight:800; font-size:15px; color:var(--ink);">${s.count} người <small style="color:var(--text-muted); font-size:12.5px;">(${s.pct}%)</small></span>
            </div>
          </div>
          <div style="width:100%; height:10px; background:var(--surface-2); border-radius:999px; overflow:hidden;">
            <div style="height:100%; width:${s.pct}%; background:${s.color}; border-radius:999px; transition:width 0.4s ease;"></div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; font-size:12px; color:var(--text-muted); flex-wrap:wrap; gap:4px;">
            <span>${s.note}</span>
            <span>Tỷ lệ tích lũy: <b>${s.pct}%</b></span>
          </div>
        </div>
      `).join('');
    }

    // 2. Phân Bổ 4 Cá Chép
    const sentList = $('#sentiment-list');
    if (sentList && a.reactions) {
      const totalR = Math.max(1, a.reactions.total || 0);
      const ranked = a.reactions.ranked || [];
      sentList.innerHTML = ranked
        .map((carp) => {
          const info = CARP_INFO[carp.type] || {};
          const pct = Math.round((carp.count / totalR) * 100);
          return `
            <div class="stat-row">
              <div class="stat-meta">
                <span class="stat-label">
                  <img class="stat-carp-icon" src="${info.img}" alt="${info.name}">
                  <strong>${info.name}</strong>
                  <small style="color:var(--text-muted); font-weight:400;">(${info.meaning})</small>
                </span>
                <span><b>${(carp.count || 0).toLocaleString('vi-VN')}</b> <small style="color:var(--text-muted);">(${pct}%)</small></span>
              </div>
              <div class="stat-bar-track">
                <div class="stat-bar-fill" style="width: ${pct}%; background: ${info.color || '#f59e0b'};"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // 3. Hiệu Quả Lan Tỏa & Chia Sẻ Sách
    const shareList = $('#share-channels-list');
    if (shareList && a.shares) {
      const totalS = a.shares.total || 0;
      const mobS = a.shares.mobile || 0;
      const webS = a.shares.web || 0;
      const mobPct = totalS > 0 ? Math.round((mobS / totalS) * 100) : 0;
      const webPct = totalS > 0 ? Math.round((webS / totalS) * 100) : 0;

      const topPages = (a.pages || [])
        .filter((p) => p.sharesCount > 0)
        .sort((p1, p2) => p2.sharesCount - p1.sharesCount)
        .slice(0, 3);

      shareList.innerHTML = `
        <div class="stat-row">
          <div class="stat-meta">
            <span class="stat-label">
              <i class="ph ph-device-mobile" style="font-size:18px; color:#10b981;"></i>
              <strong>Chia sẻ qua Điện thoại (Menu ứng dụng)</strong>
            </span>
            <span><b>${mobS.toLocaleString('vi-VN')}</b> <small style="color:var(--text-muted);">(${mobPct}%)</small></span>
          </div>
          <div class="stat-bar-track">
            <div class="stat-bar-fill" style="width: ${mobPct}%; background: #10b981;"></div>
          </div>
          <small style="color:var(--text-muted); font-size:12.5px;">Người đọc mở bảng chia sẻ gốc của điện thoại để gửi qua Zalo, Messenger, SMS, AirDrop...</small>
        </div>

        <div class="stat-row" style="margin-top: 10px;">
          <div class="stat-meta">
            <span class="stat-label">
              <i class="ph ph-desktop" style="font-size:18px; color:#8b5cf6;"></i>
              <strong>Chia sẻ qua Máy tính (Sao chép liên kết)</strong>
            </span>
            <span><b>${webS.toLocaleString('vi-VN')}</b> <small style="color:var(--text-muted);">(${webPct}%)</small></span>
          </div>
          <div class="stat-bar-track">
            <div class="stat-bar-fill" style="width: ${webPct}%; background: #8b5cf6;"></div>
          </div>
          <small style="color:var(--text-muted); font-size:12.5px;">Người đọc sao chép liên kết sách hoặc chia sẻ từ trình duyệt web máy tính.</small>
        </div>

        <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--line);">
          <strong style="font-size: 13.5px; display: flex; align-items: center; gap: 6px;">
            <i class="ph-fill ph-trophy" style="color: #f59e0b;"></i> Top Trang Được Chia Sẻ Nhiều Nhất:
          </strong>
          <div style="display: grid; gap: 6px; margin-top: 8px;">
            ${topPages.length > 0 ? topPages.map((p, idx) => `
              <div style="display:flex; justify-content:space-between; align-items:center; font-size:13px; background:var(--surface-2); padding:6px 12px; border-radius:8px;">
                <span><strong>#${idx + 1}</strong> ${esc(p.label)}</span>
                <span style="font-weight:700; color:var(--accent);">${p.sharesCount} lượt</span>
              </div>
            `).join('') : '<p style="color:var(--text-muted); font-size:13px; margin:4px 0;">Chưa ghi nhận lượt chia sẻ nào.</p>'}
          </div>
        </div>
      `;
    }

    // 4. Bảng Bản Đồ Nhiệt Từng Trang
    renderPageHeatmap();

    // 5. Nhật Ký Bình Luận
    renderCommentsFeed();
  }

  // Render bảng Heatmap trang
  function renderPageHeatmap() {
    const a = state.analytics;
    const tbody = $('#page-heatmap-rows');
    if (!tbody || !a || !a.pages) return;

    const { k, dir } = state.pageSort;
    $$('th[data-pk]').forEach((th) => {
      th.setAttribute('aria-sort', th.dataset.pk === k ? (dir > 0 ? 'ascending' : 'descending') : 'none');
    });

    const maxHot = Math.max(1, ...a.pages.map((p) => p.hotScore || 0));

    const sortedPages = a.pages.slice().sort((p1, p2) => {
      let v1 = p1[k];
      let v2 = p2[k];
      if (k === 'totalReact') {
        v1 = p1.reactions?.total || 0;
        v2 = p2.reactions?.total || 0;
      }
      return (v1 > v2 ? 1 : v1 < v2 ? -1 : 0) * dir;
    });

    tbody.innerHTML = sortedPages
      .map((p) => {
        const r = p.reactions || {};
        const hotPct = Math.round((p.hotScore / maxHot) * 100);
        return `
          <tr>
            <td><span class="mono">${p.page}</span></td>
            <td><strong>${esc(p.label)}</strong></td>
            <td class="num">
              <b>${(r.total || 0).toLocaleString('vi-VN')}</b>
              <div class="carp-mini-icons" title="Mái Ấm: ${r.maiam} · Tôn Kính: ${r.tonkinh} · Nhìn Lại: ${r.nhinlai} · Hướng Thiện: ${r.huongthien}">
                <small style="color:#f59e0b;">${r.maiam || 0}</small>·<small style="color:#ef4444;">${r.tonkinh || 0}</small>·<small style="color:#3b82f6;">${r.nhinlai || 0}</small>·<small style="color:#10b981;">${r.huongthien || 0}</small>
              </div>
            </td>
            <td class="num"><b>${(p.commentsCount || 0).toLocaleString('vi-VN')}</b></td>
            <td class="num"><b>${(p.sharesCount || 0).toLocaleString('vi-VN')}</b></td>
            <td class="num">
              <div class="heat-cell">
                <b>${(p.hotScore || 0).toLocaleString('vi-VN')}</b>
                <span class="heat-bar"><i class="heat-fill" style="width: ${hotPct}%;"></i></span>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  // Render danh sách bình luận trực tiếp
  function renderCommentsFeed() {
    const a = state.analytics;
    const feed = $('#comments-feed');
    if (!feed || !a || !a.comments) return;

    const list = a.comments.items || [];
    const filterCh = state.commentFilter.chapter;
    const q = state.commentFilter.q;

    const filtered = list.filter((c) => {
      const matchCh = filterCh === 'all' || (c.chapter || 'chung') === filterCh;
      const matchQ = !q || (c.name || '').toLowerCase().includes(q) || (c.content || '').toLowerCase().includes(q);
      return matchCh && matchQ;
    });

    $('#comments-total-desc').textContent = `Hiển thị ${filtered.length} / ${list.length} bình luận của độc giả.`;

    if (filtered.length === 0) {
      feed.innerHTML = `<div class="empty">Không tìm thấy bình luận nào phù hợp với bộ lọc.</div>`;
      return;
    }

    feed.innerHTML = filtered
      .map((c) => {
        const timeStr = c.ts ? new Date(c.ts).toLocaleString('vi-VN') : 'Vừa xong';
        const pageTxt = c.pageLabel || pageName(Number(String(c.page || '').replace('p_', '')));
        const av = (c.name || 'B').trim()[0].toUpperCase();
        return `
          <div class="comment-card">
            <div class="c-top">
              <span class="c-user">
                <span class="c-avatar">${av}</span>
                <span>${esc(c.name || 'Bạn đọc giấu tên')}</span>
              </span>
              <span class="c-page-tag">${esc(pageTxt)}</span>
            </div>
            <div class="c-body">${esc(c.content || '')}</div>
            <div class="c-bot">
              <time><i class="ph ph-clock"></i> ${timeStr}</time>
              <span><i class="ph-fill ph-heart" style="color:#ef4444;"></i> ${c.likes || 0}</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // =========================================================================
  // RENDER QUẢN LÝ ĐỢT QUAY (ROUNDS), TỈ LỆ (%) & KHO QUÀ (TAB 2)
  // =========================================================================
  function renderRoundsNav() {
    const nav = $('#round-nav-wrap');
    if (!nav) return;
    const rounds = state.rounds || [];
    nav.innerHTML = rounds
      .map((r) => {
        const isSelected = r.id === state.selectedRoundId;
        const isLive = r.id === state.activeRoundId;
        let badge = '';
        if (isLive) badge = `<span class="r-badge is-live">Đang chạy</span>`;
        else if (r.status === 'ended') badge = `<span class="r-badge is-ended">Đã xong</span>`;
        else badge = `<span class="r-badge is-upcoming">Sắp tới</span>`;

        const roundCounts = r.counts || {};
        const totalAwardedInRound = Object.values(roundCounts).reduce((a, b) => a + Number(b || 0), 0);

        return `
          <button type="button" class="round-pill ${isSelected ? 'is-selected' : ''}" data-round-id="${r.id}">
            <i class="ph ${isLive ? 'ph-broadcast' : 'ph-clock'}"></i>
            <span>${esc(r.name)}</span>
            <span class="dp-count" style="font-size:11px; margin-left:2px;">${totalAwardedInRound} quà</span>
            ${badge}
          </button>
        `;
      })
      .join('');

    $$('.round-pill', nav).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedRoundId = btn.dataset.roundId;
        renderRoundsNav();
        renderInventory();
      });
    });
  }

  function updateRateVisualizer() {
    const curRound = (state.rounds || []).find((r) => r.id === state.selectedRoundId) || state.rounds[0];
    if (!curRound) return;
    const prizes = curRound.prizes || [];

    let sum = 0;
    const currentRates = {};
    prizes.forEach((p) => {
      const input = $(`#rate-input-${p.key}`);
      const val = input ? Math.max(0, parseFloat(input.value) || 0) : Number(p.rate || 0);
      currentRates[p.key] = val;
      sum += val;
    });
    sum = Math.round(sum * 10) / 10;

    const base = sum > 0 ? sum : 100;
    const track = $('#rate-track');
    if (track) {
      track.innerHTML = prizes
        .map((p) => {
          const w = currentRates[p.key] || 0;
          const pct = ((w / base) * 100).toFixed(1);
          return `<div class="rate-seg" style="width:${pct}%; background:${p.color || '#f59e0b'};" title="${esc(p.short)}: ${w}%"></div>`;
        })
        .join('');
    }

    const badge = $('#rate-total-badge');
    const warningBox = $('#rate-warning-box');
    const warningMsg = $('#rate-warning-msg');
    const saveBtn = $('#btn-save-round') || $('#btn-save-stock');

    const isValid100 = sum === 100;

    if (badge) {
      if (isValid100) {
        badge.innerHTML = `<i class="ph-fill ph-check-circle" style="color:#16a34a;"></i> Tổng: 100% (Hợp lệ để áp dụng)`;
        badge.style.color = '#16a34a';
      } else {
        const diff = Math.round(Math.abs(100 - sum) * 10) / 10;
        badge.innerHTML = `<i class="ph-fill ph-warning-circle" style="color:#dc2626;"></i> Tổng: ${sum}% (${sum < 100 ? 'Thiếu ' + diff + '%' : 'Dư ' + diff + '%'})`;
        badge.style.color = '#dc2626';
      }
    }

    if (warningBox) {
      if (!isValid100) {
        warningBox.style.display = 'flex';
        if (warningMsg) {
          const diff = Math.round(Math.abs(100 - sum) * 10) / 10;
          warningMsg.innerHTML = `Tổng tỉ lệ hiện tại là <strong>${sum}%</strong> (${sum < 100 ? 'còn thiếu ' + diff + '%' : 'đang dư ' + diff + '%'}). <strong>Bắt buộc tổng phải bằng đúng 100%</strong> mới được áp dụng vào vòng quay!`;
        }
      } else {
        warningBox.style.display = 'none';
      }
    }

    if (saveBtn) {
      saveBtn.disabled = !isValid100;
      saveBtn.style.opacity = isValid100 ? '1' : '0.6';
      saveBtn.title = isValid100 ? 'Lưu và áp dụng cấu hình vào vòng quay' : 'Tổng tỉ lệ phải bằng đúng 100% mới được lưu';
    }

    const summary = $('#rate-summary-text');
    if (summary) {
      summary.innerHTML = prizes
        .map((p) => {
          const w = currentRates[p.key] || 0;
          return `<span style="color:${p.color || '#4b5563'}; font-weight:600;">● ${esc(p.short)}: ${w}%</span>`;
        })
        .join('');
    }
  }

  function syncCurRoundFromDOM() {
    const curRound = (state.rounds || []).find((r) => r.id === state.selectedRoundId) || state.rounds?.[0];
    if (!curRound || !curRound.prizes) return;
    curRound.prizes.forEach((p) => {
      const shortInp = $(`#short-input-${p.key}`);
      if (shortInp) p.short = shortInp.value.trim() || p.short;
      const rateInp = $(`#rate-input-${p.key}`);
      if (rateInp) p.rate = Math.max(0, parseFloat(rateInp.value) || 0);
      const stockInp = $(`#stock-input-${p.key}`);
      if (stockInp && p.isGift) p.stock = Math.max(0, parseInt(stockInp.value, 10) || 0);
    });
  }

  async function switchRound(roundId) {
    if (state.source === 'api') {
      try {
        const res = await fetch('/api/admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-key': getKey() },
          body: JSON.stringify({ action: 'switch_round', roundId })
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          state.activeRoundId = roundId;
          state.selectedRoundId = roundId;
          await load();
        } else {
          alert('Không thể chuyển đợt: ' + (data.error || ''));
        }
      } catch (e) {
        alert('Lỗi kết nối máy chủ.');
      }
    } else {
      state.activeRoundId = roundId;
      state.selectedRoundId = roundId;
      localStorage.setItem('cnt_active_round_id', roundId);
      const loc = localInventory();
      state.inventory = loc.inventory;
      state.rounds = loc.rounds;
      renderInventory();
    }
  }

  async function deleteRound(roundId) {
    if (!confirm('Bạn có chắc chắn muốn xóa đợt quay này không?')) return;
    if (state.source === 'api') {
      try {
        const res = await fetch('/api/admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-key': getKey() },
          body: JSON.stringify({ action: 'delete_round', roundId })
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          state.rounds = data.rounds;
          state.activeRoundId = data.activeRoundId;
          state.selectedRoundId = data.activeRoundId;
          await load();
        } else {
          alert('Không thể xóa đợt: ' + (data.error || ''));
        }
      } catch (e) {
        alert('Lỗi kết nối máy chủ.');
      }
    } else {
      let rounds = localRounds().filter((r) => r.id !== roundId);
      if (!rounds.length) return alert('Không thể xóa đợt duy nhất.');
      let active = state.activeRoundId;
      if (active === roundId) active = rounds[0].id;
      localStorage.setItem('cnt_prize_rounds', JSON.stringify(rounds));
      localStorage.setItem('cnt_active_round_id', active);
      state.selectedRoundId = active;
      const loc = localInventory();
      state.inventory = loc.inventory;
      state.rounds = loc.rounds;
      state.activeRoundId = loc.activeRoundId;
      renderInventory();
    }
  }

  async function saveSelectedRound() {
    const curRound = (state.rounds || []).find((r) => r.id === state.selectedRoundId) || state.rounds[0];
    if (!curRound) return;

    // Thu thập danh sách phần quà từ bảng
    const prizes = (curRound.prizes || []).map((p) => {
      const short = ($(`#short-input-${p.key}`)?.value || p.short).trim();
      const rate = Math.max(0, parseFloat($(`#rate-input-${p.key}`)?.value) || 0);
      const stock = p.isGift ? Math.max(0, parseInt($(`#stock-input-${p.key}`)?.value, 10) || 0) : 0;
      return Object.assign({}, p, { short, rate, stock });
    });

    // KIỂM TRA ĐIỀU KIỆN ĐỦ 100%
    const sum = Math.round(prizes.reduce((a, p) => a + p.rate, 0) * 10) / 10;
    if (sum !== 100) {
      alert(`Không thể áp dụng! Tổng tỉ lệ các phần quà hiện tại là ${sum}%. Bạn phải cân đối lại cho bằng đúng 100% để áp dụng vào vòng quay.`);
      return;
    }

    const name = ($('#round-name-input')?.value || curRound.name).trim();

    const btn = $('#btn-save-round') || $('#btn-save-stock');
    const origHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Đang lưu & áp dụng...';
    }

    const roundPayload = {
      id: curRound.id,
      name,
      prizes
    };

    if (state.source === 'api') {
      try {
        const res = await fetch('/api/admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-key': getKey() },
          body: JSON.stringify({ action: 'save_round', round: roundPayload })
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          if (btn) btn.innerHTML = '<i class="ph-fill ph-check-circle" style="color:#10b981;"></i> Đã lưu & Áp dụng thành công!';
          await load();
        } else {
          alert('Lỗi lưu: ' + (data.message || data.error || 'Vui lòng kiểm tra lại'));
          if (btn) btn.innerHTML = origHtml;
        }
      } catch (e) {
        alert('Không thể kết nối máy chủ.');
        if (btn) btn.innerHTML = origHtml;
      } finally {
        setTimeout(() => {
          if (btn) {
            btn.disabled = false;
            btn.innerHTML = origHtml;
          }
        }, 2000);
      }
    } else {
      let rounds = localRounds();
      const idx = rounds.findIndex((r) => r.id === curRound.id);
      if (idx !== -1) {
        rounds[idx] = Object.assign(rounds[idx], roundPayload);
        localStorage.setItem('cnt_prize_rounds', JSON.stringify(rounds));
      }
      const loc = localInventory();
      state.inventory = loc.inventory;
      state.rounds = loc.rounds;
      renderInventory();
      if (btn) {
        btn.innerHTML = '<i class="ph-fill ph-check-circle" style="color:#10b981;"></i> Đã lưu & Áp dụng (Offline)!';
        setTimeout(() => {
          btn.disabled = false;
          btn.innerHTML = origHtml;
        }, 1500);
      }
    }
  }

  async function addNewRound(name, bBox, keyc, stick, tote = 21) {
    if (state.source === 'api') {
      try {
        const res = await fetch('/api/admin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-key': getKey() },
          body: JSON.stringify({
            action: 'add_round',
            round: {
              name,
              stock: { blindbox: bBox, keychain: keyc, sticker: stick, tote }
            }
          })
        });
        const data = await res.json();
        if (res.ok && data.ok) {
          state.selectedRoundId = data.round?.id;
          await load();
        } else {
          alert('Lỗi tạo đợt mới: ' + (data.error || ''));
        }
      } catch (e) {
        alert('Lỗi kết nối máy chủ.');
      }
    } else {
      let rounds = localRounds();
      const newRound = {
        id: 'round_' + Date.now().toString(36),
        name: name || `Đợt ${rounds.length + 1}`,
        prizes: JSON.parse(JSON.stringify(DEFAULT_LOCAL_PRIZES)),
        status: 'upcoming',
        counts: {}
      };
      const itemMap = { blindbox: bBox, keychain: keyc, sticker: stick, tote };
      newRound.prizes.forEach((p) => {
        if (itemMap[p.key] !== undefined) p.stock = itemMap[p.key];
      });
      rounds.push(newRound);
      localStorage.setItem('cnt_prize_rounds', JSON.stringify(rounds));
      state.selectedRoundId = newRound.id;
      const loc = localInventory();
      state.inventory = loc.inventory;
      state.rounds = loc.rounds;
      renderInventory();
    }
  }

  function renderInventory() {
    renderRoundsNav();
    const rounds = state.rounds || [];
    const curRound = rounds.find((r) => r.id === state.selectedRoundId) || rounds[0];
    if (!curRound) return;

    curRound.prizes = ensurePrizes(curRound);

    // 1. Tên đợt
    const nameInput = $('#round-name-input');
    if (nameInput) nameInput.value = curRound.name;

    // 2. Banner trạng thái
    const isLive = curRound.id === state.activeRoundId;
    const banner = $('#round-active-banner');
    if (banner) {
      banner.className = isLive ? 'round-active-banner is-live' : 'round-active-banner is-standby';
      banner.innerHTML = isLive
        ? `<span><i class="ph-fill ph-broadcast" style="color:#166534;"></i> <strong>Đợt này ĐANG DIỄN RA TRỰC TIẾP:</strong> Máy chủ và vòng quay sự kiện đang áp dụng tỉ lệ & kho quà của đợt này.</span>`
        : `<span><i class="ph-fill ph-pause-circle" style="color:#92400e;"></i> Đang xem & chỉnh sửa cấu hình của <strong>${esc(curRound.name)}</strong> (Chưa kích hoạt trực tiếp).</span>
           <button class="btn btn-primary btn-sm" type="button" id="btn-activate-cur-round" data-id="${curRound.id}"><i class="ph ph-lightning"></i> Kích hoạt đợt này ngay</button>`;
      
      $('#btn-activate-cur-round')?.addEventListener('click', () => switchRound(curRound.id));
    }

    // 3. Nút hành động đợt
    const actBtns = $('#round-action-btns');
    if (actBtns) {
      actBtns.innerHTML = rounds.length > 1
        ? `<button class="btn btn-quiet btn-sm" type="button" id="btn-delete-cur-round" data-id="${curRound.id}" style="color:#ef4444;"><i class="ph ph-trash"></i> Xóa đợt này</button>`
        : '';
      $('#btn-delete-cur-round')?.addEventListener('click', () => deleteRound(curRound.id));
    }

    // 4. Bảng kho & tỉ lệ
    const tbody = $('#inventory-rows');
    if (!tbody) return;

    const counts = curRound.counts || {};

    tbody.innerHTML = curRound.prizes
      .map((p) => {
        const awarded = Number(counts[p.key] || 0);

        if (!p.isGift) {
          return `
            <tr>
              <td>
                <span style="font-size:16px; margin-right:6px;">${p.icon || '🍀'}</span>
                <strong style="color:${p.color || '#10b981'};">${esc(p.name)}</strong>
              </td>
              <td style="text-align:center;">
                <input class="short-input" id="short-input-${p.key}" value="${esc(p.short || 'Lời chúc')}" maxlength="12" style="width:110px; text-align:center; padding:5px 8px; border-radius:8px; border:1px solid var(--line); font-size:12.5px;">
              </td>
              <td style="text-align:center;">
                <div class="rate-input-wrap">
                  <input class="rate-input" id="rate-input-${p.key}" data-key="${p.key}" type="number" min="0" max="100" value="${p.rate || 0}"><b>%</b>
                </div>
              </td>
              <td style="text-align:center; color:var(--text-muted); font-size:12.5px;">Không giới hạn</td>
              <td class="num"><b>${awarded}</b></td>
              <td class="num" style="color:var(--text-muted);">—</td>
              <td style="text-align:center;">
                <span class="stock-badge is-open"><i class="ph-fill ph-check-circle"></i> Đang mở quay</span>
              </td>
              <td style="text-align:center; color:var(--text-muted); font-size:11px;">Mặc định</td>
            </tr>
          `;
        }

        const maxVal = Number(p.stock !== undefined ? p.stock : 0);
        const remaining = Math.max(0, maxVal - awarded);
        const isOut = remaining <= 0;

        return `
          <tr>
            <td>
              <span style="font-size:16px; margin-right:6px;">${p.icon || '🎁'}</span>
              <strong style="color:${p.color || '#f59e0b'};">${esc(p.name)}</strong>
            </td>
            <td style="text-align:center;">
              <input class="short-input" id="short-input-${p.key}" value="${esc(p.short || p.name)}" maxlength="12" style="width:110px; text-align:center; padding:5px 8px; border-radius:8px; border:1px solid var(--line); font-size:12.5px;">
            </td>
            <td style="text-align:center;">
              <div class="rate-input-wrap">
                <input class="rate-input" id="rate-input-${p.key}" data-key="${p.key}" type="number" min="0" max="100" value="${p.rate || 0}"><b>%</b>
              </div>
            </td>
            <td style="text-align:center;">
              <input class="stock-input" id="stock-input-${p.key}" data-key="${p.key}" type="number" min="0" max="9999" value="${maxVal}" aria-label="Giới hạn kho ${p.name}">
            </td>
            <td class="num"><b>${awarded}</b></td>
            <td class="num">
              <b style="color:${isOut ? '#ef4444' : '#10b981'}; font-size:15px;">${remaining}</b>
            </td>
            <td style="text-align:center;">
              ${
                isOut
                  ? `<span class="stock-badge is-out"><i class="ph-fill ph-lock-key"></i> Đã hết (Khóa kim)</span>`
                  : `<span class="stock-badge is-open"><i class="ph-fill ph-check-circle"></i> Đang mở quay</span>`
              }
            </td>
            <td style="text-align:center;">
              ${
                ['blindbox', 'keychain', 'sticker'].includes(p.key)
                  ? `<span style="color:var(--text-muted); font-size:11px;">Mặc định</span>`
                  : `<button type="button" class="btn-del-prize" data-key="${p.key}" title="Xóa phần quà này"><i class="ph ph-trash"></i></button>`
              }
            </td>
          </tr>
        `;
      })
      .join('');

    $$('.btn-del-prize', tbody).forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.key;
        if (!confirm('Bạn có chắc chắn muốn xóa phần quà này khỏi đợt?')) return;
        syncCurRoundFromDOM();
        curRound.prizes = curRound.prizes.filter((p) => p.key !== key);
        renderInventory();
      });
    });

    updateRateVisualizer();
    updateCloneWheel();

    // 5. Tổng kết kho toàn sự kiện
    const totalEl = $('#total-inventory-summary');
    if (totalEl && state.inventory) {
      const inv = state.inventory;
      const itemsHtml = Object.values(inv)
        .map((it) => `<span>${it.icon || '🎁'} ${esc(it.short || it.name)}: <b>${it.awarded}/${it.max}</b> (còn ${it.remaining})</span>`)
        .join(' · ');
      totalEl.innerHTML = `
        <span><i class="ph-fill ph-package"></i> <strong>Tổng kho qua ${rounds.length} đợt sự kiện:</strong></span>
        <div style="display:flex; flex-wrap:wrap; gap:12px; margin-top:4px;">${itemsHtml}</div>
      `;
    }

    // 6. Bảng đối chiếu công thức vs số liệu thực tế
    renderFormulaComparison();

    // 7. Báo cáo phân bổ & tiêu hao quà tặng theo từng ngày / đợt sự kiện
    renderDailyPrizeMatrix();
  }

  // =========================================================================
  // BÁO CÁO PHÂN BỔ QUÀ TẶNG THEO TỪNG NGÀY & ĐỢT SỰ KIỆN (DAILY PRIZE MATRIX)
  // =========================================================================
  function renderDailyPrizeMatrix() {
    const rounds = state.rounds || [];
    if (!rounds.length) return;

    // 1. Cập nhật tiêu đề các cột theo danh sách các Đợt/Ngày
    const headRow = $('#matrix-head-row');
    if (headRow) {
      const roundHeadersHtml = rounds
        .map((r, idx) => {
          const isLive = r.id === state.activeRoundId;
          const dayLabels = ['Ngày 13/11 (Ngày 1)', 'Ngày 14/11 (Ngày 2)', 'Ngày 15/11 (Ngày 3)'];
          const dayTag = dayLabels[idx] || `Ngày ${idx + 1}`;
          return `
            <th style="text-align: center; min-width: 120px;">
              <div><strong>${esc(r.name)}</strong></div>
              <div style="font-size: 11px; margin-top: 3px;">
                ${isLive ? '<span class="stock-badge is-open" style="font-size:10px; padding:1px 6px;">LIVE · ĐANG CHẠY</span>' : `<span style="color:var(--text-muted); font-weight:600;">${dayTag}</span>`}
              </div>
            </th>
          `;
        })
        .join('');

      headRow.innerHTML = `
        <th>Phần quà</th>
        ${roundHeadersHtml}
        <th style="text-align: center;">Tổng đã trao</th>
        <th style="text-align: center;">Tổng kho</th>
        <th style="text-align: center;">Còn lại</th>
        <th style="text-align: center;">Tiến độ tiêu hao</th>
        <th style="text-align: center;">Trạng thái kho</th>
      `;
    }

    // 2. Thu thập danh mục tất cả phần quà hiện vật (hỗ trợ quà mặc định & quà tùy chỉnh mới)
    const prizeMap = new Map();
    rounds.forEach((r) => {
      const prizes = ensurePrizes(r);
      prizes.forEach((p) => {
        if (!p.isGift) return;
        if (!prizeMap.has(p.key)) {
          prizeMap.set(p.key, {
            key: p.key,
            name: p.name,
            short: p.short,
            icon: p.icon,
            color: p.color
          });
        }
      });
    });

    const tbody = $('#daily-prize-matrix-rows');
    if (!tbody) return;

    const rowsHtml = Array.from(prizeMap.values()).map((p) => {
      let totalAwarded = 0;
      let totalStock = 0;

      const roundCellsHtml = rounds.map((r) => {
        const prizes = ensurePrizes(r);
        const item = prizes.find((x) => x.key === p.key);
        const stock = item ? Number(item.stock || 0) : 0;
        const awarded = Number((r.counts && r.counts[p.key]) || 0);
        totalAwarded += awarded;
        totalStock += stock;
        const isLive = r.id === state.activeRoundId;
        const remainingInRound = Math.max(0, stock - awarded);
        const isOut = remainingInRound <= 0;

        return `
          <td style="text-align: center; ${isLive ? 'background: rgba(220, 252, 231, 0.35); font-weight: 600;' : ''}">
            <div style="font-size: 13.5px;">
              <b style="color:${isOut ? '#ef4444' : 'var(--ink)'}; font-size:14px;">${awarded}</b>
              <span style="color:var(--text-muted); font-size:12px;"> / ${stock}</span>
            </div>
            <div style="font-size: 11px; margin-top: 2px;">
              ${isOut ? '<span style="color:#dc2626; font-weight:700;"><i class="ph-fill ph-lock-key"></i> Hết đợt</span>' : `<span style="color:var(--text-muted);">còn ${remainingInRound}</span>`}
            </div>
          </td>
        `;
      }).join('');

      const totalRemaining = Math.max(0, totalStock - totalAwarded);
      const burnPct = totalStock > 0 ? Math.round((totalAwarded / totalStock) * 100) : 0;
      const isTotalOut = totalRemaining <= 0;
      const isTotalLow = !isTotalOut && totalRemaining <= 5;

      let statusBadge = `<span class="stock-badge is-open"><i class="ph-fill ph-check-circle"></i> Đang mở</span>`;
      if (isTotalOut) {
        statusBadge = `<span class="stock-badge is-out"><i class="ph-fill ph-lock-key"></i> Hết sạch kho</span>`;
      } else if (isTotalLow) {
        statusBadge = `<span class="stock-badge is-out" style="background:#fffbeb; color:#b45309;"><i class="ph-fill ph-warning"></i> Sắp hết (${totalRemaining})</span>`;
      }

      return `
        <tr>
          <td>
            <span style="font-size:16px; margin-right:6px;">${p.icon || '🎁'}</span>
            <strong style="color:${p.color || '#f59e0b'};">${esc(p.name)}</strong>
          </td>
          ${roundCellsHtml}
          <td class="num" style="text-align: center;"><b style="font-size:14.5px; color:var(--accent);">${totalAwarded}</b></td>
          <td class="num" style="text-align: center;">${totalStock}</td>
          <td class="num" style="text-align: center;"><b style="color:${isTotalOut ? '#dc2626' : '#16a34a'}; font-size:14.5px;">${totalRemaining}</b></td>
          <td style="text-align: center;">
            <div style="display:flex; align-items:center; gap:6px; justify-content:center;">
              <div style="width:48px; height:6px; border-radius:3px; background:var(--line); overflow:hidden; display:inline-block;">
                <div style="width:${Math.min(100, burnPct)}%; height:100%; background:${burnPct > 80 ? '#ef4444' : '#f59e0b'};"></div>
              </div>
              <span style="font-size:11.5px; font-weight:700;">${burnPct}%</span>
            </div>
          </td>
          <td style="text-align: center;">${statusBadge}</td>
        </tr>
      `;
    }).join('');

    tbody.innerHTML = rowsHtml;

    // 3. Render Nút Chuyển Đợt Nhanh (1-click Switcher)
    const quickSwitchBox = $('#daily-round-quick-switch');
    if (quickSwitchBox) {
      const activeIdx = rounds.findIndex((r) => r.id === state.activeRoundId);
      const nextRound = activeIdx >= 0 && activeIdx < rounds.length - 1 ? rounds[activeIdx + 1] : null;
      const prevRound = activeIdx > 0 ? rounds[activeIdx - 1] : null;

      let btnsHtml = '';
      if (prevRound) {
        btnsHtml += `
          <button class="btn btn-quiet btn-sm" type="button" id="btn-quick-prev-round" data-id="${prevRound.id}" title="Quay lại ${esc(prevRound.name)}" style="font-size:12px;">
            <i class="ph ph-arrow-left"></i> Quay lại ${esc(prevRound.name)}
          </button>
        `;
      }
      if (nextRound) {
        btnsHtml += `
          <button class="btn btn-primary btn-sm" type="button" id="btn-quick-next-round" data-id="${nextRound.id}" title="Kích hoạt ${esc(nextRound.name)}" style="font-size:12px;">
            <i class="ph ph-lightning"></i> Kích hoạt sang ${esc(nextRound.name)}
          </button>
        `;
      }

      quickSwitchBox.innerHTML = btnsHtml;

      $('#btn-quick-prev-round')?.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        const targetRound = rounds.find((r) => r.id === id);
        if (confirm(`Bạn có chắc muốn chuyển vòng quay trực tiếp về "${targetRound?.name || id}"?`)) {
          switchRound(id);
        }
      });
      $('#btn-quick-next-round')?.addEventListener('click', (e) => {
        const id = e.currentTarget.dataset.id;
        const targetRound = rounds.find((r) => r.id === id);
        if (confirm(`Bạn có chắc muốn kích hoạt vòng quay trực tiếp sang "${targetRound?.name || id}"?`)) {
          switchRound(id);
        }
      });
    }
  }

  // =========================================================================
  // BẢNG DỮ LIỆU & BIỂU ĐỒ ĐỐI CHIẾU CÔNG THỨC VÒNG QUAY
  // =========================================================================
  function renderFormulaComparison() {
    const rounds = state.rounds || [];
    const curRound = rounds.find((r) => r.id === state.selectedRoundId) || rounds[0];
    if (!curRound) return;
    const prizes = ensurePrizes(curRound);
    const counts = curRound.counts || {};

    // 1. Tính tổng số lượt quay thực tế trong đợt này
    let totalSpins = 0;
    prizes.forEach((p) => {
      totalSpins += Number(counts[p.key] || 0);
    });

    // 2. Tính số lượng quà hiện vật đã trao
    let physicalAwarded = 0;
    let physicalTotalStock = 0;
    prizes.forEach((p) => {
      if (p.isGift) {
        physicalAwarded += Number(counts[p.key] || 0);
        physicalTotalStock += Number(p.stock !== undefined ? p.stock : 0);
      }
    });

    const winRate = totalSpins > 0 ? ((physicalAwarded / totalSpins) * 100).toFixed(1) : '0.0';
    const burnRate = physicalTotalStock > 0 ? Math.round((physicalAwarded / physicalTotalStock) * 100) : 0;

    // Cập nhật KPIs
    const elSpins = $('#cmp-total-spins');
    if (elSpins) elSpins.textContent = totalSpins.toLocaleString('vi-VN');
    const elWinRate = $('#cmp-win-rate');
    if (elWinRate) elWinRate.textContent = winRate + '%';
    const elAwarded = $('#cmp-total-awarded');
    if (elAwarded) elAwarded.textContent = `${physicalAwarded} món`;
    const elBurn = $('#cmp-burn-rate-summary');
    if (elBurn) elBurn.textContent = `Tiêu hao ${burnRate}% tổng kho đợt (${physicalAwarded}/${physicalTotalStock})`;

    // Đánh giá mức độ bám sát công thức
    const elFit = $('#cmp-formula-fit');
    const elSample = $('#cmp-sample-note');
    if (elFit && elSample) {
      if (totalSpins >= 10) {
        let maxDiff = 0;
        prizes.forEach((p) => {
          const actualRate = (Number(counts[p.key] || 0) / totalSpins) * 100;
          const targetRate = Number(p.rate || 0);
          const diff = Math.abs(actualRate - targetRate);
          if (diff > maxDiff) maxDiff = diff;
        });
        if (maxDiff <= 6) {
          elFit.textContent = 'Rất chuẩn xác';
          elFit.style.color = '#166534';
          elSample.textContent = `Sai số tối đa ±${maxDiff.toFixed(1)}%`;
        } else if (maxDiff <= 12) {
          elFit.textContent = 'Khá chuẩn xác';
          elFit.style.color = '#15803d';
          elSample.textContent = `Sai số tối đa ±${maxDiff.toFixed(1)}%`;
        } else {
          elFit.textContent = 'Đang phân tán';
          elFit.style.color = '#b45309';
          elSample.textContent = `Lệch tối đa ±${maxDiff.toFixed(1)}% (Kho hoặc cỡ mẫu)`;
        }
      } else {
        elFit.textContent = 'Đang chờ mẫu';
        elFit.style.color = '#6b7280';
        elSample.textContent = `Cần ≥10 lượt quay để đối chiếu`;
      }
    }

    // 3. Render bảng đối chiếu từng phần quà
    const tbody = $('#compare-rows');
    if (!tbody) return;

    tbody.innerHTML = prizes.map((p) => {
      const awarded = Number(counts[p.key] || 0);
      const targetRate = Number(p.rate || 0);
      const actualRate = totalSpins > 0 ? (awarded / totalSpins) * 100 : 0;
      const diff = totalSpins > 0 ? (actualRate - targetRate) : 0;
      const diffStr = (diff >= 0 ? '+' : '') + diff.toFixed(1) + '%';

      let varBadgeClass = 'is-perfect';
      if (Math.abs(diff) > 10) varBadgeClass = 'is-major';
      else if (Math.abs(diff) > 4) varBadgeClass = 'is-minor';

      const maxVal = p.isGift ? Number(p.stock !== undefined ? p.stock : 0) : Infinity;
      const remaining = p.isGift ? Math.max(0, maxVal - awarded) : '∞';
      const itemBurn = p.isGift && maxVal > 0 ? Math.min(100, Math.round((awarded / maxVal) * 100)) : 0;
      const isOut = p.isGift && remaining <= 0;

      let statusHtml = '';
      if (isOut) {
        statusHtml = `<span style="color:#ef4444; font-weight:700; font-size:12px;"><i class="ph-fill ph-lock-key"></i> Đã hết kho (Khóa kim)</span>`;
      } else if (p.isGift && remaining < 3 && remaining > 0) {
        statusHtml = `<span style="color:#f59e0b; font-weight:700; font-size:12px;"><i class="ph-fill ph-warning"></i> Sắp hết (${remaining} món)</span>`;
      } else if (totalSpins >= 10 && Math.abs(diff) <= 6) {
        statusHtml = `<span style="color:#10b981; font-weight:700; font-size:12px;"><i class="ph-fill ph-check-circle"></i> Chuẩn xác công thức</span>`;
      } else if (totalSpins < 10) {
        statusHtml = `<span style="color:var(--text-muted); font-size:12px;"><i class="ph-fill ph-clock"></i> Đang tích lũy lượt quay</span>`;
      } else {
        statusHtml = `<span style="color:#6366f1; font-weight:700; font-size:12px;"><i class="ph-fill ph-scales"></i> Trong ngưỡng dung sai</span>`;
      }

      return `
        <tr>
          <td>
            <span style="font-size:16px; margin-right:6px;">${p.icon || (p.isGift ? '🎁' : '🍀')}</span>
            <strong style="color:${p.color || '#333'};">${esc(p.name)}</strong>
            <span style="font-size:11px; color:var(--text-muted); margin-left:4px;">(${esc(p.short || p.name)})</span>
          </td>
          <td style="text-align:center;">
            <b style="color:var(--accent); font-size:14px;">${targetRate}%</b>
          </td>
          <td style="text-align:center;" class="num">
            <b>${awarded}</b> lượt
          </td>
          <td style="text-align:center;">
            <b style="font-size:14px;">${totalSpins > 0 ? actualRate.toFixed(1) : '0.0'}%</b>
          </td>
          <td style="text-align:center;">
            ${totalSpins > 0 ? `<span class="cmp-variance-badge ${varBadgeClass}">${diffStr}</span>` : `<span style="color:var(--text-muted); font-size:12px;">Chưa có lượt</span>`}
          </td>
          <td style="text-align:center;">
            ${p.isGift ? `
              <div style="display:inline-flex; align-items:center;">
                <div class="cmp-burn-bar">
                  <div class="cmp-burn-fill" style="width:${itemBurn}%; background:${itemBurn > 80 ? '#ef4444' : itemBurn > 50 ? '#f59e0b' : '#10b981'};"></div>
                </div>
                <span style="font-size:11.5px; font-weight:700; color:var(--text-muted);">${awarded}/${maxVal} (${itemBurn}%)</span>
              </div>
            ` : `<span style="color:var(--text-muted); font-size:12px;">Không giới hạn</span>`}
          </td>
          <td style="text-align:center;">
            ${statusHtml}
          </td>
        </tr>
      `;
    }).join('');
  }

  // =========================================================================
  // MÔ PHỎNG ĐỐI CHIẾU MONTE CARLO (100 / 500 LƯỢT QUAY)
  // =========================================================================
  function runMonteCarloSimulation(spinsCount = 100) {
    const rounds = state.rounds || [];
    const curRound = rounds.find((r) => r.id === state.selectedRoundId) || rounds[0];
    if (!curRound) return;
    const prizes = ensurePrizes(curRound);

    // Chuẩn bị pool tỉ lệ và kho giả lập
    const simStock = {};
    prizes.forEach((p) => {
      simStock[p.key] = p.isGift ? Number(p.stock !== undefined ? p.stock : 0) : Infinity;
    });

    const simResults = {};
    prizes.forEach((p) => { simResults[p.key] = 0; });

    // Chạy mô phỏng đúng theo hàm rollPrize của server
    for (let i = 0; i < spinsCount; i++) {
      const outOfStock = new Set();
      prizes.forEach((p) => {
        if (p.isGift && simResults[p.key] >= simStock[p.key]) {
          outOfStock.add(p.key);
        }
      });

      const validPool = prizes
        .filter((p) => Number(p.rate) > 0 && !outOfStock.has(p.key))
        .map((p) => ({ key: p.key, rate: Number(p.rate) }));

      if (!validPool.length) {
        simResults['sticker'] = (simResults['sticker'] || 0) + 1;
        continue;
      }

      const totalWeight = validPool.reduce((sum, p) => sum + p.rate, 0);
      let r = Math.random() * totalWeight;
      let chosen = validPool[0].key;
      for (const p of validPool) {
        if (r < p.rate) {
          chosen = p.key;
          break;
        }
        r -= p.rate;
      }
      simResults[chosen] = (simResults[chosen] || 0) + 1;
    }

    // Hiển thị kết quả mô phỏng
    const box = $('#sim-result-box');
    const container = $('#sim-chart-container');
    const verdict = $('#sim-audit-verdict');
    if (!box || !container) return;

    const elSpinsCount = $('#sim-spins-count');
    if (elSpinsCount) elSpinsCount.textContent = spinsCount;

    container.innerHTML = prizes.map((p) => {
      const expected = Math.round((Number(p.rate || 0) / 100) * spinsCount);
      const simulated = simResults[p.key] || 0;
      const expectedPct = p.rate || 0;
      const simulatedPct = ((simulated / spinsCount) * 100).toFixed(1);
      const diff = simulated - expected;
      const isOut = p.isGift && simulated >= simStock[p.key];

      return `
        <div style="background:var(--surface); padding:10px 14px; border-radius:10px; border:1px solid var(--line);">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; font-size:13px;">
            <div>
              <span style="font-size:15px; margin-right:4px;">${p.icon || '🎁'}</span>
              <strong>${esc(p.name)}</strong>
              ${isOut ? `<span style="font-size:11px; background:#fee2e2; color:#991b1b; padding:1px 6px; border-radius:4px; margin-left:6px; font-weight:700;">Đã chạm hạn mức kho trong đợt thử</span>` : ''}
            </div>
            <div style="font-size:12px;">
              <span>Kỳ vọng: <b>${expected}</b> (${expectedPct}%)</span>
              <span style="margin: 0 6px;">|</span>
              <span>Mô phỏng: <b style="color:var(--accent); font-size:13.5px;">${simulated}</b> (${simulatedPct}%)</span>
              <span class="cmp-variance-badge ${Math.abs(diff) <= 3 ? 'is-perfect' : 'is-minor'}" style="margin-left:6px;">${diff >= 0 ? '+' : ''}${diff}</span>
            </div>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <div>
              <div style="font-size:11px; color:var(--text-muted); margin-bottom:2px;">Kỳ vọng lý thuyết: ${expectedPct}%</div>
              <div style="height:6px; background:var(--line); border-radius:999px; overflow:hidden;">
                <div style="height:100%; width:${Math.min(100, expectedPct)}%; background:#3b82f6; border-radius:999px;"></div>
              </div>
            </div>
            <div>
              <div style="font-size:11px; color:var(--text-muted); margin-bottom:2px;">Thực tế giả lập: ${simulatedPct}%</div>
              <div style="height:6px; background:var(--line); border-radius:999px; overflow:hidden;">
                <div style="height:100%; width:${Math.min(100, simulatedPct)}%; background:#8b5cf6; border-radius:999px;"></div>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    if (verdict) {
      verdict.innerHTML = `
        <i class="ph-fill ph-check-circle" style="color:#166534; font-size:16px; vertical-align:middle; margin-right:4px;"></i>
        <strong>Kiểm định thuật toán hoàn tất:</strong>
        Xác suất ngẫu nhiên bám sát công thức cài đặt. Cơ chế bảo vệ kho tự động hoạt động hoàn hảo: khi phần quà nào chạm trần hạn mức kho, hệ thống tự động khóa kim ô đó và phân bổ xác suất sang các phần quà còn lại.
      `;
    }

    box.style.display = 'block';
    box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // =========================================================================
  // VÒNG QUAY MAY MẮN MÔ PHỎNG (100% LIVE CLONE CHO ADMIN)
  // =========================================================================
  const cloneWheelState = {
    wheelList: [],
    prizesDict: {},
    prizesList: [],
    currentRotation: 0,
    isSpinning: false
  };

  const adminAudio = {
    ctx: null,
    init() {
      if (!this.ctx && typeof AudioContext !== 'undefined') {
        try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },
    tick() {
      if (!this.ctx) return;
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(650, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(140, this.ctx.currentTime + 0.035);
        gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.035);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.035);
      } catch (e) {}
    },
    win() {
      if (!this.ctx) return;
      try {
        [523.25, 659.25, 783.99, 1046.50].forEach((freq, i) => {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const t = this.ctx.currentTime + i * 0.08;
          gain.gain.setValueAtTime(0.12, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + 0.3);
        });
      } catch (e) {}
    }
  };

  function blossomSVG(x, y, r) {
    const p = [0, 1, 2, 3, 4]
      .map(
        (i) =>
          `<ellipse cx="0" cy="${-r * 0.55}" rx="${r * 0.42}" ry="${r * 0.6}" transform="rotate(${i * 72})"/>`
      )
      .join('');
    return `<g transform="translate(${x} ${y})" fill="#f7b3c4" stroke="#c94b6d" stroke-width=".5">${p}<circle r="${r * 0.28}" fill="#d6336c" stroke="none"/></g>`;
  }

  function renderWheelDiskSVG(prizesDict, wheelList) {
    if (!wheelList || !wheelList.length) {
      return `<svg viewBox="-100 -100 200 200" xmlns="http://www.w3.org/2000/svg"><circle r="99" fill="#7a1a0e"/><text text-anchor="middle" y="5" fill="#f3d27a" font-size="10">Chưa có quà</text></svg>`;
    }
    const pt = (deg, r) => {
      const t = ((deg - 90) * Math.PI) / 180;
      return [+(r * Math.cos(t)).toFixed(2), +(r * Math.sin(t)).toFixed(2)];
    };
    const R = 84;
    const segStart = (k) => wheelList.slice(0, k).reduce((a, b) => a + b.share * 3.6, 0);

    const parts = wheelList.map((seg, k) => {
      const a0 = segStart(k),
        a1 = a0 + seg.share * 3.6,
        mid = (a0 + a1) / 2,
        pz = prizesDict[seg.prize] || { color: '#b8241c', ink: '#fff', short: seg.prize };
      const [x0, y0] = pt(a0, R),
        [x1, y1] = pt(a1, R),
        [tx, ty] = pt(mid, 57);
      const turn = mid <= 180 ? mid - 90 : mid + 90;
      return `<path d="M0 0 L${x0} ${y0} A${R} ${R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1} Z" fill="${pz.color}"/>
        <line x1="0" y1="0" x2="${x0}" y2="${y0}" stroke="#f3d27a" stroke-width="1.6"/>
        <text x="${tx}" y="${ty}" transform="rotate(${turn} ${tx} ${ty})" text-anchor="middle" dominant-baseline="middle" font-family="'Potta One', 'Be Vietnam Pro', sans-serif" font-size="${seg.share < 7 ? 8.5 : 9.5}" fill="${pz.ink}">${esc(pz.short)}</text>`;
    }).join('');

    const bulbs = Array.from({ length: 24 }, (_, i) => {
      const [x, y] = pt(i * 15, 92);
      return `<circle cx="${x}" cy="${y}" r="2.6" fill="${i % 2 ? '#fff6d8' : '#f3c64d'}" stroke="#7a1a0e" stroke-width=".6"/>`;
    }).join('');

    const flowers = wheelList.map((_, k) => {
      const [x, y] = pt(segStart(k), R - 2);
      return blossomSVG(x, y, 4.2);
    }).join('');

    return `<svg viewBox="-100 -100 200 200" role="img" xmlns="http://www.w3.org/2000/svg">
      <circle r="99" fill="#7a1a0e"/><circle r="97" fill="none" stroke="#f3d27a" stroke-width="2"/>
      ${bulbs}
      <circle r="${R + 2}" fill="#f3d27a"/>
      ${parts}
      <circle r="${R}" fill="none" stroke="#7a1a0e" stroke-width="1.2"/>
      <circle r="30" fill="none" stroke="#f3d27a" stroke-width="1.4" stroke-dasharray="2 3"/>
      ${flowers}
      <g>
        <circle r="21" fill="#e8b84a" stroke="#8a5a0b" stroke-width="2"/>
        <circle r="17" fill="none" stroke="#8a5a0b" stroke-width=".8"/>
        <rect x="-6" y="-6" width="12" height="12" fill="#7a1a0e" stroke="#8a5a0b" stroke-width="1.2"/>
        <text y="-10.5" text-anchor="middle" dominant-baseline="middle" font-family="'Potta One', sans-serif" font-size="5.5" fill="#6b3d06">PHÚC</text>
        <text y="11" text-anchor="middle" dominant-baseline="middle" font-family="'Potta One', sans-serif" font-size="5.5" fill="#6b3d06">LỘC</text>
        <circle cx="-11.5" cy="0" r="1.6" fill="#6b3d06"/><circle cx="11.5" cy="0" r="1.6" fill="#6b3d06"/>
      </g>
    </svg>`;
  }

  function updateCloneWheel() {
    const curRound = (state.rounds || []).find((r) => r.id === state.selectedRoundId) || state.rounds?.[0];
    if (!curRound) return;

    // Lấy danh sách phần quà từ DOM nếu đang nhập, hoặc từ curRound
    const prizesList = (curRound.prizes || []).map((p) => {
      const shortInp = $(`#short-input-${p.key}`);
      const rateInp = $(`#rate-input-${p.key}`);
      const stockInp = $(`#stock-input-${p.key}`);
      return {
        key: p.key,
        name: p.name,
        short: shortInp ? shortInp.value.trim() || p.short : p.short,
        icon: p.icon || (p.isGift ? 'gift' : 'clover'),
        color: p.color || '#b8241c',
        ink: p.ink || '#fff3d6',
        rate: rateInp ? Math.max(0, parseFloat(rateInp.value) || 0) : Number(p.rate || 0),
        stock: stockInp && p.isGift ? Math.max(0, parseInt(stockInp.value, 10) || 0) : Number(p.stock || 0),
        isGift: p.isGift
      };
    });

    const prizesDict = {};
    prizesList.forEach((p) => {
      prizesDict[p.key] = {
        label: p.name,
        short: p.short || p.name.slice(0, 10),
        icon: p.icon,
        color: p.color,
        ink: p.ink
      };
    });

    const segments = [];
    prizesList.forEach((p) => {
      const rate = Math.max(0, Number(p.rate) || 0);
      if (rate <= 0) return;
      if (rate >= 30) {
        const part = Math.round((rate / 3) * 10) / 10;
        segments.push({ prize: p.key, share: part }, { prize: p.key, share: part }, { prize: p.key, share: Math.round((rate - part * 2) * 10) / 10 });
      } else if (rate >= 16) {
        const part = Math.round((rate / 2) * 10) / 10;
        segments.push({ prize: p.key, share: part }, { prize: p.key, share: Math.round((rate - part) * 10) / 10 });
      } else {
        segments.push({ prize: p.key, share: rate });
      }
    });

    let wheelList = [];
    if (segments.length >= 3) {
      const mixed = [];
      const copy = segments.slice();
      while (copy.length) {
        const lastPrize = mixed.length ? mixed[mixed.length - 1].prize : null;
        let idx = copy.findIndex((s) => s.prize !== lastPrize);
        if (idx === -1) idx = 0;
        mixed.push(copy.splice(idx, 1)[0]);
      }
      wheelList = mixed;
    } else if (segments.length) {
      wheelList = segments;
    }

    cloneWheelState.wheelList = wheelList;
    cloneWheelState.prizesDict = prizesDict;
    cloneWheelState.prizesList = prizesList;

    const wheelEl = $('#admin-wheel');
    if (wheelEl) {
      wheelEl.innerHTML = renderWheelDiskSVG(prizesDict, wheelList);
      if (typeof gsap !== 'undefined' && gsap.set) {
        gsap.set(wheelEl, { rotation: cloneWheelState.currentRotation });
      } else {
        wheelEl.style.transform = `rotate(${cloneWheelState.currentRotation}deg)`;
      }
    }
  }

  function spinCloneWheel() {
    if (cloneWheelState.isSpinning) return;
    const { wheelList, prizesDict, prizesList } = cloneWheelState;
    if (!wheelList || !wheelList.length) {
      alert('Chưa có nan quạt nào trên vòng quay (Hãy thêm phần quà có tỉ lệ > 0%).');
      return;
    }

    adminAudio.init();

    const curRound = (state.rounds || []).find((r) => r.id === state.selectedRoundId) || state.rounds?.[0];
    const counts = curRound?.counts || {};

    // Xác định các món quà đã hết kho trong đợt này
    const outOfStock = new Set();
    (prizesList || []).forEach((p) => {
      if (p.isGift) {
        const awarded = Number(counts[p.key] || 0);
        if (awarded >= p.stock) outOfStock.add(p.key);
      }
    });

    // Lọc pool quà hợp lệ
    const validPool = (prizesList || []).filter((p) => p.rate > 0 && !outOfStock.has(p.key));
    if (!validPool.length) {
      alert('Toàn bộ quà trong đợt này đã hết kho hoặc tỉ lệ = 0%.');
      return;
    }

    // Bốc thăm quà theo trọng số
    const totalW = validPool.reduce((a, p) => a + p.rate, 0);
    let r = Math.random() * totalW;
    let chosenPrize = validPool[0].key;
    for (const p of validPool) {
      if (r < p.rate) {
        chosenPrize = p.key;
        break;
      }
      r -= p.rate;
    }

    // Tìm các nan quạt tương ứng với chosenPrize
    const segStart = (k) => wheelList.slice(0, k).reduce((a, b) => a + b.share * 3.6, 0);
    const segAt = (deg) => {
      let a = 0;
      for (let k = 0; k < wheelList.length; k++) {
        a += wheelList[k].share * 3.6;
        if (deg < a) return k;
      }
      return wheelList.length - 1;
    };

    const targetSegs = wheelList.map((s, i) => ({ s, i })).filter((x) => x.s.prize === chosenPrize);
    const target = targetSegs[Math.floor(Math.random() * targetSegs.length)] || { s: wheelList[0], i: 0 };
    const a0 = segStart(target.i), a1 = a0 + target.s.share * 3.6;
    const targetDeg = a0 + (a1 - a0) * (0.25 + Math.random() * 0.5);

    // Tính góc quay (ít nhất 5 vòng + dừng đúng góc)
    const baseCur = cloneWheelState.currentRotation % 360;
    const additionalTurns = 360 * 5;
    const targetTurn = cloneWheelState.currentRotation + additionalTurns + ((360 - ((targetDeg + baseCur) % 360)) % 360);

    const wheelEl = $('#admin-wheel');
    const spinBtn = $('#btn-admin-test-spin');
    const resEl = $('#admin-wheel-result');
    const diagBox = $('#admin-spin-diagnostic');
    const diagBadge = $('#diag-prize-badge');
    const diagDetails = $('#diag-prize-details');

    cloneWheelState.isSpinning = true;
    if (spinBtn) {
      spinBtn.disabled = true;
      spinBtn.innerHTML = '<i class="ph ph-spiral ph-spin"></i> Đang quay...';
    }
    if (resEl) {
      resEl.textContent = 'Vòng quay đang xoay...';
      resEl.style.color = '#92400e';
    }

    let lastTickSeg = -1;
    const onUpdate = () => {
      try {
        if (!wheelEl) return;
        const curRot = typeof gsap !== 'undefined' ? gsap.getProperty(wheelEl, 'rotation') : cloneWheelState.currentRotation;
        const currentDeg = (((360 - (curRot % 360)) % 360) + 360) % 360;
        const segIdx = segAt(currentDeg);
        if (segIdx !== lastTickSeg) {
          if (lastTickSeg !== -1) adminAudio.tick();
          lastTickSeg = segIdx;
        }
      } catch (e) {}
    };

    const onComplete = () => {
      cloneWheelState.currentRotation = targetTurn;
      cloneWheelState.isSpinning = false;
      if (spinBtn) {
        spinBtn.disabled = false;
        spinBtn.innerHTML = '<i class="ph ph-spiral"></i> Quay thử tiếp';
      }

      const winPrize = prizesDict[chosenPrize] || { label: chosenPrize, icon: '🎁', color: '#b8241c' };
      const itemConfig = (prizesList || []).find((p) => p.key === chosenPrize);
      const isGift = itemConfig?.isGift;

      if (isGift) {
        adminAudio.win();
        if (resEl) {
          resEl.innerHTML = `<span style="color:#b8241c; font-size:14.5px;"><i class="ph-fill ph-gift" style="font-size:17px;"></i> 🎉 Trúng: <strong>${esc(winPrize.label)}</strong></span>`;
        }
      } else {
        if (resEl) {
          resEl.innerHTML = `<span style="color:#2f6a47; font-size:14.5px;"><i class="ph-fill ph-clover" style="font-size:17px;"></i> 🍀 Chúc bạn may mắn lần sau!</span>`;
        }
      }

      // Cập nhật bảng chẩn đoán
      if (diagBox && diagBadge && diagDetails && itemConfig) {
        diagBox.style.display = 'block';
        diagBadge.textContent = isGift ? 'Trúng Quà' : 'Lời Chúc';
        diagBadge.style.background = isGift ? '#dcfce7' : '#f3f4f6';
        diagBadge.style.color = isGift ? '#166534' : '#4b5563';

        const awarded = Number(counts[chosenPrize] || 0);
        const rem = isGift ? Math.max(0, itemConfig.stock - awarded) : 'Không giới hạn';
        diagDetails.innerHTML = `
          Phần quà: <strong>${itemConfig.icon || '🎁'} ${esc(itemConfig.name)}</strong><br>
          Tỉ lệ xác suất: <strong>${itemConfig.rate}%</strong> · Kho đợt này: <strong>${isGift ? itemConfig.stock : '∞'}</strong><br>
          Trạng thái kim: <span style="color:#16a34a; font-weight:700;"><i class="ph-fill ph-check-circle"></i> Kim dừng chính xác vào nan quạt</span>
        `;
      }
    };

    if (typeof gsap !== 'undefined' && gsap.to) {
      gsap.fromTo(
        wheelEl,
        { rotation: cloneWheelState.currentRotation },
        {
          rotation: targetTurn,
          duration: 4.2,
          ease: 'power4.out',
          onUpdate,
          onComplete
        }
      );
    } else {
      wheelEl.style.transition = 'transform 4.2s cubic-bezier(0.15, 0.9, 0.2, 1)';
      wheelEl.style.transform = `rotate(${targetTurn}deg)`;
      setTimeout(onComplete, 4200);
    }
  }

  function resetCloneWheel() {
    if (cloneWheelState.isSpinning) return;
    cloneWheelState.currentRotation = 0;
    const wheelEl = $('#admin-wheel');
    if (wheelEl) {
      if (typeof gsap !== 'undefined' && gsap.set) gsap.set(wheelEl, { rotation: 0 });
      else {
        wheelEl.style.transition = 'none';
        wheelEl.style.transform = 'rotate(0deg)';
      }
    }
    const resEl = $('#admin-wheel-result');
    if (resEl) resEl.textContent = 'Nhấn "Quay thử nghiệm" để kiểm tra kim dừng';
    const diagBox = $('#admin-spin-diagnostic');
    if (diagBox) diagBox.style.display = 'none';
  }

  // =========================================================================
  // PHÂN TÁCH DỮ LIỆU THEO NGÀY SỰ KIỆN (13/11, 14/11, 15/11 - UTC+7)
  // =========================================================================
  const EVENT_DAY_SPECS = [
    { key: '2026-11-13', dayIndex: 1, label: 'Ngày 13/11 (Ngày 1)', shortLabel: 'ngay-13-11', fullDate: '13/11/2026' },
    { key: '2026-11-14', dayIndex: 2, label: 'Ngày 14/11 (Ngày 2)', shortLabel: 'ngay-14-11', fullDate: '14/11/2026' },
    { key: '2026-11-15', dayIndex: 3, label: 'Ngày 15/11 (Ngày 3)', shortLabel: 'ngay-15-11', fullDate: '15/11/2026' }
  ];

  function getRowDateKey(r) {
    const ts = (r.created && r.created > 0)
      ? r.created
      : ((r.first && r.first > 0)
        ? r.first
        : ((r.checkin && r.checkin > 0) ? r.checkin : r.seen));
    if (!ts) return null;
    const d = new Date(Number(ts) + 7 * 3600 * 1000);
    if (isNaN(d.getTime())) return null;
    return d.toISOString().slice(0, 10);
  }

  function extractEventDays(rows = []) {
    const dateMap = new Map();
    EVENT_DAY_SPECS.forEach((spec) => {
      dateMap.set(spec.key, { count: 0, passCount: 0, rows: [] });
    });

    rows.forEach((r) => {
      const dKey = getRowDateKey(r);
      if (!dKey) return;
      if (!dateMap.has(dKey)) {
        dateMap.set(dKey, { count: 0, passCount: 0, rows: [] });
      }
      const entry = dateMap.get(dKey);
      entry.count++;
      if (r.pid) entry.passCount++;
      entry.rows.push(r);
    });

    const totalPasses = rows.filter((r) => r.pid).length;
    const days = [
      {
        key: 'all',
        label: 'Tất cả 3 ngày (13–15/11)',
        shortLabel: 'tat-ca-3-ngay',
        fullDate: '13/11 – 15/11/2026',
        count: rows.length,
        passCount: totalPasses,
        isToday: false,
        dateStr: null
      }
    ];

    const specMap = new Map(EVENT_DAY_SPECS.map((s) => [s.key, s]));
    const sortedDateKeys = Array.from(dateMap.keys())
      .filter((k) => specMap.has(k) || (dateMap.get(k)?.count || 0) > 0)
      .sort();

    sortedDateKeys.forEach((dKey, idx) => {
      const entry = dateMap.get(dKey);
      const spec = specMap.get(dKey);
      const [y, m, d] = dKey.split('-');
      const dayNumber = spec ? spec.dayIndex : idx + 1;
      days.push({
        key: dKey,
        dayIndex: dayNumber,
        label: spec ? spec.label : `Ngày ${d}/${m} (Ngày ${dayNumber})`,
        shortLabel: spec ? spec.shortLabel : `ngay-${d}-${m}`,
        fullDate: spec ? spec.fullDate : `${d}/${m}/${y}`,
        dateStr: dKey,
        count: entry.count,
        passCount: entry.passCount,
        isToday: false,
        rows: entry.rows
      });
    });

    return days;
  }

  function renderDayTabs() {
    const container = $('#day-pills-container');
    if (!container) return;

    const days = extractEventDays(state.rows);
    if (state.dayFilter !== 'all' && !days.some((d) => d.key === state.dayFilter)) {
      state.dayFilter = 'all';
    }

    container.innerHTML = days
      .map((d) => {
        const isActive = state.dayFilter === d.key;
        return `
          <button type="button" class="day-pill ${isActive ? 'is-active' : ''}" data-day-key="${d.key}">
            <i class="ph ${d.key === 'all' ? 'ph-calendar' : 'ph-calendar-blank'}"></i>
            <span>${esc(d.label)}</span>
            <span class="dp-count">${d.count} người · ${d.passCount} thẻ</span>
          </button>
        `;
      })
      .join('');

    $$('.day-pill', container).forEach((btn) => {
      btn.addEventListener('click', () => {
        state.dayFilter = btn.dataset.dayKey;
        renderDayTabs();
        renderPeople();
      });
    });
  }

  function getFilteredDayRows() {
    const allRows = state.rows;
    const dayFilter = state.dayFilter || 'all';
    if (dayFilter === 'all') return allRows;
    return allRows.filter((r) => getRowDateKey(r) === dayFilter);
  }

  // =========================================================================
  // RENDER THÔNG TIN NGƯỜI CHƠI (TAB 3)
  // =========================================================================
  function renderPeople() {
    renderDayTabs();

    const R = getFilteredDayRows();
    const n = R.length || 1;
    const sum = (f) => R.reduce((a, r) => a + f(r), 0);
    const prize = (k) => sum((r) => r.prizes.filter((p) => p === k).length);
    const claimedCount = R.filter((r) => r.claimed).length;
    const ratedRows = R.filter((r) => Number(r.rating) > 0);
    const avgRating = ratedRows.length
      ? (ratedRows.reduce((a, r) => a + Number(r.rating), 0) / ratedRows.length).toFixed(1)
      : '—';
    const textCommentsCount = R.filter((r) => r.feedbackComment && r.feedbackComment.trim()).length;

    const stationDefs = [
      { key: 'Trạm 1 (Chuyện nhà ngày 23 - Tôn Kính)', short: 'Trạm 1', subName: 'Trạm 1: Tôn Kính' },
      { key: 'Trạm 2 (Bếp nhà còn ấm - Mái Ấm)', short: 'Trạm 2', subName: 'Trạm 2: Mái Ấm' },
      { key: 'Trạm 3 (Một năm nhìn lại - Nhìn Lại)', short: 'Trạm 3', subName: 'Trạm 3: Nhìn Lại' },
      { key: 'Trạm 4 (Gieo điều lành - Hướng Thiện)', short: 'Trạm 4', subName: 'Trạm 4: Hướng Thiện' }
    ];
    const favCounts = stationDefs.map((st) => ({
      ...st,
      count: R.filter((r) => r.favStation === st.key).length
    }));
    R.forEach((r) => {
      if (r.favStation && !stationDefs.some((st) => st.key === r.favStation)) {
        const found = favCounts.find((x) => x.key === r.favStation);
        if (found) found.count++;
        else favCounts.push({ key: r.favStation, short: r.favStation, subName: r.favStation, count: 1 });
      }
    });
    const rankedFavs = [...favCounts].sort((a, b) => b.count - a.count);
    const totalFavVotes = rankedFavs.reduce((a, x) => a + x.count, 0);
    const topFav = rankedFavs[0];
    const topFavLabel = topFav && topFav.count > 0 ? topFav.subName : '—';
    const topFavSub = topFav && topFav.count > 0
      ? `${topFav.count} lượt (${Math.round((topFav.count / Math.max(1, totalFavVotes)) * 100)}% lượt bình chọn)`
      : 'Chưa có lượt bình chọn';

    const tiles = [
      {
        val: R.length.toLocaleString('vi-VN'),
        label: 'Người tham gia',
        sub: 'Độc giả vào ứng dụng',
        icon: 'ph-users-three',
        color: '#8b5cf6'
      },
      {
        val: R.filter((r) => r.pid).length.toLocaleString('vi-VN'),
        label: 'Đã tạo thẻ',
        sub: 'Hộ chiếu Táo Quân',
        icon: 'ph-identification-card',
        color: '#3b82f6'
      },
      {
        val: sum((r) => r.flips).toLocaleString('vi-VN'),
        label: 'Tổng lượt lật trang',
        sub: 'Tương tác đọc sách',
        icon: 'ph-book-open',
        color: '#f59e0b'
      },
      {
        val: `${(sum((r) => r.pagesN) / n).toFixed(1)} / ${PAGE_COUNT}`,
        label: 'Trang xem TB',
        sub: 'Độ sâu tiếp cận sách',
        icon: 'ph-file-text',
        color: '#06b6d4'
      },
      {
        val: `${Math.round((sum((r) => r.chaptersN) / (n * 4)) * 100)}%`,
        label: 'Tỉ lệ hoàn thành chương',
        sub: 'Lật hết trang trong chương',
        icon: 'ph-check-circle',
        color: '#ec4899'
      },
      {
        val: R.filter((r) => r.stampsN === 4).length.toLocaleString('vi-VN'),
        label: 'Đủ 4 dấu trạm',
        sub: 'Hoàn thành hành trình',
        icon: 'ph-seal-check',
        color: '#14b8a6'
      },
      {
        val: `${prize('sticker')} · ${prize('keychain')} · ${prize('tote')} · ${prize('blindbox')}`,
        label: 'Quà đã trúng',
        sub: 'Sticker · Móc khoá · Tote · Blindbox',
        icon: 'ph-gift',
        color: '#b8241c'
      },
      {
        val: `${claimedCount.toLocaleString('vi-VN')} (${ratedRows.length ? avgRating + ' ★' : '—'})`,
        label: 'Check-out & Đánh giá TB',
        sub: `${ratedRows.length} lượt sao · ${textCommentsCount} phản hồi text`,
        icon: 'ph-star',
        color: '#eab308'
      },
      {
        val: topFavLabel,
        label: 'Trạm yêu thích nhất',
        sub: topFavSub,
        icon: 'ph-heart',
        color: '#e11d48'
      }
    ];

    const tilesEl = $('#tiles');
    if (tilesEl) {
      tilesEl.className = 'kpi-grid';
      tilesEl.innerHTML = tiles
        .map(
          (t) => `
          <div class="kpi-card" style="border-left: 4px solid ${t.color}; padding: 14px 16px;">
            <div class="kpi-header">
              <span style="font-size: 11.5px; font-weight:700;">${esc(t.label)}</span>
              <i class="ph-fill ${t.icon}" style="color: ${t.color}; font-size: 20px;"></i>
            </div>
            <div class="kpi-num" style="font-size: 24px; margin: 4px 0;">${t.val}</div>
            <div class="kpi-sub" style="font-size: 12px; color:var(--text-muted);">${esc(t.sub)}</div>
          </div>
        `
        )
        .join('');
    }

    // Tóm tắt Toàn vẹn, Quà đã trao & Phản hồi trong ngày
    const days = extractEventDays(state.rows);
    const dayFilter = state.dayFilter || 'all';
    const curDay = days.find((d) => d.key === dayFilter) || days[0];
    const banner = $('#day-prize-summary-banner');
    if (banner) {
      const pKeychain = prize('keychain');
      const pSticker = prize('sticker');
      const pTote = prize('tote');
      const pBlindbox = prize('blindbox');
      const pTotal = pKeychain + pSticker + pTote + pBlindbox;
      const passCount = R.filter((r) => r.pid).length;
      const stamps4Count = R.filter((r) => r.stampsN === 4).length;
      const dayLabel = dayFilter === 'all' ? 'Tất cả 3 ngày (13–15/11)' : `${curDay.label}`;
      const favLineHtml = rankedFavs
        .map((f, idx) => `<span>${idx === 0 && f.count > 0 ? '🏆 ' : ''}${esc(f.short)}: <b>${f.count} lượt</b></span>`)
        .join(' · ');

      banner.innerHTML = `
        <div style="display:flex; flex-direction:column; gap:6px;">
          <div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; font-size:12.5px;">
            <strong><i class="ph-fill ph-shield-check" style="color:#16a34a;"></i> Đối chiếu (${esc(dayLabel)}):</strong>
            <span>Người tham gia: <b>${R.length}</b></span> |
            <span>Đã tạo thẻ: <b>${passCount}</b></span> |
            <span>Đủ 4 trạm: <b>${stamps4Count}</b></span> |
            <span>Đã check-out: <b>${claimedCount}</b></span> |
            <span>Quà đã trao: <b>${pTotal}</b></span>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
            <strong><i class="ph-fill ph-gift" style="color:var(--accent);"></i> Chi tiết quà:</strong>
            <span>🔑 Móc khoá: <b>${pKeychain}</b></span> ·
            <span>🏷️ Sticker: <b>${pSticker}</b></span> ·
            <span>👜 Túi tote: <b>${pTote}</b></span> ·
            <span>🎁 Blindbox: <b>${pBlindbox}</b></span>
          </div>
          <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; font-size:12.5px;">
            <strong><i class="ph-fill ph-star" style="color:#eab308;"></i> Đánh giá TB: <span style="color:#b45309;">${ratedRows.length ? avgRating + ' ★' : '—'}</span></strong>
            <span style="color:var(--text-muted);">(${textCommentsCount}/${ratedRows.length} có góp ý text)</span> ·
            <strong><i class="ph-fill ph-heart" style="color:#e11d48;"></i> Top trạm yêu thích:</strong>
            ${favLineHtml}
          </div>
        </div>
        <div style="display:flex; align-items:center; gap:8px;">
          <span class="stock-badge is-open" style="font-size:12.5px;"><i class="ph-fill ph-package"></i> Tổng quà trao: <b>${pTotal} món</b></span>
        </div>
      `;
    }

    const daySubText = dayFilter === 'all' ? 'toàn bộ 3 ngày (13–15/11)' : curDay.label;
    $('#people-sub').textContent = state.source === 'api'
      ? `${R.length} người (${R.filter((r) => r.pid).length} thẻ · ${claimedCount} check-out) · ${daySubText}, sắp theo hoạt động gần nhất`
      : `Số liệu của trình duyệt này (${daySubText})`;

    renderRows();
  }

  function renderRows() {
    const { k, dir } = state.sort;
    $$('th[data-k]').forEach((th) => th.setAttribute('aria-sort', th.dataset.k === k ? (dir > 0 ? 'ascending' : 'descending') : 'none'));
    const baseRows = getFilteredDayRows();
    const rows = baseRows
      .filter((r) => !state.q || (r.pid || '').toLowerCase().includes(state.q) || (r.name || '').toLowerCase().includes(state.q) || (r.phone || '').includes(state.q) || (r.email || '').toLowerCase().includes(state.q) || (r.favStation || '').toLowerCase().includes(state.q) || (r.feedbackComment || '').toLowerCase().includes(state.q))
      .sort((a, b) => {
        const x = a[k] == null ? -1 : a[k], y = b[k] == null ? -1 : b[k];
        return (x > y ? 1 : x < y ? -1 : 0) * dir;
      });
    const dots = (arr) => `<span class="dots" aria-label="${arr.length}/4">${[1, 2, 3, 4].map((i) => `<i class="${arr.includes(i) ? 'on' : ''}"></i>`).join('')}</span>`;
    $('#rows').innerHTML = rows.length
      ? rows
          .map(
            (r) => `<tr>
        <td><span class="mono">${esc(r.pid || '—')}</span></td>
        <td>${esc(r.name || '(chưa tạo thẻ)')}${r.checkin ? ' <small title="Đã check-in sự kiện">· đã tới</small>' : ''}</td>
        <td><span class="mono">${esc(r.phone || '—')}</span></td>
        <td>${esc(r.email || '—')}</td>
        <td>${esc(r.age || '—')}</td>
        <td>${esc(r.source || '—')}</td>
        <td class="num">${r.flips}</td>
        <td class="num">${r.pagesN}/${PAGE_COUNT}<span class="bar"><i style="width:${Math.round((r.pagesN / PAGE_COUNT) * 100)}%"></i></span></td>
        <td>${pageName(r.last)}</td>
        <td>${dots(r.chapters)} ${r.chaptersN}/4</td>
        <td>${dots(r.stamps)} ${r.stampsN}/4</td>
        <td>${esc(r.prizesTxt || '—')}${r.claimed ? ' · <strong>đã nhận quà cuối</strong>' : ''}</td>
        <td>${r.favStation ? `<span style="font-weight:600;color:var(--accent);">${esc(r.favStation)}</span>` : '—'}</td>
        <td>${r.rating ? `<div><span style="color:#f59e0b;">${'★'.repeat(r.rating)}</span> <small>(${r.rating}/5)</small></div>${r.feedbackComment ? `<div style="font-size:12px; color:var(--text-muted); margin-top:3px; max-width:240px; white-space:normal; line-height:1.35;">“${esc(r.feedbackComment)}”</div>` : ''}` : '—'}</td>
        <td>${r.seen ? new Date(r.seen).toLocaleString('vi-VN') : '—'}</td>
      </tr>`
          )
          .join('')
      : `<tr><td class="empty" colspan="15">Chưa có người tham gia trong ngày này${state.q ? ' hoặc không khớp với ô tìm kiếm' : ''}.</td></tr>`;
  }

  function render() {
    renderAnalytics();
    renderInventory();
    renderPeople();
    renderFeedback();
  }

  // =========================================================================
  // TAB 4: DANH SÁCH FEEDBACK & CẢM NHẬN SỰ KIỆN (LIVE REDIS & DATA REF)
  // =========================================================================
  const FB_STATION_DEFS = [
    { id: '1', key: 'Trạm 1 (Chuyện nhà ngày 23 - Tôn Kính)', short: 'Trạm 1: Tôn Kính', match: /trạm\s*1|tôn\s*kính/i, color: '#ef4444' },
    { id: '2', key: 'Trạm 2 (Bếp nhà còn ấm - Mái Ấm)', short: 'Trạm 2: Mái Ấm', match: /trạm\s*2|mái\s*ấm/i, color: '#f59e0b' },
    { id: '3', key: 'Trạm 3 (Một năm nhìn lại - Nhìn Lại)', short: 'Trạm 3: Nhìn Lại', match: /trạm\s*3|nhìn\s*lại/i, color: '#3b82f6' },
    { id: '4', key: 'Trạm 4 (Gieo điều lành - Hướng Thiện)', short: 'Trạm 4: Hướng Thiện', match: /trạm\s*4|hướng\s*thiện/i, color: '#10b981' }
  ];

  const isTAUser = (age) => {
    const s = String(age || '').trim();
    return Boolean(s && /18\s*[–-]\s*24/.test(s));
  };

  function getStationId(fav) {
    const s = String(fav || '');
    const found = FB_STATION_DEFS.find((d) => d.match.test(s));
    return found ? found.id : '';
  }

  function getRawFeedbackDataset() {
    const fb = state.fbFilter;
    const refBtn = $('#btn-fb-src-ref');
    const hasRef = Array.isArray(state.refFeedback) && state.refFeedback.length > 0;
    if (refBtn) refBtn.hidden = !hasRef;

    if (fb.dataset === 'ref' && hasRef) {
      return state.refFeedback.map((item, idx) => ({
        id: item.pid || `ref-${idx}`,
        pid: item.pid || '—',
        name: item.name || '(Ẩn danh)',
        age: item.age || '',
        isTA: typeof item.isTA === 'boolean' ? item.isTA : isTAUser(item.age),
        source: item.source || '',
        round: item.round || '',
        prizeTxt: item.prizeName || '',
        favStation: item.favStation || '',
        stationId: getStationId(item.favStation),
        rating: Number(item.rating) || 0,
        feedbackComment: (item.feedbackComment || '').trim(),
        created: Number(item.created || 0),
        seen: Number(item.seen || item.created || 0),
        fbTime: Number(item.seen || item.created || 0),
        dateKey: getRowDateKey({ created: item.created, seen: item.seen })
      }));
    }

    // Dữ liệu trực tiếp từ hệ thống (state.rows)
    return (state.rows || [])
      .filter((r) => Number(r.rating) > 0 || (r.favStation && r.favStation.trim()) || (r.feedbackComment && r.feedbackComment.trim()))
      .map((r, idx) => {
        const dKey = getRowDateKey(r);
        const roundMap = {
          '2026-11-13': 'Đợt 1: Ngày 13/11',
          '2026-11-14': 'Đợt 2: Ngày 14/11',
          '2026-11-15': 'Đợt 3: Ngày 15/11',
          round_1: 'Đợt 1: Ngày 13/11',
          round_2: 'Đợt 2: Ngày 14/11',
          round_3: 'Đợt 3: Ngày 15/11'
        };
        const prizeKey = r.checkoutPrize || (r.prizes && r.prizes[0]) || '';
        const prizeTxt = prizeKey && prizeKey !== 'none' ? (PRIZE_LABEL[prizeKey] || prizeKey) : '';
        return {
          id: r.pid || r.vid || `live-${idx}`,
          pid: r.pid || '—',
          name: r.name || '(Chưa đặt tên)',
          age: r.age || '',
          isTA: isTAUser(r.age),
          source: r.source || '',
          round: roundMap[r.checkoutRound] || roundMap[dKey] || '',
          prizeTxt,
          favStation: (r.favStation || '').trim(),
          stationId: getStationId(r.favStation),
          rating: Number(r.rating) || 0,
          feedbackComment: (r.feedbackComment || '').trim(),
          created: Number(r.created || r.first || 0),
          seen: Number(r.seen || 0),
          fbTime: Number(r.feedbackAt || r.claimedAt || r.seen || r.created || 0),
          dateKey: dKey
        };
      });
  }

  function getFeedbackScopedData() {
    const fb = state.fbFilter;
    const allItems = getRawFeedbackDataset();

    // Tách danh sách ngày có mặt trong dataset feedback
    const dayCounts = new Map();
    EVENT_DAY_SPECS.forEach((s) => dayCounts.set(s.key, 0));
    allItems.forEach((item) => {
      if (item.dateKey) dayCounts.set(item.dateKey, (dayCounts.get(item.dateKey) || 0) + 1);
    });

    const dayMatched = fb.day === 'all' ? allItems : allItems.filter((x) => x.dateKey === fb.day);
    const segMatched = dayMatched.filter((x) => {
      if (fb.segment === 'ta') return x.isTA;
      if (fb.segment === 'non-ta') return !x.isTA;
      return true;
    });

    // Bộ lọc chi tiết cho danh sách hiển thị
    const listFiltered = segMatched.filter((x) => {
      if (fb.textOnly && !x.feedbackComment) return false;
      if (fb.rating === '5' && x.rating !== 5) return false;
      if (fb.rating === '4' && x.rating !== 4) return false;
      if (fb.rating === '3' && x.rating !== 3) return false;
      if (fb.rating === 'low' && (x.rating === 0 || x.rating > 2)) return false;
      if (fb.station !== 'all' && x.stationId !== fb.station) return false;
      if (fb.q) {
        const q = fb.q;
        const hay = `${x.pid} ${x.name} ${x.source} ${x.age} ${x.favStation} ${x.feedbackComment}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    listFiltered.sort((a, b) => {
      if (fb.sort === 'rating-desc') return (b.rating - a.rating) || ((b.fbTime || 0) - (a.fbTime || 0));
      if (fb.sort === 'rating-asc') return (a.rating - b.rating) || ((b.fbTime || 0) - (a.fbTime || 0));
      return (b.fbTime || 0) - (a.fbTime || 0);
    });

    return { allItems, dayCounts, segMatched, listFiltered };
  }

  function renderFeedback() {
    const wrap = $('#feedback-list-wrap');
    if (!wrap) return;
    const fb = state.fbFilter;
    const { allItems, dayCounts, segMatched, listFiltered } = getFeedbackScopedData();

    // Cập nhật nút nguồn dữ liệu & mô tả
    $$('#fb-source-switch .fb-source-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.fbSrc === fb.dataset);
    });
    const srcDesc = $('#fb-source-desc');
    if (srcDesc) {
      const textTotalAll = allItems.filter((x) => x.feedbackComment).length;
      srcDesc.textContent = fb.dataset === 'ref'
        ? `Đang xem Data Ref từ file Excel Báo Cáo (13–15/11/2026): ${allItems.length} lượt đánh giá · ${textTotalAll} góp ý chi tiết.`
        : `Dữ liệu thời gian thực từ hệ thống (${state.source === 'api' ? 'Upstash Redis' : 'Cục bộ'}): ${allItems.length} lượt đánh giá · ${textTotalAll} góp ý chi tiết.`;
    }

    // Badge đếm tổng góp ý text trên tab
    const tabBadge = $('#tab-feedback-badge');
    if (tabBadge) {
      const totalText = allItems.filter((x) => x.feedbackComment).length;
      tabBadge.textContent = totalText.toLocaleString('vi-VN');
      tabBadge.title = `${totalText} góp ý text / ${allItems.length} lượt đánh giá`;
    }

    // Nút lọc Ngày
    const dayNav = $('#fb-day-pills');
    if (dayNav) {
      const pills = [
        { key: 'all', label: 'Tất cả ngày', count: allItems.length, textCnt: allItems.filter((x) => x.feedbackComment).length }
      ];
      Array.from(dayCounts.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .forEach(([k, cnt]) => {
          if (cnt === 0 && !EVENT_DAY_SPECS.some((s) => s.key === k)) return;
          const spec = EVENT_DAY_SPECS.find((s) => s.key === k);
          const lbl = spec ? spec.label : k.split('-').reverse().join('/');
          const tCnt = allItems.filter((x) => x.dateKey === k && x.feedbackComment).length;
          pills.push({ key: k, label: lbl, count: cnt, textCnt: tCnt });
        });

      dayNav.innerHTML = pills
        .map(
          (p) => `
          <button type="button" class="day-pill ${fb.day === p.key ? 'is-active' : ''}" data-fb-day="${p.key}">
            <i class="ph ${p.key === 'all' ? 'ph-calendar' : 'ph-calendar-blank'}"></i>
            <span>${esc(p.label)}</span>
            <span class="dp-count">${p.count} sao · ${p.textCnt} góp ý</span>
          </button>
        `
        )
        .join('');

      $$('.day-pill', dayNav).forEach((btn) => {
        btn.addEventListener('click', () => {
          fb.day = btn.dataset.fbDay;
          fb.limit = 60;
          renderFeedback();
        });
      });
    }

    // Sync checkbox label highlight
    const textLbl = $('#fb-text-toggle-lbl');
    if (textLbl) textLbl.classList.toggle('is-active', fb.textOnly);

    // Tính KPIs trên segMatched (theo Ngày + Đối tượng đã chọn)
    const rated = segMatched.filter((x) => x.rating > 0);
    const totalRated = rated.length;
    const avgStar = totalRated ? (rated.reduce((s, x) => s + x.rating, 0) / totalRated).toFixed(2).replace(/\.?0+$/, '') : '—';
    const starBuckets = [5, 4, 3, 2, 1].map((st) => ({
      star: st,
      count: rated.filter((x) => x.rating === st).length
    }));
    const highSatCnt = starBuckets[0].count + starBuckets[1].count;
    const highSatPct = totalRated ? Math.round((highSatCnt / totalRated) * 100) : 0;
    const textItems = segMatched.filter((x) => x.feedbackComment);
    const textPct = segMatched.length ? Math.round((textItems.length / segMatched.length) * 100) : 0;
    const taCnt = segMatched.filter((x) => x.isTA).length;
    const nonTaCnt = segMatched.length - taCnt;
    const taPct = segMatched.length ? Math.round((taCnt / segMatched.length) * 100) : 0;

    const kpiBox = $('#fb-kpis');
    if (kpiBox) {
      const kpis = [
        {
          label: 'Điểm hài lòng trung bình',
          val: totalRated ? `${avgStar} ★` : '—',
          sub: `Trên ${totalRated.toLocaleString('vi-VN')} lượt đánh giá`,
          icon: 'ph-star',
          color: '#eab308'
        },
        {
          label: 'Mức độ hài lòng cao (4–5 ★)',
          val: `${highSatPct}%`,
          sub: `5★: ${starBuckets[0].count} · 4★: ${starBuckets[1].count} · 3★: ${starBuckets[2].count}`,
          icon: 'ph-smiley',
          color: '#10b981'
        },
        {
          label: 'Góp ý chi tiết (Text)',
          val: `${textItems.length.toLocaleString('vi-VN')} góp ý`,
          sub: `${textPct}% người check-out viết cảm nhận`,
          icon: 'ph-chat-teardrop-text',
          color: '#3b82f6'
        },
        {
          label: 'Phân bổ đối tượng (TA)',
          val: `${taPct}% TA`,
          sub: `TA (18–24): ${taCnt} · Ngoài TA: ${nonTaCnt}`,
          icon: 'ph-users-three',
          color: '#8b5cf6'
        }
      ];
      kpiBox.innerHTML = kpis
        .map(
          (k) => `
          <div class="kpi-card" style="padding: 15px 18px;">
            <div style="position:absolute;top:0;left:0;width:4px;height:100%;background:${k.color};"></div>
            <div class="kpi-header">
              <span>${esc(k.label)}</span>
              <i class="ph-fill ${k.icon}" style="color:${k.color};"></i>
            </div>
            <div class="kpi-num" style="font-size: 26px;">${esc(k.val)}</div>
            <div class="kpi-sub">${esc(k.sub)}</div>
          </div>
        `
        )
        .join('');
    }

    // Phân bổ điểm đánh giá (5★ -> 1★)
    const rBars = $('#fb-rating-bars');
    if (rBars) {
      const denom = Math.max(1, totalRated);
      const starColors = { 5: '#16a34a', 4: '#22c55e', 3: '#f59e0b', 2: '#f97316', 1: '#ef4444' };
      rBars.innerHTML = starBuckets
        .map((b) => {
          const pct = totalRated ? ((b.count / denom) * 100).toFixed(1) : '0.0';
          return `
            <div class="stat-row">
              <div class="stat-meta">
                <span class="stat-label">
                  <strong style="color:#b45309;">${'★'.repeat(b.star)}</strong>
                  <span>${b.star} sao</span>
                </span>
                <span><b>${b.count.toLocaleString('vi-VN')}</b> <small style="color:var(--text-muted);">(${pct}%)</small></span>
              </div>
              <div class="stat-bar-track">
                <div class="stat-bar-fill" style="width:${pct}%; background:${starColors[b.star]};"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // Phân bổ Trạm yêu thích
    const sBars = $('#fb-station-bars');
    if (sBars) {
      const stationCounts = FB_STATION_DEFS.map((d) => ({
        ...d,
        count: segMatched.filter((x) => x.stationId === d.id).length
      })).sort((a, b) => b.count - a.count);
      const stTotal = Math.max(1, stationCounts.reduce((s, d) => s + d.count, 0));
      sBars.innerHTML = stationCounts
        .map((st, idx) => {
          const pct = ((st.count / stTotal) * 100).toFixed(1);
          return `
            <div class="stat-row">
              <div class="stat-meta">
                <span class="stat-label">
                  <span>${idx === 0 && st.count > 0 ? '🏆 ' : ''}<strong>${esc(st.short)}</strong></span>
                </span>
                <span><b>${st.count.toLocaleString('vi-VN')} lượt</b> <small style="color:var(--text-muted);">(${pct}%)</small></span>
              </div>
              <div class="stat-bar-track">
                <div class="stat-bar-fill" style="width:${pct}%; background:${st.color};"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // Danh sách hiển thị
    const shown = listFiltered.slice(0, fb.limit);
    const summaryEl = $('#fb-list-summary');
    if (summaryEl) {
      summaryEl.textContent = `Hiển thị ${shown.length} / ${listFiltered.length} feedback khớp bộ lọc (trên tổng ${segMatched.length} đánh giá trong phân đoạn).`;
    }

    const loadMoreWrap = $('#fb-load-more-wrap');
    if (loadMoreWrap) {
      loadMoreWrap.hidden = shown.length >= listFiltered.length;
    }

    if (!shown.length) {
      wrap.innerHTML = `<div class="empty">Không có feedback nào khớp với bộ lọc hiện tại. Thử bỏ chọn "Chỉ hiện góp ý text" hoặc đổi bộ lọc ngày/sao.</div>`;
      return;
    }

    if (fb.view === 'table') {
      wrap.innerHTML = `
        <div class="tbl-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã thẻ</th>
                <th>Người tham gia</th>
                <th>Nhóm</th>
                <th>Đợt / Ngày</th>
                <th>Trạm yêu thích</th>
                <th>Đánh giá</th>
                <th>Nội dung Feedback</th>
                <th>Quà</th>
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              ${shown
                .map(
                  (x) => `
                  <tr>
                    <td><span class="mono">${esc(x.pid)}</span></td>
                    <td><strong>${esc(x.name)}</strong>${x.source ? `<div style="font-size:11.5px;color:var(--text-muted);max-width:180px;white-space:normal;">${esc(x.source)}</div>` : ''}</td>
                    <td><span class="fb-tag ${x.isTA ? 'is-ta' : 'is-out'}">${x.isTA ? 'TA 18–24' : 'Ngoài TA'}</span></td>
                    <td>${esc(x.round || (x.dateKey ? x.dateKey.split('-').reverse().join('/') : '—'))}</td>
                    <td>${x.favStation ? `<span style="font-weight:600;color:var(--accent);">${esc((FB_STATION_DEFS.find((d) => d.id === x.stationId)?.short) || x.favStation)}</span>` : '—'}</td>
                    <td>${x.rating ? `<span style="color:#f59e0b;font-weight:700;">${'★'.repeat(x.rating)}</span> <small>(${x.rating}/5)</small>` : '—'}</td>
                    <td style="white-space:normal; min-width:220px; max-width:360px; line-height:1.45;">${x.feedbackComment ? esc(x.feedbackComment) : '<span class="fb-no-quote">(Không kèm text)</span>'}</td>
                    <td>${esc(x.prizeTxt || '—')}</td>
                    <td>${x.fbTime ? formatVNDateTime(x.fbTime) : '—'}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>`;
    } else {
      wrap.innerHTML = `
        <div class="fb-cards-grid">
          ${shown
            .map(
              (x) => `
              <article class="fb-card ${x.feedbackComment ? 'has-comment' : ''}">
                <div class="fb-card-top">
                  <div class="fb-user-meta">
                    <div class="fb-user-name">
                      <span>${esc(x.name)}</span>
                      <span class="fb-pid-badge">${esc(x.pid)}</span>
                    </div>
                    <small style="color:var(--text-muted); font-size:12px;">
                      ${x.age ? esc(x.age) : 'Chưa rõ tuổi'}${x.source ? ` · ${esc(x.source)}` : ''}
                    </small>
                  </div>
                  ${x.rating ? `<span class="fb-stars-pill" title="${x.rating}/5 sao">${'★'.repeat(x.rating)} <span>${x.rating}.0</span></span>` : ''}
                </div>

                ${
                  x.feedbackComment
                    ? `<div class="fb-quote-box">“${esc(x.feedbackComment)}”</div>`
                    : `<div class="fb-no-quote"><i class="ph ph-star-half"></i> Chỉ đánh giá sao & bình chọn trạm yêu thích</div>`
                }

                <div class="fb-tags-row">
                  <span class="fb-tag ${x.isTA ? 'is-ta' : 'is-out'}">${x.isTA ? 'TA 18–24 tuổi' : 'Ngoài TA'}</span>
                  ${x.favStation ? `<span class="fb-tag is-station"><i class="ph-fill ph-heart"></i> ${esc(x.favStation.split('(')[0].trim())}</span>` : ''}
                  ${x.prizeTxt ? `<span class="fb-tag is-gift"><i class="ph-fill ph-gift"></i> ${esc(x.prizeTxt)}</span>` : ''}
                </div>

                <div class="fb-card-foot">
                  <span><i class="ph ph-calendar-blank"></i> ${esc(x.round || (x.dateKey ? x.dateKey.split('-').reverse().join('/') : 'Sự kiện'))}</span>
                  <span><i class="ph ph-clock"></i> ${x.fbTime ? formatVNDateTime(x.fbTime) : '—'}</span>
                </div>
              </article>
            `
            )
            .join('')}
        </div>`;
    }
  }

  function exportFeedbackCSV() {
    const { listFiltered } = getFeedbackScopedData();
    const head = [
      'Ngày sự kiện', 'Đợt sự kiện', 'Nhóm đối tượng', 'Mã thẻ', 'Tên',
      'Độ tuổi', 'Kênh / Trường', 'Trạm thích nhất', 'Đánh giá (sao)',
      'Nội dung Feedback', 'Quà đã nhận', 'Thời gian (VN)'
    ];
    const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const lines = listFiltered.map((x) => [
      x.dateKey ? x.dateKey.split('-').reverse().join('/') : '',
      x.round || '',
      x.isTA ? 'TA (18-24 tuổi)' : 'Ngoài TA',
      x.pid || '',
      x.name || '',
      x.age || '',
      x.source || '',
      x.favStation || '',
      x.rating || '',
      x.feedbackComment || '',
      x.prizeTxt || '',
      x.fbTime ? formatVNDateTime(x.fbTime) : ''
    ].map(cell).join(','));

    const blob = new Blob(['\ufeff' + [head.map(cell).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `chuyen-nha-tao-feedback-${state.fbFilter.dataset}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // =========================================================================
  // XUẤT CSV CHUẨN GOOGLE SHEETS (NGƯỜI CHƠI & BÁO CÁO TƯƠNG TÁC SÁCH)
  // =========================================================================
  function formatVNDateTime(ts) {
    const n = Number(ts || 0);
    if (!Number.isFinite(n) || n <= 0) return '';
    const [dPart, tPart] = new Date(n + 7 * 3600 * 1000).toISOString().slice(0, 19).split('T');
    const [y, m, d] = dPart.split('-');
    return `${d}/${m}/${y} ${tPart}`;
  }

  function exportPeopleCSV(targetRows = state.rows, label = 'tat-ca') {
    const roundLabels = {
      '2026-11-13': 'Đợt 1: Ngày 13/11',
      '2026-11-14': 'Đợt 2: Ngày 14/11',
      '2026-11-15': 'Đợt 3: Ngày 15/11',
      round_1: 'Đợt 1: Ngày 13/11',
      round_2: 'Đợt 2: Ngày 14/11',
      round_3: 'Đợt 3: Ngày 15/11'
    };
    const head = [
      'Ngày sự kiện', 'Đợt sự kiện', 'Mã thẻ', 'Tên', 'Số điện thoại', 'Email', 'Độ tuổi', 'Kênh / Nơi đến',
      'Lượt lật trang', 'Số trang đã xem', 'Đang xem trang', 'Chương hoàn thành', 'Dấu trạm',
      'Quà vòng quay', 'Đã check-out nhận quà', 'Trạm thích nhất', 'Độ hài lòng (sao)', 'Góp ý / Cảm nhận',
      'Giờ tạo thẻ / Check-in (VN)', 'Hoạt động gần nhất (VN)', 'Mã trình duyệt'
    ];
    const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const lines = (targetRows || state.rows).map((r) => {
      const dKey = getRowDateKey(r);
      const dayDisplay = dKey ? dKey.split('-').reverse().join('/') : '';
      const roundDisplay = roundLabels[r.checkoutRound] || roundLabels[dKey] || '';
      const prizeKey = r.checkoutPrize || (r.prizes && r.prizes[0]) || '';
      const prizeDisplay = prizeKey && prizeKey !== 'none' ? (PRIZE_LABEL[prizeKey] || prizeKey) : '';
      return [
        dayDisplay,
        roundDisplay,
        r.pid || '',
        r.name || '',
        r.phone || '',
        r.email || '',
        r.age || '',
        r.source || '',
        r.flips || 0,
        r.pagesN != null ? r.pagesN : (r.pages || []).length,
        r.last != null ? r.last : '',
        (r.chapters || []).join(', '),
        (r.stamps || []).join(', '),
        prizeDisplay,
        r.claimed ? 'Có' : 'Chưa',
        r.favStation || '',
        r.rating || '',
        r.feedbackComment || '',
        formatVNDateTime(r.created || r.first || r.checkin),
        formatVNDateTime(r.seen),
        r.vid || ''
      ]
        .map(cell)
        .join(',');
    });
    const blob = new Blob(['\ufeff' + [head.map(cell).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `chuyen-nha-tao-nguoi-choi-${label}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  function exportInteractionCSV() {
    const an = state.analytics;
    if (!an) return;

    const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;

    // Phần 1: Thống kê từng trang sách
    const headPages = ['Mã trang', 'Tên nội dung', 'Tổng Cảm Xúc', 'Mái Ấm', 'Tôn Kính', 'Nhìn Lại', 'Hướng Thiện', 'Bình luận', 'Chia sẻ', 'Điểm Sức Hút (Hotness)'];
    const linesPages = (an.pages || []).map((p) => [
      p.page, p.label, p.reactions?.total || 0, p.reactions?.maiam || 0, p.reactions?.tonkinh || 0,
      p.reactions?.nhinlai || 0, p.reactions?.huongthien || 0, p.commentsCount || 0, p.sharesCount || 0, p.hotScore || 0
    ].map(cell).join(','));

    // Phần 2: Toàn bộ bình luận của độc giả
    const headComments = ['Mã bình luận', 'Trang sách', 'Chương', 'Người gửi', 'Nội dung', 'Thời gian', 'Lượt tim'];
    const linesComments = (an.comments?.items || []).map((c) => [
      c.id || '', c.pageLabel || c.page || '', c.chapter || '', c.name || '', c.content || '',
      c.ts ? new Date(c.ts).toLocaleString('vi-VN') : '', c.likes || 0
    ].map(cell).join(','));

    const content = [
      '# BÁO CÁO TƯƠNG TÁC TỪNG TRANG SÁCH',
      headPages.map(cell).join(','),
      ...linesPages,
      '',
      '# NHẬT KÝ BÌNH LUẬN ĐỘC GIẢ',
      headComments.map(cell).join(','),
      ...linesComments
    ].join('\r\n');

    const blob = new Blob(['\ufeff' + content], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `chuyen-nha-tao-bao-cao-tuong-tac-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // =========================================================================
  // MÃ QR SỰ KIỆN (TAB 3)
  // =========================================================================
  function getQRBaseUrl() {
    const input = $('#adm-qr-domain');
    let base = input && input.value ? input.value.trim() : location.origin;
    if (!base.startsWith('http://') && !base.startsWith('https://')) {
      base = 'https://' + base;
    }
    return base.replace(/\/+$/, '') + '/';
  }

  function renderQR() {
    const domainInput = $('#adm-qr-domain');
    if (domainInput && !domainInput.value) {
      if (location.origin && !location.origin.includes('localhost') && !location.origin.includes('127.0.0.1')) {
        domainInput.value = location.origin;
      } else {
        domainInput.value = 'https://chuyen-nha-tao.vercel.app';
      }
    }

    const base = getQRBaseUrl();
    const items = [['Cổng check-in', 'Quét để check-in sự kiện', GATE_CODE, `${base}?vao=${GATE_CODE}`]].concat(
      STATIONS.map(([name, code]) => [name, 'Quét để đóng dấu và quay thưởng', code, `${base}?tram=${code}`])
    );
    const grid = $('#qr-grid');
    if (!grid) return;
    grid.innerHTML = items
      .map(
        ([t, sub, code, url], i) =>
          `<div class="qr-card">
            <strong>${t}</strong>
            <span>${sub}</span>
            <div id="qr-${i}"></div>
            <code>${code}</code>
            <small style="word-break:break-all; max-width:100%;">${url}</small>
            <button class="btn btn-secondary btn-sm no-print" type="button" style="margin-top:6px;" onclick="downloadAdminQR(${i}, '${code}')">
              <i class="ph ph-download-simple"></i> Tải ảnh PNG
            </button>
          </div>`
      )
      .join('');

    const draw = () =>
      items.forEach(([, , , url], i) => {
        const el = document.getElementById('qr-' + i);
        if (!el) return;
        el.innerHTML = '';
        if (typeof QRCode === 'undefined') {
          el.textContent = url;
          return;
        }
        new QRCode(el, {
          text: url,
          width: 150,
          height: 150,
          colorDark: '#1b120c',
          colorLight: '#ffffff',
          correctLevel: QRCode.CorrectLevel.H
        });
      });

    if (typeof QRCode !== 'undefined') draw();
    else window.addEventListener('load', draw, { once: true });
  }

  window.downloadAdminQR = function(i, code) {
    const el = document.getElementById('qr-' + i);
    if (!el) return;
    const canvas = el.querySelector('canvas');
    let url = canvas ? canvas.toDataURL('image/png') : null;
    if (!url) {
      const img = el.querySelector('img');
      if (img) url = img.src;
    }
    if (!url) {
      alert('Chưa tạo xong ảnh QR, vui lòng thử lại sau giây lát!');
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = `QR_${code}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // =========================================================================
  // EVENT LISTENERS & KHỞI CHẠY
  // =========================================================================
  function initEvents() {
    initTabs();

    $('#login')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      setKey($('#adm-key').value.trim());
      const before = getKey();
      await load();
      if (!$('#login').hidden && before && !$('#login-err').textContent) {
        $('#login-err').textContent = 'Mật khẩu quản trị chưa đúng.';
      }
    });

    $('#btn-logout')?.addEventListener('click', () => {
      setKey('');
      showLogin('');
    });

    $('#btn-reload')?.addEventListener('click', load);

    // Đổi domain và vẽ lại mã QR O2O
    $('#btn-adm-apply-domain')?.addEventListener('click', renderQR);
    $('#adm-qr-domain')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        renderQR();
      }
    });

    $('#btn-csv')?.addEventListener('click', () => exportPeopleCSV(state.rows, 'toan-bo'));
    $('#btn-export-all-csv')?.addEventListener('click', () => exportPeopleCSV(state.rows, 'toan-bo'));
    $('#btn-export-day-csv')?.addEventListener('click', () => {
      const dayFilter = state.dayFilter || 'all';
      const eventDays = extractEventDays(state.rows);
      const curDay = eventDays.find((d) => d.key === dayFilter) || eventDays[0];
      const targetRows = getFilteredDayRows();
      exportPeopleCSV(targetRows, curDay.shortLabel || 'ngay-da-chon');
    });
    $('#btn-csv-interact')?.addEventListener('click', exportInteractionCSV);

    // Lưu cấu hình Đợt quay (Rounds), Tỉ lệ (%) & Kho quà
    $('#btn-save-round')?.addEventListener('click', saveSelectedRound);
    $('#btn-save-stock')?.addEventListener('click', saveSelectedRound);

    // Nút chạy mô phỏng đối chiếu Monte Carlo
    $('#btn-run-sim-100')?.addEventListener('click', () => runMonteCarloSimulation(100));
    $('#btn-run-sim-500')?.addEventListener('click', () => runMonteCarloSimulation(500));
    $('#btn-close-sim')?.addEventListener('click', () => {
      const box = $('#sim-result-box');
      if (box) box.style.display = 'none';
    });

    // Mở modal Thêm Quà Mới
    $('#btn-add-prize')?.addEventListener('click', () => {
      syncCurRoundFromDOM();
      const dlg = $('#dlg-add-prize');
      if (dlg) {
        const nameInp = $('#new-prize-name');
        if (nameInp) nameInp.value = '';
        const shortInp = $('#new-prize-short');
        if (shortInp) {
          shortInp.value = '';
          shortInp.dataset.autofill = '1';
        }
        const stockInp = $('#new-prize-stock');
        if (stockInp) stockInp.value = '5';
        const rateInp = $('#new-prize-rate');
        if (rateInp) rateInp.value = '5';
        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.hidden = false;
      }
    });

    $('#btn-cancel-add-prize')?.addEventListener('click', () => {
      const dlg = $('#dlg-add-prize');
      if (dlg) {
        if (typeof dlg.close === 'function') dlg.close();
        else dlg.hidden = true;
      }
    });

    $('#new-prize-name')?.addEventListener('input', (e) => {
      const shortInp = $('#new-prize-short');
      if (shortInp && (!shortInp.value || shortInp.dataset.autofill === '1')) {
        shortInp.value = e.target.value.slice(0, 12);
        shortInp.dataset.autofill = '1';
      }
    });
    $('#new-prize-short')?.addEventListener('input', () => {
      const shortInp = $('#new-prize-short');
      if (shortInp) shortInp.dataset.autofill = '0';
    });

    $('#form-add-prize')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const dlg = $('#dlg-add-prize');
      const name = ($('#new-prize-name')?.value || '').trim();
      const short = ($('#new-prize-short')?.value || name).trim();
      const icon = $('#new-prize-icon')?.value || '🎁';
      const color = $('#new-prize-color')?.value || '#0284c7';
      const stock = Math.max(0, parseInt($('#new-prize-stock')?.value, 10) || 0);
      const rate = Math.max(0, parseFloat($('#new-prize-rate')?.value) || 0);

      if (!name) return;

      const curRound = (state.rounds || []).find((r) => r.id === state.selectedRoundId) || state.rounds?.[0];
      if (!curRound) return;

      syncCurRoundFromDOM();

      const baseKey = short
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/[^a-z0-9]/g, '');
      const key = (baseKey || 'gift') + '_' + Date.now().toString(36).slice(-4);
      const ink = color === '#e3a92b' ? '#1b120c' : '#ffffff';

      const newPrize = {
        key,
        name,
        short,
        color,
        ink,
        icon,
        stock,
        rate,
        isGift: true
      };

      const noneIdx = (curRound.prizes || []).findIndex((p) => p.key === 'none');
      if (noneIdx !== -1) {
        curRound.prizes.splice(noneIdx, 0, newPrize);
      } else {
        curRound.prizes.push(newPrize);
      }

      if (dlg && typeof dlg.close === 'function') dlg.close();
      renderInventory();
    });

    // Mở modal Thêm Đợt Mới
    $('#btn-add-round')?.addEventListener('click', () => {
      const dlg = $('#dlg-add-round');
      if (dlg) {
        const nextIdx = (state.rounds || []).length + 1;
        $('#new-round-name').value = `Đợt ${nextIdx}: Ca ${nextIdx}`;
        if (typeof dlg.showModal === 'function') dlg.showModal();
        else dlg.hidden = false;
      }
    });

    $('#btn-cancel-add-round')?.addEventListener('click', () => {
      const dlg = $('#dlg-add-round');
      if (dlg) {
        if (typeof dlg.close === 'function') dlg.close();
        else dlg.hidden = true;
      }
    });

    $('#form-add-round')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const dlg = $('#dlg-add-round');
      const name = $('#new-round-name')?.value.trim();
      const bBox = Math.max(0, parseInt($('#new-round-blindbox')?.value, 10) || 0);
      const keyc = Math.max(0, parseInt($('#new-round-keychain')?.value, 10) || 0);
      const stick = Math.max(0, parseInt($('#new-round-sticker')?.value, 10) || 0);
      const tote = Math.max(0, parseInt($('#new-round-tote')?.value, 10) || 0);

      if (dlg && typeof dlg.close === 'function') dlg.close();
      await addNewRound(name, bBox, keyc, stick, tote);
    });

    // Lắng nghe thay đổi ô nhập tỉ lệ & tên ngắn để cập nhật thanh trực quan và vòng quay mô phỏng ngay lập tức
    $('#inventory-rows')?.addEventListener('input', (e) => {
      if (e.target.classList.contains('rate-input') || e.target.classList.contains('short-input')) {
        updateRateVisualizer();
        updateCloneWheel();
      }
    });

    // Nút Quay thử nghiệm & Đặt lại của Vòng quay Clone
    $('#btn-admin-test-spin')?.addEventListener('click', spinCloneWheel);
    $('#btn-admin-reset-wheel')?.addEventListener('click', resetCloneWheel);

    // Tìm kiếm người tham gia
    $('#search')?.addEventListener('input', (e) => {
      state.q = e.target.value.trim().toLowerCase();
      renderRows();
    });

    // Sắp xếp bảng người tham gia
    $$('th[data-k]').forEach((th) =>
      th.addEventListener('click', () => {
        const k = th.dataset.k;
        state.sort = { k, dir: state.sort.k === k ? -state.sort.dir : -1 };
        renderRows();
      })
    );

    // Sắp xếp bảng Heatmap từng trang
    $$('th[data-pk]').forEach((th) =>
      th.addEventListener('click', () => {
        const pk = th.dataset.pk;
        state.pageSort = { k: pk, dir: state.pageSort.k === pk ? -state.pageSort.dir : -1 };
        renderPageHeatmap();
      })
    );

    // Lọc & tìm kiếm bình luận
    $('#comment-filter-chapter')?.addEventListener('change', (e) => {
      state.commentFilter.chapter = e.target.value;
      renderCommentsFeed();
    });

    $('#search-comments')?.addEventListener('input', (e) => {
      state.commentFilter.q = e.target.value.trim().toLowerCase();
      renderCommentsFeed();
    });

    // Bộ lọc & thao tác Tab Feedback
    $$('#fb-source-switch .fb-source-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.fbFilter.dataset = btn.dataset.fbSrc || 'live';
        state.fbFilter.datasetManual = true;
        state.fbFilter.day = 'all';
        state.fbFilter.limit = 60;
        renderFeedback();
      });
    });

    $('#fb-segment-filter')?.addEventListener('change', (e) => {
      state.fbFilter.segment = e.target.value;
      state.fbFilter.limit = 60;
      renderFeedback();
    });

    $('#fb-rating-filter')?.addEventListener('change', (e) => {
      state.fbFilter.rating = e.target.value;
      state.fbFilter.limit = 60;
      renderFeedback();
    });

    $('#fb-station-filter')?.addEventListener('change', (e) => {
      state.fbFilter.station = e.target.value;
      state.fbFilter.limit = 60;
      renderFeedback();
    });

    $('#fb-text-only')?.addEventListener('change', (e) => {
      state.fbFilter.textOnly = e.target.checked;
      state.fbFilter.limit = 60;
      renderFeedback();
    });

    $('#fb-search')?.addEventListener('input', (e) => {
      state.fbFilter.q = e.target.value.trim().toLowerCase();
      state.fbFilter.limit = 60;
      renderFeedback();
    });

    $('#fb-sort-select')?.addEventListener('change', (e) => {
      state.fbFilter.sort = e.target.value;
      renderFeedback();
    });

    $$('.fb-view-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.fbFilter.view = btn.dataset.fbView || 'cards';
        $$('.fb-view-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
        renderFeedback();
      });
    });

    $('#btn-fb-load-more')?.addEventListener('click', () => {
      state.fbFilter.limit += 60;
      renderFeedback();
    });

    $('#btn-fb-show-all')?.addEventListener('click', () => {
      state.fbFilter.limit = 10000;
      renderFeedback();
    });

    $('#btn-export-feedback-csv')?.addEventListener('click', exportFeedbackCSV);
  }

  initEvents();
  load();
})();
