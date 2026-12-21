/* ==============================================================
   1-chung.js  ·  KHỐI 1: Phần dùng chung cho cả trang
   --------------------------------------------------------------
   File này làm 4 việc:
     1. Bấm nút trên thanh mục thì hiện đúng mục đó.
        Địa chỉ trang đổi theo (…/#truc-tiep), nên tải lại trang
        vẫn ở nguyên mục đang xem.
     2. Nút "Chép": chép địa chỉ vào bộ nhớ tạm để dán vào VLC/OBS.
     3. Tự điền địa chỉ rtmp:// theo địa chỉ bạn dùng để mở trang
        (192.168.152.154 hay IP Tailscale đều đúng).
     4. Cảnh báo khi lỡ mở file trực tiếp trên Windows.

   Các khối sau dùng lại những thứ này qua tên "Chung", ví dụ:
     Chung.diaChiRtmp('/live/stream')
   ============================================================== */

(function () {
  'use strict';

  /* ---------- 1. CHUYỂN MỤC ---------- */

  var CAC_MUC = ['video', 'truc-tiep', 'ban-ghi', 'thong-ke'];

  function moMuc(ten) {
    if (CAC_MUC.indexOf(ten) === -1) ten = CAC_MUC[0];   // tên lạ → về mục đầu

    CAC_MUC.forEach(function (m) {
      var nut = document.querySelector('[data-muc="' + m + '"]');
      var muc = document.getElementById('muc-' + m);
      var dangMo = (m === ten);
      nut.classList.toggle('dang-chon', dangMo);
      nut.setAttribute('aria-selected', dangMo ? 'true' : 'false');
      muc.hidden = !dangMo;
    });

    // Báo cho các khối khác biết vừa đổi mục
    // (ví dụ Khối 2 sẽ tạm dừng video khi bạn rời mục Video).
    document.dispatchEvent(new CustomEvent('doi-muc', { detail: ten }));
  }

  // Bấm nút → đổi phần "#..." trên thanh địa chỉ → trang mở mục tương ứng
  document.querySelectorAll('[data-muc]').forEach(function (nut) {
    nut.addEventListener('click', function () {
      location.hash = nut.getAttribute('data-muc');
    });
  });
  window.addEventListener('hashchange', function () {
    moMuc(location.hash.slice(1));
  });


  /* ---------- 2. NÚT "CHÉP" ---------- */
  /* Cách dùng trong HTML:
       <code id="vi-du">rtmp://...</code>
       <button class="nut" data-chep="vi-du">Chép</button>
     Bấm nút sẽ chép chữ nằm trong phần tử có id="vi-du".          */

  function chep(chu) {
    // Cách nhanh: chỉ dùng được khi trang chạy bằng https:// hoặc localhost
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(chu);
    }
    // Cách dự phòng: trang của mình chạy bằng http:// nên thường rơi vào đây
    return new Promise(function (thanhCong, thatBai) {
      var o = document.createElement('textarea');
      o.value = chu;
      o.setAttribute('readonly', '');
      o.style.position = 'fixed';
      o.style.opacity = '0';
      document.body.appendChild(o);
      o.select();
      var duoc = false;
      try { duoc = document.execCommand('copy'); } catch (e) { /* bỏ qua */ }
      document.body.removeChild(o);
      if (duoc) thanhCong(); else thatBai();
    });
  }

  function baoTrenNut(nut, loiBao) {
    var chuCu = nut.getAttribute('data-chu-goc') || nut.textContent;
    nut.setAttribute('data-chu-goc', chuCu);
    nut.textContent = loiBao;
    setTimeout(function () { nut.textContent = chuCu; }, 2000);
  }

  // Lắng nghe trên cả trang, nên nút thêm vào sau (ở khối khác) cũng chạy
  document.addEventListener('click', function (e) {
    var nut = e.target.closest('[data-chep]');
    if (!nut) return;
    var nguon = document.getElementById(nut.getAttribute('data-chep'));
    var chu = nguon ? nguon.textContent.trim() : '';
    chep(chu).then(
      function () { baoTrenNut(nut, 'Đã chép ✓'); },
      function () { baoTrenNut(nut, 'Hãy bôi đen để chép'); }
    );
  });


  /* ---------- 3. ĐỊA CHỈ RTMP TỰ ĐIỀN ---------- */
  /* Cách dùng trong HTML:  <code data-rtmp="/live/stream"></code>
     → trang tự ghi thành  rtmp://<địa chỉ máy chủ>:1935/live/stream
     (1935 là cổng RTMP, viết rõ ra cho giống mẫu trong Project3.pdf) */

  function diaChiRtmp(duongDan) {
    var may = location.hostname || 'dia-chi-may-chu';
    return 'rtmp://' + may + ':1935' + duongDan;
  }

  function dienDiaChiRtmp() {
    document.querySelectorAll('[data-rtmp]').forEach(function (o) {
      o.textContent = diaChiRtmp(o.getAttribute('data-rtmp'));
    });
  }


  /* ---------- 4. CẢNH BÁO MỞ FILE TRỰC TIẾP ---------- */

  if (location.protocol === 'file:') {
    document.getElementById('canh-bao-file').hidden = false;
  }


  /* ---------- KHỞI ĐỘNG ---------- */

  dienDiaChiRtmp();
  moMuc(location.hash.slice(1));

  // Cho các khối sau dùng chung
  window.Chung = {
    moMuc: moMuc,
    chep: chep,
    diaChiRtmp: diaChiRtmp,
    dienDiaChiRtmp: dienDiaChiRtmp
  };
})();
