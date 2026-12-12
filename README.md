# Phần mềm thiết kế điện (Electrical Design App)

Phần mềm hỗ trợ kỹ sư thiết kế hệ thống điện từ A đến Z: nhập tải, tính toán, chọn thiết bị, mô phỏng và xuất bản vẽ AutoCAD.

> Trạng thái: **mới khởi tạo khung dự án**. Các chức năng bên dưới là kế hoạch, chưa được lập trình.

## Mục tiêu

1. **Nhập dữ liệu tải**: danh sách phụ tải (công suất, điện áp, hệ số công suất, hệ số đồng thời...).
2. **Tính toán dòng điện**: dòng làm việc, dòng tính toán cho từng tải và từng tủ.
3. **Chọn thiết bị đóng cắt**: MCB, MCCB, ACB, contactor... theo dòng định mức và dòng cắt.
4. **Chọn cáp điện**: tiết diện cáp theo dòng cho phép, sụt áp và điều kiện lắp đặt.
5. **Mô phỏng**:
   - Ngắn mạch
   - Sóng hài
   - Sụt áp
6. **Xuất bản vẽ AutoCAD (DXF/DWG)**:
   - Sơ đồ nguyên lý tủ điện
   - Mặt bằng bố trí

## Cấu trúc thư mục

```
electrical-design-app/
├── src/electrical_design/
│   ├── loads/          # Nhập và quản lý dữ liệu tải
│   ├── calculations/   # Tính dòng điện, công suất
│   ├── equipment/      # Chọn thiết bị đóng cắt và cáp
│   ├── simulation/     # Ngắn mạch, sóng hài, sụt áp
│   └── export/         # Xuất bản vẽ AutoCAD
├── data/               # Dữ liệu mẫu, thư viện thiết bị, bảng tra cáp
├── docs/               # Tài liệu
└── tests/              # Kiểm thử
```

## Ứng dụng web (bản thử)

Thư mục `web/` chứa ứng dụng web tính toán chạy trong trình duyệt (xem `web/README.md`).

## Cách chạy thử

Cần cài Python 3.10 trở lên.

```bash
pip install -e .
python -m electrical_design
```

## Lộ trình

- [x] Tạo khung dự án
- [ ] Nhập dữ liệu tải từ file Excel
- [x] Tính dòng điện (bản web)
- [x] Chọn thiết bị đóng cắt và cáp (bản web)
- [x] Tính sụt áp (bản web)
- [x] Tính ngắn mạch (bản web)
- [x] Phân tích sóng hài (bản web)
- [ ] Xuất sơ đồ nguyên lý tủ điện ra AutoCAD
- [ ] Xuất mặt bằng bố trí ra AutoCAD
