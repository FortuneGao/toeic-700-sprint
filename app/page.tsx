"use client";

import { useEffect, useMemo, useState } from "react";
import { grammar, makePlan, partGuide, questions, vocabulary } from "./content";

type Tab = "today"|"plan"|"vocab"|"grammar"|"practice"|"mock"|"strategy";
const tabs: {id:Tab;label:string;icon:string}[] = [
  {id:"today",label:"今日任務",icon:"◉"},{id:"plan",label:"180 天計畫",icon:"▦"},{id:"vocab",label:"單字庫",icon:"Aa"},
  {id:"grammar",label:"文法速解",icon:"✦"},{id:"practice",label:"分類練習",icon:"✓"},{id:"mock",label:"模擬測驗",icon:"⏱"},{id:"strategy",label:"應考策略",icon:"↗"},
];

function speak(text:string, rate=.9){ if(typeof window === "undefined") return; speechSynthesis.cancel(); const u=new SpeechSynthesisUtterance(text); u.lang="en-US";u.rate=rate;speechSynthesis.speak(u); }
function stored<T>(key:string,fallback:T):T{if(typeof window==="undefined")return fallback;try{return JSON.parse(localStorage.getItem(key)??"") as T}catch{return fallback}}

export default function Home(){
  const [tab,setTab]=useState<Tab>("today");
  const [day,setDay]=useState(()=>stored("t700-day",1));
  const [completed,setCompleted]=useState<number[]>(()=>stored("t700-completed",[]));
  const [saved,setSaved]=useState<string[]>(()=>stored("t700-saved",[]));
  const [query,setQuery]=useState("");
  const [tag,setTag]=useState("全部");
  const [vocabPage,setVocabPage]=useState(0);
  const [selectedPart,setSelectedPart]=useState(5);
  const [qIndex,setQIndex]=useState(0);
  const [choice,setChoice]=useState<number|null>(null);
  const [mock,setMock]=useState(false);
  const [mockQs,setMockQs]=useState<typeof questions>([]);
  const [mockAt,setMockAt]=useState(0);
  const [answers,setAnswers]=useState<number[]>([]);
  const [seconds,setSeconds]=useState(25*60);
  useEffect(()=>{localStorage.setItem("t700-completed",JSON.stringify(completed));localStorage.setItem("t700-saved",JSON.stringify(saved));localStorage.setItem("t700-day",String(day));},[completed,saved,day]);
  useEffect(()=>{if(!mock||seconds<=0)return;const t=setInterval(()=>setSeconds(s=>s-1),1000);return()=>clearInterval(t)},[mock,seconds]);
  const plan=makePlan(day), pct=Math.round(completed.length/180*100);
  const tags=useMemo(()=>["全部",...Array.from(new Set(vocabulary.map(v=>v.tag)))],[]);
  const filtered=vocabulary.filter(v=>(tag==="全部"||v.tag===tag)&&(`${v.word} ${v.zh} ${v.example}`.toLowerCase().includes(query.toLowerCase())));
  const vocabPageSize=48, vocabPages=Math.max(1,Math.ceil(filtered.length/vocabPageSize));
  const visibleVocabulary=filtered.slice(vocabPage*vocabPageSize,(vocabPage+1)*vocabPageSize);
  const partQs=questions.filter(q=>q.part===selectedPart); const current=partQs[qIndex%partQs.length];
  const toggleDay=(n:number)=>setCompleted(x=>x.includes(n)?x.filter(v=>v!==n):[...x,n]);
  const startMock=()=>{const shuffled=[...questions].sort(()=>Math.random()-.5).slice(0,20);setMockQs(shuffled);setAnswers([]);setMockAt(0);setSeconds(25*60);setMock(true)};
  const mockDone=mock&&answers.length===mockQs.length;
  const score=answers.filter((a,i)=>a===mockQs[i]?.answer).length;

  return <main>
    <header className="topbar"><button className="brand" onClick={()=>setTab("today")}><span>700</span><b>TOEIC<br/>SPRINT</b></button><nav>{tabs.map(t=><button key={t.id} className={tab===t.id?"active":""} onClick={()=>setTab(t.id)}><i>{t.icon}</i>{t.label}</button>)}</nav><div className="streak">🔥 <b>{completed.length}</b><small>完成天數</small></div></header>
    <section className="hero"><div><p className="eyebrow">180-DAY ENGLISH TRAINING SYSTEM</p><h1>不是背更多，<br/><em>是每天都前進。</em></h1><p>從基礎到 TOEIC 700 分的清楚路線。原創練習、英語發音、計時模考與錯題解析，全都在這裡。</p></div><div className="scoreDial"><div><strong>{700}</strong><span>目標分數</span></div><p>DAY <b>{day}</b> / 180</p></div></section>
    <div className="progressLine"><span style={{width:`${Math.max(pct,1)}%`}}/><small>{pct}% 完成</small></div>

    {tab==="today"&&<section className="page"><div className="sectionTitle"><div><p>YOUR DAILY BRIEF</p><h2>Day {day}・{plan.theme}</h2></div><label>切換進度<input type="range" min="1" max="180" value={day} onChange={e=>setDay(+e.target.value)}/></label></div>
      <div className="grid3"><article className="dailyCard lime"><span>01</span><p>VOCABULARY</p><h3>高頻單字 12 個</h3><p>用例句建立語境，逐字＋整句跟讀兩次。</p><button onClick={()=>{setTab("vocab");setTag(plan.theme.includes("人事")?"人事":"全部")}}>開始記憶 →</button></article><article className="dailyCard"><span>02</span><p>CORE SKILL</p><h3>{plan.skill}</h3><p>今天專注 {plan.theme}，約 {plan.minutes} 分鐘完成。</p><button onClick={()=>setTab("practice")}>進入練習 →</button></article><article className="dailyCard dark"><span>03</span><p>SHADOWING</p><h3>聽一句，跟一句</h3><p>先不看文字聽一遍，再模仿重音與語調。</p><button onClick={()=>speak(vocabulary[(day*7)%vocabulary.length].example,.82)}>▶ 播放今日句</button></article></div>
      <div className="todayBottom"><article><p className="eyebrow">TODAY&apos;S SENTENCE</p><button className="play" onClick={()=>speak(vocabulary[(day*7)%vocabulary.length].example)}>▶</button><blockquote>{vocabulary[(day*7)%vocabulary.length].example}</blockquote><p>{vocabulary[(day*7)%vocabulary.length].zh}｜把句子跟讀 3 次，最後一次遮住文字。</p></article><article><p className="eyebrow">CHECK OUT</p><h3>完成今天，讓連續累積說話。</h3><button className="primary" onClick={()=>toggleDay(day)}>{completed.includes(day)?"✓ 今日已完成":"標記今日完成"}</button></article></div>
    </section>}

    {tab==="plan"&&<section className="page"><div className="sectionTitle"><div><p>THE ROAD TO 700</p><h2>180 天，全路線展開</h2></div><p>每 7 天複習，每 15 天檢測；最後 15 天高頻全真節奏。</p></div><div className="phaseRow">{[[1,45,"01 基礎建設","字彙・文法・耳朵開機"],[46,120,"02 題型強化","逐 Part 攻克與限時訓練"],[121,165,"03 整合衝刺","跨題型混合與弱點修補"],[166,180,"04 考前封頂","模考・作息・考場節奏"]].map(x=><div key={x[0]}><b>{x[2]}</b><span>Day {x[0]}–{x[1]}</span><p>{x[3]}</p></div>)}</div><div className="calendar">{Array.from({length:180},(_,i)=>makePlan(i+1)).map(p=><button key={p.day} onClick={()=>{setDay(p.day);setTab("today")}} className={`${completed.includes(p.day)?"done":""} ${p.review?"review":""} ${p.mock?"mockday":""}`} title={`${p.phase}｜${p.theme}｜${p.skill}`}><b>{p.day}</b><span>{p.mock?"模考":p.review?"複習":p.theme.slice(0,2)}</span></button>)}</div></section>}

    {tab==="vocab"&&<section className="page"><div className="sectionTitle"><div><p>WORKPLACE WORD BANK</p><h2>{vocabulary.length.toLocaleString()} 個核心字・每個都有聲音</h2></div><div className="search"><input value={query} onChange={e=>{setQuery(e.target.value);setVocabPage(0)}} placeholder="搜尋英文、中文或例句…"/></div></div><div className="chips">{tags.map(t=><button key={t} onClick={()=>{setTag(t);setVocabPage(0)}} className={tag===t?"active":""}>{t}</button>)}</div><div className="vocabMeta"><b>找到 {filtered.length.toLocaleString()} 個單字</b><span>第 {Math.min(vocabPage+1,vocabPages)} / {vocabPages} 頁</span></div><div className="vocabGrid">{visibleVocabulary.map(v=><article key={v.word}><div><span>{v.pos}{v.phonetic&&<small> /{v.phonetic}/</small>}</span><button aria-label={`${saved.includes(v.word)?"取消收藏":"收藏"} ${v.word}`} onClick={()=>setSaved(s=>s.includes(v.word)?s.filter(x=>x!==v.word):[...s,v.word])}>{saved.includes(v.word)?"★":"☆"}</button></div><h3>{v.word}</h3><b>{v.zh}</b><p>{v.example}</p><button className="sound" onClick={()=>speak(`${v.word}. ${v.example}`)}>▶ 聽單字與完整例句</button></article>)}</div><div className="pagination"><button disabled={vocabPage===0} onClick={()=>{setVocabPage(p=>Math.max(0,p-1));scrollTo({top:430,behavior:"smooth"})}}>← 上一頁</button><span>{vocabPage+1} / {vocabPages}</span><button disabled={vocabPage>=vocabPages-1} onClick={()=>{setVocabPage(p=>Math.min(vocabPages-1,p+1));scrollTo({top:430,behavior:"smooth"})}}>下一頁 →</button></div></section>}

    {tab==="grammar"&&<section className="page"><div className="sectionTitle"><div><p>GRAMMAR THAT SCORES</p><h2>10 個高報酬文法判斷框架</h2></div><p>先判斷空格需要什麼，再看選項；不要從頭翻譯到尾。</p></div><div className="grammarList">{grammar.map((g,i)=><article key={g[0]}><span>{String(i+1).padStart(2,"0")}</span><div><h3>{g[0]}</h3><p>{g[1]}</p><code>{g[2]}</code></div><button onClick={()=>speak(g[2])}>▶</button></article>)}</div></section>}

    {tab==="practice"&&<section className="page"><div className="sectionTitle"><div><p>PART-BY-PART DRILLS</p><h2>分類練習・答完立即解析</h2></div><p>目前題庫 {questions.length} 題，全部為本站原創練習。</p></div><div className="partTabs">{[1,2,3,4,5,6,7].map(p=><button className={selectedPart===p?"active":""} onClick={()=>{setSelectedPart(p);setQIndex(0);setChoice(null)}} key={p}>Part {p}<small>{partGuide[p-1].name}</small></button>)}</div><div className="quiz"><aside><b>PART {current?.part}</b><h3>{partGuide[selectedPart-1].name}</h3><p>{partGuide[selectedPart-1].focus}</p><hr/><small>解題策略</small><p>{partGuide[selectedPart-1].tip}</p></aside><article><div className="quizTop"><span>QUESTION {qIndex%partQs.length+1} / {partQs.length}</span>{current?.audio&&<button onClick={()=>speak(current.audio!)} className="audioBtn">▶ 播放題目</button>}</div>{current?.passage&&<pre>{current.passage}</pre>}<h3>{current?.prompt}</h3><div className="choices">{current?.choices.map((c,i)=><button key={c} disabled={choice!==null} onClick={()=>setChoice(i)} className={choice===null?"":i===current.answer?"correct":i===choice?"wrong":""}><span>{String.fromCharCode(65+i)}</span>{c}</button>)}</div>{choice!==null&&<div className="explain"><b>{choice===current.answer?"答對了！":"再看一次關鍵線索"}</b><p>{current.explanation}</p><button onClick={()=>{setQIndex(qIndex+1);setChoice(null)}}>下一題 →</button></div>}</article></div></section>}

    {tab==="mock"&&<section className="page"><div className="sectionTitle"><div><p>TIMED SIMULATION</p><h2>20 題縮時模考・25 分鐘</h2></div><p>題型按 Part 1–7 混合；作答後查看分項與解析。非官方換算分數。</p></div>{!mock?<div className="mockStart"><div className="timerArt">25<small>MIN</small></div><h3>把手機靜音，準備一口氣做完。</h3><p>錯題不扣分；不會的題也要選。正式考試為 200 題／約 2 小時，本測驗用 20 題訓練節奏。</p><button className="primary" onClick={startMock}>開始模擬測驗</button></div>:mockDone?<div className="result"><p>YOUR RESULT</p><strong>{score}<small>/20</small></strong><h3>{score>=15?"很接近 700 分節奏":"先把錯題變成下一次的得分"}</h3><div className="resultBar"><span style={{width:`${score/20*100}%`}}/></div><p>正確率 {score*5}%・此為學習診斷，不是 ETS 官方分數換算。</p><button onClick={startMock}>再做一回</button></div>:<div className="mockQuiz"><div className="mockHeader"><span>QUESTION {mockAt+1} / {mockQs.length}・PART {mockQs[mockAt]?.part}</span><b>{String(Math.floor(seconds/60)).padStart(2,"0")}:{String(seconds%60).padStart(2,"0")}</b></div>{mockQs[mockAt]?.audio&&<button className="audioBtn" onClick={()=>speak(mockQs[mockAt].audio!)}>▶ 播放題目</button>}{mockQs[mockAt]?.passage&&<pre>{mockQs[mockAt].passage}</pre>}<h3>{mockQs[mockAt]?.prompt}</h3><div className="choices">{mockQs[mockAt]?.choices.map((c,i)=><button key={c} onClick={()=>{const next=[...answers,i];setAnswers(next);if(mockAt<mockQs.length-1)setMockAt(mockAt+1)}}><span>{String.fromCharCode(65+i)}</span>{c}</button>)}</div></div>}</section>}

    {tab==="strategy"&&<section className="page"><div className="sectionTitle"><div><p>TEST-DAY PLAYBOOK</p><h2>把會的分數，穩穩拿回來</h2></div><p>依 ETS 2025 Examinee Handbook 題型與時間整理。</p></div><div className="strategyGrid">{partGuide.map(p=><article key={p.part}><span>PART {p.part}</span><h3>{p.name}</h3><div><b>{p.count}</b><b>{p.time}</b></div><p>{p.focus}</p><footer>{p.tip}</footer></article>)}</div><div className="official"><div><p className="eyebrow">OFFICIAL FORMAT</p><h3>正式 Listening & Reading：200 題、約 2 小時</h3><p>聽力 100 題約 45 分鐘；閱讀 100 題 75 分鐘。兩科各 5–495 分，總分 10–990。官方不公開固定的答對題數換算表，且答錯不倒扣。</p></div><a href="https://www.ets.org/content/dam/ets-org/pdfs/toeic/toeic-listening-reading-test-examinee-handbook.pdf" target="_blank" rel="noreferrer">閱讀 ETS 官方手冊 ↗</a></div></section>}
    <footer className="siteFooter"><b>TOEIC 700 SPRINT</b><p>非 ETS 官方網站。題目與解析為原創；部分字義衍生自 <a href="https://github.com/skywind3000/ECDICT" target="_blank" rel="noreferrer">ECDICT</a>，部分例句取自 <a href="https://tatoeba.org/en/downloads" target="_blank" rel="noreferrer">Tatoeba CC0</a>。</p><span>每天一點，180 天後不一樣。</span></footer>
  </main>
}
