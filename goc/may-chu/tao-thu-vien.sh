#!/usr/bin/env bash
# ==============================================================
# tao-thu-vien.sh  ·  LÀM THÊM C: thư viện nhiều video có ảnh thu nhỏ
# --------------------------------------------------------------
# Nơi đặt trên máy chủ:  /usr/local/bin/tao-thu-vien.sh   (chạy bằng sudo)
#
# Script làm, cho từng phim trong danh sách PHIM bên dưới:
#   1. Tải phim gốc (giấy phép Creative Commons của Blender Foundation) về
#      /var/vds/thu-vien/  (tải dở thì lần sau tải tiếp, đã có thì bỏ qua).
#   2. FFmpeg tạo HLS 3 mức chất lượng 720p / 480p / 360p + master.m3u8
#      (cùng cách đã làm cho Big Buck Bunny ở chức năng 8, 9) vào
#      /var/hls/vod/thu-vien/<tên>/   →  trên web  /vod/thu-vien/<tên>/master.m3u8
#      (đã tạo rồi thì bỏ qua).
#   3. Chụp một khung hình làm ảnh thu nhỏ  thumb.jpg  (480x270).
#   4. Ghi danh sách phim  /var/hls/vod/thu-vien/danh-sach.json  cho trang web đọc.
#   Big Buck Bunny đã có sẵn (/vod/adaptive/master.m3u8) nên chỉ tạo ảnh thu nhỏ.
#
# Không cần sửa nginx: /vod/ đã trỏ vào /var/hls/vod/ từ trước.
#
# Cách chạy:
#   sudo tao-thu-vien.sh nhanh   → chỉ Big Buck Bunny (ảnh) + Sintel trailer (52 giây),
#                                  khoảng 1–2 phút, để thử
#   sudo tao-thu-vien.sh         → tất cả phim (tải ~530 MB, chuyển đổi khoảng 15–25 phút)
# Chạy lại bao nhiêu lần cũng được: phần nào xong rồi thì bỏ qua.
# Muốn làm lại một phim: xóa thư mục /var/hls/vod/thu-vien/<tên> rồi chạy lại.
#
# Nguồn (đã kiểm tra trên trang tải chính thức download.blender.org, 21/12/2026):
#   Tears of Steel  · CC BY 3.0 · mango.blender.org/sharing
#   Elephants Dream · CC BY 2.5 · orange.blender.org
#   Sintel (trailer)· CC BY 3.0 · durian.blender.org/sharing
# Tùy chọn FFmpeg (scale, pad, var_stream_map, master_pl_name):
#   https://ffmpeg.org/ffmpeg-filters.html  ·  https://ffmpeg.org/ffmpeg-formats.html#hls-2
# ==============================================================

set -euo pipefail

GOC=/var/vds/thu-vien                       # phim gốc tải về
DICH=/var/hls/vod/thu-vien                  # HLS + ảnh, web đọc ở /vod/thu-vien/
BBB_GOC=/var/vds/big_buck_bunny_720p_h264.mov

# Mỗi dòng:  tên thư mục | tên hiển thị | link tải | giây lấy ảnh | ghi công (giấy phép)
PHIM=(
  "sintel-trailer|Sintel (trailer)|https://download.blender.org/durian/trailer/sintel_trailer-720p.mp4|25|© Blender Foundation · durian.blender.org · CC BY 3.0"
  "elephants-dream|Elephants Dream|https://download.blender.org/ED/elephantsdream-720-h264-st-aac.mov|130|© Blender Foundation · orange.blender.org · CC BY 2.5"
  "tears-of-steel|Tears of Steel|https://download.blender.org/demo/movies/ToS/tears_of_steel_720p.mov|170|(CC) Blender Foundation · mango.blender.org · CC BY 3.0"
)

bao() { echo "[$(date +%H:%M:%S)] $*"; }

# ---------- 0. Kiểm tra trước khi làm ----------
[ "$(id -u)" -eq 0 ] || { echo "Hãy chạy bằng sudo: sudo $0 $*"; exit 1; }
for lenh in ffmpeg ffprobe wget; do
  command -v "$lenh" > /dev/null || { echo "Thiếu chương trình: $lenh"; exit 1; }
done
CON_TRONG=$(df --output=avail -BG /var | tail -1 | tr -dc '0-9')
[ "$CON_TRONG" -ge 3 ] || { echo "Ổ đĩa /var còn ${CON_TRONG} GB, cần ít nhất 3 GB"; exit 1; }

TAT_CA=("${PHIM[@]}")                       # giữ danh sách đầy đủ để ghi danh-sach.json
CHE_DO=${1:-tat-ca}
if [ "$CHE_DO" = "nhanh" ]; then PHIM=("${PHIM[0]}"); fi
mkdir -p "$GOC" "$DICH"

# ---------- Các bước nhỏ ----------

# Độ dài phim (giây, làm tròn)
thoi_luong() {
  ffprobe -v error -show_entries format=duration -of csv=p=0 "$1" | cut -d. -f1
}

# Ảnh thu nhỏ 480x270 (16:9): phóng cho kín khung rồi cắt phần thừa ở giữa
tao_anh() {   # $1 = phim gốc, $2 = giây, $3 = thư mục ra
  ffmpeg -nostdin -hide_banner -loglevel error -y -ss "$2" -i "$1" -frames:v 1 \
    -vf "scale=480:270:force_original_aspect_ratio=increase,crop=480:270" -q:v 4 "$3/thumb.jpg"
}

# HLS 3 mức. Phim không đúng tỉ lệ 16:9 thì thêm viền đen (pad) cho đúng 1280x720 / 854x480 /
# 640x360, để nút chọn luôn ghi 720p / 480p / 360p. Làm trong thư mục tạm, xong mới đổi tên,
# nên nếu bị ngắt giữa chừng thì lần chạy sau làm lại từ đầu, không để lại phim hỏng.
tao_hls() {   # $1 = phim gốc, $2 = thư mục ra
  local tam="$2.dang-tao"
  rm -rf "$tam"; mkdir -p "$tam"
  khung() { echo "scale=$1:$2:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=$1:$2:-1:-1,setsar=1"; }
  nice -n 10 ffmpeg -nostdin -hide_banner -loglevel error -y -i "$1" \
    -filter_complex "[0:v:0]split=3[a][b][c];[a]$(khung 1280 720)[v0];[b]$(khung 854 480)[v1];[c]$(khung 640 360)[v2]" \
    -map "[v0]" -map 0:a:0 -map "[v1]" -map 0:a:0 -map "[v2]" -map 0:a:0 \
    -c:v libx264 -preset veryfast -profile:v main -pix_fmt yuv420p \
    -force_key_frames "expr:gte(t,n_forced*2)" -sc_threshold 0 \
    -b:v:0 2500k -maxrate:v:0 2700k -bufsize:v:0 5000k \
    -b:v:1 1200k -maxrate:v:1 1300k -bufsize:v:1 2600k \
    -b:v:2 700k  -maxrate:v:2 760k  -bufsize:v:2 1520k \
    -c:a aac -b:a 128k -ac 2 \
    -f hls -hls_time 6 -hls_playlist_type vod -hls_flags independent_segments \
    -hls_segment_filename "$tam/%v/doan_%03d.ts" \
    -master_pl_name master.m3u8 \
    -var_stream_map "v:0,a:0,name:720p v:1,a:1,name:480p v:2,a:2,name:360p" \
    "$tam/%v/index.m3u8"
  rm -rf "$2"; mv "$tam" "$2"
}

# Chuỗi an toàn để đặt trong JSON (thêm \ trước \ và ")
json_chu() { local s=${1//\\/\\\\}; printf '"%s"' "${s//\"/\\\"}"; }

# ---------- 1. Big Buck Bunny: chỉ tạo ảnh thu nhỏ ----------
if [ -f "$BBB_GOC" ] && [ ! -f "$DICH/big-buck-bunny/thumb.jpg" ]; then
  mkdir -p "$DICH/big-buck-bunny"
  bao "Big Buck Bunny: tạo ảnh thu nhỏ"
  tao_anh "$BBB_GOC" 60 "$DICH/big-buck-bunny"
fi

# ---------- 2. Từng phim trong danh sách ----------
SO=0
for dong in "${PHIM[@]}"; do
  SO=$((SO + 1))
  IFS='|' read -r ten tieu_de link giay ghi_cong <<< "$dong"
  goc="$GOC/$ten.${link##*.}"
  ra="$DICH/$ten"
  bao "($SO/${#PHIM[@]}) $tieu_de"

  if [ ! -f "$goc" ]; then
    bao "   tải về từ $link"
    wget -nv -c -O "$goc.dang-tai" "$link"
    mv "$goc.dang-tai" "$goc"
  fi

  if [ ! -f "$ra/master.m3u8" ]; then
    dai=$(thoi_luong "$goc")
    bao "   chuyển đổi 3 mức chất lượng (phim dài $((dai / 60)) phút $((dai % 60)) giây, đợi một lúc)"
    tao_hls "$goc" "$ra"
  fi

  if [ ! -f "$ra/thumb.jpg" ]; then
    bao "   tạo ảnh thu nhỏ"
    tao_anh "$goc" "$giay" "$ra"
  fi
  bao "   xong: /vod/thu-vien/$ten/master.m3u8"
done

# ---------- 3. Ghi danh sách phim cho trang web ----------
# Luôn liệt kê đủ các phim ĐÃ CÓ trên máy (kể cả phim làm ở lần chạy trước), Big Buck Bunny đầu tiên.
TAM_JSON="$DICH/danh-sach.json.tam"
{
  echo "["
  dau=1
  if [ -f "$BBB_GOC" ]; then
    printf '  {"ten": "big-buck-bunny", "tieu_de": "Big Buck Bunny", "nguon": "/vod/adaptive/master.m3u8", "anh": "/vod/thu-vien/big-buck-bunny/thumb.jpg", "thoi_luong": %s, "ban_quyen": %s}' \
      "$(thoi_luong "$BBB_GOC")" "$(json_chu "© Blender Foundation · giấy phép CC BY 3.0")"
    dau=0
  fi
  for dong in "${TAT_CA[@]}"; do
    IFS='|' read -r ten tieu_de link giay ghi_cong <<< "$dong"
    goc="$GOC/$ten.${link##*.}"
    [ -f "$DICH/$ten/master.m3u8" ] && [ -f "$goc" ] || continue
    [ "$dau" -eq 1 ] || echo ","
    dau=0
    printf '  {"ten": %s, "tieu_de": %s, "nguon": "/vod/thu-vien/%s/master.m3u8", "anh": "/vod/thu-vien/%s/thumb.jpg", "thoi_luong": %s, "ban_quyen": %s}' \
      "$(json_chu "$ten")" "$(json_chu "$tieu_de")" "$ten" "$ten" "$(thoi_luong "$goc")" "$(json_chu "$ghi_cong")"
  done
  echo
  echo "]"
} > "$TAM_JSON"
mv "$TAM_JSON" "$DICH/danh-sach.json"
chmod -R a+rX "$DICH"

bao "Xong. Danh sách phim: /vod/thu-vien/danh-sach.json"
cat "$DICH/danh-sach.json"
