'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { examples } = require('./wiring');
const { inspect, format } = require('../../server/check-xml');

function lesson() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-rail-'));
  try {
    const { original } = examples();
    const extra = original.replace('FB_A', 'FB_B').replace('Name="out" />', 'Name="out" /><Powerrail />');
    const branch = original.replace('FB_A', 'FB_C').replace('<Powerrail />', '<Powerrail /><NameCon UId="23" Name="inx" />');
    for (const [file, xml] of [['A.xml', original], ['B.xml', extra], ['C.xml', branch]]) {
      fs.writeFileSync(path.join(folder, file), xml);
    }
    const report = inspect(folder, { wiring: true });
    return format({ ...report, synthetic: true }, 'html', {
      title: 'Start tắt, vì sao đèn vẫn sáng trong mô hình cũ?',
      question: 'Trong A, Ready và Lamp phải theo Start. Mở bảng dây, tìm điểm khác của B và C so với A. Thử dự đoán tệp nào sẽ qua mặt bài kiểm chỉ bật Start. Có thể chỉ thêm một bước tắt Start để bắt cả hai lỗi không?',
      answers: [
        'A.xml · Wire #27 cấp nguồn cho tiếp điểm. Wire #29 nối chân out của tiếp điểm tới hai cuộn. Bật rồi tắt Start, cả hai đầu ra cùng bật rồi tắt.',
        'B.xml · Wire #29 có thêm Powerrail. Bộ đọc AJ từng tính TRUE OR Start nên đèn luôn sáng. Thử Start bằng 0 sẽ phát hiện sai lệch trong mô hình cũ.',
        'C.xml · Wire #27 có thêm chân inx của Coil #23. AJ bỏ qua chân lạ nên cả hai bước đều đạt dù không giải thích được nhánh này.',
        'R5 · Giữ nguyên tệp để rà soát và dừng trước mô phỏng B, C. Đối chiếu sơ đồ gốc và bản xuất chuẩn. Đây là lỗi dựng có chủ đích, chưa xác minh trên Siemens.',
      ],
    });
  } finally { fs.rmSync(folder, { recursive: true, force: true }); }
}

if (require.main === module) {
  try {
    if (process.argv.length !== 3 || !process.argv[2].endsWith('.html')) {
      throw Error('Usage: node examples/inspection/rail.js <new-lesson.html>');
    }
    fs.writeFileSync(process.argv[2], lesson(), { flag: 'wx' });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
module.exports = lesson;
