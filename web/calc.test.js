// Kiểm thử nhanh: node web/calc.test.js
const assert = require('assert');
const C = require('./calc.js'), T = require('./tables.js'), S = require('./sample.js');
// Chọn CB theo bảng công ty
assert.strictEqual(C.selectCb(T, '1-SO', 5), 20);
assert.strictEqual(C.selectCb(T, '3-DB', 10), 25);
assert.strictEqual(C.selectCb(T, '3-M-FRE', 10), 16);
assert.strictEqual(C.selectCb(T, '3-DB', 339.6), 400);   // giống dòng MCC CHILLER trong file mẫu
assert.strictEqual(C.selectCb(T, '3-DB', 3081), 3200);
assert.strictEqual(C.selectSize(T, '3-DB', 3200), 300);
assert.strictEqual(C.selectN(T, 3200), 8);
assert.strictEqual(C.selectSize(T, '1-L', 25), 1.5);
assert.strictEqual(C.cableString(T, '3-FF', 35, 45), '4C-35 Cu/XLPE/Fr-PVC + 3C-35 Cu/XLPE/Fr-PVC');
// MBA 2000 kVA dầu, Uk 6%: Isc đầu cực = 1,05·400/√3/4,8 mΩ = 50,52 kA
const tr = C.transformer(Object.assign({}, C.DEFAULT_PARAMS, { TR_KVA: 2000, TR_UK: 6 }), T);
assert(Math.abs(tr.isc - 50.518) < 0.01 && tr.R === 1.1);
// Dự án mẫu chạy được, Isc giảm dần theo cấp tủ
const r = C.compute({ params: S.params, rows: S.rows, tables: T });
const isc = n => r.panels.get(n).isc;
assert(isc('MSB') > isc('DB-T1') && isc('MSB') < r.tr.isc);
assert(r.rows.every(x => x.kind === 'panel' || x.cb));
console.log('OK', r.rows.length, 'dòng,', r.okCount, 'tuyến OK,', r.ng, 'NG');
