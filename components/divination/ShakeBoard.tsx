"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { paipan, PaipanResult } from "@/lib/paipan";
import { Copy, Check, RefreshCw, Cpu, Share2 } from "lucide-react"; 

// --- 简单图标 ---
const LoadingIcon = () => (
  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
  </svg>
);

// --- 类型定义 ---
type CoinSide = 2 | 3; 
type YaoValue = 6 | 7 | 8 | 9; 
interface YaoResult { index: number; value: YaoValue; coins: [CoinSide, CoinSide, CoinSide]; }

const Coin = ({ side, isShaking }: { side: CoinSide; isShaking: boolean }) => {
  return (
    <motion.div
      className={`w-20 h-20 rounded-full border-4 flex items-center justify-center shadow-lg relative
        ${side === 3 ? "bg-amber-100 border-amber-600" : "bg-slate-800 border-slate-600"}`}
      animate={isShaking ? { rotateY: [0, 360, 1080], rotateX: [0, 180, 360], y: [0, -50, 0], scale: [1, 1.1, 1] } 
                        : { rotateY: 0, rotateX: 0, y: 0, scale: 1 }}
      transition={isShaking ? { duration: 0.8, repeat: Infinity } : { duration: 0.3 }}
    >
      <div className={`w-6 h-6 border-2 ${side === 3 ? "border-amber-700 bg-transparent" : "border-slate-400 bg-slate-700"} rotate-45`} />
      <span className={`absolute text-xl font-bold font-serif ${side === 3 ? "text-amber-800" : "text-slate-200"}`}>{side === 3 ? "乾隆" : ""}</span>
    </motion.div>
  );
};

export default function ShakeBoard() {
  // --- 状态管理 ---
  const [step, setStep] = useState<0 | 1 | 2>(0); // 0:输入, 1:摇卦, 2:结果
  const [question, setQuestion] = useState("");
  const [gender, setGender] = useState<"男" | "女">("男");

  const [yaoStack, setYaoStack] = useState<YaoResult[]>([]);
  const [isShaking, setIsShaking] = useState(false);
  const [currentCoins, setCurrentCoins] = useState<[CoinSide, CoinSide, CoinSide]>([3, 3, 3]);
  
  const [result, setResult] = useState<PaipanResult | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string>("");
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  // --- 操作逻辑 ---
  
  // 阶段 0: 开始
  const handleStart = () => {
    if (!question.trim()) {
        alert("请先输入心中所求之事");
        return;
    }
    setStep(1);
  };

  // 阶段 1: 摇卦
  const handleShake = () => {
    if (yaoStack.length >= 6 || isShaking) return;
    setIsShaking(true);
    setTimeout(() => {
      const newCoins = [Math.random() > 0.5 ? 3 : 2, Math.random() > 0.5 ? 3 : 2, Math.random() > 0.5 ? 3 : 2] as [CoinSide, CoinSide, CoinSide];
      const sum = newCoins.reduce((a, b) => a + b, 0) as YaoValue;
      setCurrentCoins(newCoins);
      setYaoStack((prev) => [...prev, { index: prev.length + 1, value: sum, coins: newCoins }]);
      setIsShaking(false);
    }, 800);
  };

  const handleAnalyze = () => {
    const values = yaoStack.map(y => y.value);
    const res = paipan(values); 
    setResult(res);
    setStep(2);
  };

  const handleReset = () => {
    setStep(0);
    setQuestion("");
    setYaoStack([]);
    setResult(null);
    setAiAnalysis("");
    setCurrentCoins([3, 3, 3]);
    setIsCopied(false);
  };

  // 阶段 2: 复制与AI
  const handleCopy = async () => {
    if (!result) return;
    const d = result;

    let text = `📅 日期：${d.date} (空亡：${d.xunkong})\n`;
    text += `📝 占事：${question} (${gender})\n`;
    text += `------------------------------------------\n`;
    
    // 卦名行
    let benTitle = `${d.ben_name}(${d.ben_palace_name})`;
    if (d.is_liuchong) benTitle += " [六冲]";
    let bianTitle = d.has_change ? `之  ${d.bian_name}(${d.bian_palace_name})` : "";
    text += `卦象：${benTitle} ${bianTitle}\n`;
    text += `------------------------------------------\n`;

    // 复制逻辑保持之前的文本格式...
    text += `六神　 伏　神　　【本　卦】　　　　　　【变　卦】\n`;
    const pad = (str: string, len: number) => {
      let l = 0;
      for (let i = 0; i < str.length; i++) l += (str.charCodeAt(i) > 255 ? 2 : 1);
      if (l >= len) return str;
      return str + ' '.repeat(len - l);
    };
    const yangSym = "▅▅▅▅▅";
    const yinSym  = "▅▅　▅▅";

    for(let i = 5; i >= 0; i--) {
      let line = d.lines[i];
      let colShen = line.shen + "　"; 
      let colFu = line.fushen ? pad(line.fushen, 10) : "　　　　  "; 
      let benSym = line.ben_is_yang ? yangSym : yinSym;
      let benTxt = line.ben_text;
      let shiying = line.shiying ? `(${line.shiying})` : "   ";
      let colBen = `${benSym} ${pad(benTxt, 8)} ${shiying}`;
      let move = line.is_move ? (line.code === 9 ? " O-> " : " X-> ") : "      ";
      let colBian = "";
      if (d.has_change) {
          if (line.is_move) {
             let bianSym = line.bian_is_yang ? yangSym : yinSym;
             colBian = `${bianSym} ${line.bian_text}`;
          } else {
             colBian = ""; 
          }
      }
      text += `${colShen}${colFu}${colBen}${move}${colBian}\n`;
    }
    
    text += `------------------------------------------\n`;
    text += `世爻：${d.shi_yao_liuqin} 持世`;
    
    if (aiAnalysis) text += `\n\n🤖 AI 分析建议：\n${aiAnalysis}`;

    try {
        await navigator.clipboard.writeText(text);
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    } catch (err) {
        alert("复制失败");
    }
  };

  const handleAskAI = async () => {
    if (!result) return;
    setIsLoadingAI(true);
    try {
      // 把问事和性别也传给 AI
      const payload = { ...result, question, gender };
      const res = await fetch('/api/chat', { method: 'POST', body: JSON.stringify(payload) });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setAiAnalysis(data.result);
    } catch (e) {
      alert("AI 连接失败");
    } finally {
      setIsLoadingAI(false);
    }
  };

  // --- 界面渲染 ---
  return (
    <div className="flex flex-col items-center w-full max-w-lg p-6 bg-stone-50 rounded-xl shadow-2xl border border-stone-200 min-h-[600px] transition-all">
      
      {/* 阶段 0: 输入信息 */}
      {step === 0 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="w-full space-y-8 pt-10">
           <div className="text-center">
             <h2 className="text-2xl font-serif font-bold text-stone-900 mb-2">诚心求测</h2>
             <p className="text-stone-500 text-sm">无事不占，不动不占</p>
           </div>
           
           <div className="space-y-4">
             <div>
               <label className="block text-sm font-bold text-stone-700 mb-2">所测何事？</label>
               <textarea 
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="例如：这份工作前景如何？近期财运怎样？"
                  className="w-full p-3 border border-stone-300 rounded-lg focus:ring-2 focus:ring-stone-500 outline-none bg-white min-h-[100px]"
               />
             </div>
             
             <div>
               <label className="block text-sm font-bold text-stone-700 mb-2">性别</label>
               <div className="flex gap-4">
                 <button 
                    onClick={() => setGender("男")}
                    className={`flex-1 py-2 rounded-lg border ${gender === '男' ? 'bg-stone-800 text-white border-stone-800' : 'bg-white text-stone-600 border-stone-300'}`}
                 >男</button>
                 <button 
                    onClick={() => setGender("女")}
                    className={`flex-1 py-2 rounded-lg border ${gender === '女' ? 'bg-stone-800 text-white border-stone-800' : 'bg-white text-stone-600 border-stone-300'}`}
                 >女</button>
               </div>
             </div>
           </div>

           <button 
              onClick={handleStart}
              className="w-full py-4 bg-red-800 hover:bg-red-900 text-white rounded-lg font-bold shadow-lg transition-transform active:scale-95"
           >
             开始起卦
           </button>
        </motion.div>
      )}

      {/* 阶段 1: 摇卦中 */}
      {step === 1 && (
        <>
          <div className="w-full flex justify-between items-center mb-10">
            <h2 className="text-xl font-serif font-bold text-stone-800">六爻起盘</h2>
            <span className="text-xs bg-stone-200 px-2 py-1 rounded text-stone-600">{yaoStack.length}/6</span>
          </div>
          <div className="h-32 flex gap-4 items-center justify-center mb-12 perspective-1000">
            {currentCoins.map((side, idx) => <Coin key={idx} side={side} isShaking={isShaking} />)}
          </div>
          <div className="w-full space-y-4">
            {yaoStack.length < 6 ? (
              <button onClick={handleShake} disabled={isShaking} className={`w-full py-4 text-lg font-bold rounded-lg shadow-md ${isShaking ? "bg-stone-300 text-stone-500" : "bg-red-800 text-stone-50"}`}>
                {isShaking ? "..." : (yaoStack.length === 0 ? "开始摇卦" : "再摇一次")}
              </button>
            ) : (
              <div className="flex gap-2">
                <button onClick={handleAnalyze} className="flex-1 py-3 bg-stone-800 text-white rounded-lg font-bold shadow-lg">生成排盘</button>
                <button onClick={handleReset} className="px-4 py-3 text-stone-500 hover:bg-stone-200 rounded-lg">重置</button>
              </div>
            )}
          </div>
          <div className="w-full mt-6 flex flex-col-reverse gap-1 min-h-[60px]">
            {yaoStack.map((yao) => (
              <div key={yao.index} className="flex justify-between px-4 py-1 bg-white border-l-2 border-stone-300 text-xs text-stone-500">
                <span>第 {yao.index} 爻</span>
                <span>{yao.value} ({yao.value % 2 !== 0 ? "阳" : "阴"})</span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* 阶段 2: 结果展示 (左右布局 + 底部信息) */}
      {step === 2 && result && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full text-center space-y-4">
          
          {/* 顶部：日期与空亡 */}
          <div className="text-xs text-stone-500 font-mono border-b border-stone-200 pb-2">
            <div>{result.date}</div>
            <div className="mt-1 text-stone-400">空亡：{result.xunkong}</div>
          </div>

          {/* 核心排盘区：Grid 布局实现双卦显示 */}
          <div className={`grid ${result.has_change ? 'grid-cols-2' : 'grid-cols-1'} gap-4 bg-stone-100 p-3 rounded-lg border border-stone-200`}>
             
             {/* 左侧：本卦 */}
             <div>
                <div className="text-sm font-bold text-stone-900 mb-2 font-serif bg-stone-200 rounded py-1">
                   {result.ben_name} <span className="text-xs font-normal text-stone-600">({result.ben_palace_name})</span>
                </div>
                <div className="space-y-1 text-xs font-mono">
                  {[...result.lines].reverse().map((line) => (
                    <div key={line.index} className="flex items-center justify-between h-6">
                       {/* 伏神放在最左侧微缩显示 */}
                       <div className="w-4 text-[9px] text-stone-400 scale-75 origin-left absolute ml-[-8px]">
                         {line.fushen ? line.fushen[0] : ''}
                       </div>
                       <div className="w-4 text-stone-400 ml-2">{line.shen[0]}</div>
                       <div className="flex-1 flex justify-center gap-1">
                          <span className={line.ben_is_yang ? "text-red-900" : "text-stone-800"}>
                            {line.ben_is_yang ? "▅▅▅▅▅" : "▅▅　▅▅"}
                          </span>
                          <span className="scale-90">{line.ben.liuqin[0]}{line.ben.zhi}</span>
                       </div>
                       <div className="w-4 text-red-600 font-bold">{line.shiying}</div>
                       <div className="w-3 text-stone-500">{line.is_move ? "O" : ""}</div>
                    </div>
                  ))}
                </div>
             </div>

             {/* 右侧：变卦 (仅当有变爻时显示) */}
             {result.has_change && (
                <div>
                  <div className="text-sm font-bold text-stone-900 mb-2 font-serif bg-stone-200 rounded py-1">
                     {result.bian_name} <span className="text-xs font-normal text-stone-600">({result.bian_palace_name})</span>
                  </div>
                  <div className="space-y-1 text-xs font-mono opacity-80">
                    {[...result.lines].reverse().map((line) => (
                      <div key={line.index} className="flex items-center justify-center h-6">
                         {/* 变卦逻辑：动爻显示变出的爻，静爻显示原本的爻(为了整齐)，或者留空 */}
                         <div className="flex-1 flex justify-center gap-1">
                            <span className={line.bian_is_yang ? "text-stone-700" : "text-stone-700"}>
                              {line.bian_is_yang ? "▅▅▅▅▅" : "▅▅　▅▅"}
                            </span>
                            <span className="scale-90 text-stone-500">{line.bian.liuqin[0]}{line.bian.zhi}</span>
                         </div>
                      </div>
                    ))}
                  </div>
                </div>
             )}
          </div>

          {/* 底部信息汇总 */}
          <div className="text-left bg-white border border-stone-200 p-3 rounded text-sm space-y-2 shadow-sm">
             <div><span className="font-bold text-stone-700">所占之事：</span>{question}</div>
             <div><span className="font-bold text-stone-700">占者性别：</span>{gender}</div>
             <div><span className="font-bold text-stone-700">持世情况：</span>{result.shi_yao_liuqin}持世</div>
          </div>

          <div className="pt-4 border-t border-stone-200 space-y-3">
             {/* AI 按钮 */}
             {!aiAnalysis ? (
               <button onClick={handleAskAI} disabled={isLoadingAI} className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-md flex justify-center items-center gap-2">
                 {isLoadingAI ? <><LoadingIcon /> 推演中...</> : <><Cpu size={18}/> AI 深度解卦</>}
               </button>
             ) : (
               <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-left bg-indigo-50 p-4 rounded-lg border border-indigo-100 text-stone-800 text-sm leading-relaxed whitespace-pre-wrap relative">
                 <div className="absolute top-2 right-2 text-indigo-200"><Cpu size={40} strokeWidth={1}/></div>
                 <h4 className="font-bold text-indigo-800 mb-2">🤖 AI 逻辑推演：</h4>
                 {aiAnalysis}
               </motion.div>
             )}

             {/* 底部按钮组 */}
             <div className="flex gap-3">
                <button onClick={handleCopy} className="flex-1 py-3 border border-stone-300 text-stone-600 rounded-lg flex justify-center items-center gap-2 hover:bg-stone-50">
                   {isCopied ? <Check size={16} className="text-green-600"/> : <Share2 size={16}/>}
                   {isCopied ? "已复制" : "分享卦象"}
                </button>
                <button onClick={handleReset} className="flex-1 py-3 border border-stone-300 text-stone-600 rounded-lg flex justify-center items-center gap-2 hover:bg-stone-50">
                   <RefreshCw size={16}/> 再测一事
                </button>
             </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}