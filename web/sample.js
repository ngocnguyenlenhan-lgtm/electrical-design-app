/* Dữ liệu mẫu (giả định). I²t là giá trị minh họa, cần tra catalogue CB: tòa nhà văn phòng, MBA 1000 kVA, 3 cấp tủ */
(function (root) {
  const R = (frm, to, desc, p, code, o = {}) => Object.assign({ frm, to, desc, p, code, cos: 0.85, qty: 1, ks: 1, ku: 1, icu: null, cond: 'Cu', L: null }, o);
  const SAMPLE = {
    params: { PRJ_NAME: 'Công trình mẫu', PRJ_CODE: 'MAU-01', PRJ_SYSTEM: 'ELECTRICAL LOAD LISTS', PRJ_REV: 'Rev.00',
      TR_NAME: 'TR-01', TR_KVA: 1000, TR_TYPE: 'Dầu', TR_UK: 6 },
    rows: [
      R('TR-01', 'MSB', 'Cáp MBA → MSB', null, '3-DB', { L: 12, icu: 50 }),
      R('MSB', '', 'TỦ ĐIỆN TỔNG MSB', null, '3-DB', { ks: 0.8, icu: 50 }),
      R('MSB', 'DB-T1', 'Tủ tầng 1', null, '3-DB', { L: 35, icu: 36, i2t: 0.5 }),
      R('MSB', 'DB-T2', 'Tủ tầng 2', null, '3-DB', { L: 45, icu: 36, i2t: 0.3 }),
      R('MSB', 'MCC-CH', 'Tủ chiller', 260, '3-DB', { L: 60, icu: 36 }),
      R('MSB', 'DB-PCCC', 'Tủ PCCC', null, '3-DB-FF', { L: 40, icu: 36, i2t: 1.5 }),
      R('DB-T1', '', 'TỦ TẦNG 1', null, '3-DB', { ks: 0.7, icu: 25 }),
      R('DB-T1', 'L1-01', 'Chiếu sáng khu A', 2.4, '1-L', { cos: 0.9, L: 30, icu: 6, sMan: 2.5, i2t: 0.03 }),
      R('DB-T1', 'L1-02', 'Chiếu sáng khu B', 2.0, '1-L', { cos: 0.9, L: 45, icu: 6, sMan: 2.5, i2t: 0.03 }),
      R('DB-T1', 'S1-01', 'Ổ cắm khu A', 3.0, '1-SO', { ku: 0.5, L: 35, icu: 6, i2t: 0.03 }),
      R('DB-T1', 'S1-02', 'Ổ cắm khu B', 3.0, '1-SO', { ku: 0.5, L: 40, icu: 6, i2t: 0.03 }),
      R('DB-T1', 'AHU-1', 'AHU tầng 1', 15, '3-ML', { cos: 0.9, ku: 0.8, L: 25, icu: 10, i2t: 0.05 }),
      R('DB-T1', 'P-01', 'Bơm nước sinh hoạt', 5.5, '3-M-FRE', { qty: 2, ku: 0.8, L: 50, icu: 10, i2t: 0.05 }),
      R('DB-T2', '', 'TỦ TẦNG 2', null, '3-DB', { ks: 0.7, icu: 25 }),
      R('DB-T2', 'L2-01', 'Chiếu sáng tầng 2', 2.4, '1-L', { cos: 0.9, L: 30, icu: 6, sMan: 2.5, i2t: 0.03 }),
      R('DB-T2', 'S2-01', 'Ổ cắm tầng 2', 4.0, '1-SO', { ku: 0.5, L: 30, icu: 6, i2t: 0.03 }),
      R('DB-T2', 'FCU-2', 'FCU tầng 2', 6, '3-ML', { cos: 0.9, ku: 0.8, L: 30, icu: 10, i2t: 0.05 }),
      R('DB-T2', 'SO-3P', 'Ổ cắm 3 pha xưởng', 9, '3-SO', { ku: 0.5, L: 35, icu: 10, i2t: 0.05 }),
      R('DB-PCCC', '', 'TỦ PCCC', null, '3-DB-FF', { ks: 1, icu: 25 }),
      R('DB-PCCC', 'FP-01', 'Bơm chữa cháy', 45, '3-FF', { L: 30, icu: 25 }),
      R('DB-PCCC', 'SPF-01', 'Quạt tăng áp cầu thang', 11, '3-FF', { L: 55, icu: 25, i2t: 0.2 }),
      R('DB-PCCC', 'EX-01', 'Đèn exit, sự cố', 0.6, '1-FF', { cos: 0.9, L: 60, icu: 10, i2t: 0.03 })
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SAMPLE; else root.EDSample = SAMPLE;
})(typeof window !== 'undefined' ? window : globalThis);
