# Hệ thống Streaming (NT536 · Project 3)

Máy chủ phát video tự dựng trên Ubuntu bằng **Nginx + nginx-rtmp-module**: phát video có sẵn, nhận livestream từ máy tính và điện thoại, phát lại lên YouTube và Facebook, tự đổi chất lượng theo mạng, ghi hình và hiện số liệu thống kê. Tất cả gom vào **một trang web tiếng Việt** tên **Luồng**: bố cục quen thuộc của trang xem video (thanh mục bên trái, video lớn + thư viện bên cạnh), nền tối có nút đổi sang sáng, tự xếp lại trên điện thoại. Mục **Hướng dẫn** gom mọi cách dùng (xem, phát từ OBS/điện thoại, YouTube/Facebook, bản ghi, số liệu) kèm sơ đồ và từ điển nhỏ cho người mới.

Đồ án môn Công nghệ Truyền thông Đa phương tiện (NT536, UIT).

---

## Chức năng

| # | Chức năng | Cách làm |
|---|---|---|
| 1 | Xem video có sẵn qua RTMP | `application vod` → VLC |
| 2 | Xem video có sẵn qua HLS | FFmpeg cắt sẵn `.m3u8`/`.ts` → Video.js |
| 3 | Xem livestream qua HLS | `live` → `hls` (đoạn 3 giây) → Video.js |
| 4 | Livestream từ camera | Webcam (OBS); camera điện thoại (Larix: SRT → OBS, hoặc RTMP thẳng) |
| 5 | Livestream từ phần mềm | OBS Studio → `rtmp://<máy chủ>:1935/live` |
| 6 | Phát lại lên YouTube Live | `push` sang YouTube; xem nhúng ngay trên trang |
| 7 | Phát lại lên Facebook Live | `exec_push` gọi FFmpeg → RTMPS |
| 8 | Tự chọn độ phân giải | 3 mức 720p/480p/360p + `master.m3u8`; nút chọn trên trang |
| 9 | Độ phân giải theo mạng | Chế độ "Tự động" của Video.js (VHS) |
| 10 | Ghi lại livestream | `record` → `.flv`, tự đổi sang `.mp4`; xem ngay trên web |
| 11 | Thống kê khi stream | Đọc `/stat` (XML) bằng JavaScript, không lộ khóa luồng |
| 12 | Chức năng khác | Nhận hình SRT từ điện thoại · xem từ xa qua Tailscale · xem bản ghi trên web · tua lại livestream 10 phút · trang tự báo "Đang phát" · **livestream nhiều chất lượng** (FFmpeg `exec_push` + `hls_variant`) · **đếm người đang xem** · **thư viện nhiều video có ảnh thu nhỏ** |

## Kiến trúc

```
 Màn hình / webcam ─► OBS ───RTMP──┐
 Điện thoại (Larix) ─SRT─► OBS ────┤     nginx + nginx-rtmp (Ubuntu, VMware)
 Điện thoại (Larix) ───RTMP────────┴──►  live ─┬─ ghi hình /var/rec (.flv → .mp4)
                                               ├─ hls ─► /var/hls/live ─HTTP─► Trình duyệt (Video.js)
                                               ├─ FFmpeg ─► hls: bản 720p/480p/360p ─► /live/stream.m3u8
                                               ├─ YouTube Live (RTMP)
                                               └─ FFmpeg ─► Facebook Live (RTMPS)
                                         vod ──────────────────────────RTMP──► VLC
                                         HTTP :80: trang web · /vod/ · /live/ · /rec/ · /stat · /dem-xem
                                         dem_nguoi_xem.py (systemd) ─► /so-lieu/nguoi-xem.json
```

| Thành phần | Phiên bản |
|---|---|
| Hệ điều hành máy chủ | Ubuntu Server 24.04.5 LTS (máy ảo VMware, mạng NAT) |
| Máy chủ | nginx 1.18.0 + [nginx-rtmp-module](https://github.com/arut/nginx-rtmp-module) (build từ mã nguồn, OpenSSL 1.1.1s) |
| Xử lý video | FFmpeg 6.1.1 |
| Phát lên | OBS Studio 33.0.1 · Larix Broadcaster |
| Xem | Video.js 8.10.0 (trình duyệt) · VLC |

## Cấu trúc thư mục

```
.
├── README.md
├── .gitignore
└── goc/                          ← mã nguồn trang web
    ├── HUONG_DAN.md              ← hướng dẫn thư mục, cách đưa lên máy chủ
    ├── index.html                ← trang chính "Luồng": 5 mục Video · Trực tiếp · Bản ghi · Thống kê · Hướng dẫn
    ├── css/giao-dien.css
    ├── js/                       ← mỗi mục một file (1-chung … 5-ban-ghi)
    ├── may-chu/                  ← cấu hình nginx (rec-location.conf, nginx-tham-khao.conf, mẫu *-push.conf.example),
    │                               chức năng mở rộng (abr-*.conf, dem-xem-location.conf, dem_nguoi_xem.py,
    │                               dem-nguoi-xem.service, tao-thu-vien.sh, thu-abr.sh)
    └── trang-cu/                 ← các trang thử nghiệm ban đầu, bản giao diện trước 22/12 (giao-dien-21-12/)
```

## Cài đặt và sử dụng

Trang web là **HTML/CSS/JavaScript thuần**, không cần build. Mở file trực tiếp trên máy sẽ **không** phát được video: phải chép lên máy chủ.

1. Gửi thư mục `goc/` lên máy chủ rồi chép vào `/var/www/html/` (lệnh cụ thể: [`goc/HUONG_DAN.md`](goc/HUONG_DAN.md) mục 4 và 6).
2. Mở `http://<IP máy chủ>/`.
3. Phát thử: OBS → Settings → Stream → Custom, Server `rtmp://<IP máy chủ>:1935/live`, Stream Key `stream`.

Cài các chức năng mở rộng (nhiều chất lượng cho livestream, đếm người xem, thư viện video) và cách dùng: [`goc/HUONG_DAN.md`](goc/HUONG_DAN.md) mục 8 và 9.

Cấu hình máy chủ: [`goc/may-chu/nginx-tham-khao.conf`](goc/may-chu/nginx-tham-khao.conf) (toàn cảnh `nginx.conf`, có chú thích từng khối).

| Địa chỉ | Dùng để |
|---|---|
| `http://<máy chủ>/` | Trang web chung |
| `rtmp://<máy chủ>:1935/vod/<tên file>` | Xem video có sẵn bằng VLC |
| `rtmp://<máy chủ>:1935/live` + key `stream` | Phát livestream lên máy chủ |
| `http://<máy chủ>/live/stream/index.m3u8` · `rtmp://<máy chủ>:1935/live/stream` | Xem livestream (trình duyệt · VLC) |
| `http://<máy chủ>/vod/adaptive/master.m3u8` | Video có sẵn, 3 mức chất lượng |
| `http://<máy chủ>/live/stream.m3u8` | Livestream, 3 mức chất lượng (khi bật chức năng mở rộng) |
| `http://<máy chủ>/vod/thu-vien/danh-sach.json` | Danh sách phim của thư viện video |

## An toàn

- **Khóa luồng YouTube/Facebook không có trong repo.** Trên máy chủ chúng nằm ở `/etc/nginx/*-push.conf` (quyền 600); repo chỉ có file mẫu `*.conf.example`. `.gitignore` chặn `*-push.conf`.
- Trang Thống kê **không đọc trường `address`** của `/stat`, vì với luồng đẩy đi, trường này chứa URL kèm khóa.
- Mục Thống kê và Bản ghi chỉ cho xem từ mạng nội bộ (`allow`/`deny` của nginx).
- Địa chỉ IP xuất hiện trong mã nguồn đều là địa chỉ mạng nội bộ.

## Hạn chế

- Ai kết nối được cổng 1935 cũng phát lên được (chưa có khóa phát). Hướng khắc phục: `on_publish`.
- Livestream trên web chậm khoảng 10–20 giây (bản chất HLS).
- Trang tải Video.js từ CDN nên máy xem cần Internet.
- Safari trên iPhone không chọn tay được chất lượng (trình duyệt tự chọn).
- Livestream nhiều chất lượng cần CPU nén lại hình theo thời gian thực (3 bản cùng lúc).
- Số người đang xem là ước lượng: tính theo tab trình duyệt đang phát video, cập nhật chậm khoảng 10–30 giây.

## Giấy phép và ghi công

- Phim mẫu **Big Buck Bunny**: © Blender Foundation, giấy phép [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), nguồn https://download.blender.org/peach/bigbuckbunny_movies/
- Thư viện video (tải về máy chủ bằng `tao-thu-vien.sh`, không nằm trong repo): **Sintel** (trailer) © Blender Foundation | durian.blender.org, CC BY 3.0 · **Tears of Steel** (CC) Blender Foundation | mango.blender.org, CC BY 3.0 · **Elephants Dream** © Blender Foundation | orange.blender.org, [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/)
- [Video.js](https://videojs.com) (Apache-2.0) · [nginx](https://nginx.org) (BSD-2-Clause) · [nginx-rtmp-module](https://github.com/arut/nginx-rtmp-module) (BSD-2-Clause) · [FFmpeg](https://ffmpeg.org)
