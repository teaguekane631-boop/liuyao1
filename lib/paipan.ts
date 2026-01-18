// src/lib/paipan.ts

// --- 类型定义 ---
export interface LineDetail {
    gan: string;
    zhi: string;
    wuxing: string;
    liuqin: string;
    symbol: string;
    shiying?: string;
  }
  
  export interface LineInfo {
    index: number;
    shen: string;
    code: number;
    is_move: boolean;
    shiying: string;
    ben_text: string;
    ben_is_yang: boolean;
    bian_text: string;
    bian_is_yang: boolean;
    fushen: string;
    ben: LineDetail;
    bian: LineDetail;
  }
  
  export interface PaipanResult {
    date: string;
    xunkong: string; // 新增：空亡
    ben_name: string;
    bian_name: string;
    ben_palace_name: string;
    bian_palace_name: string;
    has_change: boolean;
    is_liuchong: boolean;
    shi_yao_liuqin: string;
    lines: LineInfo[];
  }
  
  interface NaJiaInfo {
    name: string;
    wuxing: string;
    inner: string[];
    outer: string[];
    innerGan: string;
    outerGan: string;
  }
  
  // --- 基础数据表 ---
  const GUA_NAMES: Record<string, string> = {
    "111111": "乾为天", "000000": "坤为地", "100010": "水雷屯", "010001": "山水蒙",
    "111010": "水天需", "010111": "天水讼", "010000": "地水师", "000010": "水地比",
    "111011": "风天小畜", "110111": "天泽履", "111000": "地天泰", "000111": "天地否",
    "101111": "天火同人", "111101": "火天大有", "001000": "地山谦", "000100": "雷地豫",
    "100110": "泽雷随", "011001": "山风蛊", "110000": "地泽临", "000011": "风地观",
    "100101": "火雷噬嗑", "101001": "山火贲", "000001": "山地剥", "100000": "地雷复",
    "100111": "天雷无妄", "111001": "山天大畜", "100001": "山雷颐", "011110": "泽风大过",
    "010010": "坎为水", "101101": "离为火", "001110": "泽山咸", "011100": "雷风恒",
    "001111": "天山遁", "111100": "雷天大壮", "000101": "火地晋", "101000": "地火明夷",
    "101101": "风火家人", "110101": "火泽睽", "001010": "水山蹇", "010100": "雷水解",
    "110001": "山泽损", "100011": "风雷益", "111110": "泽天夬", "011111": "天风姤",
    "000110": "泽地萃", "011000": "地风升", "010110": "泽水困", "011010": "水风井",
    "101110": "泽火革", "011101": "火风鼎", "100100": "震为雷", "001001": "艮为山",
    "001101": "风山渐", "110100": "雷泽归妹", "101100": "雷火丰", "001101": "火山旅",
    "011011": "巽为风", "110110": "兑为泽", "010011": "风水涣", "110010": "水泽节",
    "110011": "风泽中孚", "001100": "雷山小过", "101010": "水火既济", "010101": "火水未济"
  };
  
  const NAJIA: Record<string, NaJiaInfo> = {
    "111": { name: "乾", wuxing: "金", inner: ["子", "寅", "辰"], outer: ["午", "申", "戌"], innerGan: "甲", outerGan: "壬" },
    "110": { name: "兑", wuxing: "金", inner: ["巳", "卯", "丑"], outer: ["亥", "酉", "未"], innerGan: "丁", outerGan: "丁" },
    "101": { name: "离", wuxing: "火", inner: ["卯", "丑", "亥"], outer: ["酉", "未", "巳"], innerGan: "己", outerGan: "己" },
    "100": { name: "震", wuxing: "木", inner: ["子", "寅", "辰"], outer: ["午", "申", "戌"], innerGan: "庚", outerGan: "庚" },
    "011": { name: "巽", wuxing: "木", inner: ["丑", "亥", "酉"], outer: ["未", "巳", "卯"], innerGan: "辛", outerGan: "辛" },
    "010": { name: "坎", wuxing: "水", inner: ["寅", "辰", "午"], outer: ["申", "戌", "子"], innerGan: "戊", outerGan: "戊" },
    "001": { name: "艮", wuxing: "土", inner: ["辰", "午", "申"], outer: ["戌", "子", "寅"], innerGan: "丙", outerGan: "丙" },
    "000": { name: "坤", wuxing: "土", inner: ["未", "巳", "卯"], outer: ["丑", "亥", "酉"], innerGan: "乙", outerGan: "癸" }
  };
  
  const WUXING_MAP: Record<string, string> = { "子": "水", "丑": "土", "寅": "木", "卯": "木", "辰": "土", "巳": "火", "午": "火", "未": "土", "申": "金", "酉": "金", "戌": "土", "亥": "水" };
  const LIUSHEN = ["青龙", "朱雀", "勾陈", "腾蛇", "白虎", "玄武"];
  const GAN = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  const ZHI = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  
  // --- 辅助函数 ---
  
  // 计算空亡
  function calcXunKong(dayGanIdx: number, dayZhiIdx: number) {
    // 旬空口诀：地支数 - 天干数。若<0 加12。
    // 得到的是旬首的偏移。但在程序里，直接推算剩下的两个地支即可。
    // 简单算法：(日支 - 日干 + 12) % 12 -> 旬首地支索引(虽然不完全对应，但用于找空亡足够)
    // 实际上空亡是： (日支索引 - 日干索引) 对应的 下两个地支
    // 比如 甲(0)子(0) -> 0 -> 戌(10)亥(11)空
    let diff = (dayZhiIdx - dayGanIdx + 12) % 12; 
    // diff 对应的是：
    // 0 (甲子旬) -> 戌亥空 (10, 11)
    // 10 (甲戌旬) -> 申酉空 (8, 9)
    // 8 (甲申旬) -> 午未空 (6, 7)
    // 6 (甲午旬) -> 辰巳空 (4, 5)
    // 4 (甲辰旬) -> 寅卯空 (2, 3)
    // 2 (甲寅旬) -> 子丑空 (0, 1)
    
    // 规律：空亡1 = (diff - 2 + 12) % 12, 空亡2 = (diff - 1 + 12) % 12
    const k1 = (diff - 2 + 12) % 12;
    const k2 = (diff - 1 + 12) % 12;
    return ZHI[k1] + ZHI[k2];
  }
  
  function getGanZhiDate() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const day = now.getDate();
  
    const baseDate = new Date(2000, 0, 1);
    const offsetTime = Date.UTC(year, month, day) - Date.UTC(2000, 0, 1);
    const offsetDays = Math.floor(offsetTime / 86400000);
    let dayOffset = (offsetDays + 54) % 60;
    if (dayOffset < 0) dayOffset += 60;
    
    const dayGanIdx = dayOffset % 10;
    const dayZhiIdx = dayOffset % 12;
    const dayGan = GAN[dayGanIdx];
    const dayZhi = ZHI[dayZhiIdx];
  
    // 空亡计算
    const xunkong = calcXunKong(dayGanIdx, dayZhiIdx);
  
    const termDays = [5, 4, 5, 5, 5, 6, 7, 7, 8, 8, 7, 7];
    const currentTermDay = termDays[month]; 
  
    let lunarYear = year;
    if (month < 1 || (month === 1 && day < currentTermDay)) {
      lunarYear = year - 1; 
    }
    let yearOffset = (lunarYear - 1984 + 12000) % 60;
    const yearStr = GAN[yearOffset % 10] + ZHI[yearOffset % 12];
  
    let realZhiIndex = (day >= currentTermDay) ? month + 1 : month;
    realZhiIndex = (realZhiIndex + 12) % 12; 
    const monthZhi = ZHI[realZhiIndex];
  
    let diff = realZhiIndex - 2;
    if (diff < 0) diff += 12;
    let mGanIdx = (((yearOffset % 10) % 5) * 2 + 2 + diff) % 10;
    const monthGan = GAN[mGanIdx];
  
    return {
      fullStr: `${year}年${month+1}月${day}日 ${yearStr}年 ${monthGan}${monthZhi}月 ${dayGan}${dayZhi}日`,
      dayGan: dayGan,
      xunkong: xunkong
    };
  }
  
  function getLiuqin(lineWx: string, gongWx: string): string {
    if (lineWx === gongWx) return "兄弟";
    const s = ["金", "水", "木", "火", "土"];
    let idxLine = s.indexOf(lineWx);
    let idxGong = s.indexOf(gongWx);
    
    if ((idxGong + 1) % 5 === idxLine) return "子孙"; 
    if ((idxLine + 1) % 5 === idxGong) return "父母"; 
    if ((idxGong + 2) % 5 === idxLine) return "妻财"; 
    if ((idxLine + 2) % 5 === idxGong) return "官鬼"; 
    return "兄弟";
  }
  
  function findPalace(hexKey: string) {
    const innerKey = hexKey.substring(0, 3);
    const outerKey = hexKey.substring(3, 6);
  
    if (innerKey === outerKey && NAJIA[innerKey]) {
      return { baseName: NAJIA[innerKey].name, name: NAJIA[innerKey].name + "宫", wuxing: NAJIA[innerKey].wuxing, shiying: 6 };
    }
  
    let currentBits = hexKey.split("").map(Number); 
  
    const check = function(arr: number[]) {
      const k1 = "" + arr[0] + arr[1] + arr[2]; 
      const k2 = "" + arr[3] + arr[4] + arr[5]; 
      return (k1 === k2) ? NAJIA[k1] : null;
    }
  
    for (let i = 0; i < 5; i++) {
      currentBits[i] = 1 - currentBits[i];
      let res = check(currentBits);
      if (res) return { baseName: res.name, name: res.name + "宫", wuxing: res.wuxing, shiying: i + 1 };
    }
  
    currentBits[3] = 1 - currentBits[3];
    let resYou = check(currentBits);
    if (resYou) return { baseName: resYou.name, name: resYou.name + "宫", wuxing: resYou.wuxing, shiying: 4 };
  
    let gRes = NAJIA[innerKey];
    return { baseName: gRes.name, name: gRes.name + "宫", wuxing: gRes.wuxing, shiying: 3 };
  }
  
  function getPureHexagramLines(palaceBaseName: string) {
    let trigramKey = null;
    for (let key in NAJIA) {
      if (NAJIA[key].name === palaceBaseName) {
        trigramKey = key;
        break;
      }
    }
    if (!trigramKey) return [];
  
    let lines = [];
    let gongWx = NAJIA[trigramKey].wuxing; 
  
    for (let i = 0; i < 6; i++) {
      let isInner = i < 3;
      let posKey = isInner ? "inner" : "outer";
      let zhiIdx = i % 3;
      
      let data = NAJIA[trigramKey];
      let zhi = data[posKey][zhiIdx];
      let wx = WUXING_MAP[zhi];
      let lq = getLiuqin(wx, gongWx);
      
      lines.push({
        liuqin: lq,
        zhi: zhi,
        wuxing: wx,
        text: lq + zhi + wx
      });
    }
    return lines;
  }
  
  // --- 主算法入口 ---
  export function paipan(codeList: number[]): PaipanResult {
    const dateInfo = getGanZhiDate();
    
    let benBits: number[] = [];
    let bianBits: number[] = [];
    let hasChange = false;
  
    codeList.forEach(function(code) {
      if (code === 6) { 
        benBits.push(0); bianBits.push(1); hasChange = true; 
      } else if (code === 9) { 
        benBits.push(1); bianBits.push(0); hasChange = true; 
      } else {
        let b = (code === 7) ? 1 : 0;
        benBits.push(b); bianBits.push(b);
      }
    });
  
    const benKey = benBits.join("");
    const bianKey = bianBits.join("");
  
    const benPalaceInfo = findPalace(benKey);
    const bianPalaceInfo = findPalace(bianKey);
  
    const isLiuchong = (benPalaceInfo.shiying === 6) || (benKey === "100111") || (benKey === "111001");
  
    const lsMap: Record<string, number> = { "甲":0, "乙":0, "丙":1, "丁":1, "戊":2, "己":3, "庚":4, "辛":4, "壬":5, "癸":5 };
    const lsStart = lsMap[dateInfo.dayGan];
  
    let lines: LineInfo[] = [];
    let shiYaoInfo = ""; 
    let presentLiuqin: Record<string, boolean> = {}; 
  
    const benInner = benKey.substring(0, 3);
    const benOuter = benKey.substring(3, 6);
    const bianInner = bianKey.substring(0, 3);
    const bianOuter = bianKey.substring(3, 6);
  
    // 第一遍循环
    for (let i = 0; i < 6; i++) {
      let isInner = (i < 3);
      let benK = isInner ? benInner : benOuter;
      let bianK = isInner ? bianInner : bianOuter;
      let posKey = isInner ? "inner" : "outer";
      let ganKey = isInner ? "innerGan" : "outerGan";
      let zhiIdx = i % 3;
  
      // 本卦
      let benData = NAJIA[benK];
      let benZhi = benData[posKey][zhiIdx];
      let benGan = benData[ganKey];
      let benWx = WUXING_MAP[benZhi];
      let benLq = getLiuqin(benWx, benPalaceInfo.wuxing);
      
      presentLiuqin[benLq] = true;
  
      // 变卦
      let bianData = NAJIA[bianK];
      let bianZhi = bianData[posKey][zhiIdx];
      let bianGan = bianData[ganKey];
      let bianWx = WUXING_MAP[bianZhi];
      let bianLq = getLiuqin(bianWx, benPalaceInfo.wuxing); 
  
      let code = codeList[i];
      let isMove = (code === 6 || code === 9);
      let benSym = (code === 7 || code === 9) ? "———" : "- -";
      let bianSym = (bianBits[i] === 1) ? "———" : "- -";
  
      let sy = "";
      if (i === benPalaceInfo.shiying - 1) {
        sy = "世";
        shiYaoInfo = benLq; 
      }
      else if (i === (benPalaceInfo.shiying - 1 + 3) % 6) sy = "应";
  
      lines.push({
        index: i,
        shen: LIUSHEN[(lsStart + i) % 6],
        code: code,
        is_move: isMove,
        shiying: sy,
        ben_text: benLq + benZhi + benWx,
        ben_is_yang: (code === 7 || code === 9),
        bian_text: bianLq + bianZhi + bianWx,
        bian_is_yang: (bianBits[i] === 1),
        fushen: "", 
        
        ben: { gan: benGan, zhi: benZhi, wuxing: benWx, liuqin: benLq, symbol: benSym, shiying: sy },
        bian: { gan: bianGan, zhi: bianZhi, wuxing: bianWx, liuqin: bianLq, symbol: bianSym }
      });
    }
  
    // 第二步：计算伏神
    const pureLines = getPureHexagramLines(benPalaceInfo.baseName);
    pureLines.forEach((pLine, idx) => {
      if (!presentLiuqin[pLine.liuqin]) {
        if (lines[idx]) {
          lines[idx].fushen = pLine.text; 
        }
      }
    });
  
    return {
      date: dateInfo.fullStr,
      xunkong: dateInfo.xunkong, // 导出空亡
      ben_name: GUA_NAMES[benKey] || "未知卦",
      bian_name: GUA_NAMES[bianKey] || "未知卦",
      ben_palace_name: benPalaceInfo.name,
      bian_palace_name: bianPalaceInfo.name,
      has_change: hasChange,
      is_liuchong: isLiuchong,
      shi_yao_liuqin: shiYaoInfo, 
      lines: lines 
    };
  }