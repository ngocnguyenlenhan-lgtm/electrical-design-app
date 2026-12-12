/*
 * Lõi tính toán thiết kế điện hạ thế (0,4 kV, 50 Hz) – thuần JavaScript, không phụ thuộc giao diện.
 * Mỗi hàm ở đây có thể chuyển 1:1 sang Python (src/electrical_design/...) ở giai đoạn sau.
 *
 * Tiêu chuẩn tham chiếu (giá trị điển hình, cần đối chiếu catalogue nhà sản xuất):
 *  - Dòng cho phép của cáp, hệ số nhiệt độ: IEC 60364-5-52 (TCVN 9207), cáp đồng.
 *  - Sụt áp: IEC 60364-5-52 Phụ lục G.
 *  - Dây PE: IEC 60364-5-54.
 *  - Hệ số đồng thời: IEC 61439-1.
 *  - Ngắn mạch: IEC 60909-0 (phương pháp tổng trở, c = 1,05).
 *  - Sóng hài: phổ dòng điển hình theo loại tải; giới hạn điện áp tham khảo IEC 61000-2-4 / IEEE 519.
 */
(function (root) {
  'use strict';

  const SQ3 = Math.sqrt(3);
  const U = 400;   // điện áp dây (V)
  const U0 = 230;  // điện áp pha (V)
  const C_MAX = 1.05;

  const STD_IN = [6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 320, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000];
  const STD_ICU = [6, 10, 15, 25, 36, 50, 70, 100, 150];
  const SIZES = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300];

  // Dòng cho phép Iz (A), cáp đồng, 30 °C. IZ[cách điện][phương pháp lắp][số dây mang tải]
  // C: cáp ốp tường/đi trực tiếp; E: cáp nhiều lõi trên máng/thang cáp trong không khí.
  const IZ = {
    PVC: {
      C: { 3: [17.5, 24, 32, 41, 57, 76, 96, 119, 144, 184, 223, 259, 299, 341, 403, 464],
           2: [19.5, 27, 36, 46, 63, 85, 112, 138, 168, 213, 258, 299, 344, 392, 461, 530] },
      E: { 3: [18.5, 25, 34, 43, 60, 80, 101, 126, 153, 196, 238, 276, 319, 364, 430, 497],
           2: [22, 30, 40, 51, 70, 94, 119, 148, 180, 232, 282, 328, 379, 434, 514, 593] }
    },
    XLPE: {
      C: { 3: [22, 30, 40, 51, 70, 94, 119, 148, 180, 232, 282, 328, 379, 434, 514, 593],
           2: [24, 33, 45, 58, 80, 107, 138, 171, 209, 269, 328, 382, 441, 506, 599, 693] },
      E: { 3: [23, 32, 42, 54, 75, 100, 127, 158, 192, 246, 298, 346, 399, 456, 538, 621],
           2: [26, 36, 49, 63, 86, 115, 149, 185, 225, 289, 352, 410, 473, 542, 641, 741] }
    }
  };

  // Hệ số hiệu chỉnh theo nhiệt độ môi trường (không khí, chuẩn 30 °C)
  const KT = {
    PVC: [[10, 1.22], [15, 1.17], [20, 1.12], [25, 1.06], [30, 1], [35, 0.94], [40, 0.87], [45, 0.79], [50, 0.71], [55, 0.61], [60, 0.5]],
    XLPE: [[10, 1.15], [15, 1.12], [20, 1.08], [25, 1.04], [30, 1], [35, 0.96], [40, 0.91], [45, 0.87], [50, 0.82], [55, 0.76], [60, 0.71]]
  };

  const RHO_OP = 0.0225;  // Ω·mm²/m, đồng ở nhiệt độ làm việc (tính sụt áp)
  const RHO_20 = 0.0185;  // Ω·mm²/m, đồng ở 20 °C (ngắn mạch lớn nhất)
  const LAMBDA = 0.08e-3; // Ω/m, điện kháng cáp

  const HARM = [3, 5, 7, 9, 11, 13];

  // Loại tải: giá trị mặc định + phổ sóng hài dòng điện điển hình (% so với dòng cơ bản)
  const LOAD_TYPES = {
    light:  { name: 'Chiếu sáng LED',        pf: 0.95, eff: 1,    ku: 1,   vd: 3, minS: 1.5, h: { 3: 15, 5: 10, 7: 6, 9: 4, 11: 3, 13: 2 } },
    socket: { name: 'Ổ cắm / văn phòng',      pf: 0.85, eff: 1,    ku: 0.5, vd: 5, minS: 2.5, h: { 3: 70, 5: 45, 7: 25, 9: 12, 11: 8, 13: 5 } },
    motor:  { name: 'Động cơ khởi động trực tiếp', pf: 0.85, eff: 0.9, ku: 0.8, vd: 5, minS: 2.5, h: { 5: 3, 7: 2 } },
    vfd:    { name: 'Động cơ qua biến tần',   pf: 0.95, eff: 0.93, ku: 0.8, vd: 5, minS: 2.5, h: { 5: 35, 7: 12, 11: 8, 13: 6 } },
    hvac:   { name: 'Điều hòa inverter',      pf: 0.9,  eff: 1,    ku: 0.8, vd: 5, minS: 2.5, h: { 3: 5, 5: 30, 7: 12, 11: 7, 13: 5 } },
    ups:    { name: 'UPS / máy chủ',          pf: 0.9,  eff: 0.95, ku: 0.8, vd: 5, minS: 2.5, h: { 3: 5, 5: 8, 7: 5, 11: 3, 13: 2 } },
    heat:   { name: 'Điện trở / bếp / bình nóng', pf: 1, eff: 1,  ku: 0.8, vd: 5, minS: 2.5, h: {} },
    other:  { name: 'Tải khác',               pf: 0.85, eff: 1,    ku: 1,   vd: 5, minS: 2.5, h: {} }
  };

  // ---------- Hàm cơ sở ----------
  const interp = (pts, x) => {
    if (x <= pts[0][0]) return pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      if (x <= pts[i][0]) {
        const a = pts[i - 1], b = pts[i];
        return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
      }
    }
    return pts[pts.length - 1][1];
  };
  const pickStd = (list, v) => list.find(x => x >= v - 1e-9) ?? null;
  const cplx = (r, x) => ({ r, x });
  const add = (...zs) => zs.reduce((s, z) => cplx(s.r + z.r, s.x + z.x), cplx(0, 0));
  const mag = z => Math.hypot(z.r, z.x);

  /** Hệ số đồng thời theo số mạch (IEC 61439-1, bảng hướng dẫn) */
  const demandFactor = n => (n <= 1 ? 1 : n <= 3 ? 0.9 : n <= 5 ? 0.8 : n <= 9 ? 0.7 : 0.6);

  /** Tiết diện dây PE theo IEC 60364-5-54 */
  const peSize = S => pickStd(SIZES, S <= 16 ? S : S <= 35 ? 16 : S / 2);

  /** Dòng điện làm việc (A) */
  function designCurrent(Pkw, phases, pf) {
    return phases === 3 ? Pkw * 1000 / (SQ3 * U * pf) : Pkw * 1000 / (U0 * pf);
  }

  /** Chọn loại thiết bị đóng cắt theo dòng định mức */
  function breakerFor(In, type, phases) {
    const frame = In <= 63 ? 'MCB' : In <= 1600 ? 'MCCB' : 'ACB';
    const curve = frame === 'MCB' ? (type === 'motor' ? 'D' : 'C') : '';
    const Im = (frame === 'MCB' && curve === 'D' ? 20 : 10) * In; // ngưỡng cắt từ (trường hợp xấu nhất)
    const poles = phases === 3 ? '3P' : '1P+N';
    return { frame, curve, poles, In, Im };
  }

  /** Sụt áp (%) – IEC 60364-5-52 G.52.1. b = 1 (3 pha), 2 (1 pha) */
  function voltageDrop(phases, Ib, L, S, n, pf) {
    const b = phases === 3 ? 1 : 2;
    const sin = Math.sqrt(Math.max(0, 1 - pf * pf));
    const R = RHO_OP * L / (S * n), X = LAMBDA * L / n;
    return 100 * b * (R * pf + X * sin) * Ib / U0;
  }

  // Danh sách phương án cáp (số sợi song song n × tiết diện S), xếp theo tổng tiết diện tăng dần
  const CANDIDATES = (() => {
    const out = [];
    for (let n = 1; n <= 8; n++) for (const S of SIZES) if (n === 1 || S >= 95) out.push({ n, S });
    return out.sort((a, b) => a.n * a.S - b.n * b.S || a.n - b.n);
  })();

  /**
   * Chọn cáp: Iz·k ≥ In (điều kiện phát nóng) và sụt áp ≤ giới hạn.
   * Trả về { n, S, Iz, vd, byVd } – byVd = true nếu phải tăng tiết diện vì sụt áp.
   */
  function sizeCable({ In, Ib, phases, pf, L, ins, method, k, minS, vdLimit }) {
    const loaded = phases === 3 ? 3 : 2;
    let first = null;
    for (const c of CANDIDATES) {
      if (c.S < minS) continue;
      const Iz = c.n * IZ[ins][method][loaded][SIZES.indexOf(c.S)] * k;
      if (Iz < In) continue;
      const vd = voltageDrop(phases, Ib, L, c.S, c.n, pf);
      if (!first) first = { ...c, Iz, vd };
      if (vdLimit == null || vd <= vdLimit) return { ...c, Iz, vd, byVd: first.n * first.S !== c.n * c.S };
    }
    return first ? { ...first, byVd: false, vdFail: true } : null;
  }

  const cableZ = (L, S, n, rho = RHO_20) => cplx(rho * L / (S * n), LAMBDA * L / n);
  const ik = (z, u = U, c = C_MAX, k = SQ3) => c * u / (k * mag(z)) / 1000; // kA
  const kappa = z => 1.02 + 0.98 * Math.exp(-3 * z.r / z.x);

  // ---------- Tính toán toàn dự án ----------
  function compute(project) {
    const s = project.settings;
    const warnings = [];
    const loads = project.loads.filter(l => l.p > 0 && l.qty > 0);

    // 1. Dòng làm việc và công suất tính toán từng tải
    const rows = loads.map(l => {
      const t = LOAD_TYPES[l.type] || LOAD_TYPES.other;
      const phases = l.phases === 1 ? 1 : 3;
      const Pin = l.p * l.qty / (l.eff || 1);           // công suất điện đầu vào (kW)
      const Ib = designCurrent(Pin, phases, l.pf);
      const Pd = Pin * l.ku;                             // công suất tính toán (kW)
      const Qd = Pd * Math.tan(Math.acos(l.pf));
      return { load: l, t, phases, Pin, Ib, Pd, Qd };
    });

    // 2. Tổng hợp phụ tải, cân pha
    const ks = s.ks > 0 ? s.ks : demandFactor(rows.length);
    const ph = { L1: { P: 0, Q: 0 }, L2: { P: 0, Q: 0 }, L3: { P: 0, Q: 0 } };
    for (const r of rows) {
      const share = r.phases === 3 ? ['L1', 'L2', 'L3'] : [r.load.phase || 'L1'];
      for (const p of share) { ph[p].P += r.Pd / share.length; ph[p].Q += r.Qd / share.length; }
    }
    const phase = {};
    for (const p of ['L1', 'L2', 'L3']) {
      const S = ks * Math.hypot(ph[p].P, ph[p].Q);
      phase[p] = { P: ks * ph[p].P, S, I: S * 1000 / U0 };
    }
    const P = ks * rows.reduce((a, r) => a + r.Pd, 0);
    const Q = ks * rows.reduce((a, r) => a + r.Qd, 0);
    const S = Math.hypot(P, Q);
    const pf = S > 0 ? P / S : 1;
    const Iph = Object.values(phase).map(x => x.I);
    const Ib = Math.max(...Iph, 0);
    const Iavg = Iph.reduce((a, b) => a + b, 0) / 3;
    const unbalance = Iavg > 0 ? 100 * (Ib - Iavg) / Iavg : 0;

    // 3. Máy biến áp & nguồn
    const Sn = s.trKva;
    const InTr = Sn * 1000 / (SQ3 * U);
    const trLoad = 100 * S / Sn;
    const Zq = C_MAX * U * U / (s.gridMva * 1e6);
    const zq = cplx(0.1 * 0.995 * Zq, 0.995 * Zq);
    const Zt = s.uk / 100 * U * U / (Sn * 1000);
    const Rt = s.pkKw * 1000 * U * U / (Sn * 1000) ** 2;
    const zt = cplx(Rt, Math.sqrt(Math.max(Zt * Zt - Rt * Rt, 0)));
    const zSec = add(zq, zt);

    // 4. CB tổng và cáp tổng
    const margin = s.cbMargin || 1;
    const InMain = pickStd(STD_IN, (s.mainBy === 'tr' ? InTr : Ib) * margin);
    const mainBr = breakerFor(InMain, 'main', 3);
    const kMain = interp(KT[s.mainIns], s.ambient) * s.kg;
    const mainCable = sizeCable({ In: InMain, Ib, phases: 3, pf, L: s.mainL, ins: s.mainIns, method: s.mainMethod, k: kMain, minS: 16, vdLimit: s.vdMainLimit });
    const zMain = cableZ(s.mainL, mainCable.S, mainCable.n);
    const zBus = add(zSec, zMain);
    const ikSec = ik(zSec), ikBus = ik(zBus);
    const sc = {
      grid: zq, tr: zt, cable: zMain, sec: zSec, bus: zBus,
      ikSec, ikBus, ipSec: kappa(zSec) * Math.SQRT2 * ikSec, ipBus: kappa(zBus) * Math.SQRT2 * ikBus
    };
    mainBr.icu = pickStd(STD_ICU, ikSec);
    const icuFeeder = pickStd(STD_ICU, ikBus);
    const main = { Ib, In: InMain, breaker: mainBr, cable: mainCable, vd: mainCable.vd, k: kMain };

    // 5. Từng mạch nhánh
    const feeders = rows.map(r => {
      const l = r.load;
      const In = pickStd(STD_IN, r.Ib * margin);
      const br = breakerFor(In, l.type, r.phases);
      br.icu = icuFeeder;
      const k = interp(KT[l.ins], s.ambient) * s.kg;
      const lim = (l.vdLimit || r.t.vd) - mainCable.vd;
      const cab = sizeCable({ In, Ib: r.Ib, phases: r.phases, pf: l.pf, L: l.L, ins: l.ins, method: l.method, k, minS: r.t.minS, vdLimit: lim });
      const out = { ...r, In, breaker: br, k, vdLimit: l.vdLimit || r.t.vd, issues: [] };
      if (!cab) { out.issues.push('Dòng quá lớn, không chọn được cáp'); return out; }
      const pe = peSize(cab.S);
      const zc = cableZ(l.L, cab.S, cab.n);
      const ikEnd = r.phases === 3 ? ik(add(zBus, zc)) : ik(add(zBus, zc, zc), U0, C_MAX, 1);
      // Ngắn mạch nhỏ nhất pha–PE cuối đường dây (phương pháp quy ước IEC 60364-4-41)
      const ikMin = 0.8 * U0 / (1.5 * RHO_20 * l.L * (1 / (cab.S * cab.n) + 1 / (pe * cab.n)));
      Object.assign(out, { cable: cab, pe, vdTotal: cab.vd + mainCable.vd, ikEnd, ikMin });
      if (out.vdTotal > out.vdLimit + 1e-9) out.issues.push(`Sụt áp ${out.vdTotal.toFixed(2)}% > ${out.vdLimit}%`);
      if (ikMin < br.Im) out.issues.push(`Ik min ${Math.round(ikMin)} A < ngưỡng cắt từ ${br.Im} A: tăng tiết diện hoặc dùng RCD`);
      if (br.frame === 'MCB' && icuFeeder > 10) out.issues.push(`Ik tại tủ ${ikBus.toFixed(1)} kA: cần MCB ${icuFeeder} kA hoặc dùng MCCB`);
      if (!icuFeeder) out.issues.push('Ik tại tủ vượt 150 kA');
      return out;
    });

    // 6. Sóng hài tại thanh cái tủ tổng
    const I1 = { L1: 0, L2: 0, L3: 0 };
    const Ih = { L1: {}, L2: {}, L3: {} };
    for (const p in Ih) for (const h of HARM) Ih[p][h] = 0;
    for (const r of rows) {
      const share = r.phases === 3 ? ['L1', 'L2', 'L3'] : [r.load.phase || 'L1'];
      const Idem = r.Ib * r.load.ku * ks;
      for (const p of share) {
        I1[p] += Idem;
        for (const h of HARM) Ih[p][h] += Idem * (r.t.h[h] || 0) / 100;
      }
    }
    const worst = ['L1', 'L2', 'L3'].reduce((a, b) => (I1[b] > I1[a] ? b : a), 'L1');
    const xs = zSec.x + zMain.x;
    const spectrum = HARM.map(h => {
      const i = Ih[worst][h];
      return { h, I: i, pctI: I1[worst] ? 100 * i / I1[worst] : 0, pctU: 100 * i * h * xs / U0 };
    });
    const thdi = Math.sqrt(spectrum.reduce((a, x) => a + x.pctI ** 2, 0));
    const thdu = Math.sqrt(spectrum.reduce((a, x) => a + x.pctU ** 2, 0));
    const resid = (a, b, c) => Math.sqrt(Math.max(0, a * a + b * b + c * c - a * b - b * c - c * a));
    const nTerms = [resid(I1.L1, I1.L2, I1.L3)].concat(HARM.map(h => (h % 3 === 0
      ? Ih.L1[h] + Ih.L2[h] + Ih.L3[h]
      : resid(Ih.L1[h], Ih.L2[h], Ih.L3[h]))));
    const IN = Math.sqrt(nTerms.reduce((a, x) => a + x * x, 0));
    const Irms = Math.sqrt(I1[worst] ** 2 + spectrum.reduce((a, x) => a + x.I ** 2, 0));
    const harmonics = { worst, I1: I1[worst], Irms, spectrum, thdi, thdu, IN, xs };

    // 7. Cảnh báo tổng
    if (trLoad > 100) warnings.push({ lvl: 'err', msg: `MBA quá tải: ${trLoad.toFixed(0)}% công suất định mức` });
    else if (trLoad > 80) warnings.push({ lvl: 'warn', msg: `MBA mang tải ${trLoad.toFixed(0)}% (nên ≤ 80% để dự phòng)` });
    if (s.mainBy !== 'tr' && InMain > InTr * 1.05) warnings.push({ lvl: 'warn', msg: `CB tổng ${InMain} A lớn hơn dòng định mức MBA ${InTr.toFixed(0)} A` });
    if (unbalance > 15) warnings.push({ lvl: 'warn', msg: `Lệch pha ${unbalance.toFixed(0)}%: nên chia lại tải 1 pha giữa L1, L2, L3` });
    if (thdu > 8) warnings.push({ lvl: 'err', msg: `THDu ${thdu.toFixed(1)}% vượt 8% (IEC 61000-2-4 lớp 2): cần bộ lọc sóng hài` });
    else if (thdu > 5) warnings.push({ lvl: 'warn', msg: `THDu ${thdu.toFixed(1)}% vượt 5% (IEEE 519): cân nhắc cuộn kháng/bộ lọc` });
    if (thdi > 20) warnings.push({ lvl: 'warn', msg: `THDi ${thdi.toFixed(0)}%: tính thêm phát nóng cho MBA, cáp, tụ bù` });
    if (IN > Ib && Ib > 0) warnings.push({ lvl: 'warn', msg: `Dòng trung tính ${IN.toFixed(0)} A lớn hơn dòng pha: dây N phải ≥ dây pha` });
    if (!mainBr.icu) warnings.push({ lvl: 'err', msg: 'Dòng ngắn mạch vượt 150 kA' });
    for (const f of feeders) for (const m of f.issues) warnings.push({ lvl: 'warn', msg: `${f.load.name}: ${m}` });

    return {
      ks, P, Q, S, pf, phase, unbalance, InTr, trLoad, main, sc, feeders, harmonics, warnings,
      maxVd: Math.max(0, ...feeders.map(f => f.vdTotal || 0))
    };
  }

  /** Ký hiệu cáp, ví dụ "2×(4×240) + PE 120" */
  function cableLabel(c, phases, ins, pe) {
    if (!c) return '—';
    const cores = phases === 3 ? 4 : 2;
    const one = `${cores}×${c.S}`;
    return `Cu/${ins} ${c.n > 1 ? c.n + '×(' + one + ')' : one} + E${pe}`;
  }

  const api = { compute, cableLabel, designCurrent, voltageDrop, sizeCable, breakerFor, demandFactor, peSize, interp,
    LOAD_TYPES, STD_IN, STD_ICU, SIZES, IZ, KT, HARM, U, U0 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EDCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
