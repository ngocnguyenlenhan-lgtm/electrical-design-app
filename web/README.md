# Ứng dụng web bảng tính phụ tải (load schedule)

Chạy trong trình duyệt, mở `index.html`. Cách tính làm theo đúng file Excel load schedule của công ty:

- **Danh sách tải** (sheet Trans - Calculation): tủ và tuyến theo From/To nhiều cấp, Ks nhập tay từng tủ, Ku từng tải.
  CB, tiết diện, số sợi tra theo bảng công ty; có thể chọn tay. Isc và ΔU cộng dồn từ MBA.
- **Cable Check**: Iz, sụt áp, ổn định nhiệt I²t, dây PE. Thêm cột Ik min / Im (bổ sung, không tính vào kết luận).
- **Thông số dự án**, **Bảng tra** (Parameter Table 1, 2, 4), **Sơ đồ nguyên lý** từng tủ, **Sóng hài** (tham khảo).
- **Nhập file Excel** cũ (.xlsx) và **xuất Excel** cùng bố cục cột.

File:
- `calc.js`: lõi tính toán, không phụ thuộc giao diện (sẽ chuyển sang Python).
- `tables.js`: bảng tra của công ty. `excel.js`: đọc / ghi Excel (dùng SheetJS).
- `sample.js`: dữ liệu mẫu. `calc.test.js`: kiểm thử, chạy `node web/calc.test.js`.

Đã đối chiếu với file Excel gốc (tính lại bằng LibreOffice): các cột Ptt, Ib, CB, tiết diện, loại cáp, số sợi, Isc, ΔU và kết quả Cable Check trùng khớp.
