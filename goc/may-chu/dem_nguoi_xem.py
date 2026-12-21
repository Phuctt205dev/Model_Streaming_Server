#!/usr/bin/env python3
# ==============================================================
# dem_nguoi_xem.py  ·  LÀM THÊM B: đếm số người đang xem livestream
# --------------------------------------------------------------
# Nơi đặt trên máy chủ:  /opt/dem-nguoi-xem/dem_nguoi_xem.py
# Chạy nền bằng dịch vụ systemd  dem-nguoi-xem.service  (user nginx).
#
# Mỗi 5 giây:
#   1. Đọc phần cuối file /var/log/nginx/dem-xem.log
#      (mỗi dòng = một "nhịp" trang web gửi lên, xem dem-xem-location.conf).
#   2. Lấy các dòng trong 30 giây gần nhất, đếm số MÃ KHÁC NHAU (?id=...).
#      Mỗi tab đang xem gửi nhịp mỗi 10 giây, nên 30 giây là đủ cho dù lỡ 1–2 nhịp.
#   3. Ghi kết quả ra /var/www/html/so-lieu/nguoi-xem.json, ví dụ:
#        {"nguoi_xem": 2, "cap_nhat": 1766300000, "cua_so_giay": 30}
#      cap_nhat = giờ ghi (giây, tính từ 1/1/1970). Trang web so với giờ máy chủ:
#      file cũ quá 30 giây nghĩa là script không chạy → trang ẩn dòng người xem.
#
# Chỉ dùng thư viện có sẵn của Python 3, không cần cài thêm gì.
# Định dạng dòng log "combined" của nginx:
#   1.2.3.4 - - [21/Dec/2026:20:15:03 +0700] "GET /dem-xem?id=ab12cd HTTP/1.1" 204 0 "..." "..."
# ==============================================================

import json
import os
import re
import sys
import time
from datetime import datetime, timedelta, timezone

FILE_LOG = '/var/log/nginx/dem-xem.log'
FILE_KET_QUA = '/var/www/html/so-lieu/nguoi-xem.json'
CUA_SO = 30            # giây: chỉ đếm nhịp trong 30 giây gần nhất
CHU_KY = 5             # giây: bao lâu tính lại một lần
DOC_TOI_DA = 512 * 1024  # chỉ đọc 512 KB cuối file (vài nghìn dòng), file lớn mấy cũng nhanh

# Lấy [giờ] và phần sau dấu ? của yêu cầu GET /dem-xem?...
DONG = re.compile(r'\[(?P<luc>[^\]]+)\] "GET /dem-xem\?(?P<thamso>[^ "]*) HTTP/')
# Mã hợp lệ: 6–40 chữ cái/chữ số (trang web gửi 16 ký tự thập lục phân)
MA = re.compile(r'(?:^|&)id=([A-Za-z0-9]{6,40})(?:&|$)')
# Tên tháng tiếng Anh của nginx → số, tự đổi để không phụ thuộc ngôn ngữ của hệ thống
THANG = {'Jan': 1, 'Feb': 2, 'Mar': 3, 'Apr': 4, 'May': 5, 'Jun': 6,
         'Jul': 7, 'Aug': 8, 'Sep': 9, 'Oct': 10, 'Nov': 11, 'Dec': 12}
GIO = re.compile(r'(\d{2})/([A-Za-z]{3})/(\d{4}):(\d{2}):(\d{2}):(\d{2}) ([+-])(\d{2})(\d{2})')


def doc_gio(chu):
    """'21/Dec/2026:20:15:03 +0700' → số giây (kiểu time.time()); sai định dạng → None."""
    k = GIO.fullmatch(chu)
    if not k or k.group(2) not in THANG:
        return None
    lech = timedelta(hours=int(k.group(8)), minutes=int(k.group(9)))
    if k.group(7) == '-':
        lech = -lech
    luc = datetime(int(k.group(3)), THANG[k.group(2)], int(k.group(1)),
                   int(k.group(4)), int(k.group(5)), int(k.group(6)),
                   tzinfo=timezone(lech))
    return luc.timestamp()


def doc_cuoi_file(duong_dan, so_byte):
    """Đọc tối đa so_byte cuối file, trả về danh sách dòng. Chưa có file → danh sách rỗng."""
    try:
        with open(duong_dan, 'rb') as f:
            f.seek(0, os.SEEK_END)
            co = f.tell()
            f.seek(max(0, co - so_byte))
            du_lieu = f.read()
    except FileNotFoundError:
        return []
    dong = du_lieu.decode('utf-8', 'replace').splitlines()
    if co > so_byte and dong:
        dong = dong[1:]          # dòng đầu có thể bị cắt dở → bỏ
    return dong


def dem(cac_dong, bay_gio):
    """Đếm số mã khác nhau có nhịp trong CUA_SO giây trước bay_gio."""
    cac_ma = set()
    for dong in cac_dong:
        k = DONG.search(dong)
        if not k:
            continue
        luc = doc_gio(k.group('luc'))
        if luc is None or bay_gio - luc > CUA_SO:
            continue
        m = MA.search(k.group('thamso'))
        if m:
            cac_ma.add(m.group(1))
    return len(cac_ma)


def ghi_ket_qua(so_nguoi, bay_gio):
    """Ghi ra file tạm rồi đổi tên, để trang web không bao giờ đọc phải file ghi dở."""
    tam = FILE_KET_QUA + '.tmp'
    with open(tam, 'w', encoding='utf-8') as f:
        json.dump({'nguoi_xem': so_nguoi, 'cap_nhat': int(bay_gio), 'cua_so_giay': CUA_SO}, f)
    os.replace(tam, FILE_KET_QUA)


def chay_mot_lan():
    bay_gio = time.time()
    ghi_ket_qua(dem(doc_cuoi_file(FILE_LOG, DOC_TOI_DA), bay_gio), bay_gio)


def main():
    if '--mot-lan' in sys.argv:          # dùng khi thử: tính một lần, in kết quả rồi thoát
        chay_mot_lan()
        with open(FILE_KET_QUA, encoding='utf-8') as f:
            print(f.read())
        return
    print('dem_nguoi_xem: bắt đầu, đọc', FILE_LOG, '→ ghi', FILE_KET_QUA, flush=True)
    while True:
        try:
            chay_mot_lan()
        except Exception as loi:          # lỗi tạm thời (ví dụ thiếu quyền) → báo rồi thử lại sau
            print('dem_nguoi_xem: lỗi:', loi, file=sys.stderr, flush=True)
        time.sleep(CHU_KY)


if __name__ == '__main__':
    main()
