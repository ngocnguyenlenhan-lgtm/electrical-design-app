/*
 * Đọc file Excel load schedule của công ty vào app, và xuất kết quả ra Excel cùng bố cục cột.
 * Dùng thư viện SheetJS (XLSX) được truyền vào, nên chạy được cả trong trình duyệt và Node.
 */
(function (root) {
  'use strict';
  const SHEET_PARAMS = 'Thông số dự án', SHEET_TRANS = 'Trans - Calculation', SHEET_CC = 'Cable Check';
  const clone = o => JSON.parse(JSON.stringify(o));

  function cell(ws, a) { return ws ? ws[a] : undefined; }
  function val(ws, a) { const c = cell(ws, a); return c ? (c.v === '' ? null : c.v) : null; }
  function isFormula(ws, a) { const c = cell(ws, a); return !!(c && c.f); }
  function numOrNull(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function colName(i) { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function rowVals(ws, r, c0, c1) { const o = []; for (let c = c0; c <= c1; c++) o.push(val(ws, colName(c) + r)); return o; }

  function importWorkbook(XLSX, wb, baseTables) {
    const notes = [];
    const wp = wb.Sheets[SHEET_PARAMS], wt = wb.Sheets[SHEET_TRANS], wc = wb.Sheets[SHEET_CC];
    if (!wt) throw new Error(`Không thấy sheet "${SHEET_TRANS}"`);
    // Thông số dự án: tên ở cột C, giá trị ở cột D
    const params = {};
    if (wp) {
      const rg = XLSX.utils.decode_range(wp['!ref']);
      for (let r = rg.s.r + 1; r <= rg.e.r + 1; r++) {
        const name = val(wp, 'C' + r);
        if (typeof name === 'string' && /^[A-Z][A-Z0-9_]+$/.test(name)) params[name] = val(wp, 'D' + r);
      }
    } else notes.push('Không có sheet Thông số dự án: dùng thông số mặc định');
    // Danh sách tải: từ dòng 6, cột A..V
    const rows = [];
    const rg = XLSX.utils.decode_range(wt['!ref']);
    for (let r = 6; r <= rg.e.r + 1; r++) {
      const frm = val(wt, 'B' + r), to = val(wt, 'C' + r);
      if (frm == null && to == null) continue;
      const eF = cell(wt, 'E' + r);
      const pAuto = eF && eF.f && /^\$?L\$?\d+$/.test(String(eF.f).replace(/^=/, ''));
      const man = a => (!isFormula(wt, a) ? numOrNull(val(wt, a)) : null);
      const row = {
        frm: frm == null ? '' : String(frm), to: to == null ? '' : String(to), desc: val(wt, 'D' + r) ?? '',
        p: pAuto ? null : numOrNull(val(wt, 'E' + r)), code: val(wt, 'F' + r) ?? '3-DB',
        cos: numOrNull(val(wt, 'H' + r)), qty: numOrNull(val(wt, 'I' + r)), ks: numOrNull(val(wt, 'J' + r)), ku: numOrNull(val(wt, 'K' + r)),
        gen: val(wt, 'M' + r), icu: numOrNull(val(wt, 'P' + r)), cond: val(wt, 'U' + r) === 'Al' ? 'Al' : 'Cu', L: numOrNull(val(wt, 'V' + r)),
        cbMan: to != null ? man('O' + r) : null, sMan: to != null ? man('R' + r) : null, nMan: to != null ? man('T' + r) : null
      };
      if (wc) Object.assign(row, { nGrp: numOrNull(val(wc, 'Q' + r)), tClear: numOrNull(val(wc, 'Z' + r)), i2t: numOrNull(val(wc, 'AA' + r)) });
      rows.push(row);
    }
    if (!rows.length) throw new Error('Không đọc được dòng tải nào trong sheet ' + SHEET_TRANS);
    const nMan = rows.filter(r => r.cbMan != null || r.sMan != null || r.nMan != null).length;
    if (nMan) notes.push(`${nMan} dòng có CB / tiết diện / số sợi nhập tay, app giữ nguyên các giá trị này`);
    // Bảng tra (nếu file có), giữ bảng mặc định cho phần không đọc được
    const tables = clone(baseTables);
    const p1 = wb.Sheets['Parameter Table 1'], p2 = wb.Sheets['Parameter Table 2'], p4 = wb.Sheets['Parameter Table 4'];
    try {
      if (p2) {
        tables.cbBranch = [rowVals(p2, 8, 0, 21), rowVals(p2, 9, 0, 21)];
        tables.cbMain = [rowVals(p2, 13, 0, 25), rowVals(p2, 14, 0, 25)];
        tables.cableMain = [rowVals(p2, 17, 0, 25), rowVals(p2, 18, 0, 25), rowVals(p2, 19, 0, 25)];
      }
      if (p1) {
        tables.trKva = rowVals(p1, 3, 3, 16); tables.trOilR = rowVals(p1, 5, 3, 16); tables.trOilX = rowVals(p1, 6, 3, 16);
        tables.trDryR = rowVals(p1, 9, 3, 16); tables.trDryX = rowVals(p1, 10, 3, 16);
        tables.du = []; for (let r = 17; r <= 32; r++) tables.du.push(rowVals(p1, r, 0, 7));
        tables.cableCodes = rowVals(p1, 14, 20, 34);
        tables.cableStr = []; for (let r = 17; r <= 33; r++) tables.cableStr.push(rowVals(p1, r, 19, 34));
      }
      if (p4) {
        tables.ccAmp = []; for (let r = 6; r <= 24; r++) tables.ccAmp.push(rowVals(p4, r, 0, 10));
        tables.ccK1 = []; for (let r = 30; r <= 43; r++) tables.ccK1.push(rowVals(p4, r, 0, 2));
        tables.ccK2 = []; for (let r = 49; r <= 57; r++) tables.ccK2.push(rowVals(p4, r, 0, 2));
        tables.ccK2Hdr = rowVals(p4, 48, 1, 2);
        tables.ccKth = { Cu: rowVals(p4, 62, 1, 2), Al: rowVals(p4, 63, 1, 2) };
      }
      if (wp) {
        const lt = [];
        for (let r = 38; r <= 60; r++) { const c = val(wp, 'B' + r); if (c) lt.push({ code: String(c), phases: val(wp, 'C' + r), kind: val(wp, 'D' + r), desc: val(wp, 'F' + r) }); }
        if (lt.length) tables.loadTypes = lt;
      }
      // kiểm tra nhanh bảng đọc được
      if (!tables.cbBranch[0].some(x => typeof x === 'number') || !tables.cableStr.length) throw new Error('bảng trống');
    } catch (e) {
      notes.push('Không đọc được bảng tra trong file, dùng bảng tra mặc định của app');
      return { params, rows, tables: clone(baseTables), notes };
    }
    notes.push('Đã đọc bảng tra trong file (Parameter Table 1, 2, 4)');
    return { params, rows, tables, notes };
  }

  const r2 = (v, d = 2) => (typeof v === 'number' && isFinite(v) ? Math.round(v * 10 ** d) / 10 ** d : v ?? '');

  /** Xuất kết quả ra workbook: 3 sheet, cùng thứ tự cột như file mẫu (giá trị, không có công thức) */
  function exportWorkbook(XLSX, res) {
    const P = res.P, tr = res.tr, wb = XLSX.utils.book_new();
    const par = [['THÔNG SỐ DỰ ÁN - PROJECT PARAMETERS'], [], ['Thông số', 'Tên (Name)', 'Giá trị']];
    for (const [k, v] of Object.entries(P)) par.push(['', k, v]);
    par.push([], ['Kết quả MBA', 'TR_R', r2(tr.R, 3)], ['', 'TR_X', r2(tr.X, 3)], ['', 'TR_Z', r2(tr.Z, 3)], ['', 'TR_ISC', r2(tr.isc, 2)], ['', 'S yêu cầu (kVA)', r2(res.sCal, 1)]);
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(par), SHEET_PARAMS);

    const head = ['No.', 'From', 'To', 'Name Load', 'P (kW)', 'Type Load', 'U (V)', 'CosØ', 'Quantity', 'Ks', 'Ku', 'Ptt (kW)', 'GEN', 'Ib (A)', 'CB (AT)', 'Icu (kA)', 'Busway', 'Section (mm²)', 'Type Cable', 'No cable/phase', 'Conductor', 'Length (m)',
      'R (mΩ)', 'X (mΩ)', 'RT (mΩ)', 'XT (mΩ)', 'Isc (kA)', 'ΔU (V)', 'ΔU (%)'];
    const tAoa = [[`PROJECT: ${P.PRJ_NAME} (${P.PRJ_CODE}) - ${P.PRJ_SYSTEM} - ${P.PRJ_REV}`], head,
      ['', '', '', `${P.TR_NAME} (${P.TR_KVA} kVA)`, '', '3-DB', P.U_3P, P.COS_S, '', '', '', P.TR_KVA, '', '', '', '', '', '', 'Busbar', '', '', '', r2(tr.R, 3), r2(tr.X, 3), r2(tr.R, 3), r2(tr.X, 3), r2(tr.isc), 0, 0],
      ['', '', '', 'S-cal (kVA)', '', '3-DB', P.U_3P, P.COS_S, '', '', '', r2(res.sCal, 1)]];
    let no = 0;
    for (const r of res.rows) {
      const panel = r.kind === 'panel';
      tAoa.push([panel ? ++no : '', r.frm, r.to, r.desc, panel ? '' : r2(r.pIn, 2), r.code, r.U, r.cosv, r.qty ?? '', r.ks ?? '', r.ku ?? '', r2(r.ptt, 2), r.gen ?? '', r2(r.ib, 1), r.cb ?? '', r.icu ?? '', '',
        panel ? '' : r.S ?? '', panel ? '' : r.cable, panel ? '' : r.n ?? '', panel ? '' : r.cond, r.L ?? '', r2(r.rc, 3), r2(r.xc, 3), r2(r.rt, 3), r2(r.xt, 3), r2(r.isc, 2), r2(r.duV, 2), r2(r.duPct, 2)]);
    }
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(tAoa), SHEET_TRANS);

    const cHead = ['From', 'To', 'Loại tải', 'Ib (A)', 'In CB (A)', 'Loại cáp', 'S (mm²)', 'n', 'Ruột', 'L (m)', 'Kết cấu', 'Cách điện', 'Số ruột mang tải', 'Iz0 (A)', 'k1', 'Số mạch nhóm', 'k2', 'Iz (A)', 'KQ ①', 'S min theo Iz',
      'ΔU (%)', 'ΔU cho phép (%)', 'KQ ②', 'Isc đầu tuyến (kA)', 't cắt (s)', 'I²t CB (kA²s)', 'k', 'S min nhiệt', 'S·n', 'KQ ③', 'PE có', 'PE yêu cầu', 'KQ ④', 'Kết luận', 'Ik min (A) - bổ sung', 'Im CB (A) - bổ sung'];
    const cAoa = [[`KIỂM TRA CÁP - ${P.PRJ_NAME} (${P.PRJ_CODE})`, '', '', `Số tuyến NG: ${res.ng}`, `Số tuyến OK: ${res.okCount}`], cHead];
    for (const r of res.rows) {
      const c = r.check; if (!c) continue;
      cAoa.push([r.frm, r.to, r.code, r2(r.ib, 1), r.cb, r.cable, r.S, r.n, r.cond, r.L ?? '', c.structure, c.ins, c.loaded, c.iz0, c.k1, c.nGrp, c.k2, r2(c.iz, 1), c.r1, c.sMinIz ?? '',
        r2(r.duPct), c.duMax, c.r2, r2(c.iscFrom), r.tClear ?? '', r.i2t ?? '', c.kTh, r2(c.sMinTh, 1), c.sn, c.r3, c.pe ?? '', c.peReq, c.r4, c.result, r2(c.ikMin, 0), c.im ?? '']);
    }
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(cAoa), SHEET_CC);
    return wb;
  }

  const api = { importWorkbook, exportWorkbook };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EDExcel = api;
})(typeof window !== 'undefined' ? window : globalThis);
