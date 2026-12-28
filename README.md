# YouTube Lite

Bản thử nghiệm cho YouTube trên máy tính. Chỉ cần file [youtube-lite.user.js](youtube-lite.user.js). Không có máy chủ riêng, thư viện giao diện hoặc mã tải từ CDN bên ngoài YouTube.

## Cài thử

1. Sau khi cài Tampermonkey hoặc Violentmonkey, mở **[cài YouTube Lite](https://raw.githubusercontent.com/mikele-1105/youtube-lite/main/youtube-lite.user.js)** và xác nhận cài đặt. Nếu trình duyệt chỉ hiện mã nguồn, tạo script mới trong trình quản lý, thay toàn bộ nội dung mẫu bằng mã nguồn đó rồi lưu. Chỉ bật một bản.
2. Mở tab mới ở [trang chủ](https://www.youtube.com/) hoặc [video mẫu](https://www.youtube.com/watch?v=cK_knsoyT3A). Nếu tab đang mở, tải lại trang. Giao diện Lite có chữ **YouTube Lite** và nút **Cài đặt** trên cùng.
3. Thử đổi giao diện, mật độ, ảnh thu nhỏ, độ phân giải và FPS trong **Cài đặt**. Chọn **Áp dụng**. Cấu hình được lưu trong localStorage của www.youtube.com với khóa `yt-lite-settings-v1`.
4. Chọn **Cài đặt > YouTube gốc** để mở lại trang hiện tại. Khi cần khôi phục thủ công, mở [trang chủ gốc](https://www.youtube.com/?ytlite=off) hoặc [video gốc](https://www.youtube.com/watch?v=cK_knsoyT3A&ytlite=off). Muốn tắt hẳn, tắt script trong trình quản lý rồi tải lại tab.

## Cập nhật tự động

Từ bản 0.1.1, hãy bật kiểm tra cập nhật cho YouTube Lite trong [Tampermonkey](https://www.tampermonkey.net/documentation.php?locale=en&q=update_url) hoặc [Violentmonkey](https://violentmonkey.github.io/api/metadata-block/#downloadurl). Trình quản lý kiểm tra file trên nhánh `main` theo lịch và xử lý bản mới khi `@version` tăng. Bạn có thể yêu cầu kiểm tra ngay trong trình quản lý. YouTube Lite không gọi GitHub khi mở trang YouTube.

**Nếu đang dùng 0.1.0**, hãy kiểm tra cập nhật trong trình quản lý. Nếu bản cũ được dán thủ công hoặc không tìm thấy bản mới, [cài đè từ GitHub](https://raw.githubusercontent.com/mikele-1105/youtube-lite/main/youtube-lite.user.js) một lần. Giữ một bản duy nhất và kiểm tra phiên bản sau khi cài.

## Cách sử dụng

- Đề xuất, Kênh đăng ký và Tìm kiếm chuyển nội bộ. Nút Back khôi phục danh sách trong bộ nhớ và vị trí cuộn. Lite giữ tối đa ba trang dữ liệu trong tab. Các liên kết xem video dùng điều hướng trang thông thường, hỗ trợ mở tab mới.
- Danh sách hiển thị tối đa 24 mục mỗi đợt, cột liên quan và playlist tối đa 12. Dùng **Tải thêm** khi có dữ liệu. Nội dung và bộ lọc phụ thuộc phản hồi YouTube. Khi chưa đăng nhập, Đề xuất có thể trống và Kênh đăng ký có thể yêu cầu đăng nhập.
- Nếu YouTube trả về dữ liệu khách khi bạn đã đăng nhập, **Tải thêm** sẽ lấy lại đề xuất từ trang chủ trong nền và chỉ nối các mục chưa có. Thứ tự có thể khác khi cuộn trên YouTube gốc. Nếu chưa có đề xuất mới, chọn **Thử tải lại**. Lite giữ nguyên các video đã hiển thị.
- Trình phát là player YouTube gốc. Mặc định ưu tiên 720p60. Một số phiên chỉ cung cấp 720p. Script không chuyển đổi FPS. Tùy chọn tự động để player quyết định. Sau khi thay đổi chất lượng trong menu gốc, script ngừng áp đặt chất lượng. Phím K hoặc Space phát/tạm dừng, J/L tua 10 giây, M bật/tắt âm thanh, F toàn màn hình.
- Khi video đang chạy ở tab trước, script cảnh báo nếu hai lần đo liên tiếp, mỗi lần khoảng ba giây với ít nhất 45 khung hình, đều rớt từ 5% trở lên. Nếu có mức thấp hơn, bạn có thể chọn giảm. **Tự giảm** mặc định tắt và chỉ thử một lần mỗi phiên theo dõi.
- Không tự mở video tiếp theo trong Lite. Mô tả thu gọn. Bình luận cấp đầu, bản chép lời và khung chat gốc tải khi mở. Đóng mục để giải phóng nội dung. Chat phụ thuộc YouTube cho phép nhúng.
- **Chia sẻ** sao chép liên kết video. Trong **Tương tác trên YouTube**, chọn thao tác để mở trang gốc ở chế độ tương thích, có kèm thời điểm đang xem nếu có. Tự xác nhận Thích, Không thích, Đăng ký hoặc Lưu trên YouTube. Xem sau nằm trong menu Lưu. Lite có thể không tìm được nút để đánh dấu khi YouTube đổi ngôn ngữ hoặc bố cục. Không có thao tác ghi tài khoản trực tiếp trong Lite.
- Từ trang kênh hoặc trang YouTube gốc, điều hướng nội bộ của YouTube có thể giữ nguyên giao diện gốc. Tải lại URL đích để chạy Lite.

## Kiến trúc và giới hạn

Khi được chèn đủ sớm ở document-start trong ngữ cảnh trang, script tạo tài liệu HTML tĩnh, đọc lại HTML cùng URL qua fetch, tách JSON bằng JSON.parse và chỉ khởi tạo player trên Watch. Có thêm một lượt yêu cầu HTML khi mở trang. Trên Watch, script tìm đường dẫn player để tải trước trong khi nhận HTML. Phân trang và các mục đọc theo yêu cầu dùng API nội bộ của YouTube cùng origin. Script không đọc cookie, không lưu thông tin đăng nhập. Trình duyệt gửi phiên hiện tại theo cơ chế cùng origin. Player và iframe gốc vẫn có các kết nối của YouTube.

Nếu không khởi tạo được hoặc trình quản lý chèn script quá muộn, chế độ tương thích giữ ứng dụng YouTube, hạn chế một số hiệu ứng và thử áp dụng cài đặt chất lượng. Chế độ này có nút **YouTube gốc** ở góc dưới. Có thể thử trực tiếp bằng [video ở chế độ tương thích](https://www.youtube.com/watch?v=cK_knsoyT3A&ytlite=compat). Mức tiết kiệm của Lite không áp dụng cho chế độ này. Những thay đổi từ YouTube, màn hình đồng ý, xác minh tài khoản hoặc chính sách trình duyệt đều có thể làm Lite không hoạt động.

## Kiểm thử và phát triển

Mã nguồn trong `src/`. Sửa mã nguồn rồi build lại. Node.js chỉ cần cho phát triển. Tại thư mục dự án, chạy các lệnh sau bằng Node.js 22 trở lên.

```sh
npm ci
PLAYWRIGHT_SKIP_BROWSER_GC=1 npx playwright install chromium firefox
npm test
npm run smoke
npm run live
npm run benchmark
```

- Khi phát hành, tăng phiên bản bằng `npm version patch --no-git-tag-version` (hoặc dùng `minor` hay `major`), chạy `npm test` và `npm run smoke`, rồi đưa cả mã nguồn và file đã build lên `main`. Build lấy `@version` từ `package.json`.
- `npm run build` tạo lại file duy nhất. `npm test` build và chạy các kiểm thử đơn vị.
- `npm run smoke` chặn mạng bằng fixture trong hai trình duyệt, kiểm tra giao diện, điều hướng, cài đặt, chế độ tương thích và tắt script.
- `npm run live` mở video mẫu trong hồ sơ tạm, kiểm tra phát, bình luận, bản chép lời, tìm kiếm, phân trang và trang chủ. Không dùng tài khoản cá nhân. Kết quả có thể thay đổi theo nội dung và vùng.
- `npm run benchmark` chạy ba cặp trên Chromium, yêu cầu cùng 720p60 và ghi vào `test-results/metrics.json`. Có thể đổi số cặp bằng biến môi trường PAIRS. Xem [ghi chú đo](BENCHMARK.md).

Playwright chèn script bằng addInitScript. Chưa xác minh thời điểm chèn của từng tổ hợp Tampermonkey, Violentmonkey và trình duyệt, máy RAM 4 GB, tài khoản đăng nhập, tiến độ xem, chat trực tiếp thật hay các thao tác ghi tài khoản.
