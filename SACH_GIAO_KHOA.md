# Sách giáo khoa: Hệ thống Streaming

Mỗi bài là một chức năng, gồm: **Là gì → Đường đi → Code → Nói với cô**.

Hầu hết code nằm trong một tệp: [nginx-tham-khao.conf](goc/may-chu/nginx-tham-khao.conf).

Màu trong sơ đồ: ô nào cùng màu thì cùng vai trò. Số dòng không kèm tên tệp là của `nginx-tham-khao.conf`.

![Chú thích màu](anh/sach/chu-thich.png)

## Bốn từ cần biết trước

| Từ | Nghĩa |
|---|---|
| **Máy chủ** | Máy tính giữ video và gửi video cho người xem. Địa chỉ: `192.168.152.154` |
| **nginx** | Phần mềm chạy trên máy chủ, lo việc nhận và gửi video |
| **Cổng** | Cửa ra vào của máy chủ. Cửa **1935** cho RTMP, cửa **80** cho trang web |
| **RTMP** | Một cách truyền video: nối một đường dây, video chảy liên tục qua đó |

---

## Bài 1. Xem video có sẵn bằng VLC (chức năng 1)

**Là gì?** Phim nằm sẵn trên máy chủ. Người xem dán địa chỉ vào phần mềm VLC là xem được.

**Đường đi**

![Sơ đồ Bài 1](anh/sach/bai-01.png)

**Code**: địa chỉ người xem dán vào chính là tấm bản đồ.

```
rtmp://192.168.152.154 :1935 /vod /BigBuckBunny_320x180.mp4
```

| Phần địa chỉ | Dẫn tới | Dòng |
|---|---|---|
| `:1935` | `listen 1935;` mở cửa 1935 | [81](goc/may-chu/nginx-tham-khao.conf#L81) |
| `/vod` | `application vod {` chọn khối phim có sẵn | [85](goc/may-chu/nginx-tham-khao.conf#L85) |
| `/BigBuckBunny_320x180.mp4` | `play /var/vds;` lấy phim này trong thư mục `/var/vds` | [86](goc/may-chu/nginx-tham-khao.conf#L86) |

**Nói với cô:** "Dạ, VLC gõ cửa 1935. Chữ `/vod` đưa tới khối `application vod`. Dòng `play` tìm phim trong `/var/vds` rồi gửi về cho VLC."

**Nhớ:** 81 → 85 → 86

---

## Bài 2. Xem video có sẵn trên trình duyệt (chức năng 2)

**Là gì?** Vẫn là phim có sẵn, nhưng xem ngay trên trang web, không cần cài VLC.

Trình duyệt không phát được RTMP, nên dùng **HLS**: cắt phim thành nhiều đoạn ngắn, kèm một tờ mục lục.

| Tệp | Là gì |
|---|---|
| `.ts` | Một đoạn phim dài vài giây |
| `.m3u8` | Mục lục, ghi thứ tự các đoạn |

**Đường đi**

![Sơ đồ Bài 2](anh/sach/bai-02.png)

**Code**

| Bước | Dòng code | Ở đâu |
|---|---|---|
| 1. Cắt phim | `-f hls -hls_time 6`: cắt kiểu HLS, mỗi đoạn khoảng 6 giây | [tao-thu-vien.sh:92](goc/may-chu/tao-thu-vien.sh#L92) |
| 2. Xin phim | `trinhPhat.src(...)`: đưa địa chỉ mục lục cho trình phát | [2-video-co-san.js:180](goc/js/2-video-co-san.js#L180) |
| 3. Mở cửa | `listen 80;` | [nginx-tham-khao.conf:33](goc/may-chu/nginx-tham-khao.conf#L33) |
| 4. Chọn khối | `location /vod/ {` | [nginx-tham-khao.conf:47](goc/may-chu/nginx-tham-khao.conf#L47) |
| 5. Lấy tệp | `alias /var/hls/vod/;`: thấy `/vod/` thì tìm trong `/var/hls/vod/` | [nginx-tham-khao.conf:48](goc/may-chu/nginx-tham-khao.conf#L48) |

**Nói với cô:** "Dạ, FFmpeg cắt sẵn phim thành các đoạn ngắn kèm một mục lục. Trình duyệt gõ cửa 80, lấy mục lục trước, rồi tải từng đoạn chiếu nối tiếp nhau."

**Nhớ:** cắt (92) → xin (180) → phát (33 → 47 → 48)

---

## Bài 3. Phát trực tiếp từ OBS (chức năng 5)

**Là gì?** Từ bài này không còn phim có sẵn. Hình đang diễn ra trên laptop được gửi ngay lên máy chủ.

**OBS** là phần mềm trên laptop: quay màn hình hoặc webcam, nén cho nhẹ, rồi gửi đi bằng RTMP.

**Đường đi**

![Sơ đồ Bài 3](anh/sach/bai-03.png)

**Code**: hai ô khai báo trong OBS ghép lại thành tấm bản đồ.

```
Server:      rtmp://192.168.152.154:1935/live
Stream Key:  stream
```

| Phần khai báo | Dẫn tới | Dòng |
|---|---|---|
| `:1935` | `listen 1935;` mở cửa 1935 | [81](goc/may-chu/nginx-tham-khao.conf#L81) |
| `/live` | `application live {` chọn khối nhận hình trực tiếp | [90](goc/may-chu/nginx-tham-khao.conf#L90) |
| (không có) | `live on;` cho phép phát trực tiếp trong khối này | [91](goc/may-chu/nginx-tham-khao.conf#L91) |
| `stream` | Tên buổi phát, do mình đặt. Người xem dùng tên này để tìm đúng buổi | |

**Nói với cô:** "Dạ, OBS nén hình rồi gửi vào cửa 1935. Chữ `/live` đưa tới khối `application live`. Dòng `live on` cho phép khối này nhận hình rồi chuyển ngay cho người xem."

**Nhớ:** 81 → 90 → 91

---

## Bài 4. Phát trực tiếp từ camera (chức năng 4)

**Là gì?** Giống Bài 3, chỉ đổi nguồn hình: thay màn hình bằng webcam hoặc camera điện thoại.

**Larix** là ứng dụng trên điện thoại, vừa quay vừa gửi hình đi.

**Đường đi**: có ba cách, đều kết thúc ở khối `live`.

![Sơ đồ Bài 4](anh/sach/bai-04.png)

**SRT** là một cách gửi video khác, chịu được Wi-Fi chập chờn tốt hơn RTMP.

**Code**: máy chủ không thêm dòng nào, vẫn dùng 81 → 90 → 91. Chỉ khác địa chỉ khai báo trên điện thoại và OBS.

| Cách | Khai báo ở | Địa chỉ | Dòng |
|---|---|---|---|
| 2 | OBS (đứng chờ) | `srt://192.168.137.1:9000?mode=listener` | [index.html:474](goc/index.html#L474) |
| 2 | Điện thoại (gọi tới) | `srt://192.168.137.1:9000` | [index.html:487](goc/index.html#L487) |
| 3 | Điện thoại | `rtmp://192.168.137.1:1935/live/stream` | [index.html:448](goc/index.html#L448) |

`192.168.137.1` là địa chỉ của laptop, khi điện thoại dùng Wi-Fi do laptop phát ra.

**Nói với cô:** "Dạ, camera chỉ thay nguồn hình. Dù đi qua OBS hay gửi thẳng, hình đều vào khối `application live`, nên máy chủ không phải sửa gì."

**Nhớ:** máy chủ giữ nguyên 81 → 90 → 91

### Thực hành: phát bằng camera điện thoại

**Chuẩn bị (cho cả hai cách)**

1. Bật máy ảo, mở `http://192.168.152.154/` thấy trang web là được.
2. Trên laptop, bật **Mobile Hotspot**. Cho điện thoại vào Wi-Fi đó.
3. Trên điện thoại, mở **Larix**. Được hỏi quyền camera, micro, mạng cục bộ thì chọn **Cho phép**.
4. Kiểm tra YouTube và Facebook đang để riêng tư, vì hình phát lên cũng được gửi tới đó.

**Cách A. Qua OBS (nên dùng, không phải đụng tường lửa)**

1. OBS: trong **Sources**, bấm **+**, chọn **Media Source**. Đã tạo sẵn nguồn `Larix SRT` thì bỏ qua bước này.
   - Bỏ dấu tích **Local File**
   - Input: `srt://192.168.137.1:9000?mode=listener`
   - Input Format: `mpegts`
2. Larix: **⚙ → Connections → +**, điền URL `srt://192.168.137.1:9000`, lưu lại và chỉ bật kết nối này.
3. Larix: bấm nút phát. Hình điện thoại hiện trong OBS. Hình chưa vừa khung thì chọn nguồn rồi bấm **Ctrl + F**.
4. OBS: bấm **Start Streaming**.
5. Mở web, vào mục **Trực tiếp**, đợi khoảng 15–31 giây là thấy hình.
6. Dừng: OBS bấm **Stop Streaming** trước, rồi dừng Larix.

**Cách B. Gửi thẳng lên máy chủ (không cần OBS)**

1. Dừng OBS nếu đang phát, vì mỗi lúc chỉ một nơi được phát.
2. Mở cửa 1935 trên tường lửa Windows cho riêng điện thoại. Mở **PowerShell bằng quyền quản trị**, chạy:
   ```powershell
   New-NetFirewallRule -DisplayName "Larix RTMP" -Direction Inbound -Protocol TCP -LocalPort 1935 -RemoteAddress 192.168.137.0/24 -Action Allow
   ```
3. Larix: **⚙ → Connections → +**, điền URL `rtmp://192.168.137.1:1935/live/stream`, lưu lại và chỉ bật kết nối này.
4. Larix: bấm nút phát, rồi mở mục **Trực tiếp** trên web và đợi như Cách A.
5. Xong thì dừng Larix và đóng cửa lại:
   ```powershell
   Remove-NetFirewallRule -DisplayName "Larix RTMP"
   ```

**Không thấy hình?**

| Hiện tượng | Kiểm tra |
|---|---|
| Larix không kết nối được | Điện thoại còn ở Wi-Fi của laptop không; đã cho phép mạng cục bộ chưa |
| OBS không có hình | Dừng Larix, đợi vài giây rồi bấm phát lại |
| Cách B không vào được | Tường lửa đang chặn cửa 1935: làm lại bước 2, hoặc chuyển sang Cách A |
| Web báo chưa có ai phát | Cách A: đã bấm **Start Streaming** trong OBS chưa |

Trên hình có chữ "TEST STREAM" là bình thường, vì Larix là bản miễn phí.

---

## Bài 5. Xem trực tiếp trên trang web (chức năng 3)

**Là gì?** OBS đang phát (Bài 3), người xem mở trang web là thấy.

OBS gửi bằng RTMP, trình duyệt chỉ xem được HLS. Vì vậy máy chủ phải **đổi RTMP thành HLS ngay trong lúc nhận hình**.

**Đường đi**: nhận, chép, cắt, phát.

![Sơ đồ Bài 5](anh/sach/bai-05.png)

**Code**: tất cả ở [nginx-tham-khao.conf](goc/may-chu/nginx-tham-khao.conf#L90)

| Bước | Dòng code | Dòng |
|---|---|---|
| Nhận | `application live {` nhận hình từ OBS | [90](goc/may-chu/nginx-tham-khao.conf#L90) |
| Chép | `push rtmp://127.0.0.1:1935/hls;` gửi một bản sang khối `hls` (`127.0.0.1` là chính máy này) | [101](goc/may-chu/nginx-tham-khao.conf#L101) |
| Cắt | `application hls {` khối chuyên cắt | [111](goc/may-chu/nginx-tham-khao.conf#L111) |
| | `hls on;` bật cắt | [115](goc/may-chu/nginx-tham-khao.conf#L115) |
| | `hls_path /var/hls/live;` cất đoạn ở đây | [116](goc/may-chu/nginx-tham-khao.conf#L116) |
| | `hls_fragment 3s;` mỗi đoạn khoảng 3 giây | [117](goc/may-chu/nginx-tham-khao.conf#L117) |
| Phát | `location /live/ {` đưa các đoạn lên web | [54](goc/may-chu/nginx-tham-khao.conf#L54) |

**Làm thêm: tua lại 10 phút.** Dòng [118](goc/may-chu/nginx-tham-khao.conf#L118) `hls_playlist_length 10m;` giữ lại các đoạn của 10 phút gần nhất, nên người vào muộn kéo lùi được.

**Nói với cô:** "Dạ, khối `live` nhận hình, chép một bản sang khối `hls`. Khối `hls` cắt thành các đoạn ngắn và cập nhật mục lục liên tục. Trình duyệt lấy các đoạn đó qua `/live/` rồi chiếu nối tiếp nhau."

**Vì sao web trễ 15–31 giây, VLC chỉ 2–5 giây?** Web phải chờ cắt xong đoạn, và trình phát giữ sẵn vài đoạn cho khỏi giật. VLC lấy thẳng từ khối `live`, không chờ cắt.

**Nhớ:** nhận 90 → chép 101 → cắt 111 → phát 54

---

## Bài 6. Phát lại lên YouTube (chức năng 6)

**Là gì?** OBS chỉ phát một lần lên máy chủ. Máy chủ tự gửi thêm một bản lên YouTube.

**Đường đi**

![Sơ đồ Bài 6](anh/sach/bai-06.png)

**Code**

| Bước | Dòng code | Ở đâu |
|---|---|---|
| Nhận | `application live {` | [nginx-tham-khao.conf:90](goc/may-chu/nginx-tham-khao.conf#L90) |
| Mở tệp riêng | `include /etc/nginx/youtube-push.conf;` lấy nội dung tệp đó đặt vào đây | [nginx-tham-khao.conf:106](goc/may-chu/nginx-tham-khao.conf#L106) |
| Gửi đi | `push rtmp://a.rtmp.youtube.com/live2/<KHOA_YOUTUBE>;` | [youtube-push.conf.example:12](goc/may-chu/youtube-push.conf.example#L12) |

Vẫn là `push` của Bài 5, chỉ đổi nơi nhận: Bài 5 gửi cho chính mình, Bài 6 gửi cho YouTube.

**Khóa luồng** là mật khẩu để phát lên kênh của mình. Ai có khóa là phát được, nên khóa nằm ở tệp riêng trên máy chủ. Tệp `.example` chỉ là mẫu, không có khóa thật.

**Nói với cô:** "Dạ, khối `live` nhận hình từ OBS, rồi dòng `push` gửi thêm một bản lên YouTube kèm khóa của kênh. OBS chỉ cần phát một lần."

**Nhớ:** nhận 90 → mở tệp riêng 106 → push (tệp mẫu, dòng 12)

---

## Bài 7. Phát lại lên Facebook (chức năng 7)

**Là gì?** Giống Bài 6, nhưng gửi lên Facebook.

**Khác ở đâu?** Facebook chỉ nhận **RTMPS**, tức là RTMP có khóa bảo vệ trên đường đi. Lệnh `push` của nginx chỉ gửi được RTMP thường, nên nginx phải nhờ **FFmpeg** gửi giúp.

**Đường đi**

![Sơ đồ Bài 7](anh/sach/bai-07.png)

**Code**

| Bước | Dòng code | Ở đâu |
|---|---|---|
| Nhận | `application live {` | [nginx-tham-khao.conf:90](goc/may-chu/nginx-tham-khao.conf#L90) |
| Mở tệp riêng | `include /etc/nginx/facebook-push.conf;` | [nginx-tham-khao.conf:107](goc/may-chu/nginx-tham-khao.conf#L107) |
| Nhờ FFmpeg gửi | `exec_push /usr/bin/ffmpeg ...` | [facebook-push.conf.example:19](goc/may-chu/facebook-push.conf.example#L19) |

Dòng 19 dài, nhưng chỉ có bốn phần:

| Phần | Nghĩa |
|---|---|
| `exec_push /usr/bin/ffmpeg` | Có người phát thì bật FFmpeg lên |
| `-i rtmp://127.0.0.1:1935/$app/$name` | **Lấy** hình từ khối `live` |
| `-c copy` | **Giữ nguyên** hình, không nén lại |
| `rtmps://live-api-s.facebook.com:443/rtmp/<KHOA_FACEBOOK>` | **Gửi** tới Facebook kèm khóa |

**FFmpeg ở đây không cắt video.** Bài 2 nó làm thợ cắt, bài này nó chỉ làm người đưa thư: nhận RTMP, gửi đi bằng RTMPS.

**Nói với cô:** "Dạ, Facebook chỉ nhận RTMPS, mà nginx chỉ đẩy được RTMP thường. Nên khi có người phát, nginx bật FFmpeg. FFmpeg lấy hình từ khối `live`, giữ nguyên rồi gửi lên Facebook."

**Nhớ:** nhận 90 → mở tệp riêng 107 → FFmpeg gửi (tệp mẫu, dòng 19)

---

## Bài 8. Ghi lại buổi phát (chức năng 10)

**Là gì?** Đang phát thì máy chủ tự lưu lại thành tệp, để sau này xem lại.

**Đường đi**

![Sơ đồ Bài 8](anh/sach/bai-08.png)

**Code**: ngay trong khối `live`

| Dòng code | Nghĩa | Dòng |
|---|---|---|
| `record all;` | Ghi cả hình và tiếng | [94](goc/may-chu/nginx-tham-khao.conf#L94) |
| `record_path /var/rec;` | Cất tệp ở đây | [95](goc/may-chu/nginx-tham-khao.conf#L95) |
| `record_unique on;` | Mỗi buổi một tên riêng, không ghi đè buổi cũ | [96](goc/may-chu/nginx-tham-khao.conf#L96) |

**Làm thêm: xem bản ghi trên web.** nginx ghi ra `.flv`, trình duyệt không mở được, nên cần hai bước nữa:

| Dòng code | Nghĩa | Ở đâu |
|---|---|---|
| `exec_record_done /usr/bin/ffmpeg ...` | Ghi xong thì gọi FFmpeg đổi `.flv` sang `.mp4` | [nginx-tham-khao.conf:98](goc/may-chu/nginx-tham-khao.conf#L98) |
| `location /rec/ {` | Đưa thư mục `/var/rec` lên web | [rec-location.conf:20](goc/may-chu/rec-location.conf#L20) (gọi từ [dòng 42](goc/may-chu/nginx-tham-khao.conf#L42)) |

**Nói với cô:** "Dạ, `record all` làm khối `live` vừa nhận hình vừa ghi ra tệp `.flv`. Phát xong, FFmpeg đổi sang `.mp4` để xem được ngay trên trang web."

**Nhớ:** ghi 94 → cất 95 → đặt tên 96 → đổi 98

---

## Bài 9. Tự chọn chất lượng 720p, 480p, 360p (chức năng 8)

**Là gì?** Người xem bấm nút để đổi độ nét, giống YouTube. Nét cao thì đẹp nhưng cần mạng nhanh.

**Đường đi**: máy chủ làm sẵn ba bản, người xem bấm nút nào thì lấy bản đó.

![Sơ đồ Bài 9](anh/sach/bai-09.png)

**Code**

| Bước | Dòng code | Ở đâu |
|---|---|---|
| Chia ba | `split=3` rồi thu nhỏ còn `1280 720`, `854 480`, `640 360` | [tao-thu-vien.sh:84](goc/may-chu/tao-thu-vien.sh#L84) |
| Độ nặng từng bản | `-b:v:0 2500k`, `-b:v:1 1200k`, `-b:v:2 700k` | [tao-thu-vien.sh:88-90](goc/may-chu/tao-thu-vien.sh#L88-L90) |
| Mục lục tổng | `-master_pl_name master.m3u8` | [tao-thu-vien.sh:94](goc/may-chu/tao-thu-vien.sh#L94) |
| Bấm nút | `muc.enabled(...)` bật bản được chọn, tắt các bản khác | [2-video-co-san.js:88](goc/js/2-video-co-san.js#L88) |

**Nói với cô:** "Dạ, FFmpeg làm sẵn mỗi phim ba bản 720p, 480p, 360p và một mục lục tổng. Người xem bấm nút nào thì trang web chỉ bật bản đó."

**Nhớ:** chia ba 84 → mục lục tổng 94 → nút bấm 88 (tệp js)

---

## Bài 10. Tự đổi chất lượng theo mạng (chức năng 9)

**Là gì?** Ở nút **Tự động**, mạng nhanh thì xem 720p, mạng yếu thì tự hạ xuống 360p. Người xem không phải bấm gì.

**Đường đi**

![Sơ đồ Bài 10: tự chọn theo mạng](anh/sach/bai-10a.png)

Mục lục tổng ghi sẵn mỗi bản cần mạng nhanh cỡ nào (`BANDWIDTH`). Ví dụ mạng chỉ 1,1 Mb/s:

| Bản | Cần | Mạng 1,1 Mb/s |
|---|---|---|
| 720p | 3,22 Mb/s | không đủ |
| 480p | 1,68 Mb/s | không đủ |
| 360p | 1,02 Mb/s | **bản nhẹ nhất, chọn bản này** |

**Code phía người xem**: nút Tự động gửi số `0`, [2-video-co-san.js:88](goc/js/2-video-co-san.js#L88) bật cả ba bản. Trình phát **Video.js** tự đo mạng và chọn.

**Đo mạng bằng cách nào?** Trình phát bấm giờ mỗi lần tải một đoạn: **tốc độ mạng = độ nặng của đoạn ÷ thời gian tải**. Ví dụ đoạn nặng 6 Mb, tải mất 2 giây thì mạng khoảng 3 Mb/s. Máy chủ không đo gì cả; mỗi máy xem tự đo mạng của mình, nên mỗi người có thể xem một mức khác nhau.

**So sánh nằm ở đâu?** Trong thư viện Video.js (nạp ở [index.html:587](goc/index.html#L587)), hàm `simpleSelector`, không phải code của nhóm. Nó lấy số `BANDWIDTH` nhân thêm 1,2 cho chắc, rồi giữ lại các bản nhỏ hơn tốc độ mạng và chọn bản cao nhất. Không bản nào vừa thì lấy bản nhẹ nhất. Tốc độ đo được hiện dưới phim nhờ [2-video-co-san.js:139](goc/js/2-video-co-san.js#L139).

**Khi phát trực tiếp**: phim chưa có sẵn, nên máy chủ làm ba bản ngay trong lúc phát.

![Sơ đồ Bài 10: khi phát trực tiếp](anh/sach/bai-10b.png)

| Bước | Dòng code | Ở đâu |
|---|---|---|
| Gọi FFmpeg | `include /etc/nginx/abr-exec.conf;` | [nginx-tham-khao.conf:103](goc/may-chu/nginx-tham-khao.conf#L103) |
| Làm ba bản | `exec_push /usr/bin/ffmpeg ...` (720p dòng 44, 480p dòng 49, 360p dòng 54) | [abr-exec.conf:42](goc/may-chu/abr-exec.conf#L42) |
| Gom lại | `hls_variant _720p BANDWIDTH=2900000 ...` | [abr-variant.conf:26](goc/may-chu/abr-variant.conf#L26) (gọi từ [dòng 122](goc/may-chu/nginx-tham-khao.conf#L122)) |

**Nói với cô:** "Dạ, mục lục tổng ghi mỗi bản cần mạng nhanh cỡ nào. Trình phát đo tốc độ mạng khi tải từng đoạn, rồi chọn bản cao nhất mà mạng tải kịp."

**Nhớ:** phim có sẵn 88 (tệp js), trực tiếp 103 → 42 → 122 → 26

---

## Bài 11. Xem số liệu thống kê (chức năng 11)

**Là gì?** Bảng đồng hồ của hệ thống: ai đang phát, bao nhiêu kết nối, hình cỡ nào, dữ liệu vào ra nhanh cỡ nào.

**Đường đi**

![Sơ đồ Bài 11](anh/sach/bai-11.png)

**Code**

| Bước | Dòng code | Ở đâu |
|---|---|---|
| Mở tệp riêng | `include /etc/nginx/stat-location.conf;` | [nginx-tham-khao.conf:41](goc/may-chu/nginx-tham-khao.conf#L41) |
| Đưa số liệu ra | `rtmp_stat all;` | [nginx-tham-khao.conf:70](goc/may-chu/nginx-tham-khao.conf#L70) |
| Chỉ cho mạng nội bộ | `allow ...` rồi `deny all;` | [nginx-tham-khao.conf:73-75](goc/may-chu/nginx-tham-khao.conf#L73-L75) |
| Trang web đọc | `fetch(NGUON, ...)`, với `NGUON` là `/stat` | [4-thong-ke.js:250](goc/js/4-thong-ke.js#L250) |
| Điền vào bảng | `dienSoLieu(xml)` | [4-thong-ke.js:261](goc/js/4-thong-ke.js#L261) |

**Đọc bảng:** *nhận vào* là dữ liệu tới máy chủ, *gửi đi* là dữ liệu máy chủ chuyển đi. Gửi đi thường lớn hơn, vì một luồng được chép tới nhiều nơi.

**Nói với cô:** "Dạ, nginx tự đếm số liệu. Dòng `rtmp_stat all` đưa số liệu ra địa chỉ `/stat`. Trang web đọc lại mỗi 5 giây rồi điền vào bảng cho dễ xem."

**Nhớ:** mở tệp 41 → đưa số liệu 70 → web đọc 250 (tệp js)

---

## Bài 12. Các chức năng làm thêm (chức năng 12)

**Là gì?** Tám phần nhóm tự làm thêm. Phần lớn đã gặp ở các bài trước.

| # | Phần làm thêm | Một câu giải thích | Mở code |
|---|---|---|---|
| 1 | Điện thoại qua SRT | Điện thoại gửi hình vào OBS (Bài 4) | [index.html:474](goc/index.html#L474) |
| 2 | Xem từ xa qua Tailscale | Nối các máy ở xa thành một mạng riêng, xem được bằng 4G | Cài phần mềm, không có code |
| 3 | Xem bản ghi trên web | Đổi `.flv` sang `.mp4` (Bài 8) | [nginx-tham-khao.conf:98](goc/may-chu/nginx-tham-khao.conf#L98) |
| 4 | Tua lại 10 phút | Giữ các đoạn của 10 phút gần nhất (Bài 5) | [nginx-tham-khao.conf:118](goc/may-chu/nginx-tham-khao.conf#L118) |
| 5 | Tự nhận biết đang phát | Mục lục mới sửa dưới 20 giây là đang phát | [3-truc-tiep.js:89](goc/js/3-truc-tiep.js#L89) |
| 6 | Đếm người đang xem | Xem bên dưới | [dem_nguoi_xem.py:76](goc/may-chu/dem_nguoi_xem.py#L76) |
| 7 | Thư viện phim | Tải phim, cắt ba bản, tạo ảnh nhỏ (Bài 2, 9) | [tao-thu-vien.sh:42](goc/may-chu/tao-thu-vien.sh#L42) |
| 8 | Trang web chung | Gom tất cả vào một trang có năm mục | [index.html](goc/index.html) |

### Đếm người đang xem

Giống điểm danh: ai đang xem thì cứ 10 giây báo "tôi còn đây" một lần.

![Sơ đồ Bài 12: đếm người xem](anh/sach/bai-12.png)

| Bước | Dòng code | Ở đâu |
|---|---|---|
| Báo "tôi còn đây" | `fetch(DEM_XEM + '?id=' + MA_CUA_TOI, ...)` | [3-truc-tiep.js:260](goc/js/3-truc-tiep.js#L260) |
| Ghi vào sổ | `access_log /var/log/nginx/dem-xem.log;` | [dem-xem-location.conf:27](goc/may-chu/dem-xem-location.conf#L27) |
| Đếm | `cac_ma.add(...)` rồi `len(cac_ma)`: mỗi mã chỉ tính một lần, trong 30 giây gần nhất | [dem_nguoi_xem.py:88-89](goc/may-chu/dem_nguoi_xem.py#L88-L89) |

**Chỉ đếm người xem trực tiếp trên trang web của nhóm.** Người xem bằng YouTube, Facebook hay VLC không gửi tín hiệu này nên không được tính.

**Nói với cô:** "Dạ, mỗi trang đang xem có một mã ngẫu nhiên và cứ 10 giây báo về máy chủ một lần. Máy chủ đếm số mã khác nhau trong 30 giây gần nhất, đó là số người đang xem."

**Nhớ:** báo 260 → ghi 27 → đếm 88

---

## Tổng duyệt

### Cả hệ thống trong một hình

![Sơ đồ cả hệ thống](anh/sach/tong-quan.png)

### Tra nhanh: cô hỏi chức năng nào, mở dòng nào

**nginx** là tệp [nginx-tham-khao.conf](goc/may-chu/nginx-tham-khao.conf).

| Chức năng | Mở lần lượt |
|---|---|
| 1. Phim có sẵn bằng VLC | nginx [81](goc/may-chu/nginx-tham-khao.conf#L81) → [85](goc/may-chu/nginx-tham-khao.conf#L85) → [86](goc/may-chu/nginx-tham-khao.conf#L86) |
| 2. Phim có sẵn trên web | [tao-thu-vien.sh:92](goc/may-chu/tao-thu-vien.sh#L92) → nginx [47](goc/may-chu/nginx-tham-khao.conf#L47) → [48](goc/may-chu/nginx-tham-khao.conf#L48) |
| 3. Xem trực tiếp trên web | nginx [90](goc/may-chu/nginx-tham-khao.conf#L90) → [101](goc/may-chu/nginx-tham-khao.conf#L101) → [111](goc/may-chu/nginx-tham-khao.conf#L111) → [54](goc/may-chu/nginx-tham-khao.conf#L54) |
| 4. Phát từ camera | [index.html:474](goc/index.html#L474), [487](goc/index.html#L487) → nginx [90](goc/may-chu/nginx-tham-khao.conf#L90) |
| 5. Phát từ OBS | nginx [81](goc/may-chu/nginx-tham-khao.conf#L81) → [90](goc/may-chu/nginx-tham-khao.conf#L90) → [91](goc/may-chu/nginx-tham-khao.conf#L91) |
| 6. YouTube | nginx [106](goc/may-chu/nginx-tham-khao.conf#L106) → [youtube-push.conf.example:12](goc/may-chu/youtube-push.conf.example#L12) |
| 7. Facebook | nginx [107](goc/may-chu/nginx-tham-khao.conf#L107) → [facebook-push.conf.example:19](goc/may-chu/facebook-push.conf.example#L19) |
| 8. Tự chọn chất lượng | [tao-thu-vien.sh:84](goc/may-chu/tao-thu-vien.sh#L84) → [94](goc/may-chu/tao-thu-vien.sh#L94) → [2-video-co-san.js:88](goc/js/2-video-co-san.js#L88) |
| 9. Chất lượng theo mạng | [2-video-co-san.js:88](goc/js/2-video-co-san.js#L88); trực tiếp: [abr-exec.conf:42](goc/may-chu/abr-exec.conf#L42) → [abr-variant.conf:26](goc/may-chu/abr-variant.conf#L26) |
| 10. Ghi lại | nginx [94](goc/may-chu/nginx-tham-khao.conf#L94) → [95](goc/may-chu/nginx-tham-khao.conf#L95) → [96](goc/may-chu/nginx-tham-khao.conf#L96) → [98](goc/may-chu/nginx-tham-khao.conf#L98) |
| 11. Thống kê | nginx [41](goc/may-chu/nginx-tham-khao.conf#L41) → [70](goc/may-chu/nginx-tham-khao.conf#L70) → [4-thong-ke.js:250](goc/js/4-thong-ke.js#L250) |
| 12. Đếm người xem | [3-truc-tiep.js:260](goc/js/3-truc-tiep.js#L260) → [dem-xem-location.conf:27](goc/may-chu/dem-xem-location.conf#L27) → [dem_nguoi_xem.py:88](goc/may-chu/dem_nguoi_xem.py#L88) |

### FFmpeg làm gì ở đâu

| Bài | Việc |
|---|---|
| 2, 9 | Cắt phim có sẵn và làm ba bản |
| 7 | Gửi hình lên Facebook |
| 8 | Đổi `.flv` sang `.mp4` |
| 10 | Làm ba bản trong lúc phát trực tiếp |

### Hạn chế và cách khắc phục

| Hạn chế | Cách khắc phục |
|---|---|
| Ai vào được cửa 1935 đều phát lên được | Kiểm tra khóa của người phát |
| Trang web dùng HTTP; nginx và OpenSSL đã cũ | Dùng HTTPS, cập nhật phiên bản |
| Web trễ 15–31 giây | Do cách làm của HLS; cần trễ ít thì xem bằng VLC (2–5 giây) |
| Chạy trong laptop, xem từ xa còn chậm | Đưa lên máy chủ đám mây |
| Làm ba bản lúc phát tốn CPU | Dùng card đồ họa để nén |
| Trang web cần Internet để tải Video.js | Lưu Video.js ngay trên máy chủ |
