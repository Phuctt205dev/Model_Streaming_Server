/* ==============================================================
   5-ban-ghi.js  ·  KHỐI 5 (+ E3): Mục "Bản ghi"
   --------------------------------------------------------------
   Chức năng của đề: 10. Phần làm thêm E3: xem lại ngay trên trang.

   Máy chủ ghi mỗi buổi phát thành file .flv. Ngay khi dừng phát,
   máy chủ tự gọi FFmpeg tạo thêm bản .mp4 cùng tên (nhật ký X1).
   Trình duyệt không phát được .flv nhưng phát được .mp4.

   File này làm 4 việc:
     1. Khi bạn mở mục Bản ghi: đọc danh sách file ở /rec/
        (cứ 10 giây đọc lại; rời mục thì ngừng).
     2. Gom cặp "stream-123.flv" + "stream-123.mp4" thành MỘT dòng,
        mới nhất lên trên.
     3. Mỗi dòng có:
          - nút "▶ Xem" (khi đã có .mp4) → phát ngay ở khung phía trên bảng
          - nút "Tải .mp4" và "Tải .flv"
          - nhãn "Đang ghi" nếu file .flv vừa được ghi trong 15 giây
            (OBS / Larix vẫn đang phát, chưa có .mp4)
     4. Rời mục Bản ghi thì tạm dừng video đang xem.

   CẦN TRÊN MÁY CHỦ: location /rec/ (may-chu/rec-location.conf) và
   dòng exec_record_done trong application live (nhật ký X1).

   Máy chủ trả danh sách dạng JSON, ví dụ:
     [ { "name": "stream-1796136199.flv", "type": "file",
         "mtime": "Tue, 01 Dec 2026 14:44:05 GMT", "size": 14957197 } ]
   ============================================================== */

(function () {
  'use strict';

  /* ---------- 1. CÀI ĐẶT ---------- */

  var NGUON      = '/rec/';
  var DOC_MOI    = 10000;  // đọc lại mỗi 10 giây
  var DANG_GHI_S = 15;     // file .flv sửa trong vòng 15 giây = đang ghi

  var than      = document.getElementById('than-bang-ban-ghi');
  var oLoi      = document.getElementById('loi-ban-ghi');
  var oDem      = document.getElementById('dem-ban-ghi');
  var nutTaiLai = document.getElementById('nut-tai-lai-ban-ghi');

  var khungXem  = document.getElementById('khung-xem-ban-ghi');
  var trinhPhat = document.getElementById('trinh-phat-ban-ghi');
  var oTenXem   = document.getElementById('ten-ban-ghi-dang-xem');
  var nutDong   = document.getElementById('nut-dong-xem');

  var dongHo = null;
  var dangXem = '';        // tên bản ghi đang xem (không có đuôi), để tô sáng dòng


  /* ---------- 2. ĐỔI SỐ SANG CHỮ DỄ ĐỌC ---------- */

  function dungLuong(byte) {
    var mb = byte / (1024 * 1024);
    if (mb >= 1024) return (mb / 1024).toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' GB';
    if (mb >= 1) return mb.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' MB';
    return Math.max(1, Math.round(byte / 1024)) + ' KB';
  }

  function ngayGio(ms) {
    return new Date(ms).toLocaleString('vi-VN', {
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      day: '2-digit', month: '2-digit', year: 'numeric'
    });
  }


  /* ---------- 3. GOM CẶP .flv + .mp4 THÀNH MỘT BẢN GHI ---------- */

  function gomBanGhi(danhSach) {
    var theoTen = {};
    danhSach.forEach(function (f) {
      var khop = f.type === 'file' && /^(.+)\.(flv|mp4)$/i.exec(f.name);
      if (!khop) return;
      var ten = khop[1];
      var duoi = khop[2].toLowerCase();
      if (!theoTen[ten]) theoTen[ten] = { ten: ten };
      theoTen[ten][duoi] = { tenFile: f.name, byte: f.size, luc: Date.parse(f.mtime) };
    });

    return Object.keys(theoTen).map(function (k) { return theoTen[k]; })
      .sort(function (a, b) { return lucGhi(b) - lucGhi(a); });
  }

  // Giờ ghi xong = giờ của file .flv (file gốc); không có thì lấy .mp4
  function lucGhi(bg) {
    return bg.flv ? bg.flv.luc : bg.mp4.luc;
  }


  /* ---------- 4. KHUNG XEM ---------- */

  function moXem(bg) {
    dangXem = bg.ten;
    oTenXem.textContent = bg.mp4.tenFile;
    trinhPhat.src = NGUON + encodeURIComponent(bg.mp4.tenFile);
    khungXem.hidden = false;
    var p = trinhPhat.play();
    if (p && p.catch) p.catch(function () { /* trình duyệt chặn tự phát: bạn bấm ▶ là được */ });
    khungXem.scrollIntoView({ behavior: 'smooth', block: 'start' });
    danhDauDangXem();
  }

  function dongXem() {
    trinhPhat.pause();
    trinhPhat.removeAttribute('src');
    trinhPhat.load();               // xóa hẳn video cũ
    khungXem.hidden = true;
    dangXem = '';
    danhDauDangXem();
  }

  // Tô sáng dòng đang xem trong bảng
  function danhDauDangXem() {
    Array.prototype.forEach.call(than.querySelectorAll('tr[data-ten]'), function (tr) {
      tr.classList.toggle('hang-dang-xem', tr.getAttribute('data-ten') === dangXem);
    });
  }

  nutDong.addEventListener('click', dongXem);


  /* ---------- 5. VẼ BẢNG ---------- */

  function o(chu, lop) {
    var td = document.createElement('td');
    if (lop) td.className = lop;
    if (chu !== undefined) td.textContent = chu;
    return td;
  }

  function nutTai(tenFile, chu) {
    var a = document.createElement('a');
    a.className = 'nut';
    a.href = NGUON + encodeURIComponent(tenFile);
    a.setAttribute('download', tenFile);
    a.textContent = chu;
    return a;
  }

  function veBang(danhSach, gioMayChu) {
    than.innerHTML = '';
    var cacBanGhi = gomBanGhi(danhSach);

    oDem.textContent = cacBanGhi.length ? '· ' + cacBanGhi.length + ' bản ghi' : '';

    if (!cacBanGhi.length) {
      var tr0 = document.createElement('tr');
      var td0 = o('Chưa có bản ghi nào. Mỗi lần bấm Start Streaming trong OBS hoặc phát từ Larix, máy chủ sẽ tự ghi một bản mới.', 'o-trong');
      td0.colSpan = 4;
      tr0.appendChild(td0);
      than.appendChild(tr0);
      return;
    }

    cacBanGhi.forEach(function (bg) {
      var dangGhi = bg.flv && !isNaN(gioMayChu) && (gioMayChu - bg.flv.luc) / 1000 < DANG_GHI_S;
      var tr = document.createElement('tr');
      tr.setAttribute('data-ten', bg.ten);

      // Cột 1: tên bản ghi + nhãn trạng thái
      var tdTen = o();
      var ten = document.createElement('span');
      ten.textContent = bg.ten;
      tdTen.appendChild(ten);
      var nhan = document.createElement('small');
      if (dangGhi) {
        nhan.className = 'nhan-dang-ghi';
        nhan.textContent = '● Đang ghi, file còn lớn dần';
      } else if (!bg.mp4) {
        nhan.textContent = 'Đang tạo bản .mp4…';
      } else {
        nhan.textContent = [bg.flv ? '.flv' : '', '.mp4'].filter(Boolean).join(' + ');
      }
      tdTen.appendChild(nhan);
      tr.appendChild(tdTen);

      // Cột 2, 3: dung lượng (file gốc), giờ ghi xong
      var goc = bg.flv || bg.mp4;
      tr.appendChild(o(dungLuong(goc.byte), 'so'));
      tr.appendChild(o(isNaN(lucGhi(bg)) ? '—' : ngayGio(lucGhi(bg)), 'so'));

      // Cột 4: các nút
      var tdNut = o();
      var nhom = document.createElement('div');
      nhom.className = 'nhom-nut-ban-ghi';
      if (bg.mp4 && !dangGhi) {
        var nutXem = document.createElement('button');
        nutXem.type = 'button';
        nutXem.className = 'nut chinh';
        nutXem.textContent = '▶ Xem';
        nutXem.addEventListener('click', function () { moXem(bg); });
        nhom.appendChild(nutXem);
        nhom.appendChild(nutTai(bg.mp4.tenFile, 'Tải .mp4'));
      }
      if (bg.flv) nhom.appendChild(nutTai(bg.flv.tenFile, 'Tải .flv'));
      tdNut.appendChild(nhom);
      tr.appendChild(tdNut);

      than.appendChild(tr);
    });

    danhDauDangXem();
  }


  /* ---------- 6. ĐỌC DANH SÁCH TỪ MÁY CHỦ ---------- */

  function docDanhSach() {
    fetch(NGUON, { cache: 'no-store' })
      .then(function (traLoi) {
        if (traLoi.status === 403) throw new Error('bi-chan');
        if (traLoi.status === 404) throw new Error('chua-sua');
        if (!traLoi.ok) throw new Error('loi');
        var gioMayChu = Date.parse(traLoi.headers.get('Date'));
        return traLoi.json().then(function (ds) { return { ds: ds, gio: gioMayChu }; });
      })
      .then(function (kq) {
        if (!Array.isArray(kq.ds)) throw new Error('chua-sua');
        veBang(kq.ds, kq.gio);
        oLoi.hidden = true;
      })
      .catch(function (loi) {
        oLoi.hidden = false;
        if (loi.message === 'bi-chan') {
          oLoi.textContent = 'Máy chủ chỉ cho xem bản ghi khi mở trang trong mạng nội bộ (địa chỉ 192.168.152.x). '
            + 'Đây là cài đặt bảo vệ, không phải lỗi.';
        } else if (loi.message === 'chua-sua') {
          oLoi.textContent = 'Máy chủ chưa mở thư mục bản ghi lên web. '
            + 'Cần làm phần sửa nginx trong HUONG_DAN.md, mục 5.';
        } else {
          oLoi.textContent = 'Không đọc được danh sách bản ghi. Hãy kiểm tra máy chủ còn bật.';
        }
      });
  }

  function batDau() {
    if (dongHo) return;
    docDanhSach();
    dongHo = setInterval(docDanhSach, DOC_MOI);
  }
  function dungLai() {
    clearInterval(dongHo);
    dongHo = null;
  }

  nutTaiLai.addEventListener('click', docDanhSach);

  // Chỉ đọc khi đang mở mục Bản ghi; rời mục thì dừng video đang xem
  document.addEventListener('doi-muc', function (e) {
    if (e.detail === 'ban-ghi') {
      batDau();
    } else {
      dungLai();
      trinhPhat.pause();
    }
  });
  if (!document.getElementById('muc-ban-ghi').hidden) batDau();
})();
