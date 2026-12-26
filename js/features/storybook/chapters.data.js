/**
 * Dữ liệu 4 chương sách điện tử Chuyện Nhà Táo và cấu hình phân trang động
 */

export const CHAPTERS = [
  {
    id: 1,
    short: 'Mái ấm',
    title: 'Gìn giữ mái ấm và hòa thuận',
    meaning: 'Giữ ấm một mái nhà',
    icon: 'house-line',
    locked: false,
    badge: {
      name: 'Huy hiệu Mái Ấm',
      desc: 'Giữ lửa bằng sự lắng nghe và bao dung.',
      img: 'images/huychuong/huychuong2.webp'
    },
    // Danh sách 9 trang ảnh chương 1 (trang 4 đến 8 kể sự tích Ông Táo)
    pages: [
      'images/sach/Trang1.webp',
      'images/sach/Trang2.webp',
      'images/sach/Trang3.webp',
      'images/sach/c1_trang4_v4.webp',
      'images/sach/c1_trang5_v3.webp',
      'images/sach/c1_trang6_v3.webp',
      'images/sach/c1_trang7_v4.webp',
      'images/sach/c1_trang8_v4.webp',
      'images/sach/Trang5.webp'
    ]
  },
  {
    id: 2,
    short: 'Tôn kính',
    title: 'Thành kính và tôn kính cội nguồn',
    meaning: 'Trân trọng cội nguồn',
    icon: 'flower-lotus',
    locked: false,
    badge: {
      name: 'Huy hiệu Nhìn Lại',
      desc: 'Dám nhìn lại thật lòng mình để sống tốt hơn.',
      img: 'images/huychuong/huychuong1.webp'
    },
    // Danh sách 5 trang ảnh chương 2
    pages: [
      'images/sach/c2_trang1_v5.webp',
      'images/sach/c2_trang2_v2.webp',
      'images/sach/c2_trang3_v2.webp',
      'images/sach/c2_trang4_v5.webp',
      'images/sach/c2_trang5_v5.webp'
    ]
  },
  {
    id: 3,
    short: 'Nhìn lại',
    title: 'Tự soi xét và nhìn lại bản thân',
    meaning: 'Nhìn lại chính mình',
    icon: 'sparkle',
    locked: false,
    badge: {
      name: 'Huy hiệu Tôn Kính',
      desc: 'Trân trọng cội nguồn và thành kính với tổ tiên.',
      img: 'images/huychuong/huychuong3.webp'
    },
    // Danh sách 5 trang ảnh chương 3
    pages: [
      'images/sach/c3_trang1.webp',
      'images/sach/c3_trang2_v4.webp',
      'images/sach/c3_trang3.webp',
      'images/sach/c3_trang4.webp',
      'images/sach/c3_trang5_v4.webp'
    ]
  },
  {
    id: 4,
    short: 'Hướng thiện',
    title: 'Khát vọng vươn lên và hướng thiện',
    meaning: 'Mang điều thiện đi tiếp',
    icon: 'fish',
    locked: false,
    badge: {
      name: 'Huy hiệu Hướng Thiện',
      desc: 'Mang tâm thiện và ước mong tốt đẹp đi tiếp sang năm mới.',
      img: 'images/huychuong/huychuong4.webp'
    },
    // Danh sách 5 trang ảnh chương 4
    pages: [
      'images/sach/c4_trang1_v5.webp',
      'images/sach/c4_trang2.webp',
      'images/sach/c4_trang3.webp',
      'images/sach/c4_trang4.webp',
      'images/sach/c4_trang5.webp'
    ]
  }
];

export const ROMAN = ['I', 'II', 'III', 'IV'];

// Cấu trúc phân trang động (tự động tính dựa trên số trang ảnh của từng chương)
export const P = {
  cover: 0,
  intro: 1,
  toc: 2,
  art: (i) => CHAPTERS[i]?.startPage ?? 3,
  text: (i) => CHAPTERS[i]?.startPage ?? 3,
  game: (i) => CHAPTERS[i]?.badgePage ?? 8,
  badge: (i) => CHAPTERS[i]?.badgePage ?? 8,
  summary: 15,
  event: 16,
  back: 17,
  count: 18
};

/**
 * Tính toán chỉ số trang của từng chương và tổng số trang sách
 */
export function computePagination() {
  let cur = 3; // bắt đầu sau cover(0), intro(1), toc(2)
  CHAPTERS.forEach((c) => {
    c.startPage = cur;
    if (c.pages && c.pages.length > 0) {
      c.imagePages = c.pages.map((_, idx) => cur + idx);
      cur += c.pages.length;
      c.badgePage = cur;
      c.endPage = cur;
      cur += 1;
    } else {
      c.imagePages = [];
      c.lockedPage = cur;
      cur += 1;
      c.badgePage = cur;
      c.endPage = cur;
      cur += 1;
    }
  });

  P.summary = cur;
  P.event = cur + 1;
  P.back = cur + 2;
  P.count = cur + 3;
}

// Khởi chạy tính toán ngay khi module nạp
computePagination();

/**
 * Mã cố định của từng trang, dùng cho cảm xúc, bình luận, chia sẻ và thống kê.
 * Trang chèn thêm nhận mã mới (từ 29 trở đi), trang cũ giữ mã cũ
 * để dữ liệu đã lưu không bị lệch sang trang khác.
 * Thứ tự trong bảng là thứ tự trang trong sách. Phải khớp với PAGE_META trong admin.js và api/admin.js.
 */
const PAGE_IDS = [
  0, 1, 2,                              // bìa, lời mở đầu, mục lục
  3, 4, 5, 6, 30, 31, 32, 33, 7, 8,     // chương 1: 9 trang + huy hiệu
  9, 10, 29, 11, 12, 13,                // chương 2: 5 trang + huy hiệu
  14, 15, 16, 17, 18, 19,               // chương 3: 5 trang + huy hiệu
  20, 21, 22, 23, 24, 25,               // chương 4: 5 trang + huy hiệu
  26, 27, 28                            // tổng kết, sự kiện, bìa sau
];
P.id = (p) => (PAGE_IDS[p] === undefined ? p : PAGE_IDS[p]);

export const chapterOfPage = (p) => {
  for (let i = 0; i < CHAPTERS.length; i++) {
    const c = CHAPTERS[i];
    if (typeof c.startPage === 'number' && typeof c.endPage === 'number') {
      if (p >= c.startPage && p <= c.endPage) return i;
    }
  }
  return null;
};

export const folio = (n) => `<span class="pg-folio" aria-hidden="true">${n}</span>`;

export function pageLabel(p) {
  if (p === P.cover) return 'Bìa sách';
  if (p === P.back) return 'Bìa sau';
  const ch = chapterOfPage(p);
  if (ch !== null) {
    const c = CHAPTERS[ch];
    if (p === c.badgePage) return `Chương ${ROMAN[ch]}: ${c.short} · Huy hiệu`;
    if (c.locked) return `Chương ${ROMAN[ch]}: ${c.short} · Đang biên soạn`;
    const imgIdx = c.imagePages ? c.imagePages.indexOf(p) : -1;
    if (imgIdx >= 0) return `Chương ${ROMAN[ch]}: ${c.short} · Trang ${imgIdx + 1}/${c.pages.length}`;
    return `Chương ${ROMAN[ch]}: ${c.short}`;
  }
  const where = p <= P.toc ? (p === 1 ? 'Lời mở đầu' : 'Mục lục') : 'Tổng kết';
  return `${where} · Trang ${p}/${P.count - 2}`;
}
