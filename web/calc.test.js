const assert = require('assert');
const C = require('./calc.js'), S = require('./sample.js');
// 3 pha 10 kW cosφ 0,8: Ib = 10000/(√3·400·0,8) ≈ 18,04 A
assert(Math.abs(C.designCurrent(10, 3, 0.8) - 18.04) < 0.01);
// 1 pha 2,3 kW cosφ 1: Ib = 10 A
assert(Math.abs(C.designCurrent(2.3, 1, 1) - 10) < 1e-9);
assert.strictEqual(C.peSize(50), 25);
assert.strictEqual(C.demandFactor(10), 0.6);
const r = C.compute(S);
// MBA 250 kVA, uk 4%: Ik ≈ In/uk ≈ 9 kA
assert(r.sc.ikSec > 8.5 && r.sc.ikSec < 9.8, 'Ik MBA ' + r.sc.ikSec);
for (const f of r.feeders) {
  assert(f.In >= f.Ib, f.load.name + ' In >= Ib');
  assert(f.cable.Iz >= f.In, f.load.name + ' Iz >= In');
  assert(f.vdTotal <= f.vdLimit + 1e-9, f.load.name + ' sụt áp');
}
console.log('OK', r.feeders.length, 'mạch');
