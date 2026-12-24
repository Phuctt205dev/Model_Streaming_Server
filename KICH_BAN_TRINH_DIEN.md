# KỊCH BẢN TRÌNH DIỄN: HỆ THỐNG STREAMING "LUỒNG"

**NT536.R11 · Project 3: Xây dựng hệ thống Streaming · Nhóm 06**

Mỗi chức năng gồm: **Kiến thức nền** (nói trước khi bấm) · **Các bước trình diễn** · **Luồng hoạt động và mã nguồn** (mở file, chỉ vào dòng).

Đường dẫn code tính từ thư mục `Website/`. File `goc/may-chu/nginx-tham-khao.conf` là bản tái dựng để đọc; số dòng trên máy chủ thật khác, khi mở file thật thì tìm theo nội dung.

---

# PHẦN I. CHỨC NĂNG YÊU CẦU

## 1. Xem video theo yêu cầu qua RTMP (chức năng 1)

### 1.1. Kiến thức nền

- **Video theo yêu cầu** (VOD) là video có sẵn trên máy chủ, người xem mở lúc nào cũng được và tua được.
- **RTMP** là giao thức truyền video qua **một kết nối liên tục**: máy chủ đẩy hình và tiếng liên tục cho máy xem. Độ trễ thấp, nhưng trình duyệt không phát được, phải dùng phần mềm như VLC.

### 1.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | Trang web → mục **Hướng dẫn** → phần 3 → bấm **Chép** địa chỉ video có sẵn | Địa chỉ tự điền đúng IP máy chủ |
| 2 | VLC → Ctrl+N → dán `rtmp://192.168.152.154:1935/vod/BigBuckBunny_320x180.mp4` → Play | Phim phát |
| 3 | Kéo thanh thời gian | Tua được |

### 1.3. Luồng hoạt động và mã nguồn

```
VLC ─RTMP, cổng 1935─► nginx (khối rtmp) ─► application vod ─► đọc /var/vds/<tên file> ─► gửi lại cho VLC
```

| # | Việc | Code |
|---|---|---|
| 1 | nginx nghe kết nối RTMP ở cổng 1935 | [nginx-tham-khao.conf:79-81](goc/may-chu/nginx-tham-khao.conf#L79-L81) |
| 2 | Phần `/vod/` trong địa chỉ chọn ứng dụng `vod`; `play` lấy tên phía sau làm tên file trong `/var/vds` | [nginx-tham-khao.conf:85-87](goc/may-chu/nginx-tham-khao.conf#L85-L87) |
| 3 | Trang ghép địa chỉ `rtmp://` từ địa chỉ đang dùng để mở trang, không ghi cứng IP | [goc/index.html:389](goc/index.html#L389), [goc/js/1-chung.js:108-117](goc/js/1-chung.js#L108-L117) |

```nginx
application vod {
    play /var/vds;     # rtmp://<máy chủ>:1935/vod/<tên file>  →  /var/vds/<tên file>
}
```

---

## 2. Xem video theo yêu cầu qua HLS (chức năng 2)

### 2.1. Kiến thức nền

- **HLS** cắt video thành **nhiều đoạn nhỏ** (`.ts`, vài giây mỗi đoạn) và một **danh sách phát** (`.m3u8`) ghi thứ tự các đoạn.
- Trình phát tải danh sách, rồi tải lần lượt từng đoạn bằng HTTP như tải trang web, nên **mọi trình duyệt** đều xem được.
- **Video.js** là trình phát video mã nguồn mở; phần **VHS** bên trong giúp trình duyệt đọc HLS.

| | RTMP | HLS |
|---|---|---|
| Cách truyền | Một kết nối liên tục | Nhiều file nhỏ qua HTTP |
| Xem bằng | VLC | Mọi trình duyệt |
| Độ trễ khi phát trực tiếp | 2–5 giây | 10–20 giây |

### 2.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | Mở `http://192.168.152.154/` → mục **Video** → bấm ▶ | Phim phát |
| 2 | F12 → tab **Network** → lọc `m3u8`, rồi `.ts` | Trình duyệt tải danh sách trước, rồi từng đoạn `.ts` |
| 3 | Tua tới giữa phim | Trình duyệt tải thẳng đoạn ở giữa |

### 2.3. Luồng hoạt động và mã nguồn

```
(Một lần) file gốc ─FFmpeg─► /var/hls/vod/: danh sách .m3u8 + các đoạn .ts
(Mỗi lần xem) Trình duyệt ─HTTP GET /vod/...m3u8, rồi từng .ts─► nginx (location /vod/) ─► Video.js ghép lại thành video
```

| # | Việc | Code |
|---|---|---|
| 1 | FFmpeg cắt HLS (lệnh bên dưới) | |
| 2 | Địa chỉ `/vod/` trên web ứng với thư mục `/var/hls/vod/` | [nginx-tham-khao.conf:47-50](goc/may-chu/nginx-tham-khao.conf#L47-L50) |
| 3 | Nạp Video.js | [goc/index.html:582](goc/index.html#L582) |
| 4 | Gắn Video.js vào thẻ `<video>` | [goc/js/2-video-co-san.js:53-63](goc/js/2-video-co-san.js#L53-L63) |
| 5 | Đưa địa chỉ danh sách phát cho trình phát (kiểu `application/x-mpegURL` = HLS) | [goc/js/2-video-co-san.js:180](goc/js/2-video-co-san.js#L180) |

```bash
ffmpeg -i /var/vds/big_buck_bunny_720p_h264.mov -map 0:v:0 -map 0:a:0 \
  -c:v libx264 -preset veryfast -profile:v baseline -level 3.1 \
  -b:v 2500k -maxrate 2500k -bufsize 5000k -g 48 -sc_threshold 0 \
  -c:a aac -b:a 128k -ac 2 \
  -start_number 0 -hls_time 10 -hls_list_size 0 -f hls /var/hls/vod/index.m3u8
```

---

## 3. Phát trực tiếp từ OBS, xem trên web (chức năng 3 và 5)

### 3.1. Kiến thức nền

- **Livestream** là phát hình đang xảy ra: máy chủ nhận tới đâu chuyển cho người xem tới đó.
- **OBS Studio** gom hình (cửa sổ, webcam), nén (H.264, AAC) rồi gửi lên máy chủ bằng RTMP.
- Máy chủ vừa cho VLC xem thẳng qua RTMP, vừa **cắt thành HLS** cho trình duyệt.
- Web trễ 10–20 giây: máy chủ chỉ cắt được đoạn ở **khung hình chính** do OBS chèn vào, đo thực tế mỗi đoạn khoảng 4,3 giây (đặt 3 giây), và trình phát bắt đầu lùi vài đoạn so với đoạn mới nhất.

### 3.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | Mục **Trực tiếp** | Màn chờ "Chưa có ai phát" |
| 2 | OBS → Settings → Stream: Server `rtmp://192.168.152.154:1935/live`, Key `stream` → **Start Streaming** | |
| 3 | Đợi 10–20 giây, không tải lại trang | Nhãn **"Đang phát"**, chấm đỏ trên nút mục, video tự hiện |
| 4 | VLC → Ctrl+N → `rtmp://192.168.152.154:1935/live/stream` | VLC trễ ít hơn rõ rệt |

### 3.3. Luồng hoạt động và mã nguồn

```
OBS ─RTMP─► application live/stream ─push─► application hls ─cắt đoạn 3s─► /var/hls/live/stream/index.m3u8 ─HTTP /live/─► Trình duyệt
                      └──────────────RTMP─────────────► VLC
```

| # | Việc | Code |
|---|---|---|
| 1 | Ứng dụng `live` nhận luồng (Server `.../live` + Key `stream` → `live/stream`) | [nginx-tham-khao.conf:90-91](goc/may-chu/nginx-tham-khao.conf#L90-L91) |
| 2 | `push` gửi bản sao sang ứng dụng `hls` trên chính máy chủ | [nginx-tham-khao.conf:101](goc/may-chu/nginx-tham-khao.conf#L101) |
| 3 | `hls` chỉ nhận luồng từ chính máy chủ; bật cắt HLS, đoạn 3 giây, mỗi luồng một thư mục | [nginx-tham-khao.conf:111-120](goc/may-chu/nginx-tham-khao.conf#L111-L120) |
| 4 | Đưa thư mục HLS lên web ở `/live/` | [nginx-tham-khao.conf:54-57](goc/may-chu/nginx-tham-khao.conf#L54-L57) |
| 5 | Trang tự biết có người phát: mỗi 5 giây hỏi `HEAD` file `index.m3u8`; file được sửa trong 20 giây = đang phát (so bằng giờ máy chủ) | [goc/js/3-truc-tiep.js:89-99](goc/js/3-truc-tiep.js#L89-L99) |
| 6 | Đổi nhãn, chấm đỏ, ẩn màn chờ, nạp video | [goc/js/3-truc-tiep.js:114-139](goc/js/3-truc-tiep.js#L114-L139) |

```nginx
application live {
    live on;
    push rtmp://127.0.0.1:1935/hls;
}
application hls {
    live on;
    allow publish 127.0.0.1;
    deny publish all;
    hls on;
    hls_path /var/hls/live;
    hls_fragment 3s;
    hls_nested on;
}
```

---

## 4. Phát trực tiếp từ camera điện thoại (chức năng 4)

### 4.1. Kiến thức nền

- Mô hình của đề: điện thoại (**Larix Broadcaster**) → RTMP/SRT → OBS → RTMP → máy chủ.
- **SRT** là giao thức chạy trên UDP, **chịu được mạng chập chờn** (tự gửi lại gói bị mất), hợp để đưa hình từ điện thoại về.
- Điện thoại kết nối vào **Mobile Hotspot** của laptop (laptop `192.168.137.1`).

### 4.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | Laptop bật Mobile Hotspot, iPhone vào hotspot | |
| 2 | OBS: nguồn **Media Source** `srt://192.168.137.1:9000?mode=listener` | OBS đứng chờ điện thoại |
| 3 | Larix: kết nối `srt://192.168.137.1:9000`, quay camera sau vào đồ vật, bấm phát | Hình iPhone hiện trong OBS |
| 4 | OBS **Start Streaming** → mục Trực tiếp | Hình từ điện thoại trên trang web |

### 4.3. Luồng hoạt động và mã nguồn

```
iPhone (Larix) ─SRT, UDP 9000─► OBS ─RTMP, 1935─► application live ─► như chức năng 3
```

| # | Việc | Code |
|---|---|---|
| 1 | Máy chủ không sửa gì: với máy chủ, OBS vẫn là người phát | [nginx-tham-khao.conf:90-91](goc/may-chu/nginx-tham-khao.conf#L90-L91) |
| 2 | Địa chỉ cho OBS và Larix trên trang | [goc/index.html:444-463](goc/index.html#L444-L463) |

---

## 5. Phát lại lên YouTube Live và Facebook Live (chức năng 6 và 7)

### 5.1. Kiến thức nền

- **Phát lại** (restream): máy chủ chuyển tiếp luồng nhận từ OBS lên nền tảng khác; OBS chỉ gửi một lần.
- Mỗi nền tảng cấp một **khóa luồng**, giống mật khẩu. Khóa cất trong **file riêng quyền 600** (chỉ quản trị viên đọc), không nằm trong cấu hình chính.
- **YouTube** nhận RTMP → nginx chuyển thẳng. **Facebook** chỉ nhận **RTMPS** (RTMP có mã hóa), nginx-rtmp không gửi được → gọi **FFmpeg** chuyển tiếp với `-c copy` (không nén lại).
- Trang có ô **dán link YouTube** để xem buổi phát ngay trên trang (như ảnh mẫu trang 11 của đề).

### 5.2. Các bước trình diễn

> Trước khi phát: YouTube để **Không công khai** (限定公開), Facebook để **Chỉ mình tôi** (自分のみ). Không mở file `*-push.conf`, không chạy `nginx -T` khi đang chiếu (in ra khóa).

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | OBS đang phát → **YouTube Studio** | Hình từ OBS hiện, đang phát |
| 2 | Chép link buổi phát → trang web, mục Trực tiếp → phần **"Xem buổi phát trên YouTube ngay tại đây"** → dán → bấm nút | Khung YouTube trên trang |
| 3 | **Facebook Live Producer** | Hình từ máy chủ hiện ở phần xem trước |

### 5.3. Luồng hoạt động và mã nguồn

```
OBS ─► application live/stream
          ├─ push ─RTMP─► rtmp://a.rtmp.youtube.com/live2/<khóa>                    ─► YouTube
          └─ exec_push FFmpeg -c copy ─RTMPS─► rtmps://live-api-s.facebook.com:443/rtmp/<khóa> ─► Facebook
```

| # | Việc | Code |
|---|---|---|
| 1 | Cấu hình chính chỉ có 2 dòng `include` | [nginx-tham-khao.conf:106-107](goc/may-chu/nginx-tham-khao.conf#L106-L107) |
| 2 | File YouTube: một dòng `push` | [goc/may-chu/youtube-push.conf.example](goc/may-chu/youtube-push.conf.example) |
| 3 | File Facebook: `exec_push` gọi FFmpeg | [goc/may-chu/facebook-push.conf.example](goc/may-chu/facebook-push.conf.example) |
| 4 | Lấy mã video 11 ký tự từ các dạng link YouTube | [goc/js/3-truc-tiep.js:302-309](goc/js/3-truc-tiep.js#L302-L309) |
| 5 | Tạo khung nhúng `youtube.com/embed/<mã>` | [goc/js/3-truc-tiep.js:311-321](goc/js/3-truc-tiep.js#L311-L321) |

```nginx
push rtmp://a.rtmp.youtube.com/live2/<KHOA_YOUTUBE>;
exec_push /usr/bin/ffmpeg -loglevel error -i rtmp://127.0.0.1:1935/$app/$name
          -c copy -f flv rtmps://live-api-s.facebook.com:443/rtmp/<KHOA_FACEBOOK>;
```

---

## 6. Truyền phát thích ứng (chức năng 8 và 9)

### 6.1. Kiến thức nền

- Máy chủ chuẩn bị **cùng một video ở nhiều chất lượng** (720p, 480p, 360p); trình phát đổi qua lại **giữa chừng** không bị ngắt.
- **Chọn tay** (chức năng 8): người xem bấm 720p/480p/360p.
- **Tự động theo mạng** (chức năng 9): trình phát đo tốc độ tải từng đoạn; mạng chậm thì hạ xuống bản nhẹ để không đứng hình.
- **Danh sách tổng** `master.m3u8` liệt kê các bản cùng tốc độ dữ liệu và độ phân giải.

### 6.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | Mục Video đang phát | Nút **Tự động · 720p · 480p · 360p**, dòng "Đang hiển thị … · Tốc độ mạng đo được …" |
| 2 | Bấm **360p** | Hình mờ đi, "Đang hiển thị: 360p" |
| 3 | Bấm **Tự động**, F12 → Network → **Slow 4G** | 10–20 giây sau tự hạ xuống mức thấp |
| 4 | Đổi lại **No throttling** | Tự nâng lên lại |

### 6.3. Luồng hoạt động và mã nguồn

```
(Một lần) FFmpeg: video gốc ─split─► 3 nhánh ─scale─► 720p / 480p / 360p ─► mỗi bản một danh sách + master.m3u8
(Khi xem) Video.js đọc master.m3u8 ─► đo tốc độ ─► chọn bản; bấm nút ─► code tắt các bản không được chọn
```

| # | Việc | Code |
|---|---|---|
| 1 | FFmpeg chia 3 nhánh, đổi kích thước, nén 2500k / 1200k / 700k; khung hình chính mỗi 2 giây ở cả 3 bản để đổi bản không giật; `-var_stream_map`, `-master_pl_name` tạo danh sách tổng | [goc/may-chu/tao-thu-vien.sh:79-97](goc/may-chu/tao-thu-vien.sh#L79-L97) |
| 2 | Luôn dùng bộ phát HLS của Video.js; không giới hạn chất lượng theo cỡ khung (nếu không, khung nhỏ không bao giờ lên 720p) | [goc/js/2-video-co-san.js:55-59](goc/js/2-video-co-san.js#L55-L59) |
| 3 | Lấy danh sách bản từ VHS, vẽ nút | [goc/js/2-video-co-san.js:73-120](goc/js/2-video-co-san.js#L73-L120) |
| 4 | Chọn tay = chỉ bật bản trùng chiều cao; Tự động = bật tất cả | [goc/js/2-video-co-san.js:85-91](goc/js/2-video-co-san.js#L85-L91) |
| 5 | Mỗi giây ghi chiều cao hình và tốc độ mạng đo được | [goc/js/2-video-co-san.js:132-142](goc/js/2-video-co-san.js#L132-L142) |

```js
function chon(cao) {            // 0 = Tự động
  dangChon = cao;
  cacMuc().forEach(function (muc) {
    muc.enabled(cao === 0 || muc.height === cao);
  });
  veNut();
}
```

---

## 7. Ghi lại buổi phát (chức năng 10)

### 7.1. Kiến thức nền

- Máy chủ **tự ghi** mỗi buổi phát thành một file riêng (tên có số thời gian, không ghi đè).
- File ghi ở định dạng **.flv**, định dạng gốc của RTMP.

### 7.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | Lúc OBS đang phát → mục **Bản ghi** | Dòng trên cùng **"● Đang ghi, file còn lớn dần"** |
| 2 | OBS **Stop Streaming**, đợi 10–20 giây | Dòng đó có nút **Tải .flv** |

### 7.3. Luồng hoạt động và mã nguồn

```
OBS phát ─► application live: record all ─► /var/rec/stream-<số>.flv
Trang (mỗi 10 giây) ─GET /rec/─► nginx liệt kê file dạng JSON ─► vẽ bảng
```

| # | Việc | Code |
|---|---|---|
| 1 | Ghi mọi luồng phát lên, mỗi buổi một tên riêng | [nginx-tham-khao.conf:94-96](goc/may-chu/nginx-tham-khao.conf#L94-L96) |
| 2 | Đưa `/var/rec` lên web, liệt kê dạng JSON, chỉ mạng nội bộ | [goc/may-chu/rec-location.conf:20-31](goc/may-chu/rec-location.conf#L20-L31) |
| 3 | "Đang ghi" = file .flv được sửa trong 15 giây gần nhất | [goc/js/5-ban-ghi.js:159](goc/js/5-ban-ghi.js#L159) |

```nginx
record all;
record_path /var/rec;
record_unique on;
```

---

## 8. Thống kê máy chủ (chức năng 11)

### 8.1. Kiến thức nền

- nginx-rtmp có trang số liệu `/stat` dạng **XML**: luồng nào, ai phát, ai xem, độ phân giải, tốc độ, thời gian.
- Trang gốc dùng **XSLT** (Chrome đang bỏ) và hiện **địa chỉ kết nối**, có cả địa chỉ đẩy lên YouTube kèm khóa.
- Nhóm tự viết mục Thống kê: JavaScript đọc XML, **không đọc trường địa chỉ**, chỉ cho xem trong mạng nội bộ.

### 8.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | OBS đang phát → mục **Thống kê** | 4 ô: tốc độ vào, tốc độ ra, số luồng đang phát, thời gian máy chủ chạy |
| 2 | Bảng **Các luồng** | `live/stream`: độ phân giải, fps, H.264, AAC, tốc độ |
| 3 | Mở VLC xem `rtmp://…/live/stream`, đợi 5 giây | Số người xem của `live/stream` tăng |
| 4 | **Chi tiết từng kết nối** | OBS (phát lên), Nginx, FFmpeg, VLC: chính là sơ đồ hệ thống đang chạy |

### 8.3. Luồng hoạt động và mã nguồn

```
Trang (mỗi 5 giây, khi mở mục) ─GET /stat─► nginx: rtmp_stat all ─► XML ─► DOMParser ─► điền 4 ô và 2 bảng
```

| # | Việc | Code |
|---|---|---|
| 1 | `location /stat`, chỉ mạng `192.168.152.x` | [nginx-tham-khao.conf:66-77](goc/may-chu/nginx-tham-khao.conf#L66-L77) |
| 2 | Đọc `/stat`, phân tích XML bằng `DOMParser` | [goc/js/4-thong-ke.js:249-273](goc/js/4-thong-ke.js#L249-L273) |
| 3 | Duyệt `server → application → stream → client`, điền bảng | [goc/js/4-thong-ke.js:170-244](goc/js/4-thong-ke.js#L170-L244) |
| 4 | Không đọc `<address>` | [goc/js/4-thong-ke.js:215-225](goc/js/4-thong-ke.js#L215-L225) |
| 5 | Đoán tên phần mềm từ chuỗi tự giới thiệu `flashver` | [goc/js/4-thong-ke.js:107-120](goc/js/4-thong-ke.js#L107-L120) |

---

# PHẦN II. CHỨC NĂNG THÊM

## 9. Thư viện video

### 9.1. Kiến thức nền

- Trang xem video có **danh sách 4 phim** bên cạnh (như ảnh mẫu trang 8 của đề): Big Buck Bunny, Sintel (trailer), Elephants Dream, Tears of Steel, phim mở của Blender Foundation (giấy phép Creative Commons).
- Mỗi phim có 3 chất lượng và ảnh thu nhỏ. Danh sách lưu thành file **JSON**; thêm phim chỉ cần chạy lại script, không sửa trang.

### 9.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | Mục Video → cột "Thư viện video" | 4 thẻ có ảnh, thời lượng, bản quyền |
| 2 | Bấm **Tears of Steel** | Phim, tiêu đề, nút chất lượng đổi theo |

### 9.3. Luồng hoạt động và mã nguồn

```
(Một lần) tao-thu-vien.sh: tải phim ─► FFmpeg 3 chất lượng ─► ảnh thu nhỏ ─► danh-sach.json
(Mở trang) GET /vod/thu-vien/danh-sach.json ─► kiểm tra từng phim ─► vẽ thẻ ─► bấm thẻ ─► đổi nguồn Video.js
```

| # | Việc | Code |
|---|---|---|
| 1 | Danh sách phim cần tạo | [goc/may-chu/tao-thu-vien.sh:42-46](goc/may-chu/tao-thu-vien.sh#L42-L46) |
| 2 | Ghi `danh-sach.json` ra file tạm rồi đổi tên (không bao giờ đọc phải file dở) | [goc/may-chu/tao-thu-vien.sh:140-161](goc/may-chu/tao-thu-vien.sh#L140-L161) |
| 3 | Trang đọc danh sách | [goc/js/2-video-co-san.js:250-260](goc/js/2-video-co-san.js#L250-L260) |
| 4 | Chỉ nhận phim có đường dẫn trong `/vod/`, đuôi `.m3u8` | [goc/js/2-video-co-san.js:168-171](goc/js/2-video-co-san.js#L168-L171) |
| 5 | Bấm thẻ → đổi phim | [goc/js/2-video-co-san.js:174-195](goc/js/2-video-co-san.js#L174-L195) |

---

## 10. Livestream nhiều chất lượng

### 10.1. Kiến thức nền

- Chức năng 8, 9 làm nhiều chất lượng cho video có sẵn (nén trước). Với livestream phải **nén ngay lúc đang phát**, ra 3 bản cùng lúc, kịp thời gian thực.
- Mỗi khi có người phát, nginx **tự chạy FFmpeg** nén ra 720p, 480p, 360p rồi gửi ngược vào máy chủ; nginx gom 3 bản thành một danh sách tổng.

### 10.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | OBS đang phát → mục Trực tiếp | Nút **Tự động · 720p · 480p · 360p** |
| 2 | Bấm **360p**; rồi **Tự động** + F12 → **Slow 4G** | Đổi chất lượng như chức năng 8, 9 |
| 3 | Mục Thống kê | Có thêm `hls/stream_720p`, `_480p`, `_360p` |

### 10.3. Luồng hoạt động và mã nguồn

```
OBS ─► live/stream ├─ push ─────────► hls/stream                → /live/stream/index.m3u8 (bản gốc)
                   └─ exec_push FFmpeg ─► hls/stream_720p, _480p, _360p ─hls_variant─► /live/stream.m3u8 (danh sách tổng)
Trang: danh sách tổng còn mới → phát danh sách tổng; không → phát bản gốc
```

| # | Việc | Code |
|---|---|---|
| 1 | `exec_push` chạy FFmpeg khi có người phát, tắt khi ngừng; nén 3 bản (`veryfast`, giữ nguyên tiếng) | [goc/may-chu/abr-exec.conf:42-59](goc/may-chu/abr-exec.conf#L42-L59) |
| 2 | `hls_variant` gom các luồng đuôi `_720p/_480p/_360p` thành danh sách tổng | [goc/may-chu/abr-variant.conf:26-28](goc/may-chu/abr-variant.conf#L26-L28) |
| 3 | Trang chọn nguồn: có bản nhiều chất lượng thì dùng, không thì bản gốc | [goc/js/3-truc-tiep.js:101-112](goc/js/3-truc-tiep.js#L101-L112) |
| 4 | Nút chọn chất lượng dùng lại cách của chức năng 8 | [goc/js/3-truc-tiep.js:159-211](goc/js/3-truc-tiep.js#L159-L211) |

---

## 11. Tua lại livestream tối đa 10 phút

### 11.1. Kiến thức nền

- Danh sách phát của livestream thường chỉ giữ vài đoạn mới nhất. Giữ **nhiều đoạn hơn** thì người xem kéo lùi được, giống nút tua lại trên YouTube Live.

### 11.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | OBS phát được vài phút → mục Trực tiếp → kéo thanh thời gian lùi 1–2 phút | Hình quay lại lúc trước |
| 2 | Bấm **LIVE** | Về hiện tại |

### 11.3. Luồng hoạt động và mã nguồn

| # | Việc | Code |
|---|---|---|
| 1 | Giữ các đoạn của 10 phút gần nhất | [nginx-tham-khao.conf:118](goc/may-chu/nginx-tham-khao.conf#L118) `hls_playlist_length 10m;` |
| 2 | Bật giao diện livestream của Video.js (thanh kéo, nút LIVE) | [goc/js/3-truc-tiep.js:66](goc/js/3-truc-tiep.js#L66) `liveui: true` |

---

## 12. Đếm số người đang xem

### 12.1. Kiến thức nền

- Người xem web tải HLS bằng nhiều yêu cầu HTTP rời rạc, máy chủ RTMP **không biết** có bao nhiêu người.
- Cách làm **nhịp tim**: trang của mỗi người đang xem gửi tín hiệu "tôi đang xem" mỗi 10 giây kèm **mã ngẫu nhiên** (không chứa thông tin cá nhân). Máy chủ đếm số mã khác nhau trong 30 giây gần nhất.
- Chỉ đếm khi **đang xem thật**: mục Trực tiếp đang mở, tab đang hiện, video đang chạy.

### 12.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | OBS đang phát → mục Trực tiếp | **"👁 1 người đang xem"** |
| 2 | Mở **cửa sổ** trình duyệt thứ hai (không phải tab), đặt cạnh, bấm ▶ | Khoảng 10 giây sau cả hai hiện **"👁 2 người đang xem"** |
| 3 | Tạm dừng cửa sổ thứ hai | Khoảng 30 giây sau về 1 |

### 12.3. Luồng hoạt động và mã nguồn

```
Trang (mỗi 10 giây) ─GET /dem-xem?id=<mã>─► nginx ghi 1 dòng vào dem-xem.log, trả 204
Python (mỗi 5 giây): đếm mã khác nhau trong 30 giây ─► /so-lieu/nguoi-xem.json
Trang (mỗi 5 giây) ─GET /so-lieu/nguoi-xem.json─► "👁 N người đang xem"
```

| # | Việc | Code |
|---|---|---|
| 1 | Tạo mã ngẫu nhiên 16 ký tự | [goc/js/3-truc-tiep.js:236-247](goc/js/3-truc-tiep.js#L236-L247) |
| 2 | Điều kiện "đang xem thật" và gửi nhịp | [goc/js/3-truc-tiep.js:251-262](goc/js/3-truc-tiep.js#L251-L262) |
| 3 | nginx ghi nhịp vào log riêng, trả 204 | [goc/may-chu/dem-xem-location.conf:26-30](goc/may-chu/dem-xem-location.conf#L26-L30) |
| 4 | Python đếm mã khác nhau bằng `set` | [goc/may-chu/dem_nguoi_xem.py:76-89](goc/may-chu/dem_nguoi_xem.py#L76-L89) |
| 5 | Ghi kết quả ra file tạm rồi đổi tên | [goc/may-chu/dem_nguoi_xem.py:92-97](goc/may-chu/dem_nguoi_xem.py#L92-L97) |
| 6 | Trang đọc kết quả; file cũ quá 30 giây thì ẩn | [goc/js/3-truc-tiep.js:265-282](goc/js/3-truc-tiep.js#L265-L282) |

---

## 13. Xem bản ghi ngay trên trang web

### 13.1. Kiến thức nền

- Trình duyệt **không phát được .flv**. Ngay khi buổi phát kết thúc, máy chủ tự gọi FFmpeg **đổi sang .mp4** (`-c copy`: chỉ đổi vỏ, không nén lại, mất vài giây).

### 13.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | Sau khi dừng phát → mục Bản ghi | Dòng ghi ".flv + .mp4", có nút **▶ Xem**, **Tải .mp4** |
| 2 | Bấm **▶ Xem** | Bản ghi phát ngay phía trên bảng |

### 13.3. Luồng hoạt động và mã nguồn

```
OBS dừng ─► exec_record_done: FFmpeg -c copy ─► /var/rec/stream-<số>.mp4
Trang ─► gom cặp .flv + .mp4 thành một dòng ─► "▶ Xem" ─► thẻ <video> phát /rec/stream-<số>.mp4
```

| # | Việc | Code |
|---|---|---|
| 1 | Ghi xong thì đổi sang .mp4; `+faststart` cho phát được khi chưa tải hết | [nginx-tham-khao.conf:98](goc/may-chu/nginx-tham-khao.conf#L98) |
| 2 | Gom `.flv` và `.mp4` cùng tên thành một bản ghi | [goc/js/5-ban-ghi.js:72-85](goc/js/5-ban-ghi.js#L72-L85) |
| 3 | Chỉ hiện nút Xem khi đã có .mp4 | [goc/js/5-ban-ghi.js:189-197](goc/js/5-ban-ghi.js#L189-L197) |
| 4 | Phát bằng thẻ `<video>` của trình duyệt | [goc/js/5-ban-ghi.js:95-104](goc/js/5-ban-ghi.js#L95-L104) |

```nginx
exec_record_done /usr/bin/ffmpeg -y -loglevel error -i $path -c copy -movflags +faststart $dirname/$basename.mp4;
```

---

## 14. Xem từ xa qua Tailscale

### 14.1. Kiến thức nền

- Máy chủ là máy ảo sau mạng NAT của VMware, người ở nơi khác không vào được.
- **Tailscale** là mạng riêng ảo: các thiết bị đăng nhập cùng tài khoản **thấy nhau như chung một mạng**, mỗi thiết bị có địa chỉ `100.x.y.z`. Ở đây kết nối đi vòng qua máy trung gian nên chậm hơn.

### 14.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | iPhone dùng 4G, bật Tailscale, Safari mở `http://<IP Tailscale của máy ảo>/` | Trang mở được qua 4G |
| 2 | Mục Thống kê | Bị chặn vì ngoài mạng `192.168.152.x`: bảo vệ có chủ đích |

### 14.3. Luồng hoạt động và mã nguồn

```
iPhone (4G) ─► mạng Tailscale ─► máy ảo 100.x.y.z ─► nginx cổng 80
```

| # | Việc | Code |
|---|---|---|
| 1 | Địa chỉ `rtmp://` trên trang tự đổi theo IP Tailscale | [goc/js/1-chung.js:108-111](goc/js/1-chung.js#L108-L111) |
| 2 | `/stat`, `/rec/` chỉ cho mạng nội bộ | [goc/may-chu/rec-location.conf:28-30](goc/may-chu/rec-location.conf#L28-L30) |
| 3 | Trang báo rõ lý do bị chặn | [goc/js/4-thong-ke.js:267-269](goc/js/4-thong-ke.js#L267-L269) |

---

## 15. Trang web chung và mục Hướng dẫn

### 15.1. Kiến thức nền

- Đề bài mỗi chức năng một trang riêng; nhóm gom vào **một trang** "Luồng" gồm 5 mục: Video, Trực tiếp, Bản ghi, Thống kê, Hướng dẫn.
- Trang **tĩnh** (HTML, CSS, JavaScript); mọi số liệu do JavaScript đọc từ các file nginx phục vụ.
- Mục **Hướng dẫn** dành cho người mới; có nền tối/sáng; dùng được trên điện thoại.

### 15.2. Các bước trình diễn

| Bước | Làm | Chỉ vào |
|---|---|---|
| 1 | Bấm lần lượt 5 mục, rồi F5 | Địa chỉ đổi `#video`, `#truc-tiep`…; tải lại vẫn ở nguyên mục |
| 2 | Bấm nút đổi nền | Sáng/tối, tải lại vẫn nhớ |
| 3 | F12 → Ctrl+Shift+M (chế độ điện thoại) | Thanh mục xuống đáy màn hình |

### 15.3. Luồng hoạt động và mã nguồn

| # | Việc | Code |
|---|---|---|
| 1 | 5 khối `<section>`, mỗi lần chỉ hiện một | [goc/index.html:127](goc/index.html#L127), [164](goc/index.html#L164), [231](goc/index.html#L231), [268](goc/index.html#L268), [326](goc/index.html#L326) |
| 2 | Chuyển mục theo phần `#...` của địa chỉ | [goc/js/1-chung.js:23-53](goc/js/1-chung.js#L23-L53) |
| 3 | Đổi mục thì phát sự kiện `doi-muc`, các khối khác dừng video, ngừng đọc số liệu | [goc/js/1-chung.js:39](goc/js/1-chung.js#L39) |
| 4 | Đổi nền, nhớ bằng `localStorage` | [goc/js/1-chung.js:132-141](goc/js/1-chung.js#L132-L141) |
| 5 | 5 file JS theo mục: chung, video, trực tiếp, thống kê, bản ghi | [goc/index.html:582-588](goc/index.html#L582-L588) |
