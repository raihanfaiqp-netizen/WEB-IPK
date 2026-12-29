import ExcelJS from 'exceljs';
import { calculateAcademicSummary, calculateCoursePoints } from '../core/calculator';
import { GRADE_SCALE_TABLE, getGradeWeight } from '../core/gradeScale';
import type { CalculationOptions, Course, Profile } from '../types/academic';

const MAX_DATA_ROW = 200;

const NAVY_HEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FF1E3A8A' },
};

const SUBHEADER_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFDBEAFE' },
};

const PROSES_HIGHLIGHT_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFFEF9C3' },
};

const ZEBRA_FILL: ExcelJS.Fill = {
  type: 'pattern',
  pattern: 'solid',
  fgColor: { argb: 'FFF8FAFC' },
};

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
};

/**
 * Menghasilkan file Excel (.xlsx) dengan 2 sheet berformula aktif:
 * - Sheet 1: "Dashboard & Grafik IPK" (Profil, KPI dinamis, Skala Nilai, Distribusi COUNTIF, Rekap Sem 1-8 SUMIFS)
 * - Sheet 2: "Input Nilai Matkul" (Data matkul dengan VLOOKUP bobot, SKS x Bobot, sorotan kuning untuk Proses)
 */
export async function exportAcademicWorkbook(
  courses: Course[],
  profile: Profile | null,
  options: CalculationOptions
): Promise<void> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Tracker & Simulator IPK — SIAP UNDIP';
  workbook.created = new Date();

  const summary = calculateAcademicSummary(
    courses,
    profile?.target_ipk ?? 3.51,
    { siapUndipMode: true, onlyFinal: false }
  );

  // =========================================================================
  // SHEET 1: Dashboard & Grafik IPK
  // =========================================================================
  const dashSheet = workbook.addWorksheet('Dashboard & Grafik IPK', {
    views: [{ showGridLines: true }],
  });

  dashSheet.columns = [
    { width: 22 }, // A
    { width: 16 }, // B
    { width: 16 }, // C
    { width: 16 }, // D
    { width: 14 }, // E
    { width: 16 }, // F
    { width: 16 }, // G
    { width: 16 }, // H
    { width: 4 },  // I (spacer)
    { width: 14 }, // J (Skala / Distribusi label)
    { width: 10 }, // K (Bobot)
    { width: 14 }, // L (Jumlah Matkul)
    { width: 12 }, // M (Total SKS)
  ];

  // Title Banner
  dashSheet.mergeCells('A1:H2');
  const titleCell = dashSheet.getCell('A1');
  titleCell.value = 'TRACKER & SIMULATOR IPK — SIAP UNDIP';
  titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = NAVY_HEADER_FILL;
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };

  dashSheet.mergeCells('J1:M2');
  const subtitleCell = dashSheet.getCell('J1');
  subtitleCell.value = `Diekspor: ${new Date().toLocaleDateString('id-ID')}`;
  subtitleCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FFFFFFFF' } };
  subtitleCell.fill = NAVY_HEADER_FILL;
  subtitleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  // Section: Profil Mahasiswa (A4:D9)
  dashSheet.mergeCells('A4:D4');
  const profHeader = dashSheet.getCell('A4');
  profHeader.value = 'PROFIL MAHASISWA';
  profHeader.font = { bold: true, color: { argb: 'FF1E3A8A' } };
  profHeader.fill = SUBHEADER_FILL;
  profHeader.border = THIN_BORDER;

  const profileRows: Array<[string, string | number, string?]> = [
    ['Nama Mahasiswa', profile?.nama || '-'],
    ['NIM', profile?.nim || '-'],
    ['Program Studi', profile?.prodi || '-'],
    ['Universitas', profile?.universitas || 'Universitas Diponegoro'],
    ['Target IPK', profile?.target_ipk ?? 3.51, '0.00'],
  ];

  profileRows.forEach(([label, val, numFmt], idx) => {
    const r = 5 + idx;
    dashSheet.mergeCells(`B${r}:D${r}`);
    const labelCell = dashSheet.getCell(`A${r}`);
    labelCell.value = label;
    labelCell.font = { bold: true, size: 10 };
    labelCell.border = THIN_BORDER;

    const valCell = dashSheet.getCell(`B${r}`);
    valCell.value = val;
    if (numFmt) valCell.numFmt = numFmt;
    valCell.border = THIN_BORDER;
    dashSheet.getCell(`C${r}`).border = THIN_BORDER;
    dashSheet.getCell(`D${r}`).border = THIN_BORDER;
  });

  // Section: KPI Ringkas (F4:H9) — Formula Dinamis
  dashSheet.mergeCells('F4:H4');
  const kpiHeader = dashSheet.getCell('F4');
  kpiHeader.value = 'RINGKASAN KPI (OTOMATIS)';
  kpiHeader.font = { bold: true, color: { argb: 'FF1E3A8A' } };
  kpiHeader.fill = SUBHEADER_FILL;
  kpiHeader.border = THIN_BORDER;

  const kpiDefinitions: Array<{
    row: number;
    label: string;
    formula: string;
    result: number;
    numFmt: string;
  }> = [
    {
      row: 5,
      label: 'IPK Kumulatif',
      formula: 'IF(SUM(C14:C21)>0,SUM(D14:D21)/SUM(C14:C21),0)',
      result: Number(summary.ipkKumulatif.toFixed(4)),
      numFmt: '0.00',
    },
    {
      row: 6,
      label: 'SKS Masuk IPK',
      formula: 'SUM(C14:C21)',
      result: summary.totalSksMasukIpk,
      numFmt: '0',
    },
    {
      row: 7,
      label: 'Total SKS Diambil',
      formula: 'SUM(B14:B21)',
      result: summary.totalSksDiambil,
      numFmt: '0',
    },
    {
      row: 8,
      label: 'IPS Tertinggi',
      formula: 'IFERROR(MAX(E14:E21),0)',
      result: summary.ipsTertinggi ? Number(summary.ipsTertinggi.toFixed(4)) : 0,
      numFmt: '0.00',
    },
    {
      row: 9,
      label: 'Selisih Target IPK',
      formula: 'H5-B9',
      result: Number(summary.selisihTarget.toFixed(4)),
      numFmt: '+0.00;-0.00;0.00',
    },
  ];

  kpiDefinitions.forEach((kpi) => {
    dashSheet.mergeCells(`F${kpi.row}:G${kpi.row}`);
    const lbl = dashSheet.getCell(`F${kpi.row}`);
    lbl.value = kpi.label;
    lbl.font = { bold: true, size: 10 };
    lbl.border = THIN_BORDER;
    dashSheet.getCell(`G${kpi.row}`).border = THIN_BORDER;

    const val = dashSheet.getCell(`H${kpi.row}`);
    val.value = { formula: kpi.formula, result: kpi.result };
    val.numFmt = kpi.numFmt;
    val.font = { bold: true, size: 11, color: { argb: 'FF1E3A8A' } };
    val.alignment = { horizontal: 'right' };
    val.border = THIN_BORDER;
  });

  // Section: Tabel Skala Nilai & Distribusi (J4:M11) — COUNTIF & SUMIFS
  const distHeaders = ['Nilai Huruf', 'Bobot', 'Jumlah MK', 'Total SKS'];
  distHeaders.forEach((text, i) => {
    const colLetter = String.fromCharCode(74 + i); // J, K, L, M
    const cell = dashSheet.getCell(`${colLetter}4`);
    cell.value = text;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = NAVY_HEADER_FILL;
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = THIN_BORDER;
  });

  GRADE_SCALE_TABLE.forEach((item, idx) => {
    const r = 5 + idx; // J5:M11
    const distItem = summary.gradeDistribution.find((d) => d.grade === item.grade);

    const cGrade = dashSheet.getCell(`J${r}`);
    cGrade.value = item.grade;
    cGrade.alignment = { horizontal: 'center' };
    cGrade.font = { bold: true };
    cGrade.border = THIN_BORDER;

    const cBobot = dashSheet.getCell(`K${r}`);
    cBobot.value = item.bobot;
    cBobot.numFmt = '0.0';
    cBobot.alignment = { horizontal: 'right' };
    cBobot.border = THIN_BORDER;

    const cCount = dashSheet.getCell(`L${r}`);
    cCount.value = {
      formula: `COUNTIF('Input Nilai Matkul'!$E$2:$E$${MAX_DATA_ROW},J${r})`,
      result: distItem?.count ?? 0,
    };
    cCount.numFmt = '0';
    cCount.alignment = { horizontal: 'right' };
    cCount.border = THIN_BORDER;

    const cSks = dashSheet.getCell(`M${r}`);
    cSks.value = {
      formula: `SUMIFS('Input Nilai Matkul'!$D$2:$D$${MAX_DATA_ROW},'Input Nilai Matkul'!$E$2:$E$${MAX_DATA_ROW},J${r})`,
      result: distItem?.sks ?? 0,
    };
    cSks.numFmt = '0';
    cSks.alignment = { horizontal: 'right' };
    cSks.border = THIN_BORDER;
  });

  // Section: Tabel Rekap Semester 1–8 (A12:H22)
  dashSheet.mergeCells('A12:H12');
  const recapTitle = dashSheet.getCell('A12');
  recapTitle.value = `REKAP PERFORMA SEMESTER 1–8 (${
    options.siapUndipMode ? 'Mode SIAP UNDIP: Nilai E & Kosong Tidak Masuk Pembagi IPK' : 'Mode Standar'
  })`;
  recapTitle.font = { bold: true, color: { argb: 'FF1E3A8A' }, size: 11 };
  recapTitle.fill = SUBHEADER_FILL;
  recapTitle.border = THIN_BORDER;

  const recapHeaders = [
    'Semester',
    'SKS Diambil',
    'SKS Masuk IPK',
    'Poin Semester',
    'IPS',
    'SKS Kumulatif',
    'Poin Kumulatif',
    'IPK Kumulatif',
  ];

  recapHeaders.forEach((h, i) => {
    const col = String.fromCharCode(65 + i); // A..H
    const cell = dashSheet.getCell(`${col}13`);
    cell.value = h;
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = NAVY_HEADER_FILL;
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = THIN_BORDER;
  });
  dashSheet.getRow(13).height = 26;

  summary.semesters.forEach((sem, idx) => {
    const r = 14 + idx; // rows 14..21
    const isEven = idx % 2 === 1;

    const cSem = dashSheet.getCell(`A${r}`);
    cSem.value = sem.semester;
    cSem.alignment = { horizontal: 'center' };
    cSem.font = { bold: true };

    const cSksDiambil = dashSheet.getCell(`B${r}`);
    cSksDiambil.value = {
      formula: `SUMIFS('Input Nilai Matkul'!$D$2:$D$${MAX_DATA_ROW},'Input Nilai Matkul'!$A$2:$A$${MAX_DATA_ROW},A${r})`,
      result: sem.sksDiambil,
    };
    cSksDiambil.numFmt = '0';

    const cSksMasuk = dashSheet.getCell(`C${r}`);
    cSksMasuk.value = {
      formula: `SUMIFS('Input Nilai Matkul'!$D$2:$D$${MAX_DATA_ROW},'Input Nilai Matkul'!$A$2:$A$${MAX_DATA_ROW},A${r},'Input Nilai Matkul'!$E$2:$E$${MAX_DATA_ROW},"<>",'Input Nilai Matkul'!$E$2:$E$${MAX_DATA_ROW},"<>E")`,
      result: sem.sksMasukIpk,
    };
    cSksMasuk.numFmt = '0';

    const cPoinSem = dashSheet.getCell(`D${r}`);
    cPoinSem.value = {
      formula: `SUMIFS('Input Nilai Matkul'!$G$2:$G$${MAX_DATA_ROW},'Input Nilai Matkul'!$A$2:$A$${MAX_DATA_ROW},A${r})`,
      result: Number(sem.poinSemester.toFixed(2)),
    };
    cPoinSem.numFmt = '0.00';

    const cIps = dashSheet.getCell(`E${r}`);
    cIps.value = {
      formula: `IF(B${r}>0,D${r}/B${r},0)`,
      result: sem.ips !== null ? Number(sem.ips.toFixed(4)) : 0,
    };
    cIps.numFmt = '0.00';
    cIps.font = { bold: true };

    const cSksKum = dashSheet.getCell(`F${r}`);
    cSksKum.value = {
      formula: `SUM($C$14:C${r})`,
      result: sem.sksKumulatif,
    };
    cSksKum.numFmt = '0';

    const cPoinKum = dashSheet.getCell(`G${r}`);
    cPoinKum.value = {
      formula: `SUM($D$14:D${r})`,
      result: Number(sem.poinKumulatif.toFixed(2)),
    };
    cPoinKum.numFmt = '0.00';

    const cIpkKum = dashSheet.getCell(`H${r}`);
    cIpkKum.value = {
      formula: `IF(F${r}>0,G${r}/F${r},0)`,
      result: sem.ipkKumulatif !== null ? Number(sem.ipkKumulatif.toFixed(4)) : 0,
    };
    cIpkKum.numFmt = '0.00';
    cIpkKum.font = { bold: true, color: { argb: 'FF1E3A8A' } };

    for (let colIdx = 0; colIdx < 8; colIdx++) {
      const col = String.fromCharCode(65 + colIdx);
      const cell = dashSheet.getCell(`${col}${r}`);
      cell.border = THIN_BORDER;
      if (isEven) cell.fill = ZEBRA_FILL;
      if (colIdx > 0) cell.alignment = { horizontal: 'right' };
    }
  });

  // Total Row (Row 22)
  dashSheet.getCell('A22').value = 'TOTAL / AKHIR';
  dashSheet.getCell('A22').alignment = { horizontal: 'center' };
  dashSheet.getCell('B22').value = { formula: 'SUM(B14:B21)', result: summary.totalSksDiambil };
  dashSheet.getCell('C22').value = { formula: 'SUM(C14:C21)', result: summary.totalSksMasukIpk };
  dashSheet.getCell('D22').value = {
    formula: 'SUM(D14:D21)',
    result: Number(summary.totalPoinKumulatif.toFixed(2)),
  };
  dashSheet.getCell('E22').value = {
    formula: 'IF(B22>0,D22/B22,0)',
    result:
      summary.totalSksDiambil > 0
        ? Number((summary.totalPoinKumulatif / summary.totalSksDiambil).toFixed(4))
        : 0,
  };
  dashSheet.getCell('F22').value = { formula: 'F21', result: summary.totalSksMasukIpk };
  dashSheet.getCell('G22').value = {
    formula: 'G21',
    result: Number(summary.totalPoinKumulatif.toFixed(2)),
  };
  dashSheet.getCell('H22').value = {
    formula: 'IF(F22>0,G22/F22,0)',
    result: Number(summary.ipkKumulatif.toFixed(4)),
  };

  ['B22', 'C22', 'F22'].forEach((ref) => (dashSheet.getCell(ref).numFmt = '0'));
  ['D22', 'E22', 'G22', 'H22'].forEach((ref) => (dashSheet.getCell(ref).numFmt = '0.00'));
  for (let colIdx = 0; colIdx < 8; colIdx++) {
    const col = String.fromCharCode(65 + colIdx);
    const cell = dashSheet.getCell(`${col}22`);
    cell.font = { bold: true, color: { argb: 'FF1E3A8A' } };
    cell.fill = SUBHEADER_FILL;
    cell.border = THIN_BORDER;
    if (colIdx > 0) cell.alignment = { horizontal: 'right' };
  }

  // =========================================================================
  // SHEET 2: Input Nilai Matkul
  // =========================================================================
  const inputSheet = workbook.addWorksheet('Input Nilai Matkul', {
    views: [{ state: 'frozen', ySplit: 1 }],
  });

  inputSheet.columns = [
    { header: 'Semester', key: 'semester', width: 12 },
    { header: 'Kode', key: 'kode', width: 16 },
    { header: 'Mata Kuliah', key: 'mata_kuliah', width: 38 },
    { header: 'SKS', key: 'sks', width: 10 },
    { header: 'Nilai Huruf', key: 'nilai_huruf', width: 14 },
    { header: 'Bobot', key: 'bobot', width: 12 },
    { header: 'SKS x Bobot', key: 'poin', width: 14 },
    { header: 'Status', key: 'status', width: 14 },
  ];

  // Style header row
  const headerRow = inputSheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 };
    cell.fill = NAVY_HEADER_FILL;
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = THIN_BORDER;
  });

  const sortedCourses = [...courses].sort((a, b) => a.semester - b.semester);

  sortedCourses.forEach((course, idx) => {
    const r = 2 + idx;
    const bobot = getGradeWeight(course.nilai_huruf);
    const poin = calculateCoursePoints(course);

    const row = inputSheet.getRow(r);
    row.getCell(1).value = course.semester;
    row.getCell(2).value = course.kode;
    row.getCell(3).value = course.mata_kuliah;
    row.getCell(4).value = course.sks;
    row.getCell(5).value = course.nilai_huruf ?? '';
    row.getCell(6).value = {
      formula: `IF(E${r}="",0,IFERROR(VLOOKUP(E${r},'Dashboard & Grafik IPK'!$J$5:$K$11,2,FALSE),0))`,
      result: bobot,
    };
    row.getCell(7).value = {
      formula: `IF(OR(D${r}="",E${r}=""),0,D${r}*F${r})`,
      result: Number(poin.toFixed(2)),
    };
    row.getCell(8).value = course.status;

    row.getCell(1).alignment = { horizontal: 'center' };
    row.getCell(2).alignment = { horizontal: 'center' };
    row.getCell(4).alignment = { horizontal: 'center' };
    row.getCell(5).alignment = { horizontal: 'center' };
    row.getCell(6).numFmt = '0.0';
    row.getCell(6).alignment = { horizontal: 'right' };
    row.getCell(7).numFmt = '0.00';
    row.getCell(7).alignment = { horizontal: 'right' };
    row.getCell(8).alignment = { horizontal: 'center' };

    const isProses = course.status === 'Proses';
    for (let c = 1; c <= 8; c++) {
      const cell = row.getCell(c);
      cell.border = THIN_BORDER;
      if (isProses) {
        cell.fill = PROSES_HIGHLIGHT_FILL;
      }
    }
  });

  // Pre-fill formula template rows up to MAX_DATA_ROW so adding rows in Excel works automatically
  const startEmptyRow = sortedCourses.length + 2;
  for (let r = startEmptyRow; r <= MAX_DATA_ROW; r++) {
    const row = inputSheet.getRow(r);
    row.getCell(6).value = {
      formula: `IF(E${r}="",0,IFERROR(VLOOKUP(E${r},'Dashboard & Grafik IPK'!$J$5:$K$11,2,FALSE),0))`,
      result: 0,
    };
    row.getCell(7).value = {
      formula: `IF(OR(D${r}="",E${r}=""),0,D${r}*F${r})`,
      result: 0,
    };
    row.getCell(6).numFmt = '0.0';
    row.getCell(7).numFmt = '0.00';
  }

  // Trigger browser download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const dateTag = new Date().toISOString().slice(0, 10);
  const safeNim = profile?.nim ? `_${profile.nim.replace(/[^a-zA-Z0-9_-]/g, '')}` : '';
  const filename = `Tracker_IPK_SIAP_UNDIP${safeNim}_${dateTag}.xlsx`;

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
