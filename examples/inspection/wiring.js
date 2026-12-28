// Standalone lesson with a direct comparison of two synthetic pin layouts.
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createBlockXml } = require('../../server/ladder/block');
const { inspect, format } = require('../../server/check-xml');

function examples(portalVersion = '20') {
  const bool = name => ({ name, type: 'Bool' });
  const original = createBlockXml({ type: 'FB', name: 'FB_A', portalVersion,
    interface: { Input: [bool('Start')], Output: [bool('Ready'), bool('Lamp')] },
    networks: [{ dsl: 'NO(#Start) => COIL(#Ready), COIL(#Lamp)' }],
  }).xml;
  const [first, second] = [...original.matchAll(/<Part Name="Coil" UId="(\d+)"/g)].map(m => m[1]);
  const pin = '<NameCon UId="' + second + '" Name="in" />';
  const altered = original.replace('FB_A', 'FB_B').replace(pin,
    '</Wire><Wire UId="400"><NameCon UId="' + first + '" Name="out" />' + pin);
  return { original, altered };
}

function lesson() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'lad-wiring-'));
  try {
    const { original, altered } = examples();
    fs.writeFileSync(path.join(folder, 'A.xml'), original);
    fs.writeFileSync(path.join(folder, 'B.xml'), altered);
    const report = inspect(folder, { wiring: true });
    return format({ ...report, synthetic: true }, 'html', {
      title: 'Hai cuộn dây có chung đầu vào?',
      question: 'Tìm #Ready và #Lamp ở chân operand. Lần theo số của từng Coil tới chân in. Trong tệp nào cả hai chân này cùng nằm trên một Wire?',
      answers: [
        'A.xml · Hai nhánh song song. Đầu ra của tiếp điểm Start và hai chân Coil.in cùng nằm trên một dây.',
        'B.xml · Nối tiếp. Wire #400 nối chân out của cuộn Ready với chân in của cuộn Lamp. Bộ mô phỏng chưa hỗ trợ kiểu nối này. Giữ nguyên XML và đối chiếu với sơ đồ gốc trong TIA trước khi kết luận về hoạt động.',
      ],
    });
  } finally { fs.rmSync(folder, { recursive: true, force: true }); }
}

if (require.main === module) {
  try {
    if (process.argv.length !== 3 || !process.argv[2].endsWith('.html')) {
      throw Error('Usage: node examples/inspection/wiring.js <new-lesson.html>');
    }
    fs.writeFileSync(process.argv[2], lesson(), { flag: 'wx' });
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}

module.exports = { lesson, examples };
