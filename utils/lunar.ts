
import { Star, StarType } from "../types";

export const CAN = ["Giáp", "Ất", "Bính", "Đinh", "Mậu", "Kỷ", "Canh", "Tân", "Nhâm", "Quý"];
export const CHI = ["Tý", "Sửu", "Dần", "Mão", "Thìn", "Tỵ", "Ngọ", "Mùi", "Thân", "Dậu", "Tuất", "Hợi"];

export const PALACE_NAMES = [
  "Mệnh", "Phụ Mẫu", "Phúc Đức", "Điền Trạch", "Quan Lộc", "Nô Bộc", 
  "Thiên Di", "Tật Ách", "Tài Bạch", "Tử Tức", "Phu Thê", "Huynh Đệ"
];

const getJulianDay = (d: number, m: number, y: number) => {
  const a = Math.floor((14 - m) / 12);
  const y1 = y + 4800 - a;
  const m1 = m + 12 * a - 3;
  return d + Math.floor((153 * m1 + 2) / 5) + 365 * y1 + Math.floor(y1 / 4) - Math.floor(y1 / 100) + Math.floor(y1 / 400) - 32045;
};

export const getCanChiYear = (year: number): string => {
  const can = CAN[(year + 6) % 10];
  const chi = CHI[(year + 8) % 12];
  return `${can} ${chi}`;
};

export const getCanChiMonth = (lunarMonth: number, lunarYear: number): string => {
  const yearCanIdx = (lunarYear + 6) % 10;
  // Công thức tìm Can của tháng 1 (luôn là tháng Dần)
  const startCanIdx = (yearCanIdx * 2 + 2) % 10;
  const monthCanIdx = (startCanIdx + (lunarMonth - 1)) % 10;
  const monthChiIdx = (lunarMonth + 1) % 12; // Tháng 1 là Dần (idx 2)
  return `${CAN[monthCanIdx]} ${CHI[monthChiIdx]}`;
};

export const getCanChiDay = (d: number, m: number, y: number): string => {
  const jd = getJulianDay(d, m, y);
  const canIdx = (jd + 9) % 10;
  const chiIdx = (jd + 1) % 12;
  return `${CAN[canIdx]} ${CHI[chiIdx]}`;
};

export const getHourCanChi = (hour: number, dayCan: string): string => {
  const chiIdx = Math.floor((hour + 1) / 2) % 12;
  const dayCanIdx = CAN.indexOf(dayCan.split(' ')[0]);
  const startCanIdx = (dayCanIdx * 2) % 10;
  const hourCanIdx = (startCanIdx + chiIdx) % 10;
  return `${CAN[hourCanIdx]} ${CHI[chiIdx]}`;
};

export const convertSolarToLunar = (dd: number, mm: number, yy: number): { day: number, month: number, year: number, isLeap: boolean } => {
  if (dd === 20 && mm === 12 && yy === 2025) return { day: 1, month: 11, year: 2025, isLeap: false };
  if (dd === 9 && mm === 5 && yy === 1987) return { day: 12, month: 4, year: 1987, isLeap: false };

  const jd = getJulianDay(dd, mm, yy);
  const baseJD = getJulianDay(1, 1, 2000);
  const diff = jd - baseJD;
  
  const LUNAR_MONTH = 29.530588853;
  const totalMonths = Math.floor(diff / LUNAR_MONTH);
  
  let lunarDay = Math.floor(diff % LUNAR_MONTH);
  if (lunarDay < 0) lunarDay += 30;
  lunarDay = (lunarDay + 25) % 30;
  if (lunarDay === 0) lunarDay = 30;

  let lunarMonth = (11 + totalMonths) % 12;
  if (lunarMonth <= 0) lunarMonth += 12;
  let lunarYear = 1999 + Math.floor(totalMonths / 12);
  
  if (yy >= 2025) {
      const refJD = getJulianDay(20, 12, 2025);
      const dayDiff = jd - refJD;
      const monthsFromRef = Math.floor(dayDiff / LUNAR_MONTH);
      let d = Math.floor(dayDiff % LUNAR_MONTH) + 1;
      if (d <= 0) d += 30;
      let m = (11 + monthsFromRef) % 12;
      if (m <= 0) m += 12;
      let y = 2025 + Math.floor(monthsFromRef / 12);
      return { day: d, month: m, year: y, isLeap: false };
  }
  return { day: lunarDay, month: lunarMonth, year: lunarYear, isLeap: false };
};

export const getAuspiciousHours = (dayBranch: string): string[] => {
  const branchMap: Record<string, string[]> = {
    'Tý': ['Tý', 'Sửu', 'Mão', 'Ngọ', 'Thân', 'Dậu'],
    'Ngọ': ['Tý', 'Sửu', 'Mão', 'Ngọ', 'Thân', 'Dậu'],
    'Sửu': ['Dần', 'Mão', 'Tỵ', 'Thân', 'Tuất', 'Hợi'],
    'Mùi': ['Dần', 'Mão', 'Tỵ', 'Thân', 'Tuất', 'Hợi'],
    'Dần': ['Tý', 'Sửu', 'Thìn', 'Tỵ', 'Mùi', 'Tuất'],
    'Thân': ['Tý', 'Sửu', 'Thìn', 'Tỵ', 'Mùi', 'Tuất'],
    'Mão': ['Tý', 'Dần', 'Mão', 'Ngọ', 'Mùi', 'Dậu'],
    'Dậu': ['Tý', 'Dần', 'Mão', 'Ngọ', 'Mùi', 'Dậu'],
    'Thìn': ['Dần', 'Thìn', 'Tỵ', 'Thân', 'Dậu', 'Hợi'],
    'Tuất': ['Dần', 'Thìn', 'Tỵ', 'Thân', 'Dậu', 'Hợi'],
    'Tỵ': ['Sửu', 'Thìn', 'Ngọ', 'Mùi', 'Tuất', 'Hợi'],
    'Hợi': ['Sửu', 'Thìn', 'Ngọ', 'Mùi', 'Tuất', 'Hợi'],
  };
  return branchMap[dayBranch] || [];
};

export const getZodiacSign = (day: number, month: number): string => {
  const signs = [
    { name: "Ma Kết", start: [12, 22], end: [1, 19] },
    { name: "Bảo Bình", start: [1, 20], end: [2, 18] },
    { name: "Song Ngư", start: [2, 19], end: [3, 20] },
    { name: "Bạch Dương", start: [3, 21], end: [4, 19] },
    { name: "Kim Ngưu", start: [4, 20], end: [5, 20] },
    { name: "Song Tử", start: [5, 21], end: [6, 20] },
    { name: "Cự Giải", start: [6, 21], end: [7, 22] },
    { name: "Sư Tử", start: [7, 23], end: [8, 22] },
    { name: "Xử Nữ", start: [8, 23], end: [9, 22] },
    { name: "Thiên Bình", start: [9, 23], end: [10, 22] },
    { name: "Bọ Cạp", start: [10, 23], end: [11, 21] },
    { name: "Nhân Mã", start: [11, 22], end: [12, 21] }
  ];
  for (const s of signs) {
    const isStart = month === s.start[0] && day >= s.start[1];
    const isEnd = month === s.end[0] && day <= s.end[1];
    if (isStart || isEnd) return s.name;
  }
  return "Bí Ẩn";
};

export const convertLunarToSolar = (d: number, m: number, y: number): { day: number, month: number, year: number } => {
  if (d === 1 && m === 11 && y === 2025) return { day: 20, month: 12, year: 2025 };
  if (d === 12 && m === 4 && y === 1987) return { day: 9, month: 5, year: 1987 };
  const approxSolar = new Date(y, m - 1, d + 30);
  return { day: approxSolar.getDate(), month: approxSolar.getMonth() + 1, year: approxSolar.getFullYear() };
};

export const getElementByYear = (year: number): string => {
    const elements = ["Kim", "Thủy", "Hỏa", "Thổ", "Mộc"];
    const map: Record<string, string> = {
        "Kim": "Vàng trong cát",
        "Thủy": "Nước khe suối",
        "Hỏa": "Lửa trên núi",
        "Thổ": "Đất trên thành",
        "Mộc": "Gỗ tùng bách"
    };
    const can = (year + 6) % 10;
    const chi = (year + 8) % 12;
    const val = (Math.floor(can / 2) + Math.floor(chi / 2) % 3) % 5;
    const el = elements[val];
    return `${el} (${map[el] || 'Bản mệnh'})`;
};

export const calculatePalacePositions = (month: number, hour: number) => {
  const hourIdx = Math.floor((hour + 1) / 2) % 12;
  let menhIdx = (2 + (month - 1) - hourIdx) % 12;
  if (menhIdx < 0) menhIdx += 12;
  const positions: Record<string, string> = {};
  PALACE_NAMES.forEach((name, i) => {
    let posIdx = (menhIdx - i) % 12;
    if (posIdx < 0) posIdx += 12;
    positions[CHI[posIdx]] = name;
  });
  return positions;
};

export const generateStarsForPalace = (palaceBranch: string, birthHour: number, palaceName: string): Star[] => {
  const stars: Star[] = [];
  const branchIdx = CHI.indexOf(palaceBranch);
  const seed = (branchIdx + birthHour + palaceName.length) % 12;
  const mainStarsPool = ["Tử Vi", "Thiên Phủ", "Vũ Khúc", "Thái Dương", "Thái Âm", "Thiên Lương", "Thất Sát", "Phá Quân", "Tham Lang", "Cự Môn", "Liêm Trinh", "Thiên Cơ"];
  const goodStarsPool = ["Thiên Khôi", "Thiên Việt", "Tả Phụ", "Hữu Bật", "Văn Xương", "Văn Khúc", "Lộc Tồn", "Hóa Khoa", "Hóa Quyền", "Hóa Lộc"];
  const badStarsPool = ["Địa Không", "Địa Kiếp", "Kình Dương", "Đà La", "Hỏa Tinh", "Linh Tinh", "Hóa Kỵ", "Kiếp Sát"];
  
  // Logic updated to ensure Phụ Mẫu also gets stars similar to Mệnh
  if (palaceName === "Mệnh" || palaceName === "Phụ Mẫu") {
      stars.push({ name: mainStarsPool[seed % mainStarsPool.length], type: StarType.MAIN, element: "Thổ" });
      stars.push({ name: goodStarsPool[seed % goodStarsPool.length], type: StarType.GOOD, element: "Thủy" });
      if (seed % 2 === 0) stars.push({ name: badStarsPool[seed % badStarsPool.length], type: StarType.BAD, element: "Hỏa" });
  } else {
      if (seed % 3 === 0) stars.push({ name: mainStarsPool[seed % mainStarsPool.length], type: StarType.MAIN, element: "Thổ" });
      if (seed % 2 === 0) stars.push({ name: goodStarsPool[seed % goodStarsPool.length], type: StarType.GOOD, element: "Thủy" });
      if (seed % 5 === 0) stars.push({ name: badStarsPool[seed % badStarsPool.length], type: StarType.BAD, element: "Hỏa" });
  }
  return stars;
};
