# Kết quả thực nghiệm

Linux x64, Node 24.22.3, 27-12-2026 UTC. Mỗi hàng là một lần chạy npm run test:offline. Thứ tự là đạt / bỏ qua / lỗi.

|Mốc|Nhóm|Bằng chứng khác|
|---|---|---|
|25247c5|39 / 1 / 0|Kiểm tra profile thành công|
|5d214e0|41 / 1 / 0|API, CLI, timer và counter|
|a00d60a|42 / 1 / 0|Thêm ma trận test V16/V20, cả hai demo inspection 3/3|

[Phương pháp, thời gian chạy, đo trước/sau, đối chứng thủ công và giới hạn](benchmarks/scan/README.md) · [Dữ liệu](benchmarks/scan/results.json). Kiểm tra cũ dày, diff và cửa sổ đều phát hiện 14/14. Kiểm cuối bước 2/14. Không đánh đồng hai profile của cùng logic với hai lỗi độc lập. Thiếu TiaBridge.exe nên bỏ qua codec PLCSIM. Không chạy TIA, PLCSIM, PLC thật, thử người hoặc agent trả phí.
