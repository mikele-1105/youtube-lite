# Đo YouTube Lite

Chạy trên macOS Apple Silicon, Chromium headless, cửa sổ 1360 × 900. Mỗi lượt mở một hồ sơ khách mới, cùng [video](https://www.youtube.com/watch?v=cK_knsoyT3A), không đăng nhập. Thứ tự gốc và Lite được đảo sau mỗi cặp. Script được chèn bằng Playwright trước mã trang. Mỗi lượt yêu cầu phát ở 720p, chỉ lấy kết quả nếu player báo 720p60, video cao 720 pixel và đã chạy. Lượt lỗi được ghi riêng.

## Bản giao 0.1.0

[Chỉ số và trạng thái lượt lỗi](evidence/metrics.json) ghi nhận Chromium 161.0.8219.4 và SHA-256 của file cài đặt. Ba lượt gốc và hai lượt Lite đủ điều kiện. Bảng dùng trung vị của từng nhóm, không ghép cặp. Một lượt Lite đang phát quảng cáo khi hết 25 giây chờ video chính (ad=true, paused=false, ready=4). Lượt này không vào bảng. Cỡ mẫu nhỏ, các chỉ số mang tính thăm dò.

| Chỉ số | Gốc | Lite | Thay đổi |
| --- | ---: | ---: | ---: |
| Phần tử DOM | 6.154 | 644 | Giảm 89,5% |
| Thời gian thực thi JS | 539 ms | 99 ms | Giảm 81,6% |
| Heap JS | 97,1 MiB | 21,05 MiB | Giảm 78,3% |
| Luồng chính bận khi tạm dừng | 14 ms/s | 6 ms/s | Giảm 57,1% |
| Bắt đầu phát | 1.553 ms | 1.723 ms | Tăng 10,9% |

Mẫu này vượt mục tiêu giảm DOM 50% và giảm thời gian JS 30%. Chưa đạt mục tiêu bắt đầu phát nhanh hơn 20%. Chưa thể đánh giá mục tiêu giảm tổng RAM 30% và CPU idle 40% từ hai chỉ số thay thế. Việc tải lại HTML có thể làm tăng thời gian chờ. Chưa đo riêng tác động của lượt tải này.

## Đọc kết quả

- Thời gian phát tính từ mốc thời gian trang đến lần đầu phép kiểm tra thấy player báo đang phát. Đây là ước lượng, chưa đo thời điểm pixel đầu tiên xuất hiện trên màn hình.
- Đếm phần tử DOM bằng document.querySelectorAll('*') và đọc chỉ số DevTools khoảng 5,5 giây sau khi player báo đang phát. Số phần tử không gồm nội dung bên trong iframe và shadow root đóng.
- ScriptDuration là thời gian thực thi script tích lũy trên trang. JSHeapUsedSize là heap JavaScript đang dùng tại thời điểm lấy mẫu, có thể dao động theo garbage collection. Chưa đo tổng RAM của trình duyệt hoặc bộ nhớ giải mã.
- Tạm dừng, chờ 2 giây rồi đo thay đổi TaskDuration trong khoảng 5 giây. Chỉ số này cho biết số mili giây bận mỗi giây của luồng chính. Chưa đo CPU của toàn bộ tiến trình hoặc GPU.
- Chỉ áp dụng cho Watch ở chế độ Lite. Kết quả có thể thay đổi theo quảng cáo, CDN, vùng, dữ liệu cá nhân hóa, codec, thiết bị và thời điểm trình quản lý chèn script.

Chạy lại bằng `npm run benchmark` rồi `node test/report.cjs`. Dữ liệu mới nằm trong `test-results/metrics.json`. Giá trị âm thể hiện mức giảm so với bản gốc.

## Lịch sử kiểm tra

- Khi thử dừng tài liệu bằng window.stop(), Chromium không vẽ giao diện ổn định dù video có thể chạy. Đã bỏ phương án này, dùng tài liệu tĩnh và xác minh bằng ảnh chụp cùng tương tác thật.
- Trong [lần thử tải trước player](evidence/preliminary.json), một lượt Lite không đạt trạng thái phát trong 25 giây. Chưa xác định được nguyên nhân. [Đợt kế tiếp](evidence/pre-recovery.json) hoàn tất cả ba cặp, thời gian bắt đầu phát trung vị của Lite là 1.707 ms so với 1.548 ms của bản gốc. Bản giao sau đó đã bổ sung liên kết khôi phục khi player bị kẹt và sửa việc nhận diện đường dẫn player ở ranh giới các đoạn HTML. Không có bằng chứng rằng lỗi chờ phát đã được loại bỏ hoàn toàn.
- Kiểm thử trực tiếp riêng trên Chromium và Firefox với bản giao đều phát được 720p60, hiện 12 đề xuất, tải 8 bình luận và bản chép lời khi mở. Tìm kiếm `nasa` có 23 bộ lọc và tải thêm kết quả thành công. Sau khi quay về trang chủ, mỗi trình duyệt nhận 22 mục. Đây là dữ liệu của các lượt thử, không phải số lượng bảo đảm.
- Ảnh minh họa cho [trang chủ](evidence/chromium-home.png), [tìm kiếm](evidence/chromium-results.png) và [trang xem](evidence/chromium-watch.png). Nội dung do YouTube trả về theo vùng của phiên khách, giao diện Lite dùng tiếng Việt.
