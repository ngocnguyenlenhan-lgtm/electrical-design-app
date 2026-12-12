# Ứng dụng web tính toán tủ điện (bản thử)

Chạy trong trình duyệt, không cần cài đặt: mở `index.html`.

- `calc.js`: lõi tính toán (dòng điện, chọn CB, chọn cáp, sụt áp, ngắn mạch IEC 60909, sóng hài). Không phụ thuộc giao diện, sẽ được chuyển sang Python trong `src/electrical_design/`.
- `sample.js`: dữ liệu mẫu (tòa nhà văn phòng nhỏ, MBA 250 kVA).
- `index.html`: giao diện tiếng Việt, sơ đồ một sợi, bảng và biểu đồ.
- `calc.test.js`: kiểm thử nhanh, chạy bằng `node web/calc.test.js`.

Giá trị tra bảng là giá trị điển hình theo IEC; cần đối chiếu catalogue nhà sản xuất trước khi dùng cho hồ sơ thiết kế.
