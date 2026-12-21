/* ==============================================================
   3-truc-tiep.js  ·  KHỐI 3: Mục "Trực tiếp"
   --------------------------------------------------------------
   Chức năng của đề: 3, 4, 5, 6. Làm thêm A (nhiều chất lượng) và B (đếm người xem).

   File này làm 5 việc:
     1. Cứ 5 giây hỏi máy chủ: "có ai đang phát không?"
        - Có  → hiện video, nhãn "Đang phát", chấm đỏ trên nút mục.
        - Không → hiện màn chờ "Chưa có ai phát".
     2. Chỉ phát video khi bạn đang mở mục Trực tiếp
        (rời mục thì tạm dừng cho đỡ tốn mạng).
     3. Ô YouTube: dán link buổi live → hiện khung YouTube ngay trên trang
        (giống trang 11 của Project3.pdf).
     4. (Làm thêm A) Nếu máy chủ đang tạo bản 720p/480p/360p của livestream
        (danh sách chung /live/stream.m3u8 còn mới) thì phát danh sách đó và
        hiện nút chọn chất lượng: Tự động / 720p / 480p / 360p.
        Không có thì phát bản gốc /live/stream/index.m3u8 như trước.
     5. (Làm thêm B) Đếm người xem:
        - Khi bạn ĐANG XEM THẬT (mục Trực tiếp đang mở, tab đang hiện, video
          đang chạy), trang gửi một "nhịp" GET /dem-xem?id=<mã> mỗi 10 giây.
          Mã là chuỗi ngẫu nhiên tạo mới mỗi lần mở trang.
        - Máy chủ đếm số mã khác nhau trong 30 giây gần nhất, ghi ra
          /so-lieu/nguoi-xem.json. Trang đọc file đó và hiện "👁 N người đang xem".
        - Máy chủ chưa có bộ đếm (không có file, hoặc file cũ) → không hiện gì.

   Cách biết "có ai đang phát": khi OBS phát, máy chủ ghi lại file
   /live/stream/index.m3u8 vài giây một lần. File còn mới (sửa trong
   vòng 20 giây) nghĩa là đang phát. Không có file, hoặc file đã cũ,
   nghĩa là không ai phát. Cách này dùng cho cả danh sách chung ở việc 4.
   ============================================================== */

(function () {
  'use strict';

  /* ---------- 1. CÀI ĐẶT ---------- */

  var NGUON_LIVE   = '/live/stream/index.m3u8';  // bản gốc: đúng chất lượng OBS gửi lên
  var NGUON_NHIEU  = '/live/stream.m3u8';        // (A) danh sách chung 720p/480p/360p (nginx tạo, hls_variant)
  var KIEM_TRA_MOI = 5000;                       // hỏi máy chủ mỗi 5 giây
  var COI_LA_CU    = 20;                         // file không đổi quá 20 giây = đã ngừng phát

  var DEM_XEM      = '/dem-xem';                 // (B) nơi gửi nhịp "tôi đang xem"
  var SO_NGUOI_XEM = '/so-lieu/nguoi-xem.json';  // (B) kết quả đếm do máy chủ ghi
  var NHIP_XEM     = 10000;                      // (B) gửi nhịp mỗi 10 giây
  var SO_LIEU_CU   = 30;                         // (B) file kết quả cũ quá 30 giây = bộ đếm không chạy

  var oTrangThai = document.getElementById('trang-thai-live');
  var chamTrenNut = document.getElementById('cham-live');
  var vungPhat   = document.getElementById('vung-phat-live');
  var manCho     = document.getElementById('man-cho-live');
  var hangChatLuong = document.getElementById('dong-chat-luong-live');
  var hopNut     = document.getElementById('nut-chat-luong-live');
  var oThongTin  = document.getElementById('thong-tin-live');
  var oNguoiXem  = document.getElementById('nguoi-xem-live');

  var dangPhat = null;        // null = chưa biết, true = có người phát, false = không
  var nguonDangDung = null;   // NGUON_LIVE hoặc NGUON_NHIEU (null = chưa nạp gì)
  var dangChon = 0;           // (A) 0 = Tự động; 720 / 480 / 360 = chọn tay
  var daNapXong = false;      // (A) video đã nạp xong danh sách chất lượng chưa

  // Trình phát (nếu tải được Video.js). Cài đặt vhs giống mục Video có sẵn,
  // để chọn được chất lượng khi máy chủ có nhiều bản.
  var trinhPhat = window.videojs
    ? videojs('trinh-phat-live', {
        fluid: true,
        liveui: true,
        html5: {
          vhs: { overrideNative: true, limitRenditionByPlayerDimensions: false },
          nativeAudioTracks: false,
          nativeVideoTracks: false
        }
      })
    : null;

  function mucDangMo() {
    return !document.getElementById('muc-truc-tiep').hidden;
  }

  function phat() {
    if (!trinhPhat) return;
    var p = trinhPhat.play();
    if (p && p.catch) p.catch(function () { /* trình duyệt chặn tự phát: bỏ qua, bạn bấm ▶ là được */ });
  }


  /* ---------- 2. HỎI MÁY CHỦ: CÓ AI ĐANG PHÁT KHÔNG? ---------- */

  // File còn mới không? (dựa vào giờ sửa file và giờ của máy chủ, không lệch giờ máy bạn)
  function conMoi(duongDan) {
    return fetch(duongDan, { method: 'HEAD', cache: 'no-store' })
      .then(function (traLoi) {
        if (!traLoi.ok) return false;                          // không có file
        var lucSua  = Date.parse(traLoi.headers.get('Last-Modified'));
        var bayGio  = Date.parse(traLoi.headers.get('Date'));
        if (isNaN(lucSua) || isNaN(bayGio)) return true;
        return (bayGio - lucSua) / 1000 < COI_LA_CU;
      })
      .catch(function () { return false; });                   // mất kết nối → coi như không có
  }

  function kiemTra() {
    conMoi(NGUON_LIVE)
      .then(function (coPhat) {
        // Chỉ hỏi danh sách nhiều chất lượng khi đang có người phát
        return coPhat ? conMoi(NGUON_NHIEU).then(function (coNhieu) { return [true, coNhieu]; })
                      : [false, false];
      })
      .then(function (kq) {
        datTrangThai(kq[0], kq[1]);
        docSoNguoiXem();
      });
  }

  function datTrangThai(coPhat, coNhieu) {
    if (coPhat !== dangPhat) {
      dangPhat = coPhat;
      oTrangThai.textContent = coPhat ? 'Đang phát' : 'Chưa có ai phát';
      oTrangThai.className = 'nhan-trang-thai ' + (coPhat ? 'dang-phat' : 'chua-phat');
      chamTrenNut.hidden = !coPhat;
      vungPhat.hidden = !coPhat;
      manCho.hidden = coPhat;
    }
    if (!trinhPhat) return;

    // Chọn nguồn: có bản nhiều chất lượng thì dùng, không thì bản gốc
    var nguon = coPhat ? (coNhieu ? NGUON_NHIEU : NGUON_LIVE) : null;
    if (nguon === nguonDangDung) return;                       // không đổi gì thì thôi
    nguonDangDung = nguon;
    dangChon = 0;
    daNapXong = false;

    if (nguon) {
      trinhPhat.src({ src: nguon, type: 'application/x-mpegURL' });
      if (mucDangMo()) phat();
    } else {
      trinhPhat.reset();                                       // xóa video cũ, chờ lần phát sau
    }
    veNut();
  }

  // Video lỗi (ví dụ OBS vừa bật, file chưa đủ) → lần kiểm tra sau sẽ nạp lại
  if (trinhPhat) {
    trinhPhat.on('error', function () { dangPhat = null; nguonDangDung = null; });
  }


  /* ---------- 3. CHỈ PHÁT KHI ĐANG MỞ MỤC NÀY ---------- */

  document.addEventListener('doi-muc', function (e) {
    if (!trinhPhat) return;
    if (e.detail === 'truc-tiep' && dangPhat) phat();
    else trinhPhat.pause();
  });


  /* ---------- 4. CHỌN CHẤT LƯỢNG LIVESTREAM (làm thêm A) ---------- */
  /* Cách làm giống hệt mục Video có sẵn (js/2-video-co-san.js, phần 2). */

  function layVhs() {
    var tech = trinhPhat && trinhPhat.tech(true);
    return tech && tech.vhs;
  }

  function cacMuc() {
    var vhs = layVhs();
    return (vhs && vhs.representations) ? vhs.representations() : [];
  }

  function chon(cao) {
    dangChon = cao;
    cacMuc().forEach(function (muc) {
      muc.enabled(cao === 0 || muc.height === cao);
    });
    veNut();
  }

  function veNut() {
    // Chỉ hiện hàng nút khi đang phát bản nhiều chất lượng
    var coNhieu = dangPhat && nguonDangDung === NGUON_NHIEU;
    hangChatLuong.hidden = !coNhieu;
    oThongTin.hidden = !dangPhat;
    if (dangPhat && !coNhieu) {
      oThongTin.textContent = 'Đang phát bản gốc (một chất lượng, đúng như OBS/Larix gửi lên).';
    }
    if (!coNhieu) return;

    var ds = cacMuc();
    hopNut.innerHTML = '';
    if (!ds.length) {
      hopNut.textContent = daNapXong
        ? 'Trình duyệt này tự chọn chất lượng, không chọn tay được.'
        : 'Đang tải…';
      return;
    }

    var cacChieuCao = [];
    ds.forEach(function (muc) {
      if (muc.height && cacChieuCao.indexOf(muc.height) === -1) cacChieuCao.push(muc.height);
    });
    cacChieuCao.sort(function (a, b) { return b - a; });

    [0].concat(cacChieuCao).forEach(function (cao) {
      var nut = document.createElement('button');
      nut.type = 'button';
      nut.className = 'nut-chon' + (cao === dangChon ? ' dang-chon' : '');
      nut.setAttribute('aria-pressed', cao === dangChon ? 'true' : 'false');
      nut.textContent = (cao === 0) ? 'Tự động' : cao + 'p';
      nut.addEventListener('click', function () { chon(cao); });
      hopNut.appendChild(nut);
    });
  }

  if (trinhPhat) {
    trinhPhat.on('loadedmetadata', function () { daNapXong = true; veNut(); });

    // Dòng "Đang hiển thị 480p (tự động) · Tốc độ mạng đo được …"
    setInterval(function () {
      if (!dangPhat || nguonDangDung !== NGUON_NHIEU) return;
      var cao = trinhPhat.videoHeight();
      if (!cao) return;
      var chu = 'Đang hiển thị: ' + cao + 'p' + (dangChon === 0 ? ' (tự động)' : '');
      var vhs = layVhs();
      if (vhs && vhs.bandwidth) {
        chu += ' · Tốc độ mạng đo được: '
          + (vhs.bandwidth / 1000000).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
          + ' Mb/s';
      }
      oThongTin.textContent = chu;
    }, 1000);
  }


  /* ---------- 5. ĐẾM NGƯỜI XEM (làm thêm B) ---------- */

  // Mã ngẫu nhiên 16 ký tự (0-9, a-f), tạo mới mỗi lần mở trang
  function taoMa() {
    var ma = '';
    if (window.crypto && window.crypto.getRandomValues) {
      var so = new Uint8Array(8);
      window.crypto.getRandomValues(so);
      for (var i = 0; i < so.length; i++) ma += ('0' + so[i].toString(16)).slice(-2);
      return ma;
    }
    while (ma.length < 16) ma += Math.floor(Math.random() * 16).toString(16);
    return ma;
  }
  var MA_CUA_TOI = taoMa();
  var lanGuiCuoi = 0;

  // "Đang xem thật": có người phát, mục Trực tiếp đang mở, tab đang hiện, video đang chạy
  function dangXemThat() {
    return !!(trinhPhat && dangPhat && mucDangMo()
      && document.visibilityState === 'visible' && !trinhPhat.paused());
  }

  function guiNhip() {
    if (!dangXemThat()) return;
    if (Date.now() - lanGuiCuoi < 5000) return;                // tránh gửi dồn
    lanGuiCuoi = Date.now();
    fetch(DEM_XEM + '?id=' + MA_CUA_TOI, { cache: 'no-store' })
      .catch(function () { /* máy chủ chưa có bộ đếm: bỏ qua */ });
  }

  // Đọc kết quả đếm của máy chủ
  function docSoNguoiXem() {
    if (!dangPhat) { oNguoiXem.hidden = true; return; }
    fetch(SO_NGUOI_XEM, { cache: 'no-store' })
      .then(function (traLoi) {
        if (!traLoi.ok) throw new Error('chua-co');
        var gioMayChu = Date.parse(traLoi.headers.get('Date'));
        return traLoi.json().then(function (d) { return { d: d, gio: gioMayChu }; });
      })
      .then(function (kq) {
        var n = kq.d && kq.d.nguoi_xem;
        if (typeof n !== 'number' || n < 0) throw new Error('sai');
        // File cũ (bộ đếm trên máy chủ đã dừng) → không hiện số cũ
        if (!isNaN(kq.gio) && kq.gio / 1000 - Number(kq.d.cap_nhat) > SO_LIEU_CU) throw new Error('cu');
        oNguoiXem.textContent = '👁 ' + n + ' người đang xem';
        oNguoiXem.hidden = false;
      })
      .catch(function () { oNguoiXem.hidden = true; });
  }

  if (trinhPhat) {
    trinhPhat.on('playing', guiNhip);                         // bắt đầu xem → báo ngay
    setInterval(guiNhip, NHIP_XEM);
  }

  kiemTra();
  setInterval(kiemTra, KIEM_TRA_MOI);


  /* ---------- 6. Ô YOUTUBE ---------- */

  var form    = document.getElementById('form-youtube');
  var oNhap   = document.getElementById('o-youtube');
  var khungYt = document.getElementById('khung-youtube');
  var oLoi    = document.getElementById('loi-youtube');
  var KHOA_NHO = 'youtube-gan-nhat';   // nhớ link vừa dán (chỉ lưu trên trình duyệt của bạn)

  // Lấy mã video 11 ký tự từ link YouTube (hoặc nhận thẳng mã)
  function layMaVideo(chu) {
    chu = (chu || '').trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(chu)) return chu;
    // Nhận các dạng: watch?v=…, youtu.be/…, /live/…, /embed/…, /shorts/…,
    // và link trong YouTube Studio: studio.youtube.com/video/…/livestreaming
    var khop = chu.match(/(?:[?&]v=|youtu\.be\/|\/live\/|\/embed\/|\/shorts\/|\/video\/)([A-Za-z0-9_-]{11})/);
    return khop ? khop[1] : null;
  }

  function nhungVideo(ma) {
    khungYt.innerHTML = '';
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube.com/embed/' + ma;
    f.title = 'Video YouTube';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.allowFullscreen = true;
    f.referrerPolicy = 'strict-origin-when-cross-origin';   // YouTube cần thông tin này mới cho nhúng
    khungYt.appendChild(f);
    khungYt.hidden = false;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();                                       // không tải lại trang
    var ma = layMaVideo(oNhap.value);
    oLoi.hidden = !!ma;
    if (!ma) return;
    nhungVideo(ma);
    try { localStorage.setItem(KHOA_NHO, ma); } catch (loi) { /* trình duyệt chặn lưu: bỏ qua */ }
  });

  // Mở lại trang: điền sẵn link lần trước (chưa tải khung, bấm "Đổi video" mới tải)
  try {
    var maCu = localStorage.getItem(KHOA_NHO);
    if (maCu) oNhap.value = 'https://www.youtube.com/watch?v=' + maCu;
  } catch (loi) { /* bỏ qua */ }
})();
