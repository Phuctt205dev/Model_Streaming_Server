#!/usr/bin/env bash
# ==============================================================
# thu-abr.sh  ·  LÀM THÊM A: thử xem máy chủ có đủ sức tạo 3 bản chất lượng cùng lúc không
# --------------------------------------------------------------
# Chạy:  bash thu-abr.sh          (không cần sudo, không đụng cấu hình nginx)
#
# FFmpeg tự tạo 30 giây hình mẫu 1280x720, 30 khung hình/giây (testsrc2), rồi nén ra
# 3 bản 720p / 480p / 360p với ĐÚNG các tùy chọn trong abr-exec.conf, kết quả bỏ đi
# (-f null). Cuối cùng in "speed" = tốc độ nén so với thời gian thật:
#   speed 2.0x nghĩa là 1 giây máy nén được 2 giây video → dư sức phát trực tiếp.
# Phát trực tiếp cần tối thiểu 1.0x; nên có từ 1.5x để còn chỗ cho OBS, nginx, Facebook.
# (Mức 1.5x / 1.2x là ngưỡng agent tự đặt cho an toàn, không lấy từ tài liệu.)
# ==============================================================

set -uo pipefail
set -f    # không để bash hiểu dấu * trong n_forced*2 thành tên file

chung="-c:v libx264 -preset veryfast -profile:v main -pix_fmt yuv420p -force_key_frames expr:gte(t,n_forced*2) -sc_threshold 0 -an -f null -"

echo "Đang thử nén 30 giây hình mẫu ra 3 bản (khoảng 15–30 giây)..."
ket_qua=$(ffmpeg -hide_banner -nostdin -loglevel error -stats \
  -f lavfi -t 30 -i testsrc2=size=1280x720:rate=30 \
  -map 0:v -vf scale=-2:720,fps=30 -b:v 2500k -maxrate 2700k -bufsize 5000k $chung \
  -map 0:v -vf scale=-2:480,fps=30 -b:v 1200k -maxrate 1300k -bufsize 2600k $chung \
  -map 0:v -vf scale=-2:360,fps=30 -b:v 700k  -maxrate 760k  -bufsize 1520k $chung \
  2>&1 | tr '\r' '\n' | grep -o 'speed=[ 0-9.]*x' | tail -1 | tr -d ' ')

if [ -z "$ket_qua" ]; then
  echo "KHÔNG đo được. FFmpeg báo lỗi: chạy lại lệnh bỏ phần '| tr ...' để xem lỗi, gửi cho agent."
  exit 1
fi

so=$(echo "$ket_qua" | tr -dc '0-9.')
echo "Kết quả: $ket_qua"
if awk "BEGIN{exit !($so >= 1.5)}"; then
  echo "→ ĐỦ SỨC: cài A với 3 mức 720p/480p/360p."
elif awk "BEGIN{exit !($so >= 1.2)}"; then
  echo "→ TẠM ĐƯỢC: vẫn cài 3 mức, nhưng khi thử nhớ xem CPU (lệnh top). Lag thì bỏ 720p."
else
  echo "→ KHÔNG ĐỦ: chỉ dùng 2 mức 480p/360p (xem cách bỏ 720p trong abr-exec.conf)."
fi
