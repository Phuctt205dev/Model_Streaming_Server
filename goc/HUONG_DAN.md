# HƯỚNG DẪN THƯ MỤC `goc`

> Đây là file **hướng dẫn sử dụng** thư mục, không phải nhật ký.
> Nhật ký dự án duy nhất vẫn là `STREAMING_PROJECT_WORKLOG.md` ở thư mục ngoài.

---

## 1. Thư mục này để làm gì?

Đây là nơi làm **trang web chung** của hệ thống Streaming. Trang gom 4 phần
đã làm được trên máy chủ vào một chỗ:

| Mục trên trang | Dùng để | Chức năng của đề |
|---|---|---|
| Video có sẵn | Xem phim mẫu, tự chọn chất lượng; **thư viện nhiều phim có ảnh thu nhỏ** (làm thêm C) | 1, 2, 8, 9 |
| Trực tiếp | Xem livestream từ OBS / webcam / điện thoại; hướng dẫn phát lại lên YouTube, Facebook; **chọn chất lượng livestream** (làm thêm A); **số người đang xem** (làm thêm B) | 3, 4, 5, 6, 7 |
| Bản ghi | Xem ngay trên web hoặc tải về các buổi phát đã được ghi lại | 10 |
| Thống kê | Xem số liệu máy chủ khi đang phát | 11 |

---

## 2. Trong thư mục có gì?

```
goc/
├── HUONG_DAN.md          ← file bạn đang đọc
├── index.html            ← TRANG CHÍNH "Luồng" (khung + 5 mục, mục 5 là Hướng dẫn cho người mới) [Khối 1]
│
├── css/
│   └── giao-dien.css     ← màu (nền tối/sáng), cỡ chữ, cách xếp      [Khối 1]
│
├── js/                   ← "bộ não" của từng mục, mỗi mục một file
│   ├── 1-chung.js        ← chuyển mục, nút Chép, đổi nền sáng/tối   [Khối 1]
│   ├── 2-video-co-san.js ← mục Video có sẵn                         [Khối 2]
│   ├── 3-truc-tiep.js    ← mục Trực tiếp                            [Khối 3]
│   ├── 4-thong-ke.js     ← mục Thống kê                             [Khối 4]
│   └── 5-ban-ghi.js      ← mục Bản ghi                              [Khối 5]
│
├── may-chu/              ← cấu hình nginx cần đặt lên máy chủ (bạn tự chạy lệnh)
│   ├── rec-location.conf ← mở thư mục bản ghi /var/rec ra web         [Khối 5]
│   ├── nginx-tham-khao.conf          ← toàn cảnh nginx.conf (tái dựng từ nhật ký, để đọc hiểu)
│   ├── youtube-push.conf.example     ← MẪU đẩy lên YouTube (file thật chứa khóa, không đưa lên git)
│   ├── facebook-push.conf.example    ← MẪU đẩy lên Facebook qua FFmpeg (như trên)
│   │
│   │   Làm thêm (mục 8, 9):
│   ├── abr-exec.conf         ← A: FFmpeg tạo bản 720p/480p/360p của livestream
│   ├── abr-variant.conf      ← A: gom 3 bản thành danh sách chung /live/stream.m3u8
│   ├── thu-abr.sh            ← A: thử máy chủ có đủ sức nén 3 bản cùng lúc không
│   ├── dem-xem-location.conf ← B: nhận "nhịp đang xem" từ trang web
│   ├── dem_nguoi_xem.py      ← B: đếm số người đang xem, ghi ra /so-lieu/nguoi-xem.json
│   ├── dem-nguoi-xem.service ← B: chạy nền script đếm (systemd)
│   └── tao-thu-vien.sh       ← C: tải phim CC, tạo HLS 3 mức + ảnh thu nhỏ + danh sách phim
│
└── trang-cu/             ← 4 trang CŨ đang chạy trên máy chủ, chỉ để đối chiếu
    ├── index.html            (VOD 1 chất lượng)
    ├── live.html             (xem livestream)
    ├── adaptive.html         (VOD nhiều chất lượng)
    ├── 50x.html              (trang lỗi mặc định của nginx)
    └── giao-dien-21-12/      (bản trang chung TRƯỚC khi đổi sang giao diện "Luồng" 22/12:
                               index.html, css/, js/; muốn quay lại thì chép 3 thứ này như mục 6)
```

**Cách nhớ nhanh:**

| Loại file | Ví như | Nhiệm vụ |
|---|---|---|
| `.html` | Bộ khung ngôi nhà | Trang có những phần nào, nằm ở đâu |
| `.css` | Sơn và nội thất | Trông như thế nào |
| `.js` | Điện nước | Làm cho các nút, video, bảng số liệu chạy được |

Số ở đầu tên file `js` (1, 2, 3...) trùng với số **khối** trong kế hoạch,
nên hỏng mục nào thì mở đúng file đó.

---

## 3. Những điều cần nhớ

1. **Không mở `index.html` bằng cách bấm đúp trên Windows.** Video sẽ không
   phát vì trang cần máy chủ thật. Phải chép lên máy chủ rồi mở bằng địa chỉ web.
2. **Không sửa trong `trang-cu/`.** Đó là bản sao để so sánh.
3. Trang dùng **Video.js 8.10.0** tải từ Internet, nên máy xem cần có mạng.

---

## 4. Cách đưa lên máy chủ để thử

Trang thử nằm ở thư mục riêng **`/var/www/html/thu/`** trên máy chủ.
Trang đang chạy (`http://192.168.152.154/`) **không bị đụng tới**.

### Bước 1 · Trên Windows (PowerShell): gửi thư mục `goc` lên máy chủ

```powershell
ssh truongtrongphuc@192.168.152.154 "rm -rf /tmp/web-thu"
scp -r "D:\You Are Here\HK_VII\NT536.R11\Projects\Project-3\Website\goc" truongtrongphuc@192.168.152.154:/tmp/web-thu
```

| Dòng | Làm gì |
|---|---|
| 1 | Xóa bản gửi lần trước trong thư mục tạm `/tmp/web-thu` (nếu có) |
| 2 | Gửi cả thư mục `goc` lên, đặt tên là `/tmp/web-thu` |

### Bước 2 · Trong phiên SSH: đặt vào thư mục web

```bash
sudo rm -rf /var/www/html/thu
sudo cp -r /tmp/web-thu /var/www/html/thu
curl -sI http://localhost/thu/ | head -1
curl -sI http://localhost/thu/css/giao-dien.css | head -1
```

| Dòng | Làm gì |
|---|---|
| 1 | Xóa bản thử cũ (chỉ thư mục `thu`, không đụng trang chính) |
| 2 | Chép bản mới vào `/var/www/html/thu` |
| 3, 4 | Kiểm tra: cả hai dòng phải in ra `HTTP/1.1 200 OK` |

### Bước 3 · Mở trên trình duyệt

**http://192.168.152.154/thu/**

Nếu trang vẫn hiện bản cũ: bấm **Ctrl + F5** để trình duyệt tải lại từ đầu.

> Mỗi lần sửa file trong `goc`, lặp lại Bước 1 → 3.

---

## 5. Sửa máy chủ cho mục Bản ghi (chỉ làm 1 lần)

**Vì sao cần:** các file ghi hình nằm ở `/var/rec` trên máy chủ, nhưng web chưa
"nhìn thấy" thư mục này. Ta thêm một đoạn cấu hình nhỏ để web đọc được danh sách
file và cho tải về. Đoạn cấu hình nằm sẵn trong `may-chu/rec-location.conf`
(có giải thích từng dòng).

**Làm sau khi đã gửi thư mục `goc` lên** (mục 4, Bước 1), vì lệnh dùng file trong
`/tmp/web-thu`. **Làm lúc OBS không phát**, vì nginx sẽ khởi động lại.

Trong phiên SSH, chạy **từng dòng một**:

```bash
grep -n "include /etc/nginx/stat-location.conf;" /etc/nginx/nginx.conf
sudo cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.bak-before-rec-web
sudo install -m 644 /tmp/web-thu/may-chu/rec-location.conf /etc/nginx/rec-location.conf
sudo sed -i 's|^\(\s*\)include /etc/nginx/stat-location.conf;|&\n\1include /etc/nginx/rec-location.conf;|' /etc/nginx/nginx.conf
grep -n "location.conf" /etc/nginx/nginx.conf
sudo /usr/sbin/nginx -t && sudo systemctl restart nginx
curl -s http://localhost/rec/
```

| Dòng | Làm gì | Kết quả mong đợi |
|---|---|---|
| 1 | Tìm dòng gọi cấu hình trang thống kê (chỉ xem, không sửa) | In ra **đúng 1 dòng** có số thứ tự dòng |
| 2 | Sao lưu `nginx.conf` trước khi sửa | Không in gì |
| 3 | Đặt file cấu hình mới vào `/etc/nginx` | Không in gì |
| 4 | Chèn dòng `include /etc/nginx/rec-location.conf;` ngay dưới dòng ở bước 1 | Không in gì |
| 5 | Xem lại | In ra **2 dòng** liền nhau: `stat-location.conf` và `rec-location.conf` |
| 6 | Kiểm tra cấu hình, đúng thì khởi động lại nginx | `syntax is ok`, `test is successful` |
| 7 | Thử đọc danh sách bản ghi | Một dòng bắt đầu bằng `[` và có `"name":"stream-…flv"` |

> Dòng 1 không in ra gì → **dừng lại**, gửi kết quả cho agent, không chạy tiếp.
> Dòng 6 báo lỗi → nginx **chưa** bị khởi động lại, trang cũ vẫn chạy bình thường.

**Muốn quay lại như cũ:**

```bash
sudo cp /etc/nginx/nginx.conf.bak-before-rec-web /etc/nginx/nginx.conf
sudo /usr/sbin/nginx -t && sudo systemctl restart nginx
```

---

## 5b. Số phiên bản `?v=…` (tránh trình duyệt dùng file cũ)

Trong `index.html`, các file CSS và JS được gọi kèm số phiên bản, ví dụ
`js/5-ban-ghi.js?v=20261207a`. **Mỗi lần sửa file trong `css/` hoặc `js/`, đổi số này**
(cả ở đầu trang lẫn cuối trang, cùng một giá trị mới, ví dụ `20261207b`).
Trình duyệt thấy tên khác sẽ tự tải bản mới, không cần xóa bộ nhớ đệm.

---

## 6. Đưa trang lên địa chỉ chính

Sau khi thử ổn ở `/thu/`, chép trang sang địa chỉ chính **http://192.168.152.154/**.
Chỉ chép 3 thứ: `index.html`, `css/`, `js/`. Các file hướng dẫn, `may-chu/`,
`trang-cu/` **không** cần đưa lên trang chính.

**Lần đầu tiên** (sao lưu thư mục web cũ trước, chỉ làm 1 lần):

```bash
sudo cp -a /var/www/html /var/www/html.bak-before-web-chung
```

**Mỗi lần cập nhật** (sau khi đã gửi `goc` lên `/tmp/web-thu`, mục 4 Bước 1):

```bash
sudo cp /tmp/web-thu/index.html /var/www/html/index.html
sudo rm -rf /var/www/html/css /var/www/html/js
sudo cp -r /tmp/web-thu/css /tmp/web-thu/js /var/www/html/
curl -s http://localhost/ | grep -o "<title>.*</title>"
```

| Dòng | Làm gì |
|---|---|
| 1 | Thay trang chính bằng trang mới |
| 2 | Xóa `css/`, `js/` bản trước trên trang chính (không đụng file nào khác) |
| 3 | Chép `css/`, `js/` bản mới vào |
| 4 | Kiểm tra: phải in ra `<title>Luồng · Hệ thống Streaming</title>` (trước 22/12 là `<title>Hệ thống Streaming</title>`) |

**Muốn quay lại trang chính cũ** (chỉ có 1 video):

```bash
sudo cp /var/www/html.bak-before-web-chung/index.html /var/www/html/index.html
sudo rm -rf /var/www/html/css /var/www/html/js
```

---

## 7. Nguồn bên ngoài đang dùng

| Thứ | Link để kiểm chứng |
|---|---|
| Video.js 8.10.0 (trình phát video) | https://videojs.com và https://github.com/videojs/video.js |
| Bộ phát HLS của Video.js (chọn chất lượng) | https://github.com/videojs/http-streaming |
| Cấu trúc dữ liệu `/stat` (mục Thống kê) | https://github.com/arut/nginx-rtmp-module (file `stat.xsl`, `ngx_rtmp_stat_module.c`) |
| Liệt kê thư mục dạng JSON (mục Bản ghi) | https://nginx.org/en/docs/http/ngx_http_autoindex_module.html |
| Cho phép / chặn theo địa chỉ mạng (mục Bản ghi) | https://nginx.org/en/docs/http/ngx_http_access_module.html |
| Nhúng video YouTube (mục Trực tiếp) | https://developers.google.com/youtube/player_parameters |
| Facebook Live Producer (mục Trực tiếp, nút mở) | https://www.facebook.com/live/producer |
| `hls_variant`, `exec_push`, cách thay biến `$name` (làm thêm A) | https://github.com/arut/nginx-rtmp-module (file `hls/ngx_rtmp_hls_module.c`, `ngx_rtmp_exec_module.c`, `ngx_rtmp_eval.c`) |
| Cách FFmpeg tự xưng khi phát RTMP (nhãn ở mục Thống kê) | https://github.com/FFmpeg/FFmpeg (file `libavformat/rtmpproto.c`, nhánh 6.1) |
| Ghi log riêng, trả lời 204 (làm thêm B) | https://nginx.org/en/docs/http/ngx_http_log_module.html · https://nginx.org/en/docs/http/ngx_http_rewrite_module.html#return |
| Dịch vụ chạy nền systemd (làm thêm B) | https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html |
| Tùy chọn FFmpeg: `scale`, `pad`, HLS nhiều mức (làm thêm A, C) | https://ffmpeg.org/ffmpeg-filters.html · https://ffmpeg.org/ffmpeg-formats.html#hls-2 |
| Phim mở của Blender (làm thêm C) | https://download.blender.org · giấy phép: https://durian.blender.org/sharing/ · https://mango.blender.org/sharing/ · https://orange.blender.org/ |

---

## 8. Cài 3 chức năng làm thêm (A, B, C)

| Phần | Chức năng | Sửa `nginx.conf`? | Thời gian |
|---|---|---|---|
| 8.0 | Chuẩn bị, khảo sát, đưa trang mới lên `/thu/` | Không (chỉ sao lưu) | 5 phút |
| 8.A | **Livestream nhiều chất lượng** (720p / 480p / 360p) | Thêm 2 dòng `include` | 10 phút + thử phát |
| 8.B | **Đếm người đang xem** livestream | Thêm 1 dòng `include` + 1 dịch vụ chạy nền | 10 phút |
| 8.C | **Thư viện video** có ảnh thu nhỏ | Không | 2 phút thử + 15–30 phút chạy nền |
| 8.D | Đưa trang lên địa chỉ chính, bật lại YouTube/Facebook | Không | 2 phút |

**Quy tắc chung:**

- Làm theo thứ tự trên. **Xong một phần, thử đạt rồi mới sang phần sau.**
- Ba phần A, B, C **độc lập**: phần nào lỗi thì gỡ riêng phần đó (mỗi phần có mục "Gỡ ra").
- Trang web tự lùi về cách cũ khi máy chủ thiếu phần nào, nên cài dở chừng cũng không hỏng trang.
- Trước mỗi lệnh `sudo`, nhìn dấu nhắc: phải là **`truongtrongphuc@streaming-server`**.
- Chỉ sửa nginx lúc **OBS/Larix không phát**.

### 8.0 Chuẩn bị (làm 1 lần)

**Bước 1 · Laptop:** gửi thư mục `goc` lên máy chủ, giống mục 4 Bước 1.

**Bước 2 · Máy chủ (SSH): khảo sát, chỉ đọc, không sửa gì.** Chạy cả khối, gửi kết quả cho agent:

```bash
hostname; nproc; free -h | head -2; df -h / | tail -1
id nginx
systemctl is-active nginx
grep -c "^\s*push rtmp://127.0.0.1:1935/hls;" /etc/nginx/nginx.conf
grep -c "^\s*hls_fragment_naming system;" /etc/nginx/nginx.conf
grep -c "^\s*include /etc/nginx/rec-location.conf;" /etc/nginx/nginx.conf
grep -c "abr-\|dem-xem" /etc/nginx/nginx.conf
python3 --version
ls /var/vds/
```

| Dòng | Kiểm tra | Mong đợi |
|---|---|---|
| 1 | Tên máy, số CPU, bộ nhớ, ổ đĩa | `streaming-server`, `4`, còn trống ổ đĩa **từ 3 GB** |
| 2 | Có user `nginx` không | Một dòng `uid=… (nginx)` |
| 3 | nginx đang chạy | `active` |
| 4, 5, 6 | Ba dòng mốc để chèn cấu hình | Mỗi dòng in **`1`** |
| 7 | Chưa cài lần nào | **`0`** |
| 8 | Có Python 3 | `Python 3.12.…` |
| 9 | Có phim gốc Big Buck Bunny | Có `big_buck_bunny_720p_h264.mov` |

> Dòng 4–7 in khác mong đợi → **dừng lại**, gửi kết quả cho agent.

**Bước 3 · Máy chủ: sao lưu và đưa trang mới lên chỗ thử `/thu/`**

```bash
sudo cp /etc/nginx/nginx.conf /etc/nginx/nginx.conf.bak-before-side-mission
sudo rm -rf /var/www/html/thu
sudo cp -r /tmp/web-thu /var/www/html/thu
```

Mở **http://192.168.152.154/thu/** (Ctrl + F5): trang chạy như cũ, mục Video có thêm khung "Thư viện video" (lúc này chỉ có Big Buck Bunny, chưa có ảnh).

**Bước 4 (tùy chọn) · Tạm tắt đẩy YouTube/Facebook trong lúc thử**, cho đỡ tốn mạng tải lên và không có gì lên YouTube:

```bash
sudo sed -i 's@^\(\s*\)include /etc/nginx/\(youtube\|facebook\)-push.conf;@\1# include /etc/nginx/\2-push.conf;@' /etc/nginx/nginx.conf
grep -n "push.conf;" /etc/nginx/nginx.conf
sudo /usr/sbin/nginx -t && sudo systemctl restart nginx
```

Dòng 2 phải in 2 dòng đều bắt đầu bằng `# include`. Bật lại ở mục 8.D.

### 8.A Livestream nhiều chất lượng

**Cách chạy:** OBS phát lên `live/stream` → nginx tự chạy FFmpeg (`exec_push`) → FFmpeg nén ra 3 bản
`stream_720p`, `stream_480p`, `stream_360p` gửi vào `application hls` → nginx gom thành danh sách chung
`/live/stream.m3u8` (`hls_variant`) → trang web phát danh sách đó, có nút chọn chất lượng.
Chi tiết từng dòng: `may-chu/abr-exec.conf`, `may-chu/abr-variant.conf`.

**Bước A1 · Thử sức máy chủ** (không đụng cấu hình, khoảng 30 giây):

```bash
bash /tmp/web-thu/may-chu/thu-abr.sh
```

| Kết quả | Làm gì |
|---|---|
| `ĐỦ SỨC` (speed từ 1.5x) | Sang bước A2 |
| `TẠM ĐƯỢC` (1.2x – 1.5x) | Sang bước A2, lúc thử nhớ xem CPU |
| `KHÔNG ĐỦ` (dưới 1.2x) | Gửi kết quả cho agent: sẽ bỏ bản 720p rồi mới cài |

**Bước A2 · Cài** (OBS không phát):

```bash
sudo install -m 644 /tmp/web-thu/may-chu/abr-exec.conf /tmp/web-thu/may-chu/abr-variant.conf /etc/nginx/
sudo sed -i 's|^\(\s*\)push rtmp://127\.0\.0\.1:1935/hls;.*$|&\n\1include /etc/nginx/abr-exec.conf;|' /etc/nginx/nginx.conf
sudo sed -i 's|^\(\s*\)hls_fragment_naming system;.*$|&\n\1include /etc/nginx/abr-variant.conf;|' /etc/nginx/nginx.conf
grep -n -B1 "abr-" /etc/nginx/nginx.conf
sudo /usr/sbin/nginx -t && sudo systemctl restart nginx
```

| Dòng | Làm gì | Mong đợi |
|---|---|---|
| 1 | Đặt 2 file cấu hình vào `/etc/nginx/` | Không in gì |
| 2 | Chèn `include …abr-exec.conf;` ngay dưới dòng `push rtmp://127.0.0.1:1935/hls;` (trong `application live`) | Không in gì |
| 3 | Chèn `include …abr-variant.conf;` ngay dưới dòng `hls_fragment_naming system;` (trong `application hls`) | Không in gì |
| 4 | Xem lại | 2 cặp dòng: mỗi dòng `include …abr-…` nằm ngay dưới dòng mốc của nó |
| 5 | Kiểm tra cấu hình, đúng thì khởi động lại | `syntax is ok`, `test is successful` |

**Bước A3 · Thử:**

1. OBS: cảnh quay **một cửa sổ**, không webcam → **Start Streaming**. Đợi khoảng 20 giây.
2. Máy chủ:

```bash
ls /var/hls/live/
cat /var/hls/live/stream.m3u8
top -bn1 | head -12
tail -5 /tmp/abr-ffmpeg.log
```

| Dòng | Mong đợi |
|---|---|
| 1 | Có `stream`, `stream_720p`, `stream_480p`, `stream_360p` và file `stream.m3u8` |
| 2 | 3 dòng `#EXT-X-STREAM-INF:PROGRAM-ID=1,BANDWIDTH=…,RESOLUTION=…`, dưới mỗi dòng là `stream_720p/index.m3u8`… |
| 3 | Dòng `ffmpeg` dùng CPU dưới khoảng 300% (máy 4 nhân tối đa 400%); `load average` dưới 4 |
| 4 | Không in gì (không có lỗi). Báo "No such file" cũng không sao |

3. Trình duyệt: **http://192.168.152.154/thu/#truc-tiep** → dưới khung video có hàng
   **Chất lượng: Tự động · 720p · 480p · 360p** (cách dùng: mục 9).

**Gỡ A ra** (trang tự quay về phát bản gốc):

```bash
sudo sed -i '\|include /etc/nginx/abr-|d' /etc/nginx/nginx.conf
sudo /usr/sbin/nginx -t && sudo systemctl restart nginx
```

### 8.B Đếm người đang xem

**Cách chạy:** trang của mỗi người đang xem gửi `GET /dem-xem?id=<mã ngẫu nhiên>` mỗi 10 giây →
nginx ghi vào `/var/log/nginx/dem-xem.log` → script `dem_nguoi_xem.py` (chạy nền) đếm số mã khác nhau
trong 30 giây gần nhất, ghi ra `/so-lieu/nguoi-xem.json` → trang hiện "👁 N người đang xem".
Chi tiết: `may-chu/dem-xem-location.conf`, `may-chu/dem_nguoi_xem.py`.

**Bước B1 · Cho nginx nhận nhịp** (OBS không phát):

```bash
sudo install -m 644 /tmp/web-thu/may-chu/dem-xem-location.conf /etc/nginx/
sudo sed -i 's|^\(\s*\)include /etc/nginx/rec-location.conf;.*$|&\n\1include /etc/nginx/dem-xem-location.conf;|' /etc/nginx/nginx.conf
grep -n -B1 "dem-xem" /etc/nginx/nginx.conf
sudo /usr/sbin/nginx -t && sudo systemctl restart nginx
curl -s -o /dev/null -w "%{http_code}\n" "http://localhost/dem-xem?id=thu123456"
tail -1 /var/log/nginx/dem-xem.log
```

| Dòng | Mong đợi |
|---|---|
| 3 | Dòng `include …dem-xem-location.conf;` nằm ngay dưới dòng `rec-location.conf` |
| 4 | `syntax is ok`, `test is successful` |
| 5 | `204` |
| 6 | Một dòng có `"GET /dem-xem?id=thu123456 HTTP/1.1" 204` |

**Bước B2 · Cài script đếm và cho chạy nền:**

```bash
sudo install -d -o nginx -g nginx -m 755 /var/www/html/so-lieu
sudo install -D -m 644 /tmp/web-thu/may-chu/dem_nguoi_xem.py /opt/dem-nguoi-xem/dem_nguoi_xem.py
sudo -u nginx python3 /opt/dem-nguoi-xem/dem_nguoi_xem.py --mot-lan
sudo install -m 644 /tmp/web-thu/may-chu/dem-nguoi-xem.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now dem-nguoi-xem
systemctl is-active dem-nguoi-xem
curl -s http://localhost/so-lieu/nguoi-xem.json; echo
```

| Dòng | Làm gì | Mong đợi |
|---|---|---|
| 1 | Tạo thư mục kết quả, giao cho user `nginx` | Không in gì |
| 2 | Đặt script vào `/opt/dem-nguoi-xem/` | Không in gì |
| 3 | Chạy thử một lần bằng user `nginx` | `{"nguoi_xem": 1, …}` (hoặc `0` nếu bước B1 đã quá 30 giây) |
| 4, 5 | Cài dịch vụ, bật và cho tự chạy khi khởi động máy | Có thể in `Created symlink …` |
| 6 | Dịch vụ đang chạy | `active` |
| 7 | Trang web đọc được kết quả | `{"nguoi_xem": 0, "cap_nhat": …, "cua_so_giay": 30}` |

**Bước B3 · Thử:** OBS phát → mở `http://192.168.152.154/thu/#truc-tiep` ở **2 trình duyệt khác nhau**
(ví dụ Edge và Chrome), bấm ▶ ở cả hai → trong khoảng 10 giây, đầu mục hiện **👁 2 người đang xem**.
Tạm dừng một bên → khoảng 30 giây sau còn **1**.

**Gỡ B ra** (trang tự ẩn dòng người xem):

```bash
sudo systemctl disable --now dem-nguoi-xem
sudo sed -i '\|include /etc/nginx/dem-xem-location.conf;|d' /etc/nginx/nginx.conf
sudo /usr/sbin/nginx -t && sudo systemctl restart nginx
sudo rm -f /var/www/html/so-lieu/nguoi-xem.json
```

### 8.C Thư viện video

**Cách chạy:** script `tao-thu-vien.sh` tải phim mở của Blender (Creative Commons), tạo HLS 3 mức +
ảnh thu nhỏ vào `/var/hls/vod/thu-vien/<tên>/`, ghi danh sách `/vod/thu-vien/danh-sach.json`.
Trang web đọc danh sách đó để vẽ các thẻ phim. **Không sửa nginx** (`/vod/` đã có sẵn).
**Không livestream trong lúc script chạy** (cả hai cùng cần nhiều CPU).

| Phim | Dài | Tải về | Giấy phép |
|---|---|---|---|
| Big Buck Bunny (đã có) | 9:56 | 0 (chỉ tạo ảnh) | CC BY 3.0 |
| Sintel (trailer) | 0:52 | 7,6 MB | CC BY 3.0 |
| Elephants Dream | khoảng 11 phút | 152 MB | CC BY 2.5 |
| Tears of Steel | khoảng 12 phút | 372 MB | CC BY 3.0 |

**Bước C1 · Thử nhanh** (chỉ Big Buck Bunny + Sintel trailer, khoảng 1–2 phút):

```bash
sudo install -m 755 /tmp/web-thu/may-chu/tao-thu-vien.sh /usr/local/bin/tao-thu-vien.sh
sudo tao-thu-vien.sh nhanh
```

Mong đợi: các dòng `[giờ] …`, cuối cùng in danh sách JSON có **2 phim**. Mở mục Video (Ctrl + F5):
thư viện có 2 thẻ **có ảnh**; bấm thẻ Sintel → phát được, có nút 720p/480p/360p.

**Bước C2 · Chạy đủ** (chạy nền: tắt cửa sổ SSH vẫn chạy tiếp):

```bash
sudo systemd-run --unit=tao-thu-vien --collect /usr/local/bin/tao-thu-vien.sh
journalctl -u tao-thu-vien -f
```

Dòng 2 hiện tiến độ; bấm **Ctrl + C** để thôi xem (script vẫn chạy). Xong khi thấy dòng
`Xong. Danh sách phim: …` và danh sách JSON có **4 phim**. Xem lại sau: `journalctl -u tao-thu-vien -n 30`.

**Gỡ C ra** (thư viện quay về chỉ có Big Buck Bunny):

```bash
sudo rm -rf /var/hls/vod/thu-vien /var/vds/thu-vien
```

### 8.D Hoàn tất

1. Đưa trang mới lên địa chỉ chính: làm **mục 6, "Mỗi lần cập nhật"** (lệnh đó không đụng tới
   `/var/www/html/so-lieu`).
2. Nếu đã tạm tắt YouTube/Facebook ở 8.0 Bước 4, bật lại:

```bash
sudo sed -i 's@^\(\s*\)# include /etc/nginx/\(youtube\|facebook\)-push.conf;@\1include /etc/nginx/\2-push.conf;@' /etc/nginx/nginx.conf
grep -n "push.conf;" /etc/nginx/nginx.conf
sudo /usr/sbin/nginx -t && sudo systemctl restart nginx
```

Dòng 2 phải in 2 dòng `include …-push.conf;` **không còn dấu `#`**.

---

## 9. Cách sử dụng 3 chức năng làm thêm

### 9A. Chọn chất lượng livestream (mục Trực tiếp)

| Bạn làm | Trang hiện |
|---|---|
| Có người đang phát, mở mục **Trực tiếp** | Dưới khung video: **Chất lượng: Tự động · 720p · 480p · 360p**, và dòng "Đang hiển thị: …p (tự động) · Tốc độ mạng đo được: … Mb/s" |
| Bấm **360p** | Sau vài giây hình mờ hơn, dòng thông tin ghi `360p` (không còn chữ "tự động") |
| Bấm **Tự động** | Trình phát tự chọn mức hợp với tốc độ mạng |
| Thử mạng chậm: F12 → tab **Network** → ô "No throttling" đổi thành **Slow 4G** | Ở chế độ Tự động, sau ít giây tự hạ xuống 480p hoặc 360p |
| Kéo thanh thời gian về trước | Vẫn tua lại được tối đa 10 phút như trước |
| Máy chủ chưa cài A (hoặc FFmpeg vừa bật, chưa kịp tạo bản) | Không có hàng nút; dòng "Đang phát bản gốc (một chất lượng…)". Trang tự chuyển sang bản nhiều chất lượng khi có |

Mục **Thống kê** có thêm 3 luồng `hls/stream_720p`, `_480p`, `_360p` ("Bản …p cho web, FFmpeg trên máy chủ tạo").

### 9B. Số người đang xem (mục Trực tiếp)

| Bạn làm | Trang hiện |
|---|---|
| Có người đang phát, mở mục Trực tiếp và bấm ▶ | Đầu mục, cạnh "● Đang phát": **👁 1 người đang xem** |
| Mở thêm ở trình duyệt / máy khác, cũng bấm ▶ | Trong khoảng 10 giây tăng lên **2** |
| Tạm dừng video, chuyển tab khác, hoặc đóng trang | Khoảng 30 giây sau giảm đi 1 |
| Không có ai phát | Không hiện dòng người xem |

Chỉ tính người **đang xem thật**: video đang chạy, tab đang hiện, đang mở mục Trực tiếp.
Mỗi tab trình duyệt tính là một người. Mã gửi lên là chuỗi ngẫu nhiên, không chứa thông tin cá nhân.

### 9C. Thư viện video (mục Video có sẵn)

| Bạn làm | Trang hiện |
|---|---|
| Mở mục **Video có sẵn**, kéo xuống **Thư viện video** | Các thẻ phim: ảnh thu nhỏ, độ dài ở góc ảnh, tên phim, ghi công giấy phép. Phim đang chọn có viền xanh và nhãn "▶ Đang chọn" |
| Bấm một thẻ phim | Trang cuộn lên khung video, phim mới phát ngay; tên phim và dòng "Phim: … · giấy phép" đổi theo |
| Chọn chất lượng | Giống hệt trước: Tự động / 720p / 480p / 360p, áp dụng cho phim đang xem |

### 9D. Khi nào tính là ĐẠT

| Chức năng | Đạt khi |
|---|---|
| A | Khi OBS phát: có đủ 4 nút chất lượng; bấm 360p thì dòng thông tin ghi 360p; Tự động + Slow 4G thì tự hạ mức |
| B | Hai trình duyệt cùng xem → hiện 2; dừng một bên → về 1 |
| C | Thư viện có 4 phim có ảnh; bấm phim nào cũng phát được và chọn được chất lượng |