<div align="center">

# HỆ THỐNG STREAMING "LUỒNG"

**Đồ án Project 3, môn Công nghệ Truyền thông Đa phương tiện (NT536.R11)**<br>
Khoa Mạng máy tính và Truyền thông<br>
Trường Đại học Công nghệ Thông tin, Đại học Quốc gia Thành phố Hồ Chí Minh

Giảng viên hướng dẫn: ThS. Đỗ Thị Hương Lan

**Nhóm 06**<br>
Trương Trọng Phúc<br>
Lê Anh Quân<br>
Phạm Tân Thành Nam

</div>

---

## I. Giới thiệu

Ngày nay, xem phim trực tuyến hay xem phát trực tiếp đã trở nên rất quen thuộc. Khi ta xem một video trên mạng, máy tính không tải hết cả file rồi mới phát, mà nhận video thành từng phần nhỏ và phát dần. Cách truyền "vừa tải vừa xem" này được gọi là streaming.

Streaming có hai hình thức chính. Thứ nhất là video có sẵn (VOD): video đã được lưu trên máy chủ, người xem mở lúc nào cũng xem được từ đầu. Thứ hai là phát trực tiếp (livestream): hình ảnh được ghi tới đâu thì người xem nhận được tới đó.

Đồ án này xây dựng **Luồng**, một hệ thống streaming thu nhỏ chạy trên máy chủ Ubuntu. Mục tiêu là hiểu được một video đi từ người phát tới người xem như thế nào, và tự tay dựng lại từng khâu của quá trình đó.

## II. Chức năng

1. Xem video có sẵn trên trình duyệt hoặc bằng phần mềm VLC. Trang web có thư viện gồm bốn phim ngắn, mỗi phim có ảnh thu nhỏ.
2. Phát trực tiếp từ máy tính bằng phần mềm OBS Studio, hoặc từ điện thoại bằng ứng dụng Larix Broadcaster.
3. Chọn chất lượng hình 720p, 480p, 360p, hoặc để hệ thống tự chọn theo tốc độ mạng của người xem.
4. Phát lại buổi livestream lên YouTube và Facebook cùng lúc.
5. Tự động ghi lại các buổi phát để xem lại sau.
6. Đếm số người đang xem buổi phát.
7. Hiển thị số liệu của máy chủ trong lúc phát, như tốc độ truyền, độ phân giải, số khung hình bị rớt.

Tất cả chức năng được gom vào một trang web tiếng Việt. Trang có mục Hướng dẫn riêng dành cho người mới sử dụng.

## III. Kiến trúc hệ thống

![Sơ đồ kiến trúc hệ thống Luồng](anh/kien-truc.png)

Hệ thống gồm ba phần.

1. **Người phát.** OBS Studio trên máy tính hoặc Larix Broadcaster trên điện thoại gửi hình lên máy chủ bằng giao thức RTMP. Điện thoại cũng có thể gửi hình sang OBS trước bằng giao thức SRT.
2. **Máy chủ.** Nginx kết hợp với module nginx-rtmp nhận luồng hình, cắt thành các đoạn ngắn theo chuẩn HLS và đồng thời ghi lại thành file. FFmpeg nén thêm các bản 720p, 480p, 360p để người có mạng yếu vẫn xem được. Một chương trình nhỏ viết bằng Python đếm số người đang xem.
3. **Người xem.** Trình duyệt tải lần lượt các đoạn HLS qua HTTP và phát liền mạch bằng thư viện Video.js. VLC nhận hình trực tiếp qua RTMP. Máy chủ cũng gửi tiếp buổi phát lên YouTube (RTMP) và Facebook (RTMPS, có mã hóa).

Do phải cắt thành đoạn rồi mới gửi đi, hình trên trình duyệt chậm hơn thực tế khoảng 10 đến 20 giây. Đây là đặc điểm chung của chuẩn HLS.

## IV. Công cụ sử dụng

- Hệ điều hành máy chủ: Ubuntu Server 24.04, chạy trên máy ảo VMware.
- Máy chủ phát video: Nginx 1.18 build kèm nginx-rtmp-module.
- Xử lý video: FFmpeg 6.1.
- Phần mềm phát: OBS Studio, Larix Broadcaster.
- Phần mềm xem: trình duyệt web (Video.js 8.10), VLC.
- Trang web: HTML, CSS và JavaScript thuần, không dùng framework.

## V. Cấu trúc thư mục

- `goc/`: mã nguồn trang web (`index.html`, `css/`, `js/`).
- `goc/may-chu/`: file cấu hình Nginx và các script chạy trên máy chủ.
- `goc/HUONG_DAN.md`: hướng dẫn chi tiết cách đưa trang web lên máy chủ và cài đặt từng phần.
- `anh/`: sơ đồ kiến trúc (file `.drawio` mở được bằng draw.io để chỉnh sửa).

Khóa phát YouTube và Facebook không được đưa lên kho mã này. Thư mục `goc/may-chu/` chỉ chứa file mẫu.

## VI. Hướng dẫn chạy thử

1. Chuẩn bị một máy Ubuntu đã cài Nginx kèm nginx-rtmp-module.
2. Cấu hình Nginx theo file `goc/may-chu/nginx-tham-khao.conf`.
3. Chép thư mục `goc/` vào thư mục web của Nginx, rồi mở địa chỉ máy chủ trên trình duyệt.
4. Để phát thử, mở OBS Studio, vào Settings, chọn Stream, chọn dịch vụ Custom. Ô Server điền `rtmp://<địa chỉ máy chủ>:1935/live`, ô Stream Key điền `stream`, sau đó bấm Start Streaming.

Các bước đầy đủ được trình bày trong `goc/HUONG_DAN.md`.

## VII. Hạn chế

- Hệ thống được xây dựng cho mục đích học tập, chưa phù hợp để phục vụ số lượng lớn người dùng.
- Chưa có bước xác thực người phát: ai kết nối được tới máy chủ đều có thể phát lên.
- Trang web cần kết nối Internet để tải thư viện Video.js.
- Việc nén ba mức chất lượng cùng lúc cho livestream tốn nhiều tài nguyên CPU của máy chủ.

## VIII. Lời cảm ơn

Nhóm em xin gửi lời cảm ơn chân thành đến cô ThS. Đỗ Thị Hương Lan, giảng viên môn Công nghệ Truyền thông Đa phương tiện, đã tận tình hướng dẫn và cung cấp tài liệu trong suốt quá trình thực hiện đồ án. Những kiến thức cô truyền đạt trên lớp là nền tảng để nhóm em hiểu và tự xây dựng được hệ thống này.

Do thời gian và kiến thức còn hạn chế, đồ án khó tránh khỏi thiếu sót. Nhóm em rất mong nhận được những góp ý của cô để đồ án được hoàn thiện hơn.

## IX. Nguồn tham khảo

**Tài liệu kỹ thuật**

1. nginx-rtmp-module, mã nguồn và mô tả các chỉ thị cấu hình. https://github.com/arut/nginx-rtmp-module
2. Tài liệu chính thức của Nginx (các module autoindex, access, log, headers). https://nginx.org/en/docs/
3. R. Pantos, W. May, *RFC 8216: HTTP Live Streaming*, 2017. https://www.rfc-editor.org/info/rfc8216
4. FFmpeg Formats Documentation, phần HLS muxer. https://ffmpeg.org/ffmpeg-formats.html
5. FFmpeg Filters Documentation. https://ffmpeg.org/ffmpeg-filters.html
6. Video.js HTTP Streaming (VHS). https://github.com/videojs/http-streaming
7. systemd.service, trang hướng dẫn của systemd. https://www.freedesktop.org/software/systemd/man/latest/systemd.service.html
8. YouTube IFrame Player Parameters. https://developers.google.com/youtube/player_parameters
9. Chrome for Developers, *Removing XSLT for a more secure browser*. https://developer.chrome.com/docs/web-platform/deprecating-xslt

**Phần mềm**

10. Nginx. https://nginx.org
11. FFmpeg. https://ffmpeg.org
12. Video.js. https://videojs.com
13. OBS Studio. https://obsproject.com
14. VLC media player. https://www.videolan.org
15. Larix Broadcaster (App Store).
16. draw.io, dùng để vẽ sơ đồ kiến trúc. https://www.drawio.com

**Phim mẫu** (phim mở của Blender Foundation, dùng theo giấy phép Creative Commons)

17. *Big Buck Bunny*, © Blender Foundation, giấy phép CC BY 3.0. https://download.blender.org/peach/bigbuckbunny_movies/
18. *Sintel* (trailer), © Blender Foundation | durian.blender.org, giấy phép CC BY 3.0. https://durian.blender.org/sharing/
19. *Elephants Dream*, © Blender Foundation | orange.blender.org, giấy phép CC BY 2.5. https://orange.blender.org/
20. *Tears of Steel*, (CC) Blender Foundation | mango.blender.org, giấy phép CC BY 3.0. https://mango.blender.org/sharing/

Các phim trong thư viện không nằm trong kho mã này. Script `goc/may-chu/tao-thu-vien.sh` tải phim về máy chủ từ https://download.blender.org/ khi cài đặt.
