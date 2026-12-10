/* הסכם מול הסכם — app v3. No framework; all charts are hand-built SVG. */
(function(){
"use strict";
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const NS = "http://www.w3.org/2000/svg";
const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;

function el(tag, props={}, kids=[]){
  const n = document.createElement(tag);
  for (const [k,v] of Object.entries(props||{})){
    if (v==null || v===false) continue;
    if (k==="class") n.className=v;
    else if (k==="text") n.textContent=v;
    else if (k==="html") n.innerHTML=v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v===true?"":v);
  }
  (Array.isArray(kids)?kids:[kids]).forEach(c=>{ if(c==null) return; n.appendChild(typeof c==="string"||typeof c==="number"?document.createTextNode(String(c)):c); });
  return n;
}
function sv(tag, attrs={}, kids=[]){
  const n=document.createElementNS(NS,tag);
  for (const [k,v] of Object.entries(attrs)) if(v!=null) n.setAttribute(k,v);
  (Array.isArray(kids)?kids:[kids]).forEach(c=>{ if(c==null) return; n.appendChild(typeof c==="string"||typeof c==="number"?document.createTextNode(String(c)):c); });
  return n;
}
const nf = new Intl.NumberFormat("he-IL",{maximumFractionDigits:1});
const fmt = v => v==null ? "לא נקוב" : nf.format(Math.round(v*10)/10);
const fmtB = v => nf.format(Math.round(v/100)/10); // millions → billions, 1 decimal
const bdi = (t, cls) => el("bdi", {class:cls||null, dir:"ltr"}, String(t));
const pct = (a,b) => Math.round((a-b)/b*100);
const sum = (arr, f=x=>x) => arr.reduce((s,x)=>s+(f(x)||0),0);

/* ---------- derived numbers (computed once, displayed everywhere) ---------- */
const NOSUM = ["סכום כולל","מתוך תקציב קיים"];
const isAnn = i => !NOSUM.includes(i.kind);
const annual22 = ITEMS22.filter(isAnn);
const annual26 = ITEMS26.filter(isAnn);
const T22 = sum(annual22, i=>i.amt);
const T26 = sum(annual26, i=>i.amt);
const H22 = sum(annual22.filter(i=>i.cat==="haredi"), i=>i.amt);
const YADD = ITEMS26.find(i=>i.n.includes("המוסדות התורניים")).amt;
const H26x = sum(annual26.filter(i=>i.cat==="haredi"&&!i.n.includes("המוסדות התורניים")), i=>i.amt);
const RIGHTS26 = sum(annual26.filter(i=>i.cat==="rights"), i=>i.amt);
const sgn = v => "\u200E"+(v>0?"+":"")+v+"%\u200E";
const YESH = HAREDI_EXEC[0];
const core = k => sum(HAREDI_EXEC, r=>r[k]);
const RATIO = T22/T26;

/* ---------- sources ---------- */
function srcLine(ids){
  if(!ids||!ids.length) return null;
  return el("p",{class:"src"},[ "מקור: ", ...ids.flatMap((id,i)=>{
    const s=SOURCES[id]; if(!s) return [];
    return [i?" · ":"", el("a",{href:s.u, target:"_blank", rel:"noopener"}, s.t)];
  })]);
}

/* ---------- count-up + reveal ---------- */
function countUp(node){
  const target=parseFloat(node.dataset.to), dec=+(node.dataset.dec||0);
  const f=new Intl.NumberFormat("he-IL",{minimumFractionDigits:dec,maximumFractionDigits:dec});
  if(REDUCED){ node.textContent=f.format(target); return; }
  const t0=performance.now(), dur=1300;
  const step=t=>{ const p=Math.min(1,(t-t0)/dur), e=1-Math.pow(1-p,3);
    node.textContent=f.format(target*e); if(p<1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const io = new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting) return;
  const t=e.target; io.unobserve(t);
  t.classList.add("in");
  $$("[data-to]", t).forEach(countUp);
  if(t.matches("[data-to]")) countUp(t);
}),{threshold:.2});
const watch = n => { io.observe(n); return n; };
const num = (v, dec=0, cls) => el("span",{class:"num "+(cls||""), "data-to":v, "data-dec":dec}, "0");

/* ======================================================
   HERO
   ====================================================== */
function hero(){
  const box=$("#heroStats");
  const S=[
    {k:"כסף שנקוב בהסכמים, בשנה", a:T22/1000, b:T26/1000, dec:1, u:"מיליארד ₪", note:`${annual22.length} סעיפים עם סכום מול ${annual26.length} · בלי תקציב הביטחון`, share:"total"},
    {k:"תקציב הישיבות", a:YESH.y23, b:YESH.c26, u:"מיליון ₪", la:"ביצוע 2023 (שיא)", lb:"2027: בסיס + 1.4 מיליארד", note:"הוויתור הכספי הגדול של 2026", share:"more"},
    {k:"דמוקרטיה, שוויון וזכויות, בשנה", a:0, b:RIGHTS26, u:"מיליון ₪", note:"מנהלת הדמוקרטיה, אגף הלהט״ב, שוויון מגדרי", share:"rights"},
    {k:"תנאי לתקציב", ta:"חוק-יסוד: לימוד תורה", tb:"חוק-יסוד: השירות", note:"מה צריך לעבור בכנסת לפני התקציב", share:"condition"}
  ];
  S.forEach(s=>{
    const pair = s.ta
      ? el("div",{class:"pair txt"},[
          el("div",{class:"side s22"},[el("span",{class:"lab"},"2022"), el("b",{},s.ta)]),
          el("span",{class:"arrow","aria-hidden":"true"},"←"),
          el("div",{class:"side s26"},[el("span",{class:"lab"},"2026"), el("b",{},s.tb)])])
      : el("div",{class:"pair"},[
          el("div",{class:"side s22"},[el("span",{class:"lab"},s.la||"2022"), num(s.a,s.dec||0)]),
          el("span",{class:"arrow","aria-hidden":"true"},"←"),
          el("div",{class:"side s26"},[el("span",{class:"lab"},s.lb||"2026"), num(s.b,s.dec||0)])]);
    box.appendChild(watch(el("article",{class:"stat"},[
      el("h3",{},s.k), pair,
      el("p",{class:"unit"}, [s.u?s.u+" · ":"", s.note]),
      shareBtn(s.share)
    ])));
  });
}

/* ======================================================
   MONEY
   ====================================================== */
function envelopeChart(){
  const host=$("#envChart");
  const W=760,H=360,P={t:30,r:20,b:96,l:20}, max=8500;
  const svg=sv("svg",{viewBox:`0 0 ${W} ${H}`, role:"img", "aria-label":"כספים קואליציוניים שאושרו 2023–2024 מול 2026", style:"direction:ltr"});
  const groups=ENVELOPE, gw=(W-P.l-P.r)/groups.length;
  const y=v=>P.t+(H-P.t-P.b)*(1-v/max);
  [0,2000,4000,6000,8000].forEach(v=>{
    svg.appendChild(sv("line",{x1:P.l,x2:W-P.r,y1:y(v),y2:y(v),class:"grid"}));
    svg.appendChild(sv("text",{x:P.l, y:y(v)-4, class:"axis", "text-anchor":"start"}, v?nf.format(v/1000)+" מיליארד":"0"));
  });
  groups.forEach((g,gi)=>{
    const n=g.steps.length, bw=Math.min(64,(gw-40)/n), x0=W-P.r-gi*gw-(gw-n*bw-(n-1)*10)/2;
    g.steps.forEach((s,si)=>{
      const x=x0-(si+1)*bw-si*10, era=g.year.startsWith("2026")?"b26":"b22";
      if(s.v==null){
        svg.appendChild(sv("rect",{x, y:y(600), width:bw, height:y(0)-y(600), class:"bar null", rx:4}));
        svg.appendChild(sv("text",{x:x+bw/2,y:y(600)-8,class:"val small","text-anchor":"middle"}, s.note||"—"));
      } else {
        const r=sv("rect",{x, y:y(s.v), width:bw, height:y(0)-y(s.v), class:"bar grow "+era+(si?" dim":""), rx:4, style:`--d:${(gi*3+si)*90}ms`});
        r.appendChild(sv("title",{},`${g.year} · ${s.l}: ${nf.format(s.v)} מיליון ₪`));
        svg.appendChild(r);
        svg.appendChild(sv("text",{x:x+bw/2,y:y(s.v)-8,class:"val","text-anchor":"middle"}, nf.format(s.v/1000)));
      }
      wrapLabel(svg, s.l, x+bw/2, H-P.b+18, 11, bw+26);
    });
    svg.appendChild(sv("text",{x:x0-(n*bw+(n-1)*10)/2, y:H-8, class:"yr","text-anchor":"middle"}, g.year));
  });
  host.appendChild(watch(el("figure",{class:"chart"},[svg,
    el("figcaption",{},"מיליארדי ₪. 2023–2024: מעטפת הכספים הקואליציוניים שאושרה בהחלטות הממשלה. 2026: אין מעטפת — רק סכומים נקובים בהסכם."),
    srcLine(["dec241","calcut","wiki","umb","utj","dem","yahad","ib"])])));
}
function wrapLabel(svg, text, x, y, size, maxw){
  const words=text.split(" "), lines=[]; let cur="";
  const cw=size*0.55;
  words.forEach(w=>{ if((cur+" "+w).trim().length*cw>maxw && cur){ lines.push(cur); cur=w; } else cur=(cur+" "+w).trim(); });
  if(cur) lines.push(cur);
  lines.slice(0,3).forEach((l,i)=>svg.appendChild(sv("text",{x,y:y+i*(size+6),class:"lbl","text-anchor":"middle","font-size":size},l)));
}

function categoryChart(){
  const host=$("#catChart");
  const rows=Object.keys(CATS).map(k=>({k, l:CATS[k].l,
    a:sum(annual22.filter(i=>i.cat===k),i=>i.amt), b:sum(annual26.filter(i=>i.cat===k),i=>i.amt)}))
    .filter(r=>r.a||r.b).sort((x,y)=>(y.a+y.b)-(x.a+x.b));
  const max=Math.max(...rows.map(r=>Math.max(r.a,r.b)));
  const list=el("div",{class:"hbars", role:"list"});
  rows.forEach((r,i)=>{
    list.appendChild(el("div",{class:"hrow", role:"listitem"},[
      el("div",{class:"hl"},[el("span",{class:"dot",style:`background:${CATS[r.k].c}`}), r.l]),
      el("div",{class:"hb"},[
        el("div",{class:"track"},[el("i",{class:"fill f22",style:`--w:${r.a/max*100}%;--d:${i*60}ms`}), el("span",{class:"v"}, r.a? fmt(r.a):"—")]),
        el("div",{class:"track"},[el("i",{class:"fill f26",style:`--w:${r.b/max*100}%;--d:${i*60+30}ms`}), el("span",{class:"v"}, r.b? fmt(r.b):"—")])
      ])
    ]));
  });
  host.appendChild(watch(el("figure",{class:"chart"},[
    el("div",{class:"legend"},[el("span",{class:"k k22"},"הסכמי 2022"), el("span",{class:"k k26"},"הסכם 2026")]),
    list,
    el("figcaption",{},`מיליוני ₪ בשנה, לפי תחום. 2026: הסכומים לשנת 2027. סכומים רב-שנתיים חולקו לשנה; חד-פעמיים, «מתוך תקציב קיים» ותקציב הביטחון לא נכללו. סה״כ: ${fmt(T22)} ב-2022 מול ${fmt(T26)} ב-2026.`),
    srcLine(["agr37","sheet","umb","utj","dem","yahad","ib"])])));
}

function explorer(){
  const host=$("#explorer");
  const state={side:"all", cat:"all", q:""};
  const all=[...ITEMS22.map(i=>({...i,yr:"2022"})), ...ITEMS26.map(i=>({...i,yr:"2026"}))];
  const max=Math.max(...all.map(i=>i.amt));
  const seg=el("div",{class:"seg", role:"group","aria-label":"בחירת הסכם"},
    [["all","שני ההסכמים"],["2022","2022"],["2026","2026"]].map(([v,l])=>el("button",{type:"button","aria-pressed":v==="all"?"true":"false","data-v":v,onclick:e=>{state.side=v;$$("button",seg).forEach(b=>b.setAttribute("aria-pressed",b.dataset.v===v));draw();}},l)));
  const sel=el("select",{"aria-label":"סינון לפי תחום",onchange:e=>{state.cat=e.target.value;draw();}},
    [el("option",{value:"all"},"כל התחומים"), ...Object.entries(CATS).map(([k,c])=>el("option",{value:k},c.l))]);
  const inp=el("input",{type:"search",placeholder:"חיפוש: ישיבות, כבישים, מזון…","aria-label":"חיפוש סעיף",oninput:e=>{state.q=e.target.value.trim();draw();}});
  const count=el("p",{class:"count","aria-live":"polite"});
  const tbody=el("tbody");
  host.append(el("div",{class:"controls"},[seg,sel,inp]), count,
    el("div",{class:"tablewrap"},el("table",{class:"items"},[
      el("thead",{},el("tr",{},[el("th",{scope:"col"},"שנה"),el("th",{scope:"col"},"סיעה / סעיף"),el("th",{scope:"col"},"התחייבות"),el("th",{scope:"col"},"תחום"),el("th",{scope:"col",class:"r"},"מיליוני ₪")])),
      tbody])));
  function draw(){
    const rows=all.filter(i=>(state.side==="all"||i.yr===state.side)&&(state.cat==="all"||i.cat===state.cat)&&(!state.q||(i.n+i.q+i.p).includes(state.q)))
      .sort((a,b)=>b.amt-a.amt);
    tbody.replaceChildren(...rows.map(i=>el("tr",{class:"y"+i.yr},[
      el("td",{},el("span",{class:"yr y"+i.yr},i.yr)),
      el("td",{class:"p"},i.p),
      el("td",{},[el("b",{},i.n), el("q",{},i.q)]),
      el("td",{},el("span",{class:"chip",style:`--c:${CATS[i.cat].c}`},CATS[i.cat].l)),
      el("td",{class:"r"},[el("span",{class:"amt"},fmt(i.amt)), el("small",{},i.kind), el("i",{class:"mini",style:`--w:${Math.max(2,i.amt/max*100)}%`})])
    ])));
    const s=sum(rows.filter(isAnn),r=>r.amt);
    count.textContent=`${rows.length} סעיפים · ${fmt(s)} מיליון ₪ בשנה (בלי סכומים חד-פעמיים ו«מתוך תקציב קיים»)`;
  }
  draw();
  host.appendChild(el("div",{class:"unnamed"},[
    el("h4",{},"ב-2026 בלי סכום — ולכן לא בגרף"),
    el("ul",{},UNNAMED26.map(u=>el("li",{},[u.n," ",el("span",{class:"secref"},u.sec)])))
  ]));
}

/* ======================================================
   HAREDI
   ====================================================== */
function harediCharts(){
  const host=$("#harediCharts");
  const yrs=["y22","y23","y24","y25"], lab=["2022","2023","2024","2025"];
  HAREDI_EXEC.forEach((r,ri)=>{
    const W=340,H=210,P={t:26,r:34,b:34,l:34};
    const vals=[...yrs.map(k=>r[k]), r.c26].filter(v=>v!=null);
    const max=Math.max(...vals)*1.18, min=0;
    const xs=i=>W-P.r-(i*(W-P.l-P.r)/4);   // RTL: time flows right→left
    const y=v=>P.t+(H-P.t-P.b)*(1-(v-min)/(max-min));
    const svg=sv("svg",{viewBox:`0 0 ${W} ${H}`,role:"img","aria-label":`${r.n}: ביצוע 2022–2025 והתחייבות 2026`,style:"direction:ltr"});
    svg.appendChild(sv("line",{x1:P.l,x2:W-P.r,y1:y(0),y2:y(0),class:"grid"}));
    const pts=yrs.map((k,i)=>[xs(i),y(r[k])]);
    const path="M"+pts.map(p=>p.join(",")).join(" L");
    svg.appendChild(sv("path",{d:path,class:"line draw"}));
    pts.forEach((p,i)=>{
      svg.appendChild(sv("circle",{cx:p[0],cy:p[1],r:4.5,class:"pt"+(i===1?" peak":"")}));
      svg.appendChild(sv("text",{x:p[0],y:p[1]-10,class:"val small","text-anchor":"middle"},nf.format(Math.round(r[yrs[i]]))));
      svg.appendChild(sv("text",{x:p[0],y:H-10,class:"axis","text-anchor":"middle"},lab[i]));
    });
    const x26=xs(4);
    svg.appendChild(sv("text",{x:x26,y:H-10,class:"axis b","text-anchor":"middle"},"2027"));
    if(r.c26!=null){
      svg.appendChild(sv("line",{x1:pts[3][0],y1:pts[3][1],x2:x26,y2:y(r.c26),class:"commit"}));
      svg.appendChild(sv("circle",{cx:x26,cy:y(r.c26),r:7,class:"c26"}));
      svg.appendChild(sv("text",{x:x26,y:y(r.c26)-13,class:"val c","text-anchor":"middle"},nf.format(r.c26)));
    } else {
      svg.appendChild(sv("text",{x:x26,y:y(max*0.45),class:"val small muted","text-anchor":"middle"},"לא נקוב"));
    }
    const d23 = r.c26!=null ? pct(r.c26, r.y23) : null;
    host.appendChild(watch(el("figure",{class:"mini-chart"+(ri===0?" lead":"")},[
      el("h4",{},[r.n," ",el("span",{class:"code"},r.code)]),
      svg,
      el("figcaption",{},[
        `ביצוע בפועל, מיליוני ₪. הנקודה האחרונה (2027): ${r.c26note}. תקציב 2026 המאושר: ${fmt(r.b26)}.`,
        d23!=null? el("b",{class:"delta "+(d23<0?"neg":"pos")}, ` 2027 מול ביצוע 2023: ${sgn(d23)}`):null
      ])
    ])));
  });
  host.after(srcLine(["obudget","utj"]));

  // totals strip
  const st=$("#harediTotals");
  const T=[
    {l:"4 הסעיפים המרכזיים — ביצוע 2022", v:core("y22")},
    {l:"ביצוע 2023 (שיא)", v:core("y23")},
    {l:"ביצוע 2024", v:core("y24")},
    {l:"ביצוע 2025", v:core("y25")}
  ];
  st.append(...T.map((t,i)=>watch(el("div",{class:"tot"+(i===1?" hi":"")},[num(t.v,0), el("span",{},t.l)]))));

  // named commitments: haredi 2022 vs 2026
  const nc=$("#harediNamed");
  const rows=[
    {l:"ישיבות — תוספת שנקבעה בהסכם", a:null, an:"ערך נקודה ≥ 653 ₪ — בלי סכום כולל", b:YADD},
    {l:"כל יתר הסעיפים לחרדים, עם סכום", a:H22, b:H26x}
  ];
  nc.append(watch(el("div",{class:"vs"},rows.map(r=>el("div",{class:"vsrow"},[
    el("h4",{},r.l),
    el("div",{class:"vsv"},[
      el("div",{class:"s22"},[el("span",{class:"lab"},"הסכמי 2022"), r.a!=null?num(r.a,0):el("span",{class:"num muted sm"},r.an)]),
      el("div",{class:"s26"},[el("span",{class:"lab"},"הסכם 2026"), num(r.b,0)])
    ])
  ])))));
  nc.append(el("div",{class:"newlines"},[
    el("h4",{},"שורות חדשות שלא היו ב-2022"),
    el("ul",{},ITEMS26.filter(i=>/גני הילדים|סמינרים|צהרונים|ארגוני נוער|מתי״אות|קרן הסיוע|חנוך/.test(i.n)).map(i=>el("li",{},[el("span",{},i.n), el("b",{},fmt(i.amt))])))
  ]));
}

/* ======================================================
   PARTIES
   ====================================================== */
function parties(){
  const host=$("#parties"), tabs=$("#partyTabs");
  const render=yr=>{
    const P = yr==="2022"?PARTIES_22:PARTIES_26;
    const tot = sum(P,p=>p.seats||0);
    host.replaceChildren(
      el("p",{class:"seatsline"},[ yr==="2022"
        ? `קואליציה של ${FACTS.seats22} מנדטים · ${FACTS.parties22} הסכמים נפרדים · ${nf.format(FACTS.clauses22)} סעיפים`
        : `גוש של ${tot} מנדטים · הסכם גג (${FACTS.clauses26} סעיפים) + הסכם הצטרפות של יהדות התורה + 3 הסכמים נלווים`]),
      el("div",{class:"seats","aria-hidden":"true"}, P.flatMap((p,pi)=>Array.from({length:p.seats||0},()=>el("i",{class:"seat c"+pi,title:p.n})))),
      el("div",{class:"pcards"},P.map((p,pi)=>el("article",{class:"pcard"},[
        el("header",{},[el("span",{class:"sw c"+pi}), el("h3",{},p.n), p.seats?el("span",{class:"mand"},[bdi(p.seats)," מנדטים"]):el("span",{class:"mand muted"},"ללא ייצוג נפרד")]),
        el("p",{class:"role"},p.role),
        p.clauses?el("p",{class:"cl"},[bdi(nf.format(p.clauses))," סעיפים בהסכם"]):null,
        el("ul",{},p.key.map(k=>el("li",{},k)))
      ])))
    );
  };
  $$("button",tabs).forEach(b=>b.addEventListener("click",()=>{$$("button",tabs).forEach(x=>x.setAttribute("aria-pressed",x===b));render(b.dataset.y);}));
  render("2022");
  host.after(el("p",{class:"note"},"2026: המשרדים לפי נספח חלוקת התפקידים. מנדטים: תוצאות 27.10.2026."));
  host.parentElement.appendChild(srcLine(["sheet","agr37","umb","utj","dem","yahad","ib","roles","elect"]));
}

/* ======================================================
   SOCIETY
   ====================================================== */
function society(){
  const board=$("#socBoard"), host=$("#socRows"), filt=$("#socFilter");
  const counts=Object.fromEntries(Object.keys(VERDICTS).map(k=>[k,SOCIETY.filter(s=>s.v===k).length]));
  const maxc=Math.max(...Object.values(counts));
  board.append(...Object.entries(VERDICTS).map(([k,v],i)=>watch(el("div",{class:"vb v-"+k},[
    el("b",{},[num(counts[k],0)]), el("span",{class:"vl"},v.l), el("span",{class:"vd"},v.d),
    el("i",{class:"vbar",style:`--w:${counts[k]/maxc*100}%;--d:${i*80}ms`})
  ]))));
  const state={v:"all"};
  const chips=[["all","הכול"],...Object.entries(VERDICTS).map(([k,v])=>[k,v.l])];
  filt.append(...chips.map(([k,l])=>el("button",{type:"button",class:"fchip v-"+k,"aria-pressed":k==="all"?"true":"false","data-k":k,onclick:()=>{state.v=k;$$("button",filt).forEach(b=>b.setAttribute("aria-pressed",b.dataset.k===k));draw();}},l)));
  function draw(){
    const groups=Object.keys(SOC_GROUPS);
    host.replaceChildren(...groups.map(g=>{
      const rows=SOCIETY.filter(s=>s.g===g&&(state.v==="all"||s.v===state.v));
      if(!rows.length) return null;
      return el("section",{class:"sgroup"},[el("h3",{},SOC_GROUPS[g]),
        ...rows.map(s=>el("article",{class:"srow v-"+s.v},[
          el("header",{},[el("h4",{},s.t), el("span",{class:"vtag v-"+s.v},VERDICTS[s.v].l)]),
          el("div",{class:"cols"},[
            el("div",{class:"c22"},[el("span",{class:"lab"},"הסכמי 2022"), el("p",{},s.a), s.as?el("small",{},s.as):null]),
            el("div",{class:"c26"},[el("span",{class:"lab"},"הסכם 2026"), el("p",{},s.b), s.bs?el("small",{},s.bs):null])
          ])
        ]))]);
    }).filter(Boolean));
  }
  draw();
  host.after(srcLine(["agr37","sheet","umb","utj","dem"]));
}

/* ======================================================
   Q&A
   ====================================================== */
const CALC = {
  more(){ return tbl([
      ["","2022 (נתניהו)","2026 (איזנקוט)"],
      ["ישיבות — ביצוע 2023 / 2027 (בסיס 2026 + 1.4 מיליארד)", fmt(YESH.y23), fmt(YESH.c26)],
      ["ישיבות — ביצוע 2024 / 2027", fmt(YESH.y24), fmt(YESH.c26)],
      ["יתר הסעיפים לחרדים עם סכום (בשנה)", fmt(H22), fmt(H26x)]
    ], `ישיבות מול 2023: ${sgn(pct(YESH.c26,YESH.y23))}. מול 2024: ${sgn(pct(YESH.c26,YESH.y24))}. יתר הסעיפים: ${sgn(pct(H26x,H22))}.`); },
  total(){ return tbl([["","2022","2026"],["סעיפים עם סכום שנתי", annual22.length+" (+"+(ITEMS22.length-annual22.length)+" חד-פעמיים)", annual26.length+" (+"+(ITEMS26.length-annual26.length)+" חד-פעמיים / מתוך תקציב קיים)"],["סה״כ בשנה, מיליוני ₪", fmt(T22), fmt(T26)+" (2027)"]], `יחס: פי ${nf.format(Math.round(RATIO*10)/10)}.`); },
  where(){ const rows=Object.keys(CATS).map(k=>[CATS[k].l, sum(annual22.filter(i=>i.cat===k),i=>i.amt), sum(annual26.filter(i=>i.cat===k),i=>i.amt)]).filter(r=>r[1]||r[2]).sort((a,b)=>(b[1]+b[2])-(a[1]+a[2]));
    return tbl([["תחום","2022 (%)","2026 (%)"],...rows.map(r=>[r[0], Math.round(r[1]/T22*100)+"%", Math.round(r[2]/T26*100)+"%"])]); },
  exec(){ return tbl([["","אושר","אחרי עדכון"],["2023","5,699","קוצץ כמיליארד"],["2024","7,970","5,700 → 6,100"],["2026","אין מעטפת",nf.format(Math.round(T26))+" נקובים (2027)"]],"מיליוני ₪."); },
  settle(){ return tbl([["משרד ההתיישבות (04.52.13), ביצוע","מיליוני ₪"],["2022","203"],["2023","337"],["2024","289"],["2025","508"],["2026","המנהלת מבוטלת (§11(יז))"]]); }
};
function tbl(rows, foot){
  return el("div",{class:"calc"},[el("table",{},[
    el("thead",{},el("tr",{},rows[0].map(c=>el("th",{scope:"col"},String(c))))),
    el("tbody",{},rows.slice(1).map(r=>el("tr",{},r.map((c,i)=>el(i?"td":"th",{scope:i?null:"row"},String(c))))))
  ]), foot?el("p",{},foot):null]);
}
function qa(){
  const host=$("#qa");
  QAS.forEach((q,i)=>{
    host.appendChild(el("details",{class:"q", id:"q-"+q.id, open:i===0?true:null},[
      el("summary",{},[el("span",{class:"qn"},bdi(String(i+1).padStart(2,"0"))), el("span",{class:"qt"},q.q)]),
      el("div",{class:"qa-body"},[
        el("p",{class:"verdict"},q.verdict),
        el("p",{},q.a),
        q.calc?CALC[q.calc]():null,
        el("div",{class:"qa-foot"},[srcLine(q.src), shareBtn(q.id)])
      ])
    ]));
  });
}

/* ======================================================
   SHARE CARDS (canvas 1080×1350)
   ====================================================== */
const CARD = {
  total:{k:"הכסף", t:"כמה כסף נקבע בהסכמים, בשנה?", a:[fmtB(T22),"מיליארד ₪ · 2022"], b:[fmtB(T26),"מיליארד ₪ · 2027"], v:`פי ${nf.format(Math.round(RATIO*10)/10)} פחות כסף נקוב · בלי תקציב הביטחון`},
  more:{k:"החרדים", t:"כמה יקבלו הישיבות?", a:[nf.format(Math.round(YESH.y23)),"מיליון ₪ · ביצוע 2023 (שיא)"], b:[nf.format(Math.round(YESH.c26)),"מיליון ₪ · 2027: בסיס + 1.4 מיליארד"], v:`${sgn(pct(YESH.c26,YESH.y23))} מול השיא של ממשלת נתניהו`},
  rights:{k:"דמוקרטיה וזכויות", t:"כמה כסף לדמוקרטיה, שוויון וזכויות?", a:["0","מיליון ₪ נקובים · 2022"], b:[nf.format(Math.round(RIGHTS26)),"מיליון ₪ בשנה · 2026"], v:"מנהלת הדמוקרטיה, אגף הלהט״ב, הרשות לשוויון מגדרי"},
  condition:{k:"התנאי לתקציב", t:"מה צריך לעבור לפני התקציב?", a:["חוק-יסוד: לימוד תורה","2022"], b:["חוק-יסוד: השירות","2026 · בתוך 90 יום"], v:"התנאי התהפך", txt:true},
  price:{k:"דת ומדינה", t:"מה המחיר שאינו כסף?", a:["תיקון חוק איסור הפליה","2022"], b:["אותו תיקון + וטו בכתב","2026 · יהדות התורה"], v:"הפרדה מגדרית לא תיחשב הפליה — גם ב-2026", txt:true},
  where:{k:"הכסף", t:"לאן הולך הכסף הנקוב?", a:["ביטחון לאומי, בריאות","2022 · התחומים הגדולים"], b:["חינוך חרדי, רווחה","2026 · התחומים הגדולים"], v:"להתיישבות ביו״ש — אפס שקלים נקובים", txt:true},
  exec:{k:"ביצוע", t:"כספים קואליציוניים שאושרו", a:["5.7 / 7.97","מיליארד ₪ · 2023 / 2024"], b:["אין מעטפת","2026"], v:"בתקציב המלחמה של 2023 קוצץ כמיליארד בלבד", txt:true},
  settle:{k:"התיישבות", t:"מה קורה למנהלת ההתיישבות?", a:["508","מיליון ₪ · ביצוע 2025"], b:["מבוטלת","בתוך 30 יום · §11(יז)"], v:"ביטול החלטה 657 והשר הנוסף במשרד הביטחון"},
  courts:{k:"מערכת המשפט", t:"מה קורה למערכת המשפט?", a:["פסקת התגברות","2022 · בעדיפות מוחלטת"], b:["ועדת מומחים","2026 · בהסכמת כל הסיעות"], v:"ועוד 500 תקני פרקליטות ו-100 שופטים", txt:true},
  new:{k:"חדש ב-2026", t:"מה חדש לגמרי?", a:["14 יום","ועדת חקירה ממלכתית"], b:["90 יום","חוק-יסוד: השירות"], v:"12 התחייבויות שלא היו ב-2022", txt:true},
  clash:{k:"סתירות", t:"האם ההסכמים סותרים זה את זה?", a:["ברית זוגיות לבני זוג מאותו המין","הדמוקרטים"], b:["נישואין ומעמד אישי בסטטוס קוו","יהדות התורה · עם וטו"], v:"יהדות התורה: «אינה מחויבת» להסכמים הנלווים", txt:true},
  missing:{k:"שתיקה", t:"מה לא נמצא באף הסכם?", a:["נישואין אזרחיים","לא מופיע"], b:["ליבה כתנאי לתקצוב","לא מופיע"], v:"גם לא בהסכמים הנלווים", txt:true},
  size:{k:"הסכם מול הסכם", t:"כמה הסכמים יש?", a:["6 הסכמים","2022 · 1,780 סעיפים"], b:["גג + 4","2026 · רוב הכסף בהסכמים הנלווים"], v:"יהדות התורה חתמה על הסכם הצטרפות נפרד", txt:true}
};
function shareBtn(id){
  if(!CARD[id]) return null;
  return el("button",{type:"button",class:"share",onclick:()=>openShare(id),"aria-label":"שיתוף: "+CARD[id].t},[el("span",{"aria-hidden":"true"},"↗"),"שיתוף"]);
}
function wrap(ctx, text, maxW){
  const words=text.split(" "), lines=[]; let cur="";
  words.forEach(w=>{ const t=cur?cur+" "+w:w; if(ctx.measureText(t).width>maxW&&cur){lines.push(cur);cur=w;} else cur=t; });
  if(cur) lines.push(cur); return lines;
}
async function drawCard(id){
  await document.fonts.ready;
  const c=CARD[id], W=1080, H=1350, cv=document.createElement("canvas"); cv.width=W; cv.height=H;
  const x=cv.getContext("2d"); x.direction="rtl"; x.textAlign="right";
  x.fillStyle="#f7f3ea"; x.fillRect(0,0,W,H);
  x.fillStyle="#14213d"; x.fillRect(0,0,W,150);
  x.fillStyle="#f7f3ea"; x.font="700 40px 'Frank Ruhl Libre'"; x.fillText("הסכם מול הסכם",W-70,95);
  x.font="500 30px Heebo"; x.fillStyle="#e9c46a"; x.textAlign="left"; x.fillText(c.k,70,92); x.textAlign="right";
  x.fillStyle="#14213d"; x.font="900 66px 'Frank Ruhl Libre'";
  let y=280; wrap(x,c.t,W-140).slice(0,3).forEach(l=>{x.fillText(l,W-70,y); y+=82;});
  y+=40;
  const box=(cx,label,val,sub,col)=>{
    x.fillStyle=col; x.fillRect(cx-410,y,410,440);
    x.fillStyle="#fff"; x.textAlign="right"; x.font="500 30px Heebo"; x.fillText(label,cx-30,y+60);
    x.font=c.txt?"900 56px 'Frank Ruhl Libre'":"900 120px Heebo";
    const vl=wrap(x,val,350); let yy=y+(c.txt?190:230); vl.slice(0,3).forEach(l=>{x.fillText(l,cx-30,yy); yy+=c.txt?66:0;});
    x.font="400 30px Heebo"; let ys=y+360; wrap(x,sub,350).slice(0,2).forEach(l=>{x.fillText(l,cx-30,ys); ys+=38;});
  };
  box(W-70,"ממשלה 37 · נתניהו",c.a[0],c.a[1],"#b0603a");
  box(W-70-410-80,"ממשלה 38 · איזנקוט",c.b[0],c.b[1],"#1f6f78");
  x.fillStyle="#14213d"; x.textAlign="center"; x.font="700 64px Heebo"; x.fillText("←",W-70-410-40,y+240);
  y+=530; x.textAlign="right"; x.fillStyle="#14213d"; x.font="700 46px Heebo";
  wrap(x,c.v,W-140).slice(0,2).forEach(l=>{ if(y<H-200){x.fillText(l,W-70,y); y+=60;} });
  x.fillStyle="#d8cfbd"; x.fillRect(70,H-150,W-140,2);
  x.fillStyle="#555"; x.font="400 28px Heebo"; x.fillText("כל מספר עם מקור",W-70,H-95);
  x.textAlign="left"; x.fillStyle="#14213d"; x.font="700 30px Heebo"; x.fillText(SITE_URL.replace("https://",""),70,H-95);
  return cv;
}
async function openShare(id){
  const dlg=$("#shareDlg"), img=$("#shareImg"), c=CARD[id];
  const cv=await drawCard(id); const url=SITE_URL+"/#"+(QAS.some(q=>q.id===id)?"q-"+id:"top");
  img.src=cv.toDataURL("image/png"); img.alt=c.t+" — "+c.v;
  const text=`${c.t}\n2022: ${c.a[0]} ${c.a[1]}\n2026: ${c.b[0]} ${c.b[1]}\n${c.v}\n`;
  $("#shWa").href="https://wa.me/?text="+encodeURIComponent(text+url);
  $("#shX").href="https://twitter.com/intent/tweet?text="+encodeURIComponent(text)+"&url="+encodeURIComponent(url);
  $("#shFb").href="https://www.facebook.com/sharer/sharer.php?u="+encodeURIComponent(url);
  $("#shDl").onclick=()=>{ const a=el("a",{href:cv.toDataURL("image/png"),download:`coalition-${id}.png`}); document.body.appendChild(a); a.click(); a.remove(); };
  $("#shNative").onclick=async()=>{
    try{
      const blob=await new Promise(r=>cv.toBlob(r,"image/png"));
      const file=new File([blob],`coalition-${id}.png`,{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[file]})) await navigator.share({files:[file],text,url});
      else if(navigator.share) await navigator.share({title:c.t,text,url});
      else { await navigator.clipboard.writeText(text+url); $("#shNative").textContent="הקישור הועתק"; }
    }catch(e){}
  };
  $("#shNative").textContent=navigator.share?"שיתוף מהטלפון":"העתקת טקסט וקישור";
  dlg.showModal();
}

/* ======================================================
   FOOTER: unknowns + sources
   ====================================================== */
function method(){
  $("#unknowns").append(...UNKNOWNS.map(u=>el("li",{},u)));
  $("#sources").append(...Object.values(SOURCES).map(s=>el("li",{},el("a",{href:s.u,target:"_blank",rel:"noopener"},s.t))));
}

/* ---------- nav highlight ---------- */
function nav(){
  const links=$$(".nav a[href^='#']");
  const secs=links.map(a=>$(a.getAttribute("href"))).filter(Boolean);
  const o=new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ links.forEach(a=>a.classList.toggle("on",a.getAttribute("href")==="#"+e.target.id)); } }),{rootMargin:"-45% 0px -50% 0px"});
  secs.forEach(s=>o.observe(s));
}

hero(); envelopeChart(); categoryChart(); explorer(); harediCharts(); parties(); society(); qa(); method(); nav();
$$(".reveal").forEach(watch);
$("#shClose").addEventListener("click",()=>$("#shareDlg").close());
$("#shareDlg").addEventListener("click",e=>{ if(e.target.id==="shareDlg") e.target.close(); });
if(location.hash.startsWith("#q-")){ const d=$(location.hash); if(d){ d.open=true; setTimeout(()=>d.scrollIntoView({block:"start"}),300);} }
})();
