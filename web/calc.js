/*
 * Lõi tính toán – làm theo đúng cách của file Excel load schedule của công ty
 * (sheet "Trans - Calculation" và "Cable Check"), cộng thêm vài kiểm tra bổ sung.
 * Thuần JavaScript, không phụ thuộc giao diện: sẽ được chuyển 1:1 sang Python sau này.
 *
 * Dữ liệu dự án:
 *   project.params : thông số dự án (tên giống cột C sheet "Thông số dự án")
 *   project.rows   : danh sách dòng giống sheet Trans, theo thứ tự:
 *     - dòng tủ (đầu nhóm): { frm: 'MSB', to: '', desc, code, cos, ks, icu }
 *     - dòng tuyến:        { frm: 'MSB', to: 'Tên tải hoặc tủ con', desc, p, code, cos, qty, ks, ku, icu, cond, L,
 *                            cb, S, n (để trống = tự tra bảng; nhập số = chọn tay), nGrp, tClear, i2t (Cable Check) }
 *     - tuyến nguồn: frm = tên MBA (TR_NAME), to = tủ tổng.
 *   Tuyến có "to" trùng tên một tủ thì P tự lấy bằng Ptt của tủ đó (như công thức =L11 trong Excel).
 */
(function (root) {
  'use strict';
  const SQ3 = Math.sqrt(3);

  const DEFAULT_PARAMS = {
    PRJ_NAME: '', PRJ_CODE: '', PRJ_SYSTEM: 'ELECTRICAL LOAD LISTS', PRJ_REV: '',
    U_3P: 400, U_1P: 230, C_MAX: 1.05,
    RHO_CU: 22.5, RHO_AL: 36, X_CABLE: 0.08,
    T_AMB: 35, INST_METHOD: 'E/F - thang cáp', K_TEMP: 0.91, K_GROUP: 0.78,
    TR_NAME: 'TR-01', TR_KVA: 1000, TR_TYPE: 'Dầu', TR_UK: 6, TR_UR: null, TR_R_MAN: null, COS_S: 0.85,
    INST_GROUP: 'Thang cáp', SC_ARR: 'Tam giác', N_GROUP_DEF: 9, T_CLEAR: 0.1, DU_LIGHT: 3, DU_POWER: 5,
    GRID_ON: false, GRID_MVA: 500 // bổ sung: tính thêm tổng trở lưới trung thế (Excel không tính)
  };

  // ---------- Hàm cơ sở giống Excel ----------
  const num = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
  const or1 = v => (num(v) == null ? 1 : +v);
  /** VLOOKUP/HLOOKUP dò gần đúng: giá trị lớn nhất ≤ x trong dãy tăng dần */
  const approxIdx = (keys, x) => { let k = -1; keys.forEach((v, i) => { if (v != null && v <= x) k = i; }); return k; };
  const exactIdx = (keys, x) => keys.findIndex(v => v != null && Math.abs(v - x) < 1e-9);
  const isPanelRow = r => r.frm && !r.to;
  const phasesOf = code => (String(code || '').charAt(0) === '3' ? 3 : 1);

  function loadType(T, code) { return T.loadTypes.find(t => t.code === code) || null; }
  function isLighting(T, code) { const t = loadType(T, code); return !!t && t.kind === 'Chiếu sáng'; }
  /** Cột tra ΔU (giống công thức cột E mục 5): 3 = 1P cos0,8 · 5 = 1P cos1 · 6 = 3P cos0,8 · 8 = 3P cos1 */
  function duCol(T, code) {
    const L = isLighting(T, code);
    return phasesOf(code) === 1 ? (L ? 5 : 3) : (L ? 8 : 6);
  }

  // ---------- Máy biến áp ----------
  function transformer(P, T) {
    const Ur = num(P.TR_UR) || P.U_3P;
    const i = exactIdx(T.trKva, +P.TR_KVA);
    const tbl = i < 0 ? null : (P.TR_TYPE === 'Khô' ? T.trDryR[i] : T.trOilR[i]);
    const R = num(P.TR_R_MAN) != null ? +P.TR_R_MAN : tbl;
    const Z = P.TR_UK / 100 * Ur * Ur / P.TR_KVA;            // mΩ
    const X = R == null ? null : Math.sqrt(Math.max(Z * Z - R * R, 0));
    const isc = P.C_MAX * P.U_3P / SQ3 / Z;                  // kA
    let gR = 0, gX = 0;
    if (P.GRID_ON && num(P.GRID_MVA)) {                      // lưới trung thế quy về hạ áp, R/X = 0,1
      const Zq = P.C_MAX * P.U_3P * P.U_3P / (P.GRID_MVA * 1e3); // mΩ
      gX = 0.995 * Zq; gR = 0.1 * gX;
    }
    return { Ur, Rtbl: tbl, R, X, Z, isc, gR, gX, In: P.TR_KVA * 1000 / (SQ3 * P.U_3P) };
  }

  // ---------- Chọn CB, cáp theo bảng công ty (cột O, R, S, T) ----------
  function lookupCb(tbl, ib) {
    const [thr, cb] = tbl;
    const i = approxIdx(thr, ib);
    if (i < 0) return cb[0];
    if (ib <= thr[i]) return cb[i];
    return cb[i + 1] ?? null; // vượt bảng
  }
  function selectCb(T, code, ib) {
    if (code === '1-SO') return 20;
    const db = ['1-DB', '3-DB', '3-DB-FF'].includes(code);
    if (db && ib < 15) return 25;
    if (ib >= 13) return lookupCb(db ? T.cbMain : T.cbBranch, ib);
    return 16;
  }
  function selectSize(T, code, cb) {
    if (cb == null) return null;
    if (code === '1-BT') return 4;
    if (code === '1-SO') return 2.5;
    if ((code === '1-M' || code === '1-ML') && cb <= 16) return 2.5;
    if (code === '1-L') return 1.5;
    const i = exactIdx(T.cableMain[0], cb);
    return i < 0 ? null : T.cableMain[1][i];
  }
  function selectN(T, cb) {
    if (cb === 20) return 1;
    const i = exactIdx(T.cableMain[0], cb);
    return i < 0 ? null : T.cableMain[2][i];
  }
  function cableString(T, code, S, p) {
    if (!code || S == null) return '';
    const ri = T.cableStr.findIndex(r => r[0] === S);
    const special = code === '3-FF' && p >= 7.5 && p < 50;
    const ci = special ? T.cableCodes.length - 1 : T.cableCodes.indexOf(code);
    if (ri < 0 || ci < 0) return 'Không có trong bảng cáp';
    const v = T.cableStr[ri][ci + 1];
    return (v == null || v === '') ? '-' : v;
  }
  /** Sụt áp V/A/km theo bảng (cột AI) */
  function duPerAkm(T, S, cond, code) {
    const col = duCol(T, code) - 1;
    const keyCol = cond === 'Al' ? 1 : 0;
    const i = approxIdx(T.du.map(r => r[keyCol]), S);
    return i < 0 ? null : T.du[i][col];
  }

  // ---------- Cable Check (Parameter Table 4) ----------
  function parseCable(str) {
    const main = String(str).split('+')[0];
    return {
      ok: /C-/i.test(str),
      single: /x1C-/i.test(main),
      ins: /XLPE/i.test(main) ? 'XLPE' : 'PVC'
    };
  }
  function ampCol(cc, loaded, scArr, allowSingle = true) {
    const base = cc.ins === 'XLPE' ? 0 : 5;
    if (!cc.single || !allowSingle) return base + (loaded === 2 ? 1 : 2);
    return base + (loaded === 2 ? 3 : (scArr === 'Tam giác' ? 4 : 5));
  }
  function peFromString(str, loaded, S) {
    let m = /E-(\d+(?:\.\d+)?)/.exec(str);
    if (m) return +m[1];
    m = /\+ 1C-(\d+(?:\.\d+)?)/.exec(str);
    if (m) return +m[1];
    const main = String(str).split('+')[0];
    if (loaded === 2 && (main.startsWith('3C-') || main.startsWith('3x1C-'))) return S;
    return null;
  }
  const peRequired = S => (S <= 16 ? S : S <= 35 ? 16 : S / 2);

  function cableCheck(P, T, row, iscFrom) {
    const S = row.S, n = row.n || 1, loaded = phasesOf(row.code) === 3 ? 3 : 2;
    const cc = parseCable(row.cable);
    const out = { structure: cc.ok ? (cc.single ? '1 lõi' : 'Nhiều lõi') : '?', ins: cc.ins, loaded };
    const si = exactIdx(T.ccAmp.map(r => r[0]), S);
    let iz0 = 0;
    if (cc.ok && si >= 0) {
      const c1 = ampCol(cc, loaded, P.SC_ARR);
      iz0 = T.ccAmp[si][c1] || 0;
      if (!(iz0 > 0)) iz0 = T.ccAmp[si][ampCol(cc, loaded, P.SC_ARR, false)] || 0;
    }
    const t5 = Math.ceil(P.T_AMB / 5) * 5;
    const k1r = T.ccK1.find(r => r[0] === t5);
    const k1 = k1r ? (cc.ins === 'XLPE' ? k1r[2] : k1r[1]) : 0;
    const grp = Math.min(9, Math.max(num(row.nGrp) ?? P.N_GROUP_DEF, n));
    const gi = approxIdx(T.ccK2.map(r => r[0]), grp);
    const hi = T.ccK2Hdr.indexOf(P.INST_GROUP);
    const k2 = gi >= 0 && hi >= 0 ? T.ccK2[gi][hi + 1] : 0;
    const iz = iz0 * k1 * k2 * n;
    out.iz0 = iz0; out.k1 = k1; out.nGrp = grp; out.k2 = k2; out.iz = iz;
    out.r1 = !cc.ok ? 'Không rõ loại cáp' : iz0 === 0 ? 'Thiếu Iz0' : (row.ib <= row.cb && row.cb <= iz ? 'OK' : 'NG');
    if (iz0 > 0) {
      const col = ampCol(cc, loaded, P.SC_ARR);
      const need = row.cb / (k1 * k2 * n);
      const r = T.ccAmp.find(r => r[col] >= need);
      out.sMinIz = r ? r[0] : '> bảng';
    }
    out.duMax = isLighting(T, row.code) ? P.DU_LIGHT : P.DU_POWER;
    out.r2 = num(row.L) == null ? 'Thiếu L' : (row.duPct <= out.duMax ? 'OK' : 'NG');
    out.iscFrom = iscFrom;
    const kr = T.ccKth[row.cond === 'Al' ? 'Al' : 'Cu'];
    out.kTh = cc.ins === 'XLPE' ? kr[1] : kr[0];
    out.sMinTh = num(row.i2t) != null
      ? Math.sqrt(row.i2t) * 1000 / out.kTh
      : iscFrom * 1000 * Math.sqrt(num(row.tClear) ?? P.T_CLEAR) / out.kTh;
    out.sn = S * n;
    out.r3 = out.sn >= out.sMinTh ? 'OK' : 'NG';
    out.pe = peFromString(row.cable, loaded, S);
    out.peReq = peRequired(S);
    out.r4 = out.pe == null ? 'Kiểm tra' : (out.pe >= out.peReq ? 'OK' : 'NG');
    const bad = [];
    if (out.r1 !== 'OK') bad.push('Iz');
    if (out.r2 === 'NG') bad.push('ΔU');
    if (out.r3 === 'NG') bad.push('nhiệt');
    if (out.r4 === 'NG') bad.push('PE');
    out.result = bad.length ? `NG (${bad.join(', ')})` : (out.r4 === 'Kiểm tra' || out.r2 === 'Thiếu L' ? 'OK - xem ghi chú' : 'OK');
    out.ok = !bad.length;
    // Bổ sung (không có trong Excel): Ik min pha–PE cuối tuyến, phương pháp quy ước IEC 60364-4-41
    if (num(row.L) && out.pe) {
      const rho20 = (row.cond === 'Al' ? 29.4 : 18.5) / 1000;
      out.ikMin = 0.8 * P.U_1P / (1.5 * rho20 * row.L * (1 / (S * n) + 1 / (out.pe * n)));
      const motor = /-M|FF/.test(row.code) && !/DB/.test(row.code);
      out.im = (row.cb <= 63 && motor ? 20 : 10) * row.cb;
      out.r5 = out.ikMin >= out.im ? 'OK' : 'NG';
    }
    return out;
  }

  // ---------- Tính toàn bộ ----------
  function compute(project) {
    const T = project.tables;
    const P = Object.assign({}, DEFAULT_PARAMS, project.params);
    const tr = transformer(P, T);
    const rows = project.rows.map((r, i) => Object.assign({}, r, { i, kind: isPanelRow(r) ? 'panel' : (r.frm === P.TR_NAME ? 'source' : 'feeder') }));
    const panels = new Map();
    rows.forEach(r => { if (r.kind === 'panel' && !panels.has(r.frm)) panels.set(r.frm, r); });
    const children = name => rows.filter(r => r.frm === name && r.to);

    // 1. Công suất tính toán (cột L), đệ quy từ tủ con lên
    const pttMemo = new Map();
    function panelPtt(name, stack = []) {
      if (pttMemo.has(name)) return pttMemo.get(name);
      if (stack.includes(name)) throw new Error('Vòng lặp tủ: ' + stack.concat(name).join(' → '));
      const pr = panels.get(name);
      const sum = children(name).reduce((a, r) => a + rowPtt(r, stack.concat(name)), 0);
      const v = sum * (pr ? or1(pr.ks) : 1);
      pttMemo.set(name, v);
      return v;
    }
    function rowP(r, stack = []) { return panels.has(r.to) ? panelPtt(r.to, stack) : (num(r.p) || 0); }
    function rowPtt(r, stack = []) { return rowP(r, stack) * or1(r.qty) * or1(r.ks) * or1(r.ku); }

    for (const r of rows) {
      r.U = phasesOf(r.code) === 3 ? P.U_3P : P.U_1P;
      r.cosv = num(r.cos) || P.COS_S;
      if (r.kind === 'panel') { r.pIn = null; r.ptt = panelPtt(r.frm); }
      else { r.pIn = rowP(r); r.pAuto = panels.has(r.to); r.ptt = rowPtt(r); }
      r.ib = r.ptt * 1000 / (r.cosv * r.U * (phasesOf(r.code) === 3 ? SQ3 : 1));
      r.cbAuto = selectCb(T, r.code, r.ib);
      r.cb = num(r.cbMan) ?? r.cbAuto;
      if (r.kind !== 'panel') {
        r.sAuto = selectSize(T, r.code, r.cb);
        r.S = num(r.sMan) ?? r.sAuto;
        r.nAuto = selectN(T, r.cb);
        r.n = num(r.nMan) ?? r.nAuto ?? 1;
        r.cable = cableString(T, r.code, r.S, r.pIn);
        r.cond = r.cond || 'Cu';
      }
    }

    // 2. Tổng trở, Isc và ΔU cộng dồn (cột AD–AJ)
    const feederInto = name => rows.find(r => r.to === name && r.kind !== 'panel');
    const done = new Set();
    function imp(r, stack = []) {
      if (done.has(r)) return;
      if (stack.includes(r)) throw new Error('Vòng lặp tủ tại ' + (r.to || r.frm));
      let pR = tr.R + tr.gR, pX = tr.X + tr.gX, pDu = 0;
      const parent = feederInto(r.frm);
      if (parent && parent !== r) { imp(parent, stack.concat(r)); pR = parent.rt; pX = parent.xt; pDu = parent.duV; }
      const L = num(r.L), has = r.kind !== 'panel' && L != null && r.S && r.n;
      const rho = r.cond === 'Al' ? P.RHO_AL : P.RHO_CU;
      r.rc = has ? rho * L / (r.S * r.n) : 0;
      r.xc = has && L != null ? P.X_CABLE * L / r.n : 0;
      r.rt = r.rc + pR; r.xt = r.xc + pX;
      const z = Math.hypot(r.rt, r.xt);
      r.isc = (phasesOf(r.code) === 3 ? P.C_MAX * P.U_3P / SQ3 : P.C_MAX * P.U_1P / 2) / z;
      const k = has ? duPerAkm(T, r.S, r.cond, r.code) : null;
      r.duOwn = has && k != null ? L * r.ib / (1000 * r.n) * k : 0;
      r.duV = r.duOwn + pDu;
      r.duPct = r.duV * 100 / r.U;
      r.parent = parent || null;
      done.add(r);
    }
    rows.forEach(r => imp(r));

    // 3. Cable Check cho các tuyến có tiết diện
    for (const r of rows) {
      if (r.kind === 'panel' || !r.S) continue;
      const up = feederInto(r.frm);
      r.check = cableCheck(P, T, r, up ? up.isc : tr.isc);
    }

    // 4. Tổng hợp
    const src = rows.find(r => r.kind === 'source');
    const top = src ? src.to : (rows.find(r => r.kind === 'panel') || {}).frm;
    const pTop = top && panels.has(top) ? panelPtt(top) : rows.filter(r => r.kind === 'feeder').reduce((a, r) => a + r.ptt, 0);
    const sCal = pTop / P.COS_S;
    const checked = rows.filter(r => r.check);
    const warnings = [];
    const trLoad = 100 * sCal / P.TR_KVA;
    if (tr.R == null) warnings.push({ lvl: 'err', msg: `Không tra được R của MBA ${P.TR_KVA} kVA (${P.TR_TYPE}): nhập R tay ở Thông số dự án` });
    if (trLoad > 100) warnings.push({ lvl: 'warn', msg: `MBA ${P.TR_KVA} kVA mang tải ${trLoad.toFixed(0)}% (S yêu cầu ${sCal.toFixed(0)} kVA). Người thiết kế xem lại công suất MBA.` });
    for (const r of rows) {
      if (r.kind === 'panel') continue;
      const name = `${r.frm} → ${r.to}`;
      if (r.cb == null) warnings.push({ lvl: 'err', msg: `${name}: dòng ${r.ib.toFixed(0)} A vượt bảng chọn CB` });
      else if (r.S == null) warnings.push({ lvl: 'err', msg: `${name}: CB ${r.cb} A không có trong bảng chọn cáp` });
      if (r.check && !r.check.ok) warnings.push({ lvl: 'warn', msg: `${name}: Cable Check ${r.check.result}` });
      if (num(r.icu) && r.parent && r.parent.isc > r.icu) warnings.push({ lvl: 'warn', msg: `${name}: Icu ${r.icu} kA < Isc tại tủ ${r.frm} ${r.parent.isc.toFixed(1)} kA` });
    }
    for (const r of rows) if (r.kind === 'panel' && num(r.icu) && r.isc > r.icu) warnings.push({ lvl: 'warn', msg: `Tủ ${r.frm}: Icu ${r.icu} kA < Isc thanh cái ${r.isc.toFixed(1)} kA` });
    const tops = [...panels.keys()].filter(n => !feederInto(n));
    if (src && !panels.has(src.to)) warnings.push({ lvl: 'warn', msg: `Tuyến nguồn đi tới "${src.to}" nhưng chưa có dòng tủ cùng tên` });

    return {
      P, T, tr, rows, panels, top, tops, sCal, pTop, trLoad, warnings,
      ng: checked.filter(r => !r.check.ok).length, okCount: checked.filter(r => r.check.ok).length,
      maxDu: Math.max(0, ...rows.filter(r => r.kind !== 'panel').map(r => r.duPct || 0)),
      harmonics: harmonics(P, T, rows, panels, tr, src)
    };
  }

  // ---------- Sóng hài (tham khảo, bổ sung) ----------
  // Phổ dòng điển hình theo nhóm mã tải (% so với dòng cơ bản)
  const HARM = [3, 5, 7, 9, 11, 13];
  const HSPEC = {
    L: { 3: 15, 5: 10, 7: 6, 9: 4, 11: 3, 13: 2 },
    SO: { 3: 70, 5: 45, 7: 25, 9: 12, 11: 8, 13: 5 },
    ML: { 3: 5, 5: 30, 7: 12, 11: 7, 13: 5 },
    FRE: { 5: 35, 7: 12, 11: 8, 13: 6 },
    M: { 5: 3, 7: 2 }
  };
  function harmGroup(code) {
    if (/-L$/.test(code)) return 'L';
    if (/-SO$/.test(code)) return 'SO';
    if (/-ML$/.test(code)) return 'ML';
    if (/FRE/.test(code)) return 'FRE';
    if (/-M|FF/.test(code) && !/DB/.test(code)) return 'M';
    return null;
  }
  function harmonics(P, T, rows, panels, tr, src) {
    if (!src) return null;
    const chainKs = r => { let k = 1, x = r; const seen = new Set(); while (x && !seen.has(x.frm)) { seen.add(x.frm); const p = panels.get(x.frm); if (p) k *= or1(p.ks); x = rows.find(y => y.to === x.frm && y.kind !== 'panel'); } return k; };
    const I1 = src.ib, Ih = {}; HARM.forEach(h => (Ih[h] = 0));
    let IN3 = 0, unknown = 0;
    for (const r of rows) {
      if (r.kind === 'panel' || panels.has(r.to) || r.kind === 'source') continue;
      const g = harmGroup(r.code), I = r.ib * chainKs(r);
      if (!g) { unknown += I * (phasesOf(r.code) === 3 ? 1 : 1 / 3); continue; }
      const share = phasesOf(r.code) === 3 ? 1 : 1 / 3;
      for (const h of HARM) Ih[h] += I * share * (HSPEC[g][h] || 0) / 100;
      if (phasesOf(r.code) === 1) IN3 += I * ((HSPEC[g][3] || 0) + (HSPEC[g][9] || 0)) / 100;
    }
    const X = (tr.X || 0) + tr.gX + (src.xc || 0); // mΩ
    const spectrum = HARM.map(h => ({ h, I: Ih[h], pctI: I1 ? 100 * Ih[h] / I1 : 0, pctU: 100 * Ih[h] * h * X / 1000 / P.U_1P }));
    const thdi = Math.sqrt(spectrum.reduce((a, s) => a + s.pctI ** 2, 0));
    const thdu = Math.sqrt(spectrum.reduce((a, s) => a + s.pctU ** 2, 0));
    const Irms = Math.sqrt(I1 * I1 + spectrum.reduce((a, s) => a + s.I ** 2, 0));
    return { I1, Irms, spectrum, thdi, thdu, IN3, unknownPct: I1 ? 100 * unknown / I1 : 0, X };
  }

  const api = { compute, DEFAULT_PARAMS, selectCb, selectSize, selectN, cableString, duPerAkm, transformer, phasesOf, isPanelRow, HARM };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EDCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
