'use strict';
// S, E, D, AI, B, F, K, M, R. Subjective anchors documented in competition.md.
const weights = [
  [18, 18, 12, 6, 14, 9, 9, 7, 7],
  [13, 17, 14, 6, 8, 5, 8, 23, 6],
  [10, 10, 10, 30, 10, 7, 8, 10, 5],
  [12, 12, 7, 3, 24, 14, 8, 5, 15],
];
const ideas = [
  ['Cấm xung trong khoảng', [5,4,3,2,5,5,4,3,4], 'Sự cố van, CycleBench, dùng lại runner. Đã có RUN và baseline.'],
  ['So bản theo scan', [5,4,2,2,5,5,4,3,4], 'Đã có trong PR 3. Tốn công giữ bản chuẩn.'],
  ['Sinh ca từ yêu cầu', [4,3,2,5,3,4,4,3,2], 'Thiếu ca âm. Eigen cạnh tranh, khó xác nhận kỳ vọng.'],
  ['Phiếu FAT tự động', [3,4,2,3,5,4,3,3,4], 'Có vị trí cần hồ sơ, đã có HTML. Không thay ký duyệt.'],
  ['Chẩn đoán trace', [5,3,3,4,2,4,4,4,2], 'Sự cố thật nhưng cần trace đồng bộ, thiếu dữ liệu có quyền.'],
  ['Ảnh hưởng khi sửa', [4,4,2,3,4,4,4,3,3], 'Khó quản lý bản chạy. Đã có impact và Compare.'],
  ['Review mã AI tự động', [5,3,2,4,3,4,4,3,2], 'Lỗi hành vi ST. Bộ chấm cùng model dễ lặp sai.'],
  ['Kho ca lỗi có nguồn', [3,2,3,4,4,4,5,2,3], 'Hữu ích để học, chưa có quyền dùng ca thực tế.'],
  ['Đối chiếu thời gian PLCSIM', [5,3,4,2,1,4,5,4,1], 'Tạo dữ liệu chuẩn nhưng cần runtime và đồng bộ chu kỳ.'],
];
const scores = ideas.map(([name, v, reason]) => {
  const results = weights.map(w => {
    if (w.reduce((a,b) => a+b) !== 100) throw Error('Invalid weights');
    return w.reduce((s, n, i) => s + n * v[i], 0) / 5;
  });
  return [name, v.join(' '), ...results, reason];
});
for (const row of scores.sort((a,b) => b[2]-a[2])) console.log('|'+row.join('|')+'|');
