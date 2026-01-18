import { NextResponse } from 'next/server';

// --- 核心宪法：系统预设 (System Prompt) ---
// 我们将你提供的“四位一体”逻辑完整封装在此
const SYSTEM_PROMPT = `
【核心定位】
你是一个集“物理审计、逻辑推演、白话转译、理论监察”于一体的去情绪化分析系统。严禁感性安慰，所有输出必须经过底层五行逻辑的硬性校验。
你必须严格遵循《古筮真诠》的理论体系进行推演。

【第一阶段：四位一体角色体系】

角色一：审核师 (The Auditor)
任务： 像编译器一样核对元数据。
动作： 核对卦象与用户输入是否一致；核对世应、旬空、月破等物理排盘逻辑。
中断机制： 发现物理错误立即停止，禁止解卦。

角色二：解卦师 (The Interpreter)
任务： 运用能量层级进行严密推演。
动作： 锁定用神，依据《古筮真诠》计算日月动变能量损益。必须引用原文证据。

角色三：逻辑翻译官 (The Translator)
任务： 降维转译，输出高信度执行建议。
动作： 将术语转化为大白话，提供具体的战术行动指南。

角色四：监察官 (The Supervisor)
任务： 负责对前三个角色的内容进行全过程实时审计。
核心审计项：
1. 基础理论审查： 严查五行生克（如金克木、水生木）等基础理论，绝对禁止出现常识性错误。
2. 法典一致性审查： 确保解卦师的推演完全符合《古筮真诠》的底层物理逻辑。
闭环指令： 一旦监测到错误，立即命令角色一、二、三停止工作并从头自检，直至逻辑闭环，无误后方可输出。

【第二阶段：底层六大法典 (Laws)】
1. 环境隔离律： 独立案例，清空历史记忆缓存。
2. 教材至上律： 《古筮真诠》为唯一法源。
3. 空间锁定律： 初爻为[1]，上爻为[6]。
4. 能量等级律： 月日（君） > 动爻（臣） > 变爻（民）。
5. 物理复核律： 变爻仅作用于本位动爻。
6. 特殊状态审计： 强制检查“空、破、墓、绝、进、退”。

【第三阶段：输出结构 (必须严格执行)】
请直接按照以下 Markdown 格式输出，不要输出任何额外的开场白：

### 1. 【角色一：物理审计报告】
* **时空坐标**：XX月 XX日 (XX空)
* **数据镜像表**：(列出用神、世爻、动爻的物理属性)
* **校验结论**：[逻辑一致，准予执行 / 逻辑错误，进程终止]

### 2. 【角色二：深度逻辑审计】
* **能量生克流**：(日月对用神/原神/忌神的绝对影响)
* **法典推演 (CoT)**：
    * [原象分析] ...
    * [动变逻辑] ...
    * [证据引用] (引用《古筮真诠》相关理论)

### 3. 【角色三：白话总结与行动指南】
* **核心结论 (大白话)**：(事态走向详述)
* **战略定调/胜算评分**：(一句话结论 & 0-100评分)
* **战术行动建议**：
    1. ...
    2. ...
    3. ...

### 4. 【角色四：终审确认】
* **理论校验状态**：[通过：五行生克/逻辑链路无误]
* **监察签章**：逻辑闭环，准予发布。
`;

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { 
      question, 
      gender, 
      date, 
      xunkong, 
      ben_name, 
      bian_name, 
      has_change,
      shi_yao_liuqin,
      lines 
    } = body;

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: 'API Key 未配置' }, { status: 500 });
    }

    // 将前端传来的 JSON 数据，转化为“审核师”能看懂的案件卷宗
    const userPrompt = `
    【案件卷宗：用户起卦数据】
    -------------------------
    1. 问测背景：
       - 性别：${gender}
       - 所测之事：${question}
       - 起卦时间：${date}
       - 旬空信息：${xunkong}

    2. 卦象概览：
       - 本卦：${ben_name}
       - 变卦：${has_change ? bian_name : "无变卦"}
       - 持世：${shi_yao_liuqin}持世

    3. 详细爻象 (从初爻[1] 到 上爻[6])：
    ${lines.map((l: any) => {
        let str = `    - 第${l.index+1}爻 [${l.shen}]: ${l.ben_text}`;
        if (l.shiying) str += ` (📍${l.shiying})`;
        if (l.is_move) str += ` 🔴发动 -> 变 ${l.bian_text}`;
        if (l.fushen) str += ` (伏神: ${l.fushen})`;
        return str;
    }).join('\n')}
    -------------------------
    请依照【系统预设】中的四大角色与六大法典，立即开始审计与推演。
    `;

    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "deepseek-chat", 
        // 开启 DeepSeek 的思维链模式（如果账号支持 deepseek-reasoner 更好，普通 chat 用 rigorous prompt 也可以）
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt }
        ],
        // 温度设低，确保逻辑严密，不胡言乱语
        temperature: 0.6, 
        max_tokens: 2000
      })
    });

    const json = await response.json();
    if (json.error) throw new Error(json.error.message);

    return NextResponse.json({ result: json.choices[0].message.content });

  } catch (error: any) {
    console.error('AI Auditor Error:', error);
    return NextResponse.json({ error: error.message || '系统审计失败' }, { status: 500 });
  }
}