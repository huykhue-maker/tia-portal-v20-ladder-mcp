# Kết quả thực nghiệm

Linux x64, Node 24.22.3, 27-12-2026 UTC. Mỗi hàng là một lần chạy npm run test:offline. Thứ tự là đạt / bỏ qua / lỗi.

|Mốc|Nhóm|Bằng chứng khác|
|---|---|---|
|25247c5|39 / 1 / 0|Kiểm tra profile thành công|
|5d214e0|41 / 1 / 0|API, CLI, timer và counter|
|a00d60a|42 / 1 / 0|Thêm ma trận test V16/V20, cả hai demo inspection 3/3|

[Phương pháp, thời gian chạy, đo trước/sau, đối chứng thủ công và giới hạn](benchmarks/scan/README.md) · [Dữ liệu](benchmarks/scan/results.json). Kiểm tra cũ dày, diff và cửa sổ đều phát hiện 14/14. Kiểm cuối bước 2/14. Không đánh đồng hai profile của cùng logic với hai lỗi độc lập. Thiếu TiaBridge.exe nên bỏ qua codec PLCSIM. Không chạy TIA, PLCSIM, PLC thật, thử người hoặc agent trả phí.

## H · Truy vết sau phản biện

42 đạt / 1 bỏ qua / 0 lỗi. Lặp benchmark với runner trước từ git archive 25247c5, không đổi số lỗi bắt được. Kiểm riêng lastWrite đúng 14/14 lần. Theo thứ tự bảng F, network dự kiến trên từng profile là 1, 1, 2, 1, 2, 2, 1. Test với SET không ghi ở scan sau trả null. FB_Inspection nhận đầu ra FB_Delay tại NW2, không gán nhầm NW1 của FB_Delay. Kiểm CLI text/HTML/JSON/JUnit và MCP stdio. Không chấm khả năng suy luận nguyên nhân. Ví dụ batch-threshold ghi Rotate ở NW2 nhưng giá trị PV sai nằm trong NW1. results.json giữ số đo ban đầu ở F. Chạy lại run.js để xuất thêm lastWriteNW.

## I · Phiên AI chỉ đọc

43 đạt / 1 bỏ qua / 0 lỗi. Lúc thử riêng initialize thất bại vì còn tham chiếu bridge ngoài phạm vi. Sau sửa, tests/offline_review.js chạy tiến trình Node 24 thật với --permission --allow-fs-read=*, 15 yêu cầu stdio gồm initialize, tools/list, hai dạng kết quả và các yêu cầu bị từ chối. Một yêu cầu hợp lệ sau chuỗi từ chối vẫn trả đúng. Thử thêm 3 lần khởi động sai, đều thoát lỗi. Kiểm tra schema profile đầy đủ và profile V16 qua bộ có sẵn. Chưa chạy với giao diện AI thương mại hoặc phiên TIA thực.

Kiểm tra bảng profile đạt. Replay LAD 6/6, đối chứng âm 6/6. Lặp benchmark scan với mã cũ từ archive, trùng kết quả H sau khi loại thời gian chạy. Tệp JSON ở F giữ nguyên để không ghi đè bằng chứng lịch sử.
