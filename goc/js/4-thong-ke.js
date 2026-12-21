/* ==============================================================
   4-thong-ke.js  ·  KHỐI 4: Mục "Thống kê"
   --------------------------------------------------------------
   Chức năng của đề: 11.

   File này làm 3 việc:
     1. Khi bạn đang mở mục Thống kê: cứ 5 giây đọc số liệu ở /stat.
        (Rời mục thì ngừng đọc cho đỡ tốn tài nguyên.)
     2. /stat trả về dạng XML (một kiểu văn bản có thẻ <...>).
        Đọc bằng DOMParser của trình duyệt, KHÔNG dùng XSLT
        (Chrome đã bỏ XSLT, xem nguồn N6 trong nhật ký).
     3. Điền số vào 4 ô tổng và 2 bảng.

   AN TOÀN: file này KHÔNG BAO GIỜ đọc trường <address>.
   Khi bật đẩy lên YouTube, trường đó chứa địa chỉ có khóa luồng.

   Cấu trúc XML theo mã nguồn nginx-rtmp-module
   (ngx_rtmp_stat_module.c, stat.xsl trên GitHub arut/nginx-rtmp-module):
     rtmp → uptime (giây), bw_in, bw_out (bit/giây)
          → server → application → name
                                → live → stream → name, time (mili giây),
                                                  bw_in, bw_out, bw_video, bw_audio,
                                                  meta/video, meta/audio, nclients,
                                                  client → flashver, dropped, avsync, time
                                → play → stream (người xem video có sẵn qua RTMP)
   ============================================================== */

(function () {
  'use strict';

  /* ---------- 1. CÀI ĐẶT ---------- */

  var NGUON   = '/stat';
  var DOC_MOI = 5000;   // đọc lại mỗi 5 giây

  // Tên dễ hiểu cho từng "application" trên máy chủ
  var TEN_DE_HIEU = {
    live: 'Trực tiếp (OBS hoặc Larix phát lên)',
    hls:  'Chuyển sang HLS (nội bộ)',
    vod:  'Video có sẵn qua RTMP'
  };

  var oCapNhat  = document.getElementById('cap-nhat-tk');
  var oLoi      = document.getElementById('loi-tk');
  var thanLuong = document.getElementById('than-bang-luong');
  var thanKetNoi = document.getElementById('than-bang-ket-noi');
  var dongHo = null;


  /* ---------- 2. CÔNG CỤ ĐỌC XML ---------- */

  // Lấy các thẻ con trực tiếp có tên cho trước
  function cacCon(nut, ten) {
    var kq = [];
    if (!nut) return kq;
    for (var c = nut.firstElementChild; c; c = c.nextElementSibling) {
      if (c.tagName === ten) kq.push(c);
    }
    return kq;
  }
  function con(nut, ten) { return cacCon(nut, ten)[0] || null; }

  // Đi theo đường dẫn, ví dụ chu(stream, 'meta/video/width') → "1280"
  function chu(nut, duongDan) {
    var phan = duongDan.split('/');
    for (var i = 0; i < phan.length && nut; i++) nut = con(nut, phan[i]);
    return nut ? nut.textContent.trim() : '';
  }
  function so(nut, duongDan) {
    var t = chu(nut, duongDan);
    return (t === '' || isNaN(Number(t))) ? null : Number(t);
  }
  function co(nut, ten) { return !!con(nut, ten); }   // thẻ rỗng như <publishing/>


  /* ---------- 3. ĐỔI SỐ SANG CHỮ DỄ ĐỌC ---------- */

  function dinhDang(x, soLe) {
    return x.toLocaleString('vi-VN', { minimumFractionDigits: soLe, maximumFractionDigits: soLe });
  }

  // bit/giây → "2,64 Mb/s" (chia 1024 giống trang /stat gốc của nginx-rtmp)
  function tocDo(bit) {
    if (bit === null) return '—';
    var kb = bit / 1024;
    if (kb >= 1024) return dinhDang(kb / 1024, 2) + ' Mb/s';
    return dinhDang(kb, 0) + ' Kb/s';
  }

  // mili giây → "1 phút 37 giây", "2 giờ 13 phút"
  function thoiGian(ms) {
    if (ms === null) return '—';
    var s = Math.floor(ms / 1000);
    var ngay = Math.floor(s / 86400), gio = Math.floor(s % 86400 / 3600);
    var phut = Math.floor(s % 3600 / 60), giay = s % 60;
    var phan = [];
    if (ngay) phan.push(ngay + ' ngày');
    if (gio)  phan.push(gio + ' giờ');
    if (phut) phan.push(phut + ' phút');
    if (!ngay && !gio) phan.push(giay + ' giây');
    return phan.join(' ');
  }

  // Tên phần mềm của kết nối → chữ dễ hiểu
  // (Các chuỗi nhận diện lấy từ số liệu thật trên máy chủ, ảnh chụp 02/12 và 03/12/2026)
  // Larix cũng tự xưng "FMLE/3.0 (compatible; Larix/…)", nên phải kiểm tra Larix TRƯỚC FMLE.
  function tenPhanMem(flashver) {
    if (!flashver) return '—';
    if (flashver.indexOf('ngx-local-relay') !== -1) return 'Nginx (chuyển tiếp luồng đi)';
    if (flashver.indexOf('LNX.11,1,102,55') !== -1) return 'Nginx (chuyển tới từ live)';
    if (flashver.indexOf('Larix') !== -1) return 'Larix (điện thoại) · ' + flashver;
    // (Làm thêm A) FFmpeg khi PHÁT LÊN xưng "FMLE/3.0 (compatible; Lavf…)", nên kiểm tra
    // "Lavf" trước FMLE. Trên máy chủ này chỉ FFmpeg tạo bản 720p/480p/360p phát lên hls.
    if (flashver.indexOf('Lavf') !== -1) return 'FFmpeg của máy chủ (tạo bản nhiều chất lượng) · ' + flashver;
    if (flashver.indexOf('FMLE') !== -1) return 'OBS · ' + flashver;
    // VLC và FFmpeg khi NHẬN luồng (đẩy lên Facebook, tạo nhiều chất lượng) xưng cùng mã này.
    // Muốn tách phải đọc địa chỉ kết nối, mà trang cố ý không đọc địa chỉ, nên ghi chung (ảnh 08/12/2026).
    if (flashver.indexOf('LNX 9,0,124,2') !== -1) return 'VLC, hoặc FFmpeg của máy chủ (đẩy Facebook, tạo nhiều chất lượng) · ' + flashver;
    return flashver;
  }

  // (Làm thêm A) Tên dễ hiểu cho luồng: hls/stream_720p → "Bản 720p cho web (FFmpeg tạo)"
  function tenDeHieu(tenUD, tenLuong) {
    var khop = tenUD === 'hls' && /_(\d+p)$/.exec(tenLuong);
    if (khop) return 'Bản ' + khop[1] + ' cho web (FFmpeg trên máy chủ tạo)';
    return TEN_DE_HIEU[tenUD] || '';
  }

  // VLC tự thêm "mp4:" trước tên file video có sẵn → bỏ đi cho dễ đọc
  function tenLuongGon(ten) {
    return ten.replace(/^(mp4|flv):/, '');
  }


  /* ---------- 4. TẠO Ô TRONG BẢNG ---------- */
  /* Dùng textContent để chữ từ máy chủ chỉ được hiện ra, không bị chạy như mã. */

  function taoO(cacDong, lop) {
    var td = document.createElement('td');
    if (lop) td.className = lop;
    [].concat(cacDong).forEach(function (dong, i) {
      if (dong === '' || dong === null || dong === undefined) return;
      var span = document.createElement(i === 0 ? 'span' : 'small');
      span.textContent = dong;
      td.appendChild(span);
    });
    if (!td.childNodes.length) td.textContent = '—';
    return td;
  }

  function themHang(than, cacO) {
    var tr = document.createElement('tr');
    cacO.forEach(function (td) { tr.appendChild(td); });
    than.appendChild(tr);
  }

  function hangTrong(than, soCot, loiNhan) {
    var tr = document.createElement('tr');
    var td = document.createElement('td');
    td.colSpan = soCot;
    td.className = 'o-trong';
    td.textContent = loiNhan;
    tr.appendChild(td);
    than.appendChild(tr);
  }


  /* ---------- 5. ĐIỀN SỐ LIỆU ---------- */

  function dienSoLieu(xml) {
    var goc = xml.documentElement;   // thẻ <rtmp>
    var soDangPhat = 0;

    thanLuong.innerHTML = '';
    thanKetNoi.innerHTML = '';

    cacCon(goc, 'server').forEach(function (server) {
      cacCon(server, 'application').forEach(function (ungDung) {
        var tenUD = chu(ungDung, 'name');

        ['live', 'play'].forEach(function (loai) {
          cacCon(con(ungDung, loai), 'stream').forEach(function (luong) {
            var ten = tenUD + '/' + tenLuongGon(chu(luong, 'name'));
            if (loai === 'live' && co(luong, 'publishing') && tenUD !== 'hls') soDangPhat++;

            // Bảng các luồng
            var w = chu(luong, 'meta/video/width'), h = chu(luong, 'meta/video/height');
            // Larix không gửi số khung hình/giây → máy chủ ghi 0 → không hiện cho khỏi hiểu nhầm
            var fps = Number(chu(luong, 'meta/video/frame_rate')) || 0;
            var hinh = w ? [
              w + 'x' + h + (fps > 0 ? ' · ' + fps + ' fps' : ''),
              [chu(luong, 'meta/video/codec'), chu(luong, 'meta/video/profile')].join(' ').trim(),
              so(luong, 'bw_video') !== null ? tocDo(so(luong, 'bw_video')) : ''
            ] : '—';

            var khz = so(luong, 'meta/audio/sample_rate');
            var kenh = chu(luong, 'meta/audio/channels');
            var tieng = chu(luong, 'meta/audio/codec') ? [
              [chu(luong, 'meta/audio/codec'), chu(luong, 'meta/audio/profile')].join(' ').trim(),
              (khz ? dinhDang(khz / 1000, 1) + ' kHz' : '') + (kenh ? ' · ' + kenh + ' kênh' : ''),
              so(luong, 'bw_audio') !== null ? tocDo(so(luong, 'bw_audio')) : ''
            ] : '—';

            themHang(thanLuong, [
              taoO([ten, tenDeHieu(tenUD, tenLuongGon(chu(luong, 'name')))]),
              taoO(chu(luong, 'nclients') || '0', 'so'),
              taoO(hinh, 'gon'),
              taoO(tieng, 'gon'),
              taoO(loai === 'live' ? tocDo(so(luong, 'bw_in')) : '—', 'so'),
              taoO(loai === 'live' ? tocDo(so(luong, 'bw_out')) : '—', 'so'),
              taoO(loai === 'live' ? thoiGian(so(luong, 'time')) : '—', 'so')
            ]);

            // Bảng chi tiết kết nối (KHÔNG đọc <address>)
            cacCon(luong, 'client').forEach(function (kn) {
              var avsync = so(kn, 'avsync');
              themHang(thanKetNoi, [
                taoO(ten),
                taoO(co(kn, 'publishing') ? 'Phát lên' : 'Đang nhận', 'gon'),
                taoO(tenPhanMem(chu(kn, 'flashver'))),
                taoO(chu(kn, 'dropped') || '—', 'so'),
                taoO(avsync !== null ? avsync + ' ms' : '—', 'so'),
                taoO(thoiGian(so(kn, 'time')), 'so')
              ]);
            });
          });
        });
      });
    });

    if (!thanLuong.childNodes.length) {
      hangTrong(thanLuong, 7, 'Hiện chưa có luồng nào. Hãy bật OBS, hoặc mở video có sẵn bằng VLC.');
    }
    if (!thanKetNoi.childNodes.length) {
      hangTrong(thanKetNoi, 6, 'Chưa có kết nối nào.');
    }

    // Bốn ô số tổng
    document.getElementById('tk-vao').textContent = tocDo(so(goc, 'bw_in'));
    document.getElementById('tk-ra').textContent = tocDo(so(goc, 'bw_out'));
    document.getElementById('tk-so-luong').textContent = soDangPhat;
    var uptime = so(goc, 'uptime');
    document.getElementById('tk-thoi-gian').textContent = thoiGian(uptime === null ? null : uptime * 1000);
  }


  /* ---------- 6. ĐỌC /stat ---------- */

  function docSoLieu() {
    fetch(NGUON, { cache: 'no-store' })
      .then(function (traLoi) {
        if (traLoi.status === 403) throw new Error('bi-chan');
        if (!traLoi.ok) throw new Error('loi');
        return traLoi.text();
      })
      .then(function (vanBan) {
        var xml = new DOMParser().parseFromString(vanBan, 'application/xml');
        if (xml.getElementsByTagName('parsererror').length || xml.documentElement.tagName !== 'rtmp') {
          throw new Error('loi');
        }
        dienSoLieu(xml);
        oLoi.hidden = true;
        oCapNhat.textContent = 'Cập nhật lúc ' + new Date().toLocaleTimeString('vi-VN');
      })
      .catch(function (loi) {
        oLoi.hidden = false;
        oLoi.textContent = (loi.message === 'bi-chan')
          ? 'Máy chủ chỉ cho xem thống kê khi mở trang trong mạng nội bộ (địa chỉ 192.168.152.x). '
            + 'Bạn đang mở trang qua địa chỉ khác (ví dụ Tailscale) nên bị chặn. Đây là cài đặt bảo vệ, không phải lỗi.'
          : 'Không đọc được số liệu từ máy chủ. Hãy kiểm tra máy chủ còn bật.';
        oCapNhat.textContent = 'Lỗi lúc ' + new Date().toLocaleTimeString('vi-VN');
      });
  }

  function batDau() {
    if (dongHo) return;
    docSoLieu();
    dongHo = setInterval(docSoLieu, DOC_MOI);
  }
  function dungLai() {
    clearInterval(dongHo);
    dongHo = null;
  }

  // Chỉ đọc khi đang mở mục Thống kê
  document.addEventListener('doi-muc', function (e) {
    if (e.detail === 'thong-ke') batDau(); else dungLai();
  });
  if (!document.getElementById('muc-thong-ke').hidden) batDau();
})();
