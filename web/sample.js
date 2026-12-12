/* Dữ liệu mẫu: tòa nhà văn phòng nhỏ có trạm biến áp riêng 22/0,4 kV */
(function (root) {
  const SAMPLE = {
    name: 'Tủ điện tổng MSB – công trình mẫu',
    settings: {
      gridMva: 250, trKva: 250, uk: 4, pkKw: 3.2,
      mainL: 15, mainIns: 'XLPE', mainMethod: 'E', mainBy: 'load',
      ambient: 35, kg: 0.8, cbMargin: 1, ks: 0, vdMainLimit: 1.5
    },
    loads: [
      { name: 'Chiếu sáng tầng 1', type: 'light', phases: 1, phase: 'L1', p: 3.2, qty: 1, ku: 1, pf: 0.95, eff: 1, L: 35, ins: 'PVC', method: 'C' },
      { name: 'Chiếu sáng tầng 2', type: 'light', phases: 1, phase: 'L2', p: 3.0, qty: 1, ku: 1, pf: 0.95, eff: 1, L: 45, ins: 'PVC', method: 'C' },
      { name: 'Ổ cắm tầng 1', type: 'socket', phases: 1, phase: 'L3', p: 4.5, qty: 1, ku: 0.5, pf: 0.85, eff: 1, L: 30, ins: 'PVC', method: 'C' },
      { name: 'Ổ cắm tầng 2', type: 'socket', phases: 1, phase: 'L1', p: 4.5, qty: 1, ku: 0.5, pf: 0.85, eff: 1, L: 40, ins: 'PVC', method: 'C' },
      { name: 'Bơm nước sinh hoạt', type: 'motor', phases: 3, p: 7.5, qty: 2, ku: 0.8, pf: 0.85, eff: 0.9, L: 60, ins: 'XLPE', method: 'E' },
      { name: 'Điều hòa VRV', type: 'hvac', phases: 3, p: 45, qty: 1, ku: 0.8, pf: 0.9, eff: 1, L: 50, ins: 'XLPE', method: 'E' },
      { name: 'Quạt hút khói', type: 'motor', phases: 3, p: 11, qty: 1, ku: 0.8, pf: 0.85, eff: 0.9, L: 70, ins: 'XLPE', method: 'E' },
      { name: 'Máy nén khí (biến tần)', type: 'vfd', phases: 3, p: 30, qty: 1, ku: 0.8, pf: 0.95, eff: 0.93, L: 40, ins: 'XLPE', method: 'E' },
      { name: 'UPS phòng máy chủ', type: 'ups', phases: 3, p: 20, qty: 1, ku: 0.8, pf: 0.9, eff: 0.95, L: 25, ins: 'XLPE', method: 'E' },
      { name: 'Bếp ăn', type: 'heat', phases: 3, p: 12, qty: 1, ku: 0.8, pf: 1, eff: 1, L: 55, ins: 'XLPE', method: 'E' }
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SAMPLE; else root.EDSample = SAMPLE;
})(typeof window !== 'undefined' ? window : globalThis);
