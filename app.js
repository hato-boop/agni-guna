"use strict";
/* AGNI / GUNA app */
const LS_KEY="agniGuna.v1";
const APP_VERSION="v4.0", CACHE_NAME="agni-guna-v4";
const DRAVYA=(typeof window!=="undefined"&&window.DRAVYA_DATA)||[];
const DOSHA={
 V:{name:"ヴァータ",en:"Vata",color:"var(--v)",fill:"fill-v",trait:"風・空／冷・乾・軽"},
 P:{name:"ピッタ",en:"Pitta",color:"var(--p)",fill:"fill-p",trait:"火・水／熱・油・軽"},
 K:{name:"カパ",en:"Kapha",color:"var(--k)",fill:"fill-k",trait:"水・地／冷・油・重"}
};
const AXES=[
 {id:"temp",left:"冷",right:"熱",sub:"手足の冷え・寒気 ⇔ ほてり・イライラ・胃の熱感"},
 {id:"moist",left:"乾",right:"油",sub:"肌や喉の乾燥・硬便 ⇔ むくみ・皮脂・重だるさ"},
 {id:"weight",left:"軽",right:"重",sub:"落ち着かない・浅い眠り ⇔ 食後の眠気・停滞感"}
];
const DEFAULTS={
 theme:"light",
 sliders:{temp:0,moist:0,weight:0},
 agni:"Sama",
 prakriti:{V:33,P:33,K:34},
 logs:[],
 env:{season:"winter",temp:"cold",hum:"dry",wind:"weak"},
 proto:"dinacharya",
 seasonShift:0,
 prakritiType:"",
 metaphorMode:"plain",
 lessonIndex:0,
 lessonDone:0
};
let state=load();
let previewBlock=null; /* index into TIME_BLOCKS or null */
let filters={q:"",cat:"すべて",virya:"すべて",rasa:"すべて",matchOnly:false};
let logRange=7;
let answers=new Array(PRAKRITI_QUESTIONS.length).fill(null);
let morningSel={tongue:null,stool:null,wake:null};

function load(){
 try{
  const raw=localStorage.getItem(LS_KEY);
  if(!raw) return structuredClone(DEFAULTS);
  const s=JSON.parse(raw);
  return sanitize(s);
 }catch(e){ return structuredClone(DEFAULTS); }
}
function sanitize(s){
 const d=structuredClone(DEFAULTS);
 if(!s||typeof s!=="object") return d;
 if(s.theme==="dark"||s.theme==="light") d.theme=s.theme;
 if(s.sliders) for(const a of AXES){
   const v=Number(s.sliders[a.id]);
   if(Number.isFinite(v)) d.sliders[a.id]=Math.max(-5,Math.min(5,v));
 }
 if(AGNI_STATES.some(a=>a.id===s.agni)) d.agni=s.agni;
 if(s.prakriti) for(const k of ["V","P","K"]){
   const v=Number(s.prakriti[k]);
   if(Number.isFinite(v)) d.prakriti[k]=Math.max(0,Math.min(100,v));
 }
 if(Array.isArray(s.logs)) d.logs=s.logs.filter(validLog).slice(0,1000);
 if(s.env){
   if(SEASONS.some(x=>x.id===s.env.season)) d.env.season=s.env.season;
   if(["cold","ok","hot"].includes(s.env.temp)) d.env.temp=s.env.temp;
   if(["dry","ok","wet"].includes(s.env.hum)) d.env.hum=s.env.hum;
   if(["weak","strong"].includes(s.env.wind)) d.env.wind=s.env.wind;
 }
 if(PROTOCOLS.some(p=>p.id===s.proto)) d.proto=s.proto;
 if([-1,0,1].includes(Number(s.seasonShift))) d.seasonShift=Number(s.seasonShift);
 if(typeof s.prakritiType==="string") d.prakritiType=s.prakritiType.slice(0,60);
 if(["plain","weather","season","cooking"].includes(s.metaphorMode)) d.metaphorMode=s.metaphorMode;
 if(Number.isFinite(Number(s.lessonIndex))) d.lessonIndex=Math.max(0,Math.min(5,Math.floor(Number(s.lessonIndex))));
 if(Number.isFinite(Number(s.lessonDone))) d.lessonDone=Math.max(0,Math.min(6,Math.floor(Number(s.lessonDone))));
 return d;
}
function validLog(l){
 return l&&typeof l==="object"&&typeof l.ts==="number"&&l.sliders&&
  AXES.every(a=>Number.isFinite(Number(l.sliders[a.id])));
}
function save(){
 try{ localStorage.setItem(LS_KEY,JSON.stringify(state)); }catch(e){}
}
function $(id){return document.getElementById(id);}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
let toastTimer=null;
function toast(msg){
 const t=$("toast"); t.textContent=msg; t.classList.add("show");
 clearTimeout(toastTimer);
 toastTimer=setTimeout(()=>t.classList.remove("show"),2400);
}
/* ---- dosha calculation ---- */
function doshaScores(sl){
 const t=sl.temp,m=sl.moist,w=sl.weight;
 let v=34+(-t-m-w)*2.2;
 let p=33+(t*2.4+m*0.6-w*0.6);
 let k=33+(w*2.4+m*1.8-t*0.8);
 v=Math.max(4,v);p=Math.max(4,p);k=Math.max(4,k);
 const sum=v+p+k;
 let V=Math.round(v/sum*100),P=Math.round(p/sum*100),K=100-V-P;
 if(K<0){K=0;P=100-V;}
 return {V,P,K};
}
function dominant(scores){
 return ["V","P","K"].reduce((a,b)=>scores[b]>scores[a]?b:a,"V");
}
function neutralizing(sl){
 const out=[];
 if(sl.temp<=-2)out.push("温（温める）"); else if(sl.temp>=2)out.push("涼（冷ます）");
 if(sl.moist<=-2)out.push("油・潤（潤す）"); else if(sl.moist>=2)out.push("乾（軽く乾かす）");
 if(sl.weight<=-2)out.push("重・安定（落ち着ける）"); else if(sl.weight>=2)out.push("軽・動（軽く動く）");
 return out;
}
function shiftedHour(h){return ((h+state.seasonShift)%24+24)%24;}
function blockRange(b){return [shiftedHour(b.start),shiftedHour(b.end)];}
function currentBlockIndex(date){
 const h=((date.getHours()-state.seasonShift)%24+24)%24;
 return TIME_BLOCKS.findIndex(b=> b.start<b.end ? (h>=b.start&&h<b.end) : (h>=b.start||h<b.end));
}
function fmtHour(h){return String(((h%24)+24)%24).padStart(2,"0")+":00";}
function deadlineInfo(){
 const repair=22+state.seasonShift;
 const mk=(label,mins)=>{
  const t=((mins%1440)+1440)%1440;
  const now=new Date(); const cur=now.getHours()*60+now.getMinutes();
  let diff=t-cur;
  const time=String(Math.floor(t/60)).padStart(2,"0")+":"+String(t%60).padStart(2,"0");
  let status;
  if(diff>0) status="あと "+Math.floor(diff/60)+":"+String(diff%60).padStart(2,"0");
  else if(diff===0) status="ちょうど今";
  else status="経過 "+Math.floor(-diff/60)+":"+String(-diff%60).padStart(2,"0");
  return {label,time,status,passed:diff<0};
 };
 return [mk("カフェイン締切",(repair-8)*60),mk("夕食目安",repair*60-150),mk("修復帯入り",repair*60)];
}
function renderDeadlines(){
 const el=$("deadlineBadges"); if(!el)return;
 el.innerHTML=deadlineInfo().map(d=>
  `<span class="deadline-badge mono${d.passed?" passed":""}">${esc(d.label)} <b>${d.time}</b>（${esc(d.status)}）</span>`).join("");
 const sc=$("seasonShiftChips");
 if(sc){
  const opts=[[-1,"夏 (-1h)"],[0,"標準 (0h)"],[1,"冬 (+1h)"]];
  sc.innerHTML=opts.map(o=>`<button class="chip ${state.seasonShift===o[0]?"active":""}" data-shift="${o[0]}" aria-pressed="${state.seasonShift===o[0]}">${o[1]}</button>`).join("");
  sc.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{
   state.seasonShift=Number(b.dataset.shift); save(); renderDial(); renderRx();
  }));
 }
}
function fmtTime(d){
 return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
}
function fmtDateTime(ts){
 const d=new Date(ts);
 return d.getFullYear()+"/"+(d.getMonth()+1)+"/"+d.getDate()+" "+fmtTime(d);
}
/* ---- dial ---- */
function polar(cx,cy,r,deg){
 const rad=(deg-90)*Math.PI/180;
 return [cx+r*Math.cos(rad),cy+r*Math.sin(rad)];
}
function arcPath(cx,cy,r0,r1,a0,a1){
 const [x0,y0]=polar(cx,cy,r1,a0),[x1,y1]=polar(cx,cy,r1,a1);
 const [x2,y2]=polar(cx,cy,r0,a1),[x3,y3]=polar(cx,cy,r0,a0);
 return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r1} ${r1} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)} A${r0} ${r0} 0 0 0 ${x3.toFixed(1)} ${y3.toFixed(1)} Z`;
}
function renderDial(){
 const now=new Date();
 const cur=currentBlockIndex(now);
 const shown=previewBlock===null?cur:previewBlock;
 const cx=170,cy=170,r0=84,r1=126;
 let parts=[`<svg viewBox="0 0 340 340" role="img" aria-label="24時間サーカディアンダイヤル">`];
 TIME_BLOCKS.forEach((b,i)=>{
  const a0=shiftedHour(b.start)*15,a1=a0+60; const [bs,be]=blockRange(b);
  const active=i===shown;
  const dash=b.dosha==="V"?' stroke-dasharray="7 4"':(b.dosha==="K"?' stroke-dasharray="2 4"':"");
  parts.push(`<path class="seg" data-block="${i}" d="${arcPath(cx,cy,r0,r1,a0+1.5,a1-1.5)}" fill="${DOSHA[b.dosha].color}" fill-opacity="${active?0.95:0.38}" stroke="var(--card)" stroke-width="2"><title>${b.name} ${fmtHour(bs)}–${fmtHour(be)}</title></path>`);
  const mid=a0+30,[lx,ly]=polar(cx,cy,(r0+r1)/2,mid);
  parts.push(`<text class="seg-label mono" x="${lx.toFixed(1)}" y="${(ly-2).toFixed(1)}" text-anchor="middle" fill="${active?"#fff":"var(--text)"}" style="fill:${active?"#fff":"var(--text)"}">${b.dosha}</text>`);
  parts.push(`<text class="seg-time mono" x="${lx.toFixed(1)}" y="${(ly+13).toFixed(1)}" text-anchor="middle" style="fill:${active?"#fff":"var(--sub)"}">${String(bs).padStart(2,"0")}–${String(be).padStart(2,"0")}</text>`);
  void dash;
 });
 /* hour ticks */
 for(let h=0;h<24;h+=2){
  const [x1,y1]=polar(cx,cy,r1+5,h*15),[x2,y2]=polar(cx,cy,r1+11,h*15);
  parts.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="var(--sub)" stroke-width="1.5"/>`);
  if(h%6===0){
   const [tx,ty]=polar(cx,cy,r1+24,h*15);
   parts.push(`<text class="seg-time mono" x="${tx.toFixed(1)}" y="${(ty+4).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="700">${String(h).padStart(2,"0")}</text>`);
  }
 }
 /* needle */
 const ang=(now.getHours()+now.getMinutes()/60)*15;
 const [nx,ny]=polar(cx,cy,r1-6,ang);
 parts.push(`<line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="var(--text)" stroke-width="3.5" stroke-linecap="round"/>`);
 parts.push(`<circle cx="${cx}" cy="${cy}" r="7" fill="var(--p)" stroke="var(--card)" stroke-width="2"/>`);
 parts.push(`<text class="mono" x="${cx}" y="${cy+34}" text-anchor="middle" font-size="19" font-weight="700" style="fill:var(--text)">${fmtTime(now)}</text>`);
 parts.push(`<text x="${cx}" y="${cy+52}" text-anchor="middle" font-size="11" style="fill:var(--sub)">${previewBlock===null?"現在":"プレビュー中"}</text>`);
 parts.push("</svg>");
 $("dial").innerHTML=parts.join("");
 $("dial").querySelectorAll(".seg").forEach(el=>{
  el.addEventListener("click",()=>{
   previewBlock=Number(el.dataset.block);
   renderDial();
  });
 });
 const b=TIME_BLOCKS[shown]; const [bs2,be2]=blockRange(b);
 $("blockInfo").innerHTML=
  `<div style="font-weight:800;font-size:16px"><span class="mono">${b.dosha}</span> ${esc(b.name)}（${esc(b.label)}） <span class="mono">${fmtHour(bs2)}–${fmtHour(be2)}</span></div>
   <p class="note" style="margin:6px 0 2px">${esc(b.note)}</p>
   <p style="margin:2px 0">${esc(b.advice)}</p>`;
 $("backToNow").hidden=previewBlock===null;
 renderDeadlines();
}
/* ---- presets & morning check ---- */
function applyPresetState(sliders,agni,msg){
 state.sliders={temp:sliders.temp,moist:sliders.moist,weight:sliders.weight};
 if(agni)state.agni=agni;
 save(); renderSliders(); renderScores(); renderAgni(); renderRx(); renderBalance(); renderDravya();
 if(msg)toast(msg);
}
function renderPresets(){
 const el=$("presetChips"); if(!el)return;
 el.innerHTML=SCENE_PRESETS.map(pr=>`<button class="chip" data-preset="${pr.id}">${esc(pr.name)}</button>`).join("");
 el.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{
  const pr=SCENE_PRESETS.find(x=>x.id===b.dataset.preset);
  if(pr)applyPresetState(pr.sliders,pr.agni,"プリセット「"+pr.name+"」を反映しました");
 }));
}
function renderMorning(){
 const el=$("morningCheck"); if(!el)return;
 el.innerHTML=MORNING_CHECK.map(g=>`
  <div class="q"><p>${esc(g.label)}</p>
   <div class="opts opts-3">
    ${g.options.map((o,oi)=>`<button data-g="${g.id}" data-o="${oi}" class="${morningSel[g.id]===oi?"active":""}" aria-pressed="${morningSel[g.id]===oi}">${esc(o.t)}</button>`).join("")}
   </div>
  </div>`).join("");
 el.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{
  morningSel[b.dataset.g]=Number(b.dataset.o); renderMorning();
 }));
}
function applyMorning(){
 const sum={temp:0,moist:0,weight:0}; const votes={};
 let picked=0;
 for(const g of MORNING_CHECK){
  const oi=morningSel[g.id]; if(oi===null)continue;
  picked++;
  const o=g.options[oi];
  for(const a of AXES)sum[a.id]+=o.sliders[a.id];
  if(o.agni)votes[o.agni]=(votes[o.agni]||0)+1;
 }
 if(!picked){toast("3項目のどれかを選択してください");return;}
 for(const a of AXES)sum[a.id]=Math.max(-5,Math.min(5,sum[a.id]));
 let agni="Sama",best=0;
 for(const id of ["Manda","Tikshna","Vishama"]){
  if((votes[id]||0)>best){best=votes[id];agni=id;}
 }
 applyPresetState(sum,agni,"朝イチチェックをスライダーに反映しました");
}
/* ---- sliders & scores ---- */
function renderSliders(){
 $("sliders").innerHTML=AXES.map(a=>{
  const v=state.sliders[a.id];
  return `<div class="slider-row">
   <div class="slider-head">
    <span class="ends">${a.left} <span class="note">(-5)</span> ⇔ ${a.right} <span class="note">(+5)</span></span>
    <span class="val mono" id="val-${a.id}">${v>0?"+"+v:v}</span>
   </div>
   <div class="slider-sub">${esc(a.sub)}</div>
   <input type="range" min="-5" max="5" step="1" value="${v}" data-axis="${a.id}" aria-label="${a.left}と${a.right}の傾き">
   <div class="ticks"><span>-5</span><span>-3</span><span>0</span><span>+3</span><span>+5</span></div>
  </div>`;
 }).join("");
 $("sliders").querySelectorAll("input[type=range]").forEach(inp=>{
  inp.addEventListener("input",()=>{
   state.sliders[inp.dataset.axis]=Number(inp.value);
   const v=Number(inp.value);
   $("val-"+inp.dataset.axis).textContent=v>0?"+"+v:String(v);
   save(); renderScores(); renderRx(); renderBalance(); renderDravya();
  });
 });
}
function renderScores(){
 const s=doshaScores(state.sliders);
 $("doshaBars").innerHTML=["V","P","K"].map(k=>`
  <div class="dbar">
   <span class="nm" style="color:${DOSHA[k].color}">${k} ${DOSHA[k].name}</span>
   <span class="track"><span class="fill ${DOSHA[k].fill}" style="display:block;width:${s[k]}%"></span></span>
   <span class="pct mono">${s[k]}%</span>
  </div>`).join("");
 const neu=neutralizing(state.sliders);
 $("neutralBox").innerHTML=neu.length
  ? `中和に必要な反対性質：<b>${neu.map(esc).join(" ＋ ")}</b> を足す方向が目安です。`
  : "3軸とも中立に近い状態です。今のリズムを保つのが目安です。";
 return s;
}
function renderAgni(){
 $("agniBtns").innerHTML=AGNI_STATES.map(a=>`
  <button data-agni="${a.id}" class="${state.agni===a.id?"active":""}" aria-pressed="${state.agni===a.id}">
   <b>${a.name}（${a.label}）</b><span>${esc(a.note)}</span>
  </button>`).join("");
 $("agniBtns").querySelectorAll("button").forEach(btn=>{
  btn.addEventListener("click",()=>{
   state.agni=btn.dataset.agni; save(); renderAgni(); renderRx();
  });
 });
}
/* ---- prescription ---- */
function prescription(){
 const s=doshaScores(state.sliders);
 const dom=dominant(s);
 const sl=state.sliders;
 const block=TIME_BLOCKS[previewBlock===null?currentBlockIndex(new Date()):previewBlock];
 const traits=[];
 if(sl.temp<=-2)traits.push("冷え"); if(sl.temp>=2)traits.push("熱感");
 if(sl.moist<=-2)traits.push("乾燥"); if(sl.moist>=2)traits.push("むくみ・重だるさ");
 if(sl.weight<=-2)traits.push("落ち着かなさ"); if(sl.weight>=2)traits.push("停滞感");
 const summary=`${DOSHA[dom].name}優勢${traits.length?"・"+traits.join("・")+"傾向":"・バランス傾向"}`;
 let drink,food,rasas,avoid;
 if(dom==="V"){
  drink="白湯・生姜湯など温かい飲み物を少しずつ";
  food="温かく、油分のある、柔らかい食事（キチャリ、蒸し野菜＋ギーなど）";
  rasas=["甘","酸","塩"];
  avoid="冷たい飲食、深夜のカフェイン、食事を抜くこと";
 }else if(dom==="P"){
  drink="常温〜ぬるめの水分（コリアンダーウォーター、ルイボスティーなど）";
  food="熱を冷ます穏やかな食事（蒸し野菜、大根おろし、甘みのある食材）";
  rasas=["甘","苦","渋"];
  avoid="過剰な辛味・酸味・脂質、空腹を我慢しすぎること";
 }else{
  drink="温かいお茶（ほうじ茶、黒豆茶、クミンティーなど）";
  food="軽く温かい食事（蒸し野菜、豆のスープ、スパイスを効かせた料理）";
  rasas=["辛","苦","渋"];
  avoid="冷たく重い食事、過剰な甘味・脂質、食後の昼寝";
 }
 if(state.agni==="Vishama"){food+="。食事の時刻をそろえ、量は腹八分に";avoid+="、不規則な食事時刻";}
 if(state.agni==="Tikshna"){drink+="。空腹が強いときは少量の甘みでつなぐ";avoid+="、辛味と酸味の重ねがけ";}
 if(state.agni==="Manda"){food+="。量を減らし、温かい汁物から始める";avoid+="、重い食事と食後の横になること";}
 if(state.agni==="Sama"){food+="。今の量と時刻を保つのが目安";}
 if(block.dosha==="P"&&block.start===22)avoid+="、夜食";
 if(block.dosha==="V"&&block.start===14)avoid+="、午後のカフェイン過多";
 const matches=DRAVYA.filter(d=>d.doshaEffect[dom.toLowerCase()]===-1).slice(0,3);
 return {summary,drink,food,rasas,avoid,matches,dom,block};
}
function renderRx(){
 const rx=prescription();
 $("rxCard").innerHTML=`
  <h2 style="margin-top:0">今日の処方カード<span class="en">PRESCRIPTION</span></h2>
  <p style="font-weight:800;font-size:16px;margin:4px 0">${esc(rx.summary)}</p>
  <p class="note" style="margin:2px 0">時間帯：${esc(rx.block.name)}（${esc(rx.block.label)}）／アグニ：${esc(state.agni)}</p>
  <div class="rx-row"><span class="k">飲み物</span><br>${esc(rx.drink)}</div>
  <div class="rx-row"><span class="k">食事の方向性</span><br>${esc(rx.food)}</div>
  <div class="rx-row"><span class="k">取り入れたい味</span><br>${rx.rasas.map(r=>`<span class="tag">${r}味</span>`).join("")}</div>
  <div class="rx-row"><span class="k">控えたい刺激</span><br>${esc(rx.avoid)}</div>
  <div class="rx-row"><span class="k">相性のよい品目（DRAVYA）</span><br>
   ${rx.matches.map(d=>`<button class="chip" data-goto-dravya="${d.id}">${esc(d.name)}</button>`).join(" ")}
  </div>
  <p class="small">一般的な目安であり、診断・治療ではありません。</p>`;
 $("rxCard").querySelectorAll("[data-goto-dravya]").forEach(btn=>{
  btn.addEventListener("click",()=>{
   const item=DRAVYA.find(d=>d.id===btn.dataset.gotoDravya);
   filters.q=item?item.name:""; $("searchInput").value=filters.q;
   switchTab("dravya"); renderDravya();
  });
 });
}
/* ---- BALANCE ---- */
function radarPoint(cx,cy,r,idx,val){
 const deg=idx*120;
 return polar(cx,cy,r*Math.max(0,Math.min(100,val))/100,deg);
}
function renderBalance(){
 const cur=doshaScores(state.sliders);
 const base=state.prakriti;
 const cx=150,cy=140,R=96;
 let p=[`<svg viewBox="0 0 300 285" role="img" aria-label="ドーシャ レーダーチャート">`];
 [33,66,100].forEach(g=>{
  const pts=[0,1,2].map(i=>radarPoint(cx,cy,R,i,g).map(n=>n.toFixed(1)).join(",")).join(" ");
  p.push(`<polygon points="${pts}" fill="none" stroke="var(--line)" stroke-width="1"/>`);
 });
 [0,1,2].forEach(i=>{
  const [x,y]=radarPoint(cx,cy,R,i,100);
  p.push(`<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="var(--line)"/>`);
 });
 const basePts=["V","P","K"].map((k,i)=>radarPoint(cx,cy,R,i,base[k]).map(n=>n.toFixed(1)).join(",")).join(" ");
 const curPts=["V","P","K"].map((k,i)=>radarPoint(cx,cy,R,i,cur[k]).map(n=>n.toFixed(1)).join(",")).join(" ");
 p.push(`<polygon points="${basePts}" fill="none" stroke="var(--sub)" stroke-width="2" stroke-dasharray="6 4"/>`);
 p.push(`<polygon points="${curPts}" fill="var(--p)" fill-opacity="0.14" stroke="var(--text)" stroke-width="2.5"/>`);
 ["V","P","K"].forEach((k,i)=>{
  const [x,y]=radarPoint(cx,cy,R+24,i,100);
  p.push(`<text x="${x.toFixed(1)}" y="${(y+5).toFixed(1)}" text-anchor="middle" font-size="16" font-weight="800" style="fill:${DOSHA[k].color}">${k}</text>`);
  const [px,py]=radarPoint(cx,cy,R,i,cur[k]);
  p.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.5" fill="${DOSHA[k].color}" stroke="var(--card)" stroke-width="1.5"/>`);
 });
 p.push("</svg>");
 $("radar").innerHTML=p.join("");
 $("diffTable").innerHTML=`<table class="diff mono">
  <tr><th>ドーシャ</th><th>基準値</th><th>現在値</th><th>差分</th></tr>
  ${["V","P","K"].map(k=>{
   const diff=cur[k]-base[k];
   return `<tr><td><b style="color:${DOSHA[k].color}">${k}</b> ${DOSHA[k].name}</td><td>${base[k]}%</td><td>${cur[k]}%</td><td><b>${diff>0?"+"+diff:diff}%</b></td></tr>`;
  }).join("")}
 </table>`;
 renderPrakritiType();
}
function renderQuestions(){
 $("questions").innerHTML=PRAKRITI_QUESTIONS.map((q,qi)=>`
  <div class="q"><p><span class="mono">Q${qi+1}.</span> ${esc(q.q)}</p>
   <div class="opts">
    ${q.options.map((o,oi)=>`<button data-q="${qi}" data-o="${oi}" class="${answers[qi]===oi?"active":""}">${esc(o.t)}</button>`).join("")}
   </div>
  </div>`).join("");
 $("questions").querySelectorAll("button").forEach(btn=>{
  btn.addEventListener("click",()=>{
   answers[Number(btn.dataset.q)]=Number(btn.dataset.o);
   renderQuestions();
  });
 });
 const done=answers.filter(a=>a!==null).length;
 $("qProgress").textContent=`回答済み ${done} / ${PRAKRITI_QUESTIONS.length} 問`+(done<PRAKRITI_QUESTIONS.length?"（未回答は均等として計算します）":"");
}
function prakritiTypeName(counts){
 const order=["V","P","K"].map(k=>[k,counts[k]]).sort((a,b)=>b[1]-a[1]);
 const max=order[0][1],min=order[2][1];
 if(max-min<=1)return "トライドーシャ型（均衡）";
 if(order[0][1]-order[1][1]<=1)
  return "デュアル型（"+DOSHA[order[0][0]].en+"-"+DOSHA[order[1][0]].en+"型）";
 return "単一優勢型（"+DOSHA[order[0][0]].en+"優勢型）";
}
function renderPrakritiType(){
 const el=$("prakritiType"); if(!el)return;
 const counts={V:state.prakriti.V/10,P:state.prakriti.P/10,K:state.prakriti.K/10};
 const name=state.prakritiType||prakritiTypeName(counts);
 el.innerHTML="複合体質判定：<b>"+esc(name)+"</b>"+
  '<span class="note">（基準値 V'+state.prakriti.V+" / P"+state.prakriti.P+" / K"+state.prakriti.K+"。一般的な目安です）</span>";
}
function savePrakriti(){
 const counts={V:0,P:0,K:0};
 answers.forEach((a,qi)=>{
  if(a===null){counts.V+=1/3;counts.P+=1/3;counts.K+=1/3;}
  else counts[PRAKRITI_QUESTIONS[qi].options[a].d]+=1;
 });
 const total=PRAKRITI_QUESTIONS.length;
 let V=Math.round(counts.V/total*100),P=Math.round(counts.P/total*100),K=100-V-P;
 state.prakriti={V,P,K};
 state.prakritiType=prakritiTypeName(counts);
 save(); renderBalance();
 toast(`基準点を保存しました（V${V} / P${P} / K${K}・${state.prakritiType}）`);
}
/* ---- DRAVYA ---- */
function chipRow(el,values,current,onPick){
 el.innerHTML=values.map(v=>`<button class="chip ${v===current?"active":""}" data-v="${esc(v)}">${esc(v)}</button>`).join("");
 el.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>onPick(b.dataset.v)));
}
function effectText(d){
 const mark=v=>v===-1?"−鎮静":(v===1?"＋増加":"±中立");
 return `<b>V</b> ${mark(d.doshaEffect.v)}　<b>P</b> ${mark(d.doshaEffect.p)}　<b>K</b> ${mark(d.doshaEffect.k)}`;
}
function renderDravya(){
 const dom=dominant(doshaScores(state.sliders));
 $("matchNote").textContent=`現在は${DOSHA[dom].name}（${dom}）が最も高まっています。${dom}を鎮静する品目に MATCH バッジが付きます。`;
 chipRow($("catChips"),["すべて","スパイス","飲み物","食材・料理","ハーブ"],filters.cat,v=>{filters.cat=v;renderDravya();});
 chipRow($("viryaChips"),["すべて","温性","冷性","平性"],filters.virya,v=>{filters.virya=v;renderDravya();});
 chipRow($("rasaChips"),["すべて","甘","酸","塩","辛","苦","渋"],filters.rasa,v=>{filters.rasa=v;renderDravya();});
 const q=filters.q.trim().toLowerCase();
 const list=DRAVYA.filter(d=>{
  if(filters.cat!=="すべて"&&d.category!==filters.cat)return false;
  if(filters.virya!=="すべて"&&d.virya!==filters.virya)return false;
  if(filters.rasa!=="すべて"&&!d.rasas.includes(filters.rasa))return false;
  if(filters.matchOnly&&d.doshaEffect[dom.toLowerCase()]!==-1)return false;
  if(q&&!(d.name+" "+d.category+" "+d.usage+" "+d.agniNote).toLowerCase().includes(q))return false;
  return true;
 });
 $("dravyaList").innerHTML=
  `<p class="note">${list.length} 件</p>`+
  (list.length?list.map(d=>{
   const match=d.doshaEffect[dom.toLowerCase()]===-1;
   return `<div class="item">
    <h3>${esc(d.name)} ${match?'<span class="tag match mono">MATCH</span>':""}</h3>
    <div>${[d.category,d.virya,...d.rasas.map(r=>r+"味")].map(t=>`<span class="tag">${esc(t)}</span>`).join("")}</div>
    <div class="effect">${effectText(d)}</div>
    <p style="margin:4px 0"><b>アグニ：</b>${esc(d.agniNote)}</p>
    <p class="note" style="margin:2px 0">${esc(d.usage)}</p>
   </div>`;
  }).join(""):'<div class="card">条件に合う品目がありません。絞り込みを緩めてみてください。</div>');
}
/* ---- RITU ---- */
function renderRitu(){
 chipRow($("seasonChips"),SEASONS.map(s=>s.name),
  SEASONS.find(s=>s.id===state.env.season).name,
  v=>{state.env.season=SEASONS.find(s=>s.name===v).id;save();renderRitu();});
 const tempMap={cold:"寒",ok:"適",hot:"暑"},humMap={dry:"乾",ok:"適",wet:"湿"},windMap={weak:"弱",strong:"強"};
 chipRow($("tempChips"),Object.values(tempMap),tempMap[state.env.temp],
  v=>{state.env.temp=Object.keys(tempMap).find(k=>tempMap[k]===v);save();renderRitu();});
 chipRow($("humChips"),Object.values(humMap),humMap[state.env.hum],
  v=>{state.env.hum=Object.keys(humMap).find(k=>humMap[k]===v);save();renderRitu();});
 chipRow($("windChips"),Object.values(windMap),windMap[state.env.wind],
  v=>{state.env.wind=Object.keys(windMap).find(k=>windMap[k]===v);save();renderRitu();});

 const season=SEASONS.find(s=>s.id===state.env.season);
 const score={V:0,P:0,K:0};
 score[season.dosha]+=2;
 if(state.env.temp==="cold"){score.V+=1;score.K+=1;}
 if(state.env.temp==="hot"){score.P+=2;}
 if(state.env.hum==="dry"){score.V+=2;}
 if(state.env.hum==="wet"){score.K+=2;}
 if(state.env.wind==="strong"){score.V+=2;}
 const dom=dominant(score);
 const advice=[];
 if(state.env.temp==="cold")advice.push("室温は20〜22℃目安、首・手首・足首を温める服装に");
 if(state.env.temp==="hot")advice.push("室温は26〜28℃目安、涼しい素材と日陰を活用");
 if(state.env.temp==="ok")advice.push("室温は快適域を保ち、寒暖差に一枚羽織れる用意を");
 if(state.env.hum==="dry")advice.push("加湿と水分補給、温かい油分で乾燥を中和");
 if(state.env.hum==="wet")advice.push("除湿と軽い運動で重さを散らし、水分は温かく少量ずつ");
 if(state.env.hum==="ok")advice.push("湿度は40〜60%目安を保つ");
 if(state.env.wind==="strong")advice.push("風に長く当たらず、帰宅後は温かい飲み物で落ち着ける");
 advice.push("入浴はぬるめのお湯にゆっくり浸かり、就寝前の鎮静帯へつなげる");
 $("envResult").innerHTML=`
  <div class="neutral">
   <b>環境由来の上昇傾向：<span style="color:${DOSHA[dom].color}">${dom} ${DOSHA[dom].name}</span></b>
   <span class="mono small">（V${score.V} / P${score.P} / K${score.K}）</span>
   <p class="note" style="margin:6px 0">${esc(season.note)}</p>
   <ul style="margin:6px 0;padding-left:20px">${advice.map(a=>`<li>${esc(a)}</li>`).join("")}</ul>
  </div>`;
 chipRow($("protoChips"),PROTOCOLS.map(p=>p.name),
  PROTOCOLS.find(p=>p.id===state.proto).name,
  v=>{state.proto=PROTOCOLS.find(p=>p.name===v).id;save();renderRitu();});
 const proto=PROTOCOLS.find(p=>p.id===state.proto);
 $("protoBody").innerHTML=`<p class="note">${esc(proto.summary)}</p>`+
  proto.steps.map(s=>`<div class="proto-step"><span class="when mono">${esc(s[0])}</span><span><b>${esc(s[1])}</b>${esc(s[2])}</span></div>`).join("");
}
/* ---- LOG ---- */
function renderWeekly(){
 const el=$("weeklySummary"); if(!el)return;
 const since=Date.now()-7*24*60*60*1000;
 const week=state.logs.filter(l=>l.ts>=since);
 if(!week.length){
  el.innerHTML='<p class="note">直近7日間の記録はまだありません。NOWタブから保存すると、ここに平均と最頻アグニが表示されます。</p>';
  return;
 }
 const avg=id=>week.reduce((a,l)=>a+Number(l.sliders[id]),0)/week.length;
 const fmt=v=>(v>0?"+":"")+v.toFixed(1);
 const freq={}; week.forEach(l=>{freq[l.agni]=(freq[l.agni]||0)+1;});
 const topAgni=Object.keys(freq).sort((a,b)=>freq[b]-freq[a])[0];
 const agniLabel=(AGNI_STATES.find(a=>a.id===topAgni)||{}).label||"";
 el.innerHTML=
  '<div class="weekly-grid mono">'+
  '<div><span class="note">冷熱</span><b>'+fmt(avg("temp"))+'</b></div>'+
  '<div><span class="note">乾油</span><b>'+fmt(avg("moist"))+'</b></div>'+
  '<div><span class="note">軽重</span><b>'+fmt(avg("weight"))+'</b></div>'+
  '</div>'+
  '<p style="margin:8px 0 0">最頻アグニ：<b>'+esc(topAgni)+'（'+esc(agniLabel)+'）</b>'+
  '<span class="note">　直近7日間 '+week.length+' 件の記録から</span></p>';
}
function renderLog(){
 renderWeekly();
 const logs=[...state.logs].sort((a,b)=>a.ts-b.ts);
 const shown=logs.slice(-logRange);
 /* sparkline */
 const W=460,H=170,padL=30,padR=14,padT=14,padB=24;
 const x=i=>shown.length<=1?W/2:padL+i*(W-padL-padR)/(shown.length-1);
 const y=v=>padT+(5-v)/10*(H-padT-padB);
 let p=[`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="3軸の推移グラフ">`];
 [-5,0,5].forEach(v=>{
  p.push(`<line x1="${padL}" y1="${y(v)}" x2="${W-padR}" y2="${y(v)}" stroke="var(--line)" stroke-width="${v===0?1.6:1}"/>`);
  p.push(`<text x="${padL-5}" y="${y(v)+4}" text-anchor="end" font-size="11" class="mono" style="fill:var(--sub)">${v>0?"+"+v:v}</text>`);
 });
 if(shown.length){
  const styles={temp:'stroke="var(--p)" stroke-width="2.5"',
   moist:'stroke="var(--v)" stroke-width="2.5" stroke-dasharray="7 4"',
   weight:'stroke="var(--k)" stroke-width="2.5" stroke-dasharray="2 4"'};
  for(const a of AXES){
   const pts=shown.map((l,i)=>x(i).toFixed(1)+","+y(Number(l.sliders[a.id])).toFixed(1)).join(" ");
   p.push(`<polyline points="${pts}" fill="none" ${styles[a.id]} stroke-linejoin="round"/>`);
   shown.forEach((l,i)=>{
    p.push(`<circle cx="${x(i).toFixed(1)}" cy="${y(Number(l.sliders[a.id])).toFixed(1)}" r="3" fill="var(--card)" stroke="var(--text)" stroke-width="1.2"/>`);
   });
  }
  p.push(`<text x="${padL}" y="${H-6}" font-size="10.5" class="mono" style="fill:var(--sub)">${fmtDateTime(shown[0].ts)}</text>`);
  p.push(`<text x="${W-padR}" y="${H-6}" text-anchor="end" font-size="10.5" class="mono" style="fill:var(--sub)">${fmtDateTime(shown[shown.length-1].ts)}</text>`);
 }else{
  p.push(`<text x="${W/2}" y="${H/2}" text-anchor="middle" font-size="13" style="fill:var(--sub)">まだ記録がありません。NOWタブから保存するか、サンプルデータを読み込んでください。</text>`);
 }
 p.push("</svg>");
 $("spark").innerHTML=p.join("");
 const agniMark={Sama:"S 安定",Vishama:"V 不安定",Tikshna:"T 過剰",Manda:"M 低下"};
 $("agniBar").innerHTML=shown.length
  ? shown.map(l=>`<span class="agni-badge" title="${esc(l.agni)}">${esc(agniMark[l.agni]||l.agni)}</span>`).join("")
  : '<span class="note">—</span>';
 const desc=[...state.logs].sort((a,b)=>b.ts-a.ts);
 $("logList").innerHTML=desc.length?desc.map(l=>{
  const s=doshaScores(l.sliders),dom=dominant(s);
  return `<div class="log-item">
   <div class="top"><b class="mono">${fmtDateTime(l.ts)}</b>
    <button class="del" data-del="${l.ts}">削除</button></div>
   <div class="mono" style="font-size:13px">冷熱 ${l.sliders.temp>0?"+"+l.sliders.temp:l.sliders.temp} ／ 乾油 ${l.sliders.moist>0?"+"+l.sliders.moist:l.sliders.moist} ／ 軽重 ${l.sliders.weight>0?"+"+l.sliders.weight:l.sliders.weight}</div>
   <div class="note">アグニ：${esc(l.agni)}　優勢：<b style="color:${DOSHA[dom].color}">${dom} ${DOSHA[dom].name}</b> <span class="mono">(V${s.V}/P${s.P}/K${s.K})</span></div>
   ${l.memo?`<div>${esc(l.memo)}</div>`:""}
  </div>`;
 }).join(""):'<div class="card">履歴はまだありません。</div>';
 $("logList").querySelectorAll("[data-del]").forEach(btn=>{
  btn.addEventListener("click",()=>{
   const ts=Number(btn.dataset.del);
   state.logs=state.logs.filter(l=>l.ts!==ts);
   save(); renderLog(); toast("記録を削除しました");
  });
 });
 $("pwaStatus").textContent=`VERSION ${APP_VERSION} / CACHE ${CACHE_NAME} / LOGS ${state.logs.length}件`;
}
/* ---- data management ---- */
function exportJSON(){
 const payload={app:"AGNI/GUNA",version:3,exportedAt:new Date().toISOString(),
  prakriti:state.prakriti,logs:state.logs,
  settings:{theme:state.theme,sliders:state.sliders,agni:state.agni,env:state.env,proto:state.proto,seasonShift:state.seasonShift,prakritiType:state.prakritiType,metaphorMode:state.metaphorMode,lessonIndex:state.lessonIndex,lessonDone:state.lessonDone}};
 const d=new Date();
 const name=`agni-guna-backup-${d.getFullYear()}${String(d.getMonth()+1).padStart(2,"0")}${String(d.getDate()).padStart(2,"0")}.json`;
 const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});
 const a=document.createElement("a");
 a.href=URL.createObjectURL(blob); a.download=name;
 document.body.appendChild(a); a.click(); a.remove();
 setTimeout(()=>URL.revokeObjectURL(a.href),2000);
 $("dataMsg").textContent=`${name} を書き出しました。`;
}
function importJSON(file){
 const reader=new FileReader();
 reader.onload=()=>{
  try{
   const data=JSON.parse(String(reader.result));
   if(!data||typeof data!=="object") throw new Error("形式が違います");
   const merged={
    theme:data.settings&&data.settings.theme,
    sliders:data.settings&&data.settings.sliders,
    agni:data.settings&&data.settings.agni,
    env:data.settings&&data.settings.env,
    proto:data.settings&&data.settings.proto,
    seasonShift:data.settings&&data.settings.seasonShift,
    prakritiType:data.settings&&data.settings.prakritiType,
    metaphorMode:data.settings&&data.settings.metaphorMode,
    lessonIndex:data.settings&&data.settings.lessonIndex,
    lessonDone:data.settings&&data.settings.lessonDone,
    prakriti:data.prakriti,
    logs:data.logs
   };
   if(!Array.isArray(data.logs)&&!data.prakriti) throw new Error("ログもプラクリティも含まれていません");
   state=sanitize(merged);
   save(); applyTheme(); renderAll();
   $("dataMsg").textContent=`復元しました（ログ ${state.logs.length} 件）。`;
   toast("データを復元しました");
  }catch(e){
   $("dataMsg").textContent="インポートできませんでした："+e.message;
  }
 };
 reader.onerror=()=>{$("dataMsg").textContent="ファイルを読めませんでした。";};
 reader.readAsText(file);
}
function loadSamples(){
 const now=Date.now();
 const samples=[
  [-6,9,-2,-3,-2,"Vishama","寒くて乾燥。手足が冷えた"],
  [-5,12,-1,-2,-1,"Vishama","白湯と生姜湯で少し回復"],
  [-4,13,0,-1,0,"Sama","メイン食を昼に寄せた"],
  [-3,15,1,0,1,"Sama","午後の集中がよかった"],
  [-2,20,0,1,2,"Manda","夕食が重く、食後に眠気"],
  [-1,11,0,0,0,"Sama","キチャリで軽めに調整"],
  [0,8,-1,-1,-1,"Sama","朝の白湯と軽い運動"]
 ];
 const base=new Date(); base.setMinutes(0,0,0);
 samples.forEach(s=>{
  const d=new Date(base); d.setDate(d.getDate()+s[0]); d.setHours(s[1]);
  state.logs.push({ts:d.getTime()+Math.floor(Math.random()*1000),
   sliders:{temp:s[2],moist:s[3],weight:s[4]},agni:s[5],memo:s[6]});
 });
 void now;
 save(); renderLog();
 $("dataMsg").textContent="サンプルログを7件追加しました。";
 toast("サンプルデータを読み込みました");
}
/* ---- GUIDE (beginner) ---- */
let guideTerm=0;
function guideArt(kind){
 const common='fill="none" stroke-linecap="round" stroke-linejoin="round"';
 const arts={
  wind:`<path d="M12 34h34a10 10 0 1 0-10-13" stroke="var(--v)" stroke-width="5" ${common}/><path d="M8 52h46a11 11 0 1 1-11 14" stroke="var(--v)" stroke-width="5" stroke-dasharray="9 6" ${common}/><path d="M18 70h24" stroke="var(--text)" stroke-width="4" ${common}/>`,
  fire:`<path d="M50 8c5 17 24 24 24 43a24 24 0 1 1-48 0c0-10 6-16 11-24 2 7 6 11 11 13-3-11-1-22 2-32z" fill="var(--p)" opacity=".9"/><path d="M50 48c4 8 12 12 12 21a12 12 0 1 1-24 0c0-8 7-13 12-21z" fill="var(--card)"/>`,
  water:`<path d="M50 8c12 20 26 34 26 52a26 26 0 1 1-52 0c0-18 14-32 26-52z" fill="var(--k)" opacity=".88"/><path d="M34 66c8 7 24 7 32 0" stroke="var(--card)" stroke-width="5" ${common}/><path d="M28 82h44" stroke="var(--k)" stroke-width="4" stroke-dasharray="3 7" ${common}/>`,
  sun:`<circle cx="50" cy="50" r="19" fill="var(--p)"/><g stroke="var(--p)" stroke-width="5" ${common}><path d="M50 10v12M50 78v12M10 50h12M78 50h12M22 22l8 8M70 70l8 8M78 22l-8 8M30 70l-8 8"/></g>`,
  moon:`<path d="M68 12a38 38 0 1 0 20 62A44 44 0 0 1 68 12z" fill="var(--v)"/><path d="M76 20l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" fill="var(--p)"/>`,
  pot:`<path d="M24 42h52l-5 38a8 8 0 0 1-8 7H37a8 8 0 0 1-8-7z" fill="var(--chip)" stroke="var(--text)" stroke-width="4"/><path d="M18 42h64" stroke="var(--text)" stroke-width="6" ${common}/><path d="M50 12c3 8 12 11 12 20a12 12 0 1 1-24 0c0-6 4-9 7-14 1 4 3 6 5 7-1-5-1-9 0-13z" fill="var(--p)"/><path d="M34 62h32" stroke="var(--k)" stroke-width="4" stroke-dasharray="8 6" ${common}/>`,
  tongue:`<path d="M28 16h44v34c0 24-10 38-22 38S28 74 28 50z" fill="var(--p)" opacity=".82"/><path d="M50 24v48" stroke="var(--card)" stroke-width="5" ${common}/><circle cx="39" cy="42" r="3" fill="var(--card)"/><circle cx="61" cy="42" r="3" fill="var(--card)"/><circle cx="50" cy="62" r="3" fill="var(--card)"/>`,
  spice:`<path d="M28 58h44l-6 24H34z" fill="var(--chip)" stroke="var(--text)" stroke-width="4"/><path d="M24 58h52" stroke="var(--text)" stroke-width="6" ${common}/><circle cx="38" cy="42" r="9" fill="var(--p)"/><circle cx="55" cy="34" r="10" fill="var(--k)"/><circle cx="68" cy="46" r="8" fill="var(--v)"/><path d="M55 24c2-8 8-12 15-13-1 8-6 13-15 13z" fill="var(--k)"/>`,
  leaf:`<path d="M82 16C48 18 22 38 20 76c38-2 60-26 62-60z" fill="var(--k)" opacity=".9"/><path d="M26 74C42 52 60 36 78 22" stroke="var(--card)" stroke-width="5" ${common}/>`,
  scale:`<path d="M50 14v62M28 84h44" stroke="var(--text)" stroke-width="5" ${common}/><path d="M18 28h64" stroke="var(--text)" stroke-width="5" ${common}/><path d="M18 28L6 52h24zM82 28L70 52h24z" fill="var(--chip)" stroke="var(--v)" stroke-width="4"/><circle cx="50" cy="14" r="6" fill="var(--p)"/>`,
  gauge:`<path d="M16 72a40 40 0 0 1 68 0" fill="none" stroke="var(--line)" stroke-width="12"/><path d="M16 72a40 40 0 0 1 24-35" fill="none" stroke="var(--v)" stroke-width="12"/><path d="M60 37a40 40 0 0 1 24 35" fill="none" stroke="var(--p)" stroke-width="12"/><path d="M50 72L66 42" stroke="var(--text)" stroke-width="6" ${common}/><circle cx="50" cy="72" r="7" fill="var(--text)"/>`,
  seed:`<path d="M50 88V52" stroke="var(--k)" stroke-width="6" ${common}/><path d="M50 54C34 54 24 42 23 24c18 1 28 12 27 30zM50 46c0-18 10-29 27-31 0 18-10 29-27 31z" fill="var(--k)" opacity=".9"/><path d="M24 88h52" stroke="var(--text)" stroke-width="5" stroke-dasharray="8 6" ${common}/>`,
  wave:`<path d="M8 38c12-14 24-14 36 0s24 14 36 0 12-10 12-6" stroke="var(--v)" stroke-width="6" ${common}/><path d="M8 64c12-14 24-14 36 0s24 14 36 0 12-10 12-6" stroke="var(--k)" stroke-width="6" stroke-dasharray="10 6" ${common}/>`,
  cloud:`<path d="M28 76a18 18 0 0 1-2-36 26 26 0 0 1 49-6 18 18 0 0 1-3 42z" fill="var(--chip)" stroke="var(--v)" stroke-width="4"/><path d="M34 88h32" stroke="var(--sub)" stroke-width="4" stroke-dasharray="3 7" ${common}/>`,
  thermo:`<path d="M44 12a8 8 0 0 1 16 0v48a18 18 0 1 1-16 0z" fill="var(--chip)" stroke="var(--text)" stroke-width="4"/><path d="M52 34v38" stroke="var(--p)" stroke-width="8" ${common}/><circle cx="52" cy="76" r="10" fill="var(--p)"/><path d="M68 28h12M68 44h12" stroke="var(--sub)" stroke-width="4" ${common}/>`,
  seasons:`<circle cx="50" cy="50" r="34" fill="none" stroke="var(--line)" stroke-width="10"/><path d="M50 16a34 34 0 0 1 30 17" fill="none" stroke="var(--k)" stroke-width="10"/><path d="M80 33a34 34 0 0 1-13 43" fill="none" stroke="var(--p)" stroke-width="10"/><path d="M67 76a34 34 0 0 1-40 3" fill="none" stroke="var(--v)" stroke-width="10" stroke-dasharray="8 5"/><circle cx="50" cy="50" r="8" fill="var(--text)"/>`,
  weather:`<circle cx="34" cy="32" r="15" fill="var(--p)"/><path d="M34 74a16 16 0 0 1-1-32 23 23 0 0 1 43-5 16 16 0 0 1-2 37z" fill="var(--chip)" stroke="var(--v)" stroke-width="4"/><path d="M38 84l-4 8M56 84l-4 8M74 84l-4 8" stroke="var(--v)" stroke-width="4" ${common}/>`,
  bath:`<path d="M14 52h72l-7 28a8 8 0 0 1-8 6H29a8 8 0 0 1-8-6z" fill="var(--chip)" stroke="var(--text)" stroke-width="4"/><path d="M24 52V28a12 12 0 0 1 24 0" fill="none" stroke="var(--v)" stroke-width="5"/><path d="M58 34c4-6 4-10 0-16M74 34c4-6 4-10 0-16" stroke="var(--p)" stroke-width="4" ${common}/><path d="M28 68h44" stroke="var(--k)" stroke-width="4" stroke-dasharray="8 6" ${common}/>`,
  clock:`<circle cx="50" cy="50" r="38" fill="var(--chip)" stroke="var(--text)" stroke-width="4"/><path d="M50 50V28M50 50l16 10" stroke="var(--p)" stroke-width="6" ${common}/><circle cx="50" cy="50" r="5" fill="var(--text)"/><path d="M50 16v7M50 77v7M16 50h7M77 50h7" stroke="var(--sub)" stroke-width="4" ${common}/>`,
  book:`<path d="M22 18h28v64H22zM50 18h28v64H50z" fill="var(--chip)" stroke="var(--text)" stroke-width="4"/><path d="M30 34h12M30 48h12M58 34h12M58 48h12" stroke="var(--sub)" stroke-width="4" ${common}/><path d="M50 18v64" stroke="var(--p)" stroke-width="4"/>`
 };
 return `<svg viewBox="0 0 100 100" role="img" aria-hidden="true">${arts[kind]||arts.leaf}</svg>`;
}
function guideHero(){
 return `<svg viewBox="0 0 340 190" role="img" aria-label="風・火・水と消化の火、性質の計器の図">
  <circle cx="170" cy="92" r="72" fill="none" stroke="var(--line)" stroke-width="2" stroke-dasharray="5 7"/>
  <circle cx="170" cy="38" r="34" fill="var(--chip)" stroke="var(--v)" stroke-width="2" stroke-dasharray="7 5"/>
  <g transform="translate(138,6) scale(.64)">${guideArt("wind").replace(/<svg[^>]*>|<\/svg>/g,"")}</g>
  <text x="170" y="82" text-anchor="middle" font-size="13" font-weight="800" fill="var(--v)">V 風</text>
  <circle cx="96" cy="128" r="34" fill="var(--chip)" stroke="var(--p)" stroke-width="2"/>
  <g transform="translate(64,96) scale(.64)">${guideArt("fire").replace(/<svg[^>]*>|<\/svg>/g,"")}</g>
  <text x="96" y="174" text-anchor="middle" font-size="13" font-weight="800" fill="var(--p)">P 火</text>
  <circle cx="244" cy="128" r="34" fill="var(--chip)" stroke="var(--k)" stroke-width="2" stroke-dasharray="2 5"/>
  <g transform="translate(212,96) scale(.64)">${guideArt("water").replace(/<svg[^>]*>|<\/svg>/g,"")}</g>
  <text x="244" y="174" text-anchor="middle" font-size="13" font-weight="800" fill="var(--k)">K 水・土</text>
  <circle cx="170" cy="112" r="27" fill="var(--card)" stroke="var(--text)" stroke-width="2"/>
  <g transform="translate(143,85) scale(.54)">${guideArt("pot").replace(/<svg[^>]*>|<\/svg>/g,"")}</g>
  <text x="170" y="151" text-anchor="middle" font-size="11" font-weight="800" fill="var(--text)">アグニ</text>
 </svg>`;
}
function renderGuide(){
 const root=$("guideRoot"); if(!root)return;
 const metaphor=GUIDE_METAPHORS.find(m=>m.id===state.metaphorMode)||GUIDE_METAPHORS[0];
 const lessonIndex=Math.max(0,Math.min(GUIDE_LESSONS.length-1,state.lessonIndex));
 const lesson=GUIDE_LESSONS[lessonIndex];
 const term=GUIDE_GLOSSARY[Math.max(0,Math.min(GUIDE_GLOSSARY.length-1,guideTerm))];
 root.innerHTML=`
 <div class="card guide-hero">
  ${guideHero()}
  <p class="guide-lead"><b>アーユルヴェーダは、傾きを測って少し調整する知恵です。</b></p>
  <p class="note">風・火・水と土の3つの傾向（ドーシャ）、消化の火（アグニ）、性質の傾き（グナ）。この3つが分かれば、このアプリの計器が読めるようになります。</p>
 </div>

 <h2>まず3つの考え方<span class="en">BASICS</span></h2>
 <div class="guide-grid">
  ${GUIDE_CONCEPTS.map(c=>`<article class="guide-card">
   <div class="guide-illus"><div class="art">${guideArt(c.icon)}</div><div class="meta"><b>${esc(c.title)}</b><span class="mono">${esc(c.en)}</span></div></div>
   ${c.lines.map(l=>`<p>${esc(l)}</p>`).join("")}
  </article>`).join("")}
 </div>

 <h2>ドーシャって何？<span class="en">THREE DOSHAS</span></h2>
 <div class="guide-grid">
  ${GUIDE_DOSHA_CARDS.map(d=>`<article class="guide-card dosha-${d.id.toLowerCase()}">
   <div class="guide-illus"><div class="art">${guideArt(d.icon)}</div><div class="meta"><b><span class="guide-badge ${d.id.toLowerCase()}">${d.id}</span>${esc(d.title)}</b><span>${esc(d.elements)}／${esc(d.qualities)}</span></div></div>
   <p><b>${esc(d.metaphor)}</b></p>
   ${d.lines.map(l=>`<p>${esc(l)}</p>`).join("")}
   <p class="note">${esc(d.balance)}</p>
  </article>`).join("")}
 </div>

 <h2>用語ミニ辞典<span class="en">GLOSSARY 15</span></h2>
 <div class="card">
  <div class="chips" id="guideTermChips">
   ${GUIDE_GLOSSARY.map((g,i)=>`<button class="chip ${i===guideTerm?"active":""}" data-term="${i}" aria-pressed="${i===guideTerm}">${esc(g.term)}</button>`).join("")}
  </div>
  <div class="glossary-detail">
   <div class="art">${guideArt(term.icon)}</div>
   <div><b>${esc(term.term)}</b> <span class="small mono">${esc(term.reading)}</span><p style="margin:5px 0 0">${esc(term.text)}</p></div>
  </div>
 </div>

 <h2>比喩モード<span class="en">METAPHOR</span></h2>
 <div class="card">
  <div class="chips" id="guideMetaphorChips">
   ${GUIDE_METAPHORS.map(m=>`<button class="chip ${m.id===metaphor.id?"active":""}" data-metaphor="${m.id}" aria-pressed="${m.id===metaphor.id}">${esc(m.name)}</button>`).join("")}
  </div>
  <div class="guide-illus"><div class="art">${guideArt(metaphor.icon)}</div><div class="meta"><b>${esc(metaphor.title)}</b><span>比喩は理解のための例えです</span></div></div>
  <div class="metaphor-rows">
   ${metaphor.rows.map(r=>`<div class="metaphor-row"><b>${esc(r[0])}</b><span>${esc(r[1])}</span></div>`).join("")}
  </div>
 </div>

 <h2>1日のはじまりガイド<span class="en">A DAY</span></h2>
 <div class="card">
  ${GUIDE_DAY.map(d=>`<div class="day-row">
   <div class="art">${guideArt(d.icon)}</div>
   <div><span class="time">${esc(d.time)}</span> <span class="guide-badge ${d.dosha.toLowerCase()}">${d.dosha}</span><b>${esc(d.title)}</b><p>${esc(d.text)}</p></div>
  </div>`).join("")}
  <p class="note">時刻は目安です。NOWタブの季節補正で、日の出に合わせて境界をずらせます。</p>
 </div>

 <h2>初心者コース<span class="en">COURSE 5 MIN</span></h2>
 <div class="card">
  <div class="lesson-head"><div class="art">${guideArt(lesson.icon)}</div>
   <div><span class="small mono">LESSON ${lessonIndex+1} / ${GUIDE_LESSONS.length}</span><b style="display:block;font-size:18px">${esc(lesson.title)}</b></div>
  </div>
  <div class="progress-track" aria-label="コース進捗"><div class="progress-fill" style="width:${Math.round((state.lessonDone||0)/GUIDE_LESSONS.length*100)}%"></div></div>
  <p>${esc(lesson.body)}</p>
  <div class="neutral"><b>覚える1行：</b>${esc(lesson.remember)}</div>
  ${state.lessonDone>=GUIDE_LESSONS.length?'<p class="note"><b>修了しました。</b>いつでも読み直せます。</p>':""}
  <div class="btn-row">
   <button class="btn" id="lessonPrev" ${lessonIndex===0?"disabled":""}>前へ</button>
   <button class="btn primary" id="lessonNext">${lessonIndex===GUIDE_LESSONS.length-1?"修了する":"次へ"}</button>
   <button class="btn" id="lessonJump" data-jump="${esc(lesson.jump)}">${esc(lesson.jumpLabel)}</button>
  </div>
 </div>

 <h2>数字で見るアーユルヴェーダ<span class="en">NUMBERS</span></h2>
 <div class="number-grid">
  ${GUIDE_NUMBERS.map(n=>`<div class="number-card">${guideArt(n.icon)}<span class="value">${esc(n.value)}</span><span class="label">${esc(n.label)}</span><span class="note">${esc(n.note)}</span></div>`).join("")}
 </div>

 <h2>よくある誤解<span class="en">MYTHS</span></h2>
 ${GUIDE_MYTHS.map(m=>`<article class="myth-card"><div class="myth">${esc(m.myth)}</div><p class="fact">${esc(m.fact)}</p></article>`).join("")}
 <p class="note">説明は一般的な目安です。診断・治療を目的とするものではありません。</p>`;
 root.querySelectorAll("[data-term]").forEach(b=>b.addEventListener("click",()=>{
  guideTerm=Number(b.dataset.term); renderGuide();
 }));
 root.querySelectorAll("[data-metaphor]").forEach(b=>b.addEventListener("click",()=>{
  state.metaphorMode=b.dataset.metaphor; save(); renderGuide();
 }));
 const prev=$("lessonPrev"),next=$("lessonNext"),jump=$("lessonJump");
 if(prev)prev.addEventListener("click",()=>{
  state.lessonIndex=Math.max(0,lessonIndex-1); save(); renderGuide();
 });
 if(next)next.addEventListener("click",()=>{
  state.lessonDone=Math.max(state.lessonDone||0,lessonIndex+1);
  state.lessonIndex=Math.min(GUIDE_LESSONS.length-1,lessonIndex+1);
  save(); renderGuide();
  if(state.lessonDone>=GUIDE_LESSONS.length)toast("初心者コースを修了しました");
 });
 if(jump)jump.addEventListener("click",()=>switchTab(jump.dataset.jump));
}

/* ---- tabs / theme / clock ---- */
function switchTab(name){
 document.querySelectorAll("section.tab").forEach(s=>s.classList.toggle("active",s.id==="tab-"+name));
 document.querySelectorAll("#tabbar button").forEach(b=>b.classList.toggle("active",b.dataset.tab===name));
 window.scrollTo({top:0});
 if(name==="guide")renderGuide();
 if(name==="balance")renderBalance();
 if(name==="dravya")renderDravya();
 if(name==="log")renderLog();
 if(name==="ritu")renderRitu();
}
function applyTheme(){
 if(state.theme==="dark")document.documentElement.dataset.theme="dark";
 else delete document.documentElement.dataset.theme;
}
function tickClock(){
 $("clock").textContent=fmtTime(new Date());
}
function renderAll(){
 renderDial(); renderPresets(); renderMorning(); renderSliders(); renderScores(); renderAgni(); renderRx();
 renderGuide(); renderBalance(); renderQuestions(); renderDravya(); renderRitu(); renderLog();
}
/* ---- init ---- */
function init(){
 applyTheme();
 renderAll();
 tickClock();
 setInterval(()=>{tickClock(); renderDeadlines(); if(previewBlock===null)renderDial();},60000);
 document.querySelectorAll("#tabbar button").forEach(b=>{
  b.addEventListener("click",()=>switchTab(b.dataset.tab));
 });
 $("themeToggle").addEventListener("click",()=>{
  state.theme=state.theme==="dark"?"light":"dark";
  save(); applyTheme(); renderGuide(); renderDial(); renderBalance();
 });
 $("backToNow").addEventListener("click",()=>{previewBlock=null;renderDial();renderRx();});
 $("saveLogBtn").addEventListener("click",()=>{
  state.logs.push({ts:Date.now(),sliders:{...state.sliders},agni:state.agni,
   memo:$("memoInput").value.trim()});
  save(); $("memoInput").value=""; renderLog();
  toast("LOGに保存しました");
 });
 $("savePrakritiBtn").addEventListener("click",savePrakriti);
 $("applyMorningBtn").addEventListener("click",applyMorning);
 $("cacheClearBtn").addEventListener("click",async()=>{
  try{
   if("caches" in window){
    const keys=await caches.keys();
    await Promise.all(keys.map(k=>caches.delete(k)));
   }
   if("serviceWorker" in navigator){
    const regs=await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map(r=>r.unregister()));
   }
  }catch(e){}
  location.reload();
 });
 $("searchInput").addEventListener("input",e=>{filters.q=e.target.value;renderDravya();});
 $("matchOnly").addEventListener("change",e=>{filters.matchOnly=e.target.checked;renderDravya();});
 document.querySelectorAll("#rangeChips .chip").forEach(ch=>{
  ch.addEventListener("click",()=>{
   logRange=Number(ch.dataset.range);
   document.querySelectorAll("#rangeChips .chip").forEach(c=>c.classList.toggle("active",c===ch));
   renderLog();
  });
 });
 $("exportBtn").addEventListener("click",exportJSON);
 $("importBtn").addEventListener("click",()=>$("importFile").click());
 $("importFile").addEventListener("change",e=>{
  if(e.target.files&&e.target.files[0])importJSON(e.target.files[0]);
  e.target.value="";
 });
 $("sampleBtn").addEventListener("click",loadSamples);
 $("resetBtn").addEventListener("click",()=>{
  if(!confirm("すべてのデータ（ログ・基準点・設定）を初期化します。よろしいですか？"))return;
  state=structuredClone(DEFAULTS);
  answers=new Array(PRAKRITI_QUESTIONS.length).fill(null);
  morningSel={tongue:null,stool:null,wake:null};
  previewBlock=null; guideTerm=0;
  save(); applyTheme(); renderAll();
  $("dataMsg").textContent="初期化しました。";
  toast("全データをリセットしました");
 });
 if("serviceWorker" in navigator){
  navigator.serviceWorker.register("./sw.js").catch(()=>{});
 }
}
document.addEventListener("DOMContentLoaded",init);
