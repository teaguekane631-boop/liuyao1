// src/lib/hexagrams.ts

// 基础八卦对应表 (Key = 上爻到下爻的二进制, 1=阳, 0=阴)
const TRIGRAMS: Record<string, { name: string; nature: string }> = {
    "111": { name: "乾", nature: "天" },
    "000": { name: "坤", nature: "地" },
    "001": { name: "震", nature: "雷" },
    "110": { name: "巽", nature: "风" },
    "010": { name: "坎", nature: "水" },
    "101": { name: "离", nature: "火" },
    "100": { name: "艮", nature: "山" },
    "011": { name: "兑", nature: "泽" },
  };
  
  // 64卦名速查 (上卦+下卦)
  const HEXAGRAM_NAMES: Record<string, string> = {
    "乾乾": "乾为天", "坤坤": "坤为地", "水雷": "水雷屯", "山水": "山水蒙",
    "水天": "水天需", "天水": "天水讼", "地水": "地水师", "水地": "水地比",
    "风天": "风天小畜", "天泽": "天泽履", "地天": "地天泰", "天地": "天地否",
    "天火": "天火同人", "火天": "火天大有", "地山": "地山谦", "雷地": "雷地豫",
    "泽雷": "泽雷随", "山风": "山风蛊", "地泽": "地泽临", "风地": "风地观",
    "火雷": "火雷噬嗑", "山火": "山火贲", "山地": "山地剥", "地雷": "地雷复",
    "天雷": "天雷无妄", "山天": "山天大畜", "山雷": "山雷颐", "泽风": "泽风大过",
    "坎坎": "坎为水", "离离": "离为火", "泽山": "泽山咸", "雷风": "雷风恒",
    "天山": "天山遁", "雷天": "雷天大壮", "火地": "火地晋", "地火": "地火明夷",
    "风火": "风火家人", "火泽": "火泽睽", "水山": "水山蹇", "雷水": "雷水解",
    "山泽": "山泽损", "风雷": "风雷益", "泽天": "泽天夬", "天风": "天风姤",
    "泽地": "泽地萃", "地风": "地风升", "泽水": "泽水困", "水风": "水风井",
    "泽火": "泽火革", "火风": "火风鼎", "震震": "震为雷", "艮艮": "艮为山",
    "风山": "风山渐", "雷泽": "雷泽归妹", "雷火": "雷火丰", "火山": "火山旅",
    "巽巽": "巽为风", "兑兑": "兑为泽", "风水": "风水涣", "水泽": "水泽节",
    "风泽": "风泽中孚", "雷山": "雷山小过", "水火": "水火既济", "火水": "火水未济"
  };
  
  export interface HexagramResult {
    name: string;
    upper: string;
    lower: string;
    originalCode: number[]; // 原始爻数值
  }
  
  // 核心算法：将 6/7/8/9 数组转换为卦名
  export function calculateHexagram(yaos: number[]): HexagramResult {
    // 1. 拆分上卦 (4,5,6爻) 和 下卦 (1,2,3爻)
    // 注意：数组索引 0 是初爻，索引 5 是上爻
    const lowerCode = yaos.slice(0, 3).map(y => (y % 2 !== 0 ? "1" : "0")).reverse().join(""); // 既然是从下往上排，UI也是倒序，这里二进制要是 上->下 顺序，需要翻转一下逻辑
    // 修正：八卦二进制通常是 初->三。但查表方便，我们统一用 "上-中-初" 的字符串 Key
    // 我们的 yaos[0] 是初爻。
    
    // 辅助函数：将三个爻值转为 Key (例如 [初,二,三] -> "111")
    // 约定：Key 的顺序是 "三爻-二爻-初爻" (符合二进制高位在上的习惯)
    const getTrigramKey = (threeYaos: number[]) => {
      return threeYaos.map(y => (y % 2 !== 0 ? "1" : "0")).reverse().join("");
    };
  
    const lowerKey = getTrigramKey(yaos.slice(0, 3));
    const upperKey = getTrigramKey(yaos.slice(3, 6));
  
    const lower = TRIGRAMS[lowerKey];
    const upper = TRIGRAMS[upperKey];
  
    const fullName = HEXAGRAM_NAMES[upper.nature + lower.nature] || "未知卦";
  
    return {
      name: fullName,
      upper: upper.nature,
      lower: lower.nature,
      originalCode: yaos
    };
  }