/* ==============================================================
   2-video-co-san.js  ·  KHỐI 2: Mục "Video có sẵn"
   --------------------------------------------------------------
   Chức năng của đề: 1, 2, 8, 9. Làm thêm C: thư viện nhiều video.

   File này làm 5 việc:
     1. Gắn trình phát Video.js vào khung video, phát bản HLS
        nhiều chất lượng (720p / 480p / 360p).
     2. Tạo các nút chọn chất lượng: Tự động, 720p, 480p, 360p.
        "Tự động" = máy tự chọn theo tốc độ mạng (chức năng 9).
        Bấm 720p/480p/360p = tự chọn tay (chức năng 8).
     3. Mỗi giây ghi dòng "Đang hiển thị … · Tốc độ mạng đo được …".
     4. Tạm dừng video khi bạn chuyển sang mục khác.
     5. (Làm thêm C) Thư viện video: đọc danh sách phim trên máy chủ
        (/vod/thu-vien/danh-sach.json, do may-chu/tao-thu-vien.sh tạo),
        vẽ mỗi phim thành một thẻ có ảnh thu nhỏ. Bấm thẻ → đổi phim.
        Chưa có danh sách thì chỉ có Big Buck Bunny như trước.

   Cách chọn chất lượng lấy nguyên từ trang cũ trang-cu/adaptive.html
   (đã thử thành công ở nhật ký #63, #65).
   ============================================================== */

(function () {
  'use strict';

  /* ---------- 1. CÀI ĐẶT ---------- */

  var DANH_SACH = '/vod/thu-vien/danh-sach.json';   // (C) danh sách phim do máy chủ tạo

  // Phim mặc định: dùng khi máy chủ chưa có danh sách phim (giống trang trước khi làm thêm C)
  var PHIM_MAC_DINH = [{
    ten: 'big-buck-bunny',
    tieu_de: 'Big Buck Bunny',
    nguon: '/vod/adaptive/master.m3u8',               // danh sách 3 mức chất lượng trên máy chủ
    anh: '/vod/thu-vien/big-buck-bunny/thumb.jpg',
    thoi_luong: 596,
    ban_quyen: '© Blender Foundation · giấy phép CC BY 3.0'
  }];

  var oThongTin = document.getElementById('thong-tin-vod');
  var hopNut    = document.getElementById('nut-chat-luong');
  var oTenPhim  = document.getElementById('ten-phim-vod');
  var oNguon    = document.getElementById('nguon-phim');
  var hopThuVien = document.getElementById('thu-vien');

  // Nếu không tải được Video.js (máy xem không có Internet) thì báo rồi dừng
  if (!window.videojs) {
    oThongTin.textContent = 'Không tải được trình phát Video.js. Máy xem cần có Internet.';
    hopNut.textContent = '';
    return;
  }

  var trinhPhat = videojs('trinh-phat-vod', {
    fluid: true,                                 // co giãn theo bề ngang màn hình (tỉ lệ 16:9)
    html5: {
      vhs: {
        overrideNative: true,                    // luôn dùng bộ phát HLS của Video.js để chọn được chất lượng
        limitRenditionByPlayerDimensions: false  // không giới hạn chất lượng theo cỡ khung video
      },
      nativeAudioTracks: false,
      nativeVideoTracks: false
    }
  });

  var dangChon = 0;        // 0 = Tự động; 720 / 480 / 360 = chọn tay
  var cacPhim = PHIM_MAC_DINH;
  var phimDangXem = null;


  /* ---------- 2. NÚT CHỌN CHẤT LƯỢNG ---------- */

  // Lấy bộ phát HLS bên trong Video.js
  function layVhs() {
    var tech = trinhPhat.tech(true);
    return tech && tech.vhs;
  }

  // Danh sách các mức chất lượng mà máy chủ có
  function cacMuc() {
    var vhs = layVhs();
    return (vhs && vhs.representations) ? vhs.representations() : [];
  }

  // Bật đúng mức được chọn, tắt các mức còn lại (0 = bật tất cả = tự động)
  function chon(cao) {
    dangChon = cao;
    cacMuc().forEach(function (muc) {
      muc.enabled(cao === 0 || muc.height === cao);
    });
    veNut();
  }

  function veNut() {
    var ds = cacMuc();
    hopNut.innerHTML = '';

    if (!ds.length) {
      // Ví dụ Safari trên iPhone: trình duyệt tự phát HLS, trang không chọn tay được
      hopNut.textContent = 'Trình duyệt này tự chọn chất lượng, không chọn tay được.';
      document.getElementById('meo-chat-luong').hidden = true;   // ẩn mẹo đổi chất lượng cho đỡ rối
      return;
    }

    // Lấy chiều cao (720, 480, 360), bỏ trùng, xếp từ cao xuống thấp
    var cacChieuCao = [];
    ds.forEach(function (muc) {
      if (cacChieuCao.indexOf(muc.height) === -1) cacChieuCao.push(muc.height);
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

  // Mỗi lần nạp phim (kể cả khi đổi phim) đều vẽ lại nút theo phim mới
  trinhPhat.on('loadedmetadata', veNut);


  /* ---------- 3. DÒNG THÔNG TIN ---------- */

  function dinhDangSo(so) {
    return so.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }

  setInterval(function () {
    var cao = trinhPhat.videoHeight();
    if (!cao) return;                            // chưa có hình thì giữ nguyên lời nhắc

    var chu = 'Đang hiển thị: ' + cao + 'p' + (dangChon === 0 ? ' (tự động)' : '');
    var vhs = layVhs();
    if (vhs && vhs.bandwidth) {
      chu += ' · Tốc độ mạng đo được: ' + dinhDangSo(vhs.bandwidth / 1000000) + ' Mb/s';
    }
    oThongTin.textContent = chu;
  }, 1000);

  trinhPhat.on('error', function () {
    oThongTin.textContent = 'Không tải được video. Kiểm tra máy chủ đã bật '
      + 'và thư mục của phim này trên máy chủ vẫn còn.';
  });


  /* ---------- 4. TẠM DỪNG KHI RỜI MỤC ---------- */

  document.addEventListener('doi-muc', function (e) {
    if (e.detail !== 'video') trinhPhat.pause();
  });


  /* ---------- 5. THƯ VIỆN VIDEO (làm thêm C) ---------- */

  // 596 → "9:56";  3725 → "1:02:05"
  function dinhDangThoiGian(giay) {
    giay = Math.round(Number(giay) || 0);
    var g = Math.floor(giay / 3600), p = Math.floor(giay % 3600 / 60), s = giay % 60;
    var hai = function (x) { return (x < 10 ? '0' : '') + x; };
    return g ? g + ':' + hai(p) + ':' + hai(s) : p + ':' + hai(s);
  }

  // Chỉ nhận phim có đường dẫn nằm trong /vod/ của chính máy chủ này
  function hopLe(phim) {
    return phim && typeof phim.tieu_de === 'string' && typeof phim.nguon === 'string'
      && /^\/vod\/[A-Za-z0-9_\/.-]+\.m3u8$/.test(phim.nguon);
  }

  // Đổi sang phim khác. tuPhat = true khi người xem bấm chọn (phát luôn)
  function chonPhim(phim, tuPhat) {
    if (phimDangXem && phimDangXem.nguon === phim.nguon) return;
    phimDangXem = phim;
    dangChon = 0;
    hopNut.textContent = 'Đang tải…';
    oThongTin.textContent = tuPhat ? 'Đang tải phim…' : 'Bấm ▶ để bắt đầu xem.';
    trinhPhat.src({ src: phim.nguon, type: 'application/x-mpegURL' });

    oTenPhim.textContent = phim.tieu_de;
    oNguon.textContent = 'Phim: ';
    var nghieng = document.createElement('i');
    nghieng.textContent = phim.tieu_de;
    oNguon.appendChild(nghieng);
    if (phim.ban_quyen) oNguon.appendChild(document.createTextNode(' · ' + phim.ban_quyen));

    veThuVien();
    if (tuPhat) {
      var p = trinhPhat.play();
      if (p && p.catch) p.catch(function () { /* trình duyệt chặn tự phát: bấm ▶ là được */ });
      oTenPhim.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Vẽ các thẻ phim (dùng textContent để chữ từ máy chủ không bị chạy như mã)
  function veThuVien() {
    hopThuVien.innerHTML = '';
    cacPhim.forEach(function (phim) {
      var dangXem = phimDangXem && phimDangXem.nguon === phim.nguon;

      var the = document.createElement('button');
      the.type = 'button';
      the.className = 'the-phim' + (dangXem ? ' dang-chon' : '');
      the.setAttribute('role', 'listitem');
      the.setAttribute('aria-current', dangXem ? 'true' : 'false');

      var khungAnh = document.createElement('span');
      khungAnh.className = 'anh-phim';
      if (typeof phim.anh === 'string' && /^\/vod\//.test(phim.anh)) {
        var anh = document.createElement('img');
        anh.src = phim.anh;
        anh.alt = '';
        anh.loading = 'lazy';
        anh.onerror = function () { anh.remove(); };     // chưa có ảnh → để nền tối có chữ ▶
        khungAnh.appendChild(anh);
      }
      if (phim.thoi_luong) {
        var thoiLuong = document.createElement('span');
        thoiLuong.className = 'thoi-luong';
        thoiLuong.textContent = dinhDangThoiGian(phim.thoi_luong);
        khungAnh.appendChild(thoiLuong);
      }
      if (dangXem) {
        var dangPhat = document.createElement('span');
        dangPhat.className = 'dang-xem';
        dangPhat.textContent = '▶ Đang chọn';
        khungAnh.appendChild(dangPhat);
      }

      var ten = document.createElement('span');
      ten.className = 'ten-the';
      ten.textContent = phim.tieu_de;

      var banQuyen = document.createElement('small');
      banQuyen.textContent = phim.ban_quyen || '';

      the.appendChild(khungAnh);
      the.appendChild(ten);
      the.appendChild(banQuyen);
      the.addEventListener('click', function () { chonPhim(phim, true); });
      hopThuVien.appendChild(the);
    });
  }

  // Bắt đầu: nạp phim mặc định ngay, rồi hỏi máy chủ có danh sách phim không
  chonPhim(PHIM_MAC_DINH[0], false);

  fetch(DANH_SACH, { cache: 'no-store' })
    .then(function (traLoi) {
      if (!traLoi.ok) throw new Error('chua-co');
      return traLoi.json();
    })
    .then(function (ds) {
      var phimHopLe = Array.isArray(ds) ? ds.filter(hopLe) : [];
      if (phimHopLe.length) cacPhim = phimHopLe;
      veThuVien();
    })
    .catch(function () { veThuVien(); });   // chưa có thư viện → chỉ hiện Big Buck Bunny
})();
