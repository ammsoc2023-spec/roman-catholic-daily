/* Roman Catholic Daily – offline PWA (Australia, Dec 2026 – Dec 2027). Developed by ZB. No tracking. */
'use strict';
(function(){
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const LS={get(k,d){try{const v=localStorage.getItem('rcd.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},
          set(k,v){try{localStorage.setItem('rcd.'+k,JSON.stringify(v))}catch(e){}}};
const FIRST='2026-12-08', LAST='2027-12-31';
const MI0=2026*12+11; // Dec 2026 = month index 1
const miOf=iso=>(+iso.slice(0,4))*12+(+iso.slice(5,7)-1)-MI0+1, miY=mi=>Math.floor((MI0+mi-1)/12), miM=mi=>((MI0+mi-1)%12)+1, NMI=13;
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const WD=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'], WDL=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const COL={white:'#ffffff',red:'#c0141c',green:'#2e7d32',violet:'#6a2c91',rose:'#e78fb3',black:'#111'};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let cur=null, months={}, index=null, notice='', view='day', mvM=1, dayPushed=false, prayersOpen=false, pvPushed=false, pvFrom='day', prayersP=null;

/* ---------- dates ---------- */
function sydneyToday(){
  try{const p=new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
      const g=t=>p.find(x=>x.type===t).value; return g('year')+'-'+g('month')+'-'+g('day');}
  catch(e){const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
}
const clamp=d=>d<FIRST?FIRST:d>LAST?LAST:d;
function addDays(iso,n){const t=new Date(iso+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)}
function todayInRange(){const t=sydneyToday();notice=(t<FIRST||t>LAST)?'Today ('+t+') is outside this calendar (8 December 2026 – 31 December 2027) – showing the nearest day.':'';return clamp(t)}
const valid=d=>/^20(26|27)-\d\d-\d\d$/.test(d||'')&&d>=FIRST&&d<=LAST&&!isNaN(new Date(d+'T00:00:00Z'));
const vmonth=h=>/^20(26|27)-(0[1-9]|1[0-2])$/.test(h)&&miOf(h+'-01')>=1&&miOf(h+'-01')<=NMI?miOf(h+'-01'):0;
const longDate=iso=>{const d=new Date(iso+'T00:00:00Z');return `${WDL[(d.getUTCDay()+6)%7]}, ${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`};

/* ---------- data ---------- */
function loadMonth(m){
  if(!months[m]) months[m]=fetch('data/'+miY(m)+'-'+String(miM(m)).padStart(2,'0')+'.json').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()})
    .then(j=>{const map={};j.days.forEach(d=>map[d.date]=d);j.map=map;return j}).catch(e=>{delete months[m];throw e});
  return months[m];
}
function loadIndex(){ if(!index) index=fetch('data/index.json').then(r=>r.json()).catch(e=>{index=null;throw e}); return index }
function loadPrayers(){ if(!prayersP) prayersP=fetch('data/prayers.json').then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json()}).catch(e=>{prayersP=null;throw e}); return prayersP }
async function getDay(iso){const j=await loadMonth(miOf(iso));return j.map[iso]}

/* ---------- settings ---------- */
const FS=[14,15,16,17,18,19,20,22,24,26,28];
let fs=LS.get('fs',18), theme=LS.get('theme','auto');
const OPEN_DEF={readings:true,com:true,lives:true};
let open=Object.assign({},OPEN_DEF,LS.get('open',{}));
function applySettings(){
  document.documentElement.style.setProperty('--fs',fs+'px');
  document.documentElement.dataset.theme=theme;
  $$('#themeSeg button').forEach(b=>b.classList.toggle('on',b.dataset.theme===theme));
}

/* ---------- render a day ---------- */
const k=x=>` data-k="${x}"`;
function det(sec,summary,body){return `<details data-sec="${sec}"${open[sec]?' open':''}><summary>${summary}</summary>${body}</details>`}
function verseHtml(vs,key){
  return vs.map((v,i)=>`<span class="vn">${v[1]}</span>${esc(v[2])}`).join(' ');
}
function section(d){
  let h='';
  h+=`<div class="dayhead-row"><h1 class="dayhead${d.rank==='Solemnity'||d.rank==='Feast'||d.sun?' red':''}"${k('hd')}>${esc(longDate(d.date))}</h1>${TTS.ok?`<button type="button" class="speak" aria-label="Read aloud" title="Read aloud">🔊&#xFE0E;</button>`:''}</div>`;
  h+=`<p class="week"${k('ti')}>${esc(d.title)}</p>`;
  h+=`<div class="rankline">${d.rank?`<span class="chip"${k('rk')}>${esc(d.rank)}</span>`:''}<span class="chip"><span class="dot" style="background:${COL[d.colour]||'#ccc'}"></span>${esc(d.colour?d.colour.charAt(0).toUpperCase()+d.colour.slice(1):'')}${d.colour2?' or '+esc(d.colour2):''}</span></div>`;
  h+=`<p class="season"${k('se')}>${esc(d.season)}</p>`;
  if(d.note) h+=`<p class="note"${k('nt')}>${esc(d.note)}</p>`;
  h+=`<h2 class="sec">Saints and feasts</h2><ul class="items">`;
  d.saints.forEach((s,i)=>{const nm=esc(s.n), lnk=s.life>=0?`<a class="golife" role="link" tabindex="0" data-life="life-${s.life}">${nm}</a>`:nm;
    h+=`<li class="${s.rk==='Solemnity'||s.rk==='Feast'?'redb':''}"${k('it'+i)}>${lnk}${s.rk?` <span class="rk">· ${esc(s.rk)}</span>`:''}</li>`});
  if(!d.saints.length) h+=`<li${k('it0')}>${esc(d.title)}</li>`;
  h+='</ul>';
  let rb='';
  d.readings.forEach((r,i)=>{
    rb+=`<div class="reading"><div class="tag">${esc(r.k)}</div><h3${k('r'+i+'h')}>${esc(r.ref)}${r.dr&&r.dr!==r.ref?`<span class="refdr">Douay-Rheims: ${esc(r.dr)}</span>`:''}</h3>`;
    if(r.resp) rb+=`<p class="resp"${k('r'+i+'r')}><b>℟.</b> ${esc(r.resp.t)} <span class="small">(${esc(r.resp.ref)})</span></p>`;
    if(r.pre) rb+=`<p class="text"${k('r'+i+'p')}>${esc(r.pre)}</p>`;
    if(r.v&&r.v.length) rb+=`<p class="text"${k('r'+i+'t')}>${verseHtml(r.v)}</p>`;
    if(r.ant) rb+=`<p class="text"${k('r'+i+'a')}>${esc(r.ant)}</p>`;
    if(r.post) rb+=`<p class="text"${k('r'+i+'q')}>${esc(r.post)}</p>`;
    if(r.alt) rb+=`<p class="small">${esc(r.alt)}</p>`;
    if(r.com){ let cb=r.com.p.map((p,j)=>`<p class="text com"${k('r'+i+'c'+j)}>${esc(p)}</p>`).join('');
      cb+=`<h4 class="takeh"><em>What this means for me today</em></h4><p class="text take"${k('r'+i+'y')}><strong>${esc(r.com.take)}</strong></p>`;
      rb+=det('com','Commentary',cb); }
    rb+='</div>';
  });
  if(d.rnote) rb+=`<p class="note">${esc(d.rnote)}</p>`;
  h+=det('readings',`Readings at Mass <span class="small">(${esc(d.cycle)})</span>`,rb||'<p class="note">No Mass readings are given for this day.</p>');
  if(d.com&&!d.readings.some(r=>r.com)){
    let cb=d.com.p.map((p,j)=>`<p class="text com"${k('c'+j)}>${esc(p)}</p>`).join('');
    cb+=`<h4 class="takeh"><em>What this means for me today</em></h4><p class="text take"${k('cy')}><strong>${esc(d.com.take)}</strong></p>`;
    h+=det('com','Reflection for young people',cb);
  }
  if(d.lives&&d.lives.length){
    let sb='';
    d.lives.forEach((s,i)=>{
      sb+=`<div class="saint" id="life-${i}"><div class="nm"${k('l'+i+'n')}>${esc(s.n)}</div>`;
      s.t.forEach((p,j)=>sb+=`<p class="text"${k('l'+i+'p'+j)}>${esc(p)}</p>`);
      if(s.src&&s.src.length) sb+=`<p class="cite">Source: ${s.src.map(x=>x.u?`<a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.t)}</a>`:esc(x.t)).join('; ')}</p>`;
      sb+='</div>';
    });
    h+=det('lives','Saints and feasts of the day — lives',sb);
  }
  return h;
}
async function show(iso,opts){
  if(prayersOpen) closePrayers();
  iso=clamp(iso); cur=iso;
  if(view!=='day'){ view='day'; document.body.classList.remove('mv'); $('#month').hidden=true; $('.mvnav').hidden=true; window.scrollTo(0,0) }
  $('#day').hidden=false;
  if(location.hash!=='#'+iso) history.replaceState(null,'','#'+iso);
  updateNav();
  let d;
  try{d=await getDay(iso)}catch(e){$('#day').innerHTML='<p class="loading">Could not load data. '+esc(e.message)+'</p>';return}
  if(cur!==iso) return;
  if(!d){$('#day').innerHTML='<p class="loading">This day is still being prepared.</p>';return}
  const m=$('#day'); m.innerHTML=(notice?`<p class="note">${esc(notice)}</p>`:'')+section(d); m.dataset.date=iso; mountShare(m,d);
  m.querySelectorAll('details').forEach(x=>x.addEventListener('toggle',()=>{ if(x.dataset.prog) return; open[x.dataset.sec]=x.open;LS.set('open',open)}));
  m.querySelectorAll('.speak').forEach(b=>b.addEventListener('click',()=>TTS.fromDay()));
  const goLife=a=>{const t=document.getElementById(a.dataset.life); if(!t) return; const hd=$('header#top'); if(hd) document.documentElement.style.setProperty('--hdrh',hd.offsetHeight+'px'); const dt=t.closest('details'); if(dt&&!dt.open) dt.open=true;
    requestAnimationFrame(()=>t.scrollIntoView({behavior:'smooth',block:'start'})); t.classList.add('flash'); setTimeout(()=>t.classList.remove('flash'),1600)};
  m.querySelectorAll('a.golife').forEach(a=>{a.addEventListener('click',e=>{e.preventDefault();goLife(a)});
    a.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();goLife(a)}})});
  TTS.refreshDay();
  if(!opts||!opts.keepScroll) window.scrollTo(0,0);
  const mo=miOf(iso); [mo-1,mo+1].filter(x=>x>=1&&x<=NMI).forEach(x=>loadMonth(x).catch(()=>{}));
}
function updateNav(){
  const d=new Date(cur+'T00:00:00Z'), Y=d.getUTCFullYear(), M=d.getUTCMonth(), D=d.getUTCDate(), wd=(d.getUTCDay()+6)%7;
  $('#navDate').textContent=`${WD[wd]}, ${D} ${MON[M]} ${Y}`;
  const e=index&&index.find?null:null;
  $('#btnPrev').disabled=cur<=FIRST; $('#btnNext').disabled=cur>=LAST;
  $('#btnMonthLbl').textContent=MON[M]+' '+Y;
  $('#btnToday').classList.toggle('on',cur===clamp(sydneyToday()));
  loadIndex().then(ix=>{const x=ix.find(z=>z.d===cur); $('#navOld').textContent=x?x.s:''}).catch(()=>{});
}
const step=n=>{const t=addDays(cur,n); if(t>=FIRST&&t<=LAST) show(t)};

/* ---------- prayers ---------- */
async function renderPrayers(){
  const box=$('#prayers'); let d;
  try{d=await loadPrayers()}catch(e){ if(prayersOpen) box.innerHTML=`<p class="loading">Could not load the prayers. ${esc(e.message)}</p>`; return }
  if(!prayersOpen) return;
  let h=`<div class="dayhead-row"><h1 class="dayhead">Prayers</h1>${TTS.ok?`<button type="button" class="speak" aria-label="Read aloud" title="Read aloud">🔊&#xFE0E;</button>`:''}</div>`;
  d.sections.forEach((s,si)=>{
    let b='';
    s.prayers.forEach((p,pi)=>{ b+=`<div class="prayer"><h3 class="ptitle"${k('p'+si+'.'+pi+'t')}>${esc(p.title)}</h3>`+p.text.split('\n\n').map((t,j)=>`<p class="text ptext"${k('p'+si+'.'+pi+'x'+j)}>${esc(t).replace(/\n/g,'<br>')}</p>`).join('')+'</div>' });
    h+=`<details class="psec" data-psec="${si}"${si===0?' open':''}><summary${k('s'+si)}>${esc(s.title)} <span class="small">(${s.prayers.length})</span></summary>${b}</details>`;
  });
  h+=`<p class="pcredit">${esc(d.credit)}</p>`;
  box.innerHTML=h; box.dataset.date='prayers';
  box.querySelectorAll('.speak').forEach(b=>b.addEventListener('click',()=>TTS.fromDay()));
  TTS.refreshDay();
}
function openPrayers(push){
  closePanels();
  if(!prayersOpen){
    pvFrom=view; prayersOpen=true; document.body.classList.add('pv'); $('#day').hidden=true; $('#month').hidden=true; $('#prayers').hidden=false; $('.pvnav').hidden=false;
    $('#btnPrayers').classList.add('on'); $('#btnToday').classList.remove('on');
    if(push){ history.pushState(null,'','#prayers'); pvPushed=true } else if(location.hash!=='#prayers') history.replaceState(null,'','#prayers');
    window.scrollTo(0,0);
  }
  return renderPrayers();
}
function closePrayers(){
  if(!prayersOpen) return; prayersOpen=false; pvPushed=false;
  document.body.classList.remove('pv'); $('#prayers').hidden=true; $('#prayers').innerHTML=''; $('.pvnav').hidden=true;
  if(view==='month') $('#month').hidden=false; else $('#day').hidden=false;
  $('#btnPrayers').classList.remove('on');
}
function backToCalendar(){ if(pvPushed){ history.back(); return } if(pvFrom==='month') showMonth(mvM); else show(cur) }

/* ---------- month view (opens on launch) ---------- */
function showMonth(m,opts){
  opts=opts||{}; m=Math.min(NMI,Math.max(1,m||1));
  if(prayersOpen) closePrayers();
  const was=view; view='month'; mvM=m; dayPushed=false;
  document.body.classList.add('mv'); $('#day').hidden=true; $('#month').hidden=false; $('.mvnav').hidden=false;
  const h='#'+miY(m)+'-'+String(miM(m)).padStart(2,'0');
  if(!opts.noHash&&location.hash!==h) history.replaceState(null,'',h);
  $('#btnToday').classList.remove('on');
  if(was!=='month'||!opts.keepScroll) window.scrollTo(0,0);
  return renderMonth();
}
async function renderMonth(){
  const mi=mvM, y=miY(mi), m=miM(mi), today=sydneyToday();
  $('#mvTitle').textContent=MON[m-1]+' '+y;
  $('#mvPrev').disabled=mi<=1; $('#mvNext').disabled=mi>=NMI;
  let idx;
  try{idx=await loadIndex()}catch(e){$('#month').innerHTML='<p class="loading">Could not load data. '+esc(e.message)+'</p>';return}
  if(view!=='month'||mvM!==mi) return;
  const byD={}; idx.forEach(e=>byD[e.d]=e);
  const first=new Date(Date.UTC(y,m-1,1)), lead=(first.getUTCDay()+6)%7, n=new Date(Date.UTC(y,m,0)).getUTCDate();
  $('#mvSub').textContent=(byD[`${y}-${String(m).padStart(2,'0')}-15`]||{}).s||'';
  let g=WD.map((w,i)=>`<div class="wd${i===6?' sun':''}">${w}</div>`).join('');
  for(let i=0;i<lead;i++) g+='<div class="blank"></div>';
  const feasts=[];
  for(let dd=1;dd<=n;dd++){
    const iso=`${y}-${String(m).padStart(2,'0')}-${String(dd).padStart(2,'0')}`, e=byD[iso], wd=(lead+dd-1)%7;
    if(!e){ g+=`<div class="blank"><span class="dn" style="opacity:.35">${dd}</span></div>`; continue }
    const big=e.r==='Solemnity'||e.r==='Feast';
    if(big) feasts.push([iso,dd,e]);
    const cls=['day',big||wd===6?'r':'',e.r==='Solemnity'?'g':'',wd===6?'sun':'',iso===today?'t':'',iso===cur&&iso!==today?'sel':''].filter(Boolean).join(' ');
    g+=`<button type="button" class="${cls}" data-d="${iso}" aria-label="${esc(dd+' '+MON[m-1]+' '+y+' – '+e.n)}"${iso===today?' aria-current="date"':''}><span class="dn">${dd}</span><span class="o" style="color:${COL[e.c]||'transparent'};${e.c==='white'?'text-shadow:0 0 1px #888':''}">●</span><span class="nm">${esc(e.sn||'')}</span></button>`;
  }
  let h=notice?`<p class="note">${esc(notice)}</p>`:'';
  h+=`<div class="mgrid" id="mvGrid" role="grid">${g}</div><p class="mhint">Tap a day to open it.</p>`;
  if(feasts.length){
    h+=`<h2 class="sec">Solemnities and feasts this month</h2><div class="mfeasts">`+feasts.map(([iso,dd,e])=>{
      const wd=(new Date(iso+'T00:00:00Z').getUTCDay()+6)%7;
      return `<button type="button" class="mf${e.r==='Solemnity'?' g':''}" data-d="${iso}"><span class="mfd">${dd}<small>${WD[wd]}</small></span><span class="mft">${e.r==='Solemnity'?'★ ':''}${esc(e.n)}</span></button>`}).join('')+'</div>';
  }
  h+=`<div class="mfoot"><label><span>Go to date</span> <input type="date" id="mvPick" min="${FIRST}" max="${LAST}" value="${cur}"></label></div>`;
  h+=`<p class="legend">Red = Sunday, solemnity or feast · ★ = solemnity · coloured dot = liturgical colour · gold ring = today</p>`;
  const box=$('#month'); box.innerHTML=h; box.dataset.month=mi;
  $('#mvPick').onchange=e=>{if(valid(e.target.value)) openDay(e.target.value)};
}
function openDay(iso){ iso=clamp(iso); if(view==='month'){ history.pushState(null,'','#'+iso); dayPushed=true } show(iso) }
function stepMonth(n){ const t=mvM+n; if(t>=1&&t<=NMI) showMonth(t,{keepScroll:false}) }
function backToMonth(){ const m=miOf(cur); if(dayPushed){ history.back(); return } showMonth(m) }
function openPanel(id){$$('.panel').forEach(p=>p.hidden=true);$(id).hidden=false}
function closePanels(){$$('.panel').forEach(p=>p.hidden=true)}

/* ---------- search ---------- */
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
async function doSearch(){
  const q=norm($('#q').value.trim()), out=$('#results');
  if(q.length<2){out.innerHTML='<div class="cnt">Type at least 2 letters.</div>';return}
  const idx=await loadIndex(), words=q.split(/\s+/); const res=[];
  for(const e of idx){ const hits=e.a.filter(n=>{const s=norm(n);return words.every(w=>s.includes(w))}); if(hits.length) res.push([e,hits]) }
  if(!res.length){out.innerHTML='<div class="cnt">Nothing found.</div>';return}
  out.innerHTML=`<div class="cnt">${res.length} day(s) found</div>`+res.slice(0,300).map(([e,hits])=>
    `<button type="button" class="res" data-d="${e.d}"><div class="d">${esc(longDate(e.d))}</div>`+hits.map(n=>`<div>${esc(n)}</div>`).join('')+'</button>').join('');
}

/* ---------- read aloud (Web Speech API: free voices built into the device) ---------- */
const TTS=(function(){
  const S=window.speechSynthesis, ok=!!(S&&window.SpeechSynthesisUtterance);
  const st={q:[],i:0,playing:false,paused:false,token:0,el:null};
  let voices=[];
  const say=t=>String(t).replace(/\s*\(([^)]{1,200})\)/g,', $1,').replace(/℟\./g,'Response:').replace(/[✠★·•]/g,' ').replace(/\s+/g,' ').trim();
  function loadVoices(){
    if(!ok) return; voices=S.getVoices().filter(v=>/^en(-|_|$)/i.test(v.lang));
    const sel=$('#ttsVoice'), saved=LS.get('voice','');
    sel.innerHTML=voices.map((v,i)=>`<option value="${i}">${esc(v.name)} (${esc(v.lang)})</option>`).join('')||'<option value="">Default voice</option>';
    let i=voices.findIndex(v=>v.name===saved); if(i<0) i=Math.max(0,voices.findIndex(v=>/en-AU/i.test(v.lang))); sel.value=String(i);
  }
  function collect(){
    const box=prayersOpen?$('#prayers'):$('#day'), scope=$('#ttsScope').value, out=[];
    box.querySelectorAll('[data-k]').forEach(el=>{
      const key=el.dataset.k, inRead=!!el.closest('details[data-sec="readings"]'), inCom=!!el.closest('details[data-sec="com"]'), inLife=!!el.closest('details[data-sec="lives"]');
      if(!prayersOpen){
        if(scope==='read'&&(!inRead||inCom)) return; if(scope==='com'&&!(inCom||/^r\d+h$/.test(key))) return; if(scope==='saints'&&!(inLife||/^it/.test(key))) return;
      }
      const t=say(el.innerText||el.textContent); if(t) out.push({el,t});
    });
    return out;
  }
  function voice(){ const i=+$('#ttsVoice').value; return voices[i]||null }
  function speakAt(i){
    const tok=++st.token;
    if(i>=st.q.length){ stop(); $('#ttsNow').textContent='Finished'; return }
    st.i=i; const it=st.q[i];
    if(st.el) st.el.classList.remove('speaking'); st.el=it.el; it.el.classList.add('speaking');
    const dt=it.el.closest('details'); if(dt&&!dt.open){dt.dataset.prog='1';dt.open=true;setTimeout(()=>delete dt.dataset.prog,50)}
    it.el.scrollIntoView({block:'center',behavior:'smooth'});
    const u=new SpeechSynthesisUtterance(it.t); const v=voice(); if(v){u.voice=v;u.lang=v.lang} else u.lang='en-AU';
    u.rate=+$('#ttsRate').value||1;
    u.onend=()=>{ if(tok===st.token&&st.playing&&!st.paused) speakAt(i+1) };
    u.onerror=()=>{ if(tok===st.token&&st.playing&&!st.paused) speakAt(i+1) };
    $('#ttsNow').textContent='Reading '+(i+1)+' / '+st.q.length;
    S.speak(u);
  }
  function play(){
    if(!ok) return;
    if(st.paused){ st.paused=false; S.cancel(); speakAt(st.i); $('#ttsPlay').textContent='❚❚'; return }
    if(st.playing){ st.paused=true; st.token++; S.cancel(); $('#ttsPlay').textContent='▶'; $('#ttsNow').textContent='Paused'; return }
    st.q=collect(); st.playing=true; st.paused=false; $('#ttsPlay').textContent='❚❚'; S.cancel(); speakAt(0);
  }
  function stop(){ st.token++; st.playing=false; st.paused=false; if(ok) S.cancel(); if(st.el) st.el.classList.remove('speaking'); st.el=null; $('#ttsPlay').textContent='▶'; $('#ttsNow').textContent='' }
  function fromDay(){ $('#ttsBar').hidden=false; document.body.classList.add('tts'); if(!st.playing) play() }
  function init(){
    if(!ok) return; loadVoices(); if(S.onvoiceschanged!==undefined) S.onvoiceschanged=loadVoices;
    $('#ttsPlay').onclick=play; $('#ttsStop').onclick=stop; $('#ttsClose').onclick=()=>{stop();$('#ttsBar').hidden=true;document.body.classList.remove('tts')};
    $('#ttsVoice').onchange=()=>{const v=voice(); if(v) LS.set('voice',v.name)};
    $('#ttsRate').value=String(LS.get('rate',1)); $('#ttsRate').onchange=()=>LS.set('rate',+$('#ttsRate').value);
    $('#ttsPrev').onclick=()=>{ S.cancel(); const u=new SpeechSynthesisUtterance('Peace be with you. This is how I sound.'); const v=voice(); if(v){u.voice=v;u.lang=v.lang} u.rate=+$('#ttsRate').value||1; S.speak(u) };
    $('#ttsScope').onchange=()=>{ if(st.playing){ stop(); play() } };
  }
  function refreshDay(){ if(st.playing) stop() }
  return {ok,init,fromDay,refreshDay,stop,_state:st};
})();

/* ---------- auto-update (same as the Orthodox apps) ---------- */
const Updater=(function(){
  const SWC='serviceWorker' in navigator?navigator.serviceWorker:null;
  let had=!!(SWC&&SWC.controller);
  let reg=null, pending=false, reloading=false, last=0, timer=null;
  const busy=()=>{ try{ return !!(TTS._state&&TTS._state.playing) }catch(e){ return false } };
  function reload(){
    if(reloading) return;
    try{ const t=+sessionStorage.getItem('rcd.upd.at')||0, w=20000-(Date.now()-t); if(w>0&&w<=20000){ setTimeout(reload,w); return } sessionStorage.setItem('rcd.upd.at',Date.now());
         sessionStorage.setItem('rcd.upd.pos',JSON.stringify({h:location.hash,y:window.scrollY,t:Date.now()})) }catch(e){}
    reloading=true; location.reload();
  }
  function apply(){ pending=true; if(!busy()) reload(); else if(!timer) timer=setInterval(()=>{ if(!busy()){ clearInterval(timer); timer=null; reload() } },1500) }
  function swVersion(){
    return new Promise(res=>{ const c=SWC&&SWC.controller; if(!c) return res(null);
      const ch=new MessageChannel(); const t=setTimeout(()=>res(null),3000); ch.port1.onmessage=e=>{clearTimeout(t);res(e.data)}; c.postMessage('version',[ch.port2]) });
  }
  async function check(force){
    const now=Date.now(); if(!reg||(!force&&now-last<15000)) return; last=now;
    try{ await reg.update() }catch(e){}
    try{
      const v=(await (await fetch('version.json?t='+now,{cache:'no-store'})).json()).v, c=await swVersion();
      if(v&&c&&v!==c){ if(reg.waiting) reg.waiting.postMessage('skip-waiting'); else { try{ await reg.update() }catch(e){} } }
    }catch(e){}
  }
  function register(onReady,onFail){
    if(!SWC){ onFail(); return }
    SWC.addEventListener('controllerchange',()=>{ if(had) apply(); else had=true });
    SWC.register('sw.js',{updateViaCache:'none'}).then(r=>{ reg=r;
      r.addEventListener('updatefound',()=>{ const w=r.installing; if(w) w.addEventListener('statechange',()=>{ if(w.state==='installed'&&r.waiting) r.waiting.postMessage('skip-waiting') }) });
      if(r.waiting) r.waiting.postMessage('skip-waiting');
      check(true); return SWC.ready }).then(onReady).catch(onFail);
    document.addEventListener('visibilitychange',()=>{ if(!document.hidden) check() });
    window.addEventListener('pageshow',e=>{ if(e.persisted) check(true) });
    window.addEventListener('focus',()=>check());
    window.addEventListener('online',()=>check(true));
    setInterval(()=>{ if(!document.hidden) check(true) },30*60*1000);
  }
  function restore(){
    try{ const p=JSON.parse(sessionStorage.getItem('rcd.upd.pos')||'null'); sessionStorage.removeItem('rcd.upd.pos');
      if(!p||Date.now()-p.t>30000||p.h!==location.hash||!p.y) return;
      [150,500,1200].forEach(ms=>setTimeout(()=>{ if(Math.abs(window.scrollY-p.y)>4) window.scrollTo(0,p.y) },ms)) }catch(e){}
  }
  return {register,check,restore,get pending(){return pending},_apply:apply};
})();
window.RCD_UPD=Updater;

/* ---------- share this day (top and bottom of each day) ---------- */
let shareDay=null;
const SHARE_ICON='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3"/><path d="m7.5 7.5 4.5-4.5 4.5 4.5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
function shareUrl(iso){ const u=new URL(location.href); u.search=''; u.hash=''; u.searchParams.set('d',iso); return u.toString()+'#'+iso }
function shareText(d){
  const lines=['Roman Catholic Daily',longDate(d.date)+' – '+d.title];
  const names=(d.saints||[]).map(s=>s.n).filter(n=>n!==d.title).slice(0,3); if(names.length) lines.push('Saints and feasts: '+names.join('; '));
  const refs=(d.readings||[]).filter(r=>!/Acclamation/.test(r.k)).map(r=>r.ref); if(refs.length) lines.push('Readings: '+refs.join('; '));
  return lines.join('\n');
}
function shareToast(msg){
  let t=$('#shareToast'); if(!t){ t=document.createElement('div'); t.id='shareToast'; t.setAttribute('role','status'); t.setAttribute('aria-live','polite'); document.body.appendChild(t) }
  t.textContent=msg; t.classList.add('show'); clearTimeout(shareToast.t); shareToast.t=setTimeout(()=>t.classList.remove('show'),2200);
}
function shareCopyOld(s){
  return new Promise((res,rej)=>{ const ta=document.createElement('textarea'); ta.value=s; ta.setAttribute('readonly',''); ta.style.cssText='position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(ta); ta.select(); let ok=false; try{ok=document.execCommand('copy')}catch(e){} ta.remove(); ok?res():rej(new Error('copy')) });
}
function shareCopy(s){ if(navigator.clipboard&&navigator.clipboard.writeText) return navigator.clipboard.writeText(s).catch(()=>shareCopyOld(s)); return shareCopyOld(s) }
/* Full readable text of the day page (clone of #day: collapsed sections opened, buttons/share controls/icon source line removed, formatted as plain text). */
function sharePageText(){
  const src=$('#day'); if(!src) return '';
  const c=src.cloneNode(true);
  c.querySelectorAll('details').forEach(x=>{ x.open=true });
  c.querySelectorAll('button, svg, .sharetoprow, .sharewrap, script, style, .ic-src, [hidden]').forEach(x=>x.remove());
  const pre=(el,t)=>el.insertBefore(document.createTextNode(t),el.firstChild);
  c.querySelectorAll('.vn').forEach(x=>{ x.textContent='('+x.textContent.trim()+') ' });
  c.querySelectorAll('li').forEach(x=>pre(x,'• '));
  c.querySelectorAll('summary').forEach(x=>{ x.textContent=x.textContent.replace(/\s+/g,' ').trim() });
  c.querySelectorAll('.rankline').forEach(x=>{ const t=[...x.querySelectorAll('.chip')].map(y=>y.textContent.replace(/\s+/g,' ').trim()).filter(Boolean).join(' · '); if(t) x.textContent=t });
  c.querySelectorAll('.refdr').forEach(x=>{ x.textContent='('+x.textContent.trim()+')' });
  /* Compact layout: mark where a major section starts (Readings block, each reading after the first,
     Commentary, Notes, Lives and Lessons, the icon caption, the language divider). Inside a section every line
     follows the previous one with a single newline; sections are separated by one blank line. */
  const mark=el=>{ el.setAttribute('data-shsec','1') };
  c.querySelectorAll('.lang-div, figure.dayicon').forEach(mark);
  c.querySelectorAll('details').forEach(d=>{ if(!d.parentElement.closest('details')) mark(d) });
  c.querySelectorAll('details').forEach(d=>{ [...d.children].filter(x=>x.classList.contains('reading')).slice(1).forEach(mark) });
  c.style.cssText='position:absolute;left:-10000px;top:0;width:'+Math.max(320,src.clientWidth)+'px';
  document.body.appendChild(c);
  let t=(c.innerText||'').replace(/\u00a0/g,' ');
  /* locate each marked section's first line in the rendered text, in document order */
  const cuts=[]; let from=0;
  c.querySelectorAll('[data-shsec]').forEach(el=>{
    const first=((el.innerText||'').replace(/\u00a0/g,' ')).split('\n').map(x=>x.trim()).find(Boolean);
    if(!first) return;
    const lines=t.split('\n'); let pos=0, at=-1;
    for(const ln of lines){ if(pos>=from && ln.trim()===first){ at=pos; break } pos+=ln.length+1 }
    if(at<0) at=t.indexOf(first,from);
    if(at>=0){ cuts.push(at); from=at+first.length }
  });
  c.remove();
  cuts.sort((a,b)=>a-b);
  const parts=[]; let prev=0;
  cuts.forEach(k=>{ if(k>prev){ parts.push(t.slice(prev,k)); prev=k } });
  parts.push(t.slice(prev));
  const SEP='━━━━━━━━━━';
  const clean=x=>x.split('\n').map(y=>y.replace(/[ \t]+$/,'').replace(/^[ \t]+/,'').trim()).filter(Boolean);
  const out=[];
  parts.forEach(p=>{
    let ls=clean(p);
    if(!ls.length) return;
    if(/^(Превод на македонски \/ Macedonian translation|الترجمة العربية|النص العربي)$/.test(ls[0])) ls=[SEP,...ls.slice(1)];
    out.push(ls.join('\n'));
  });
  t=out.join('\n\n');
  t=t.replace(/https?:\/\/\S+/g,'');
  return t.replace(/[ \t]+\n/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
}
async function doShare(){
  const iso=cur, d=(shareDay&&shareDay.date===iso)?shareDay:null; if(!d) return;
  const body=sharePageText(); if(!body) return;
  const text='Roman Catholic Daily\n\n'+body, title='Roman Catholic Daily – '+longDate(iso);
  if(navigator.share){ try{ await navigator.share({title,text}); return }catch(e){ if(e&&e.name==='AbortError') return } }
  try{ await shareCopy(text); shareToast('Day copied') }catch(e){ shareToast('Could not copy the day') }
}
function mountShare(m,d){
  shareDay=d;
  m.insertAdjacentHTML('beforeend',`<div class="sharewrap"><button type="button" class="sharebtn" id="shareDay">${SHARE_ICON}<span>Share this day</span></button></div>`);
  m.insertAdjacentHTML('afterbegin',`<div class="sharetoprow"><button type="button" class="sharebtn sharetop" id="shareDayTop">${SHARE_ICON.replace('width="20" height="20"','width="16" height="16"')}<span>Share this day</span></button></div>`);
  m.querySelectorAll('.sharebtn').forEach(b=>b.addEventListener('click',doShare));
}
function shareQueryDate(){ try{ const q=new URLSearchParams(location.search).get('d'); return valid(q)?q:'' }catch(e){ return '' } }

/* ---------- wiring ---------- */
let aboutDone=false;
async function loadAbout(){
  if(aboutDone) return; aboutDone=true;
  try{const a=await (await fetch('data/about.json')).json();
    $('#aboutBody').innerHTML=a.p.map(c=>`<p class="small">${esc(c)}</p>`).join('')+'<ul>'+a.howto.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul>';}catch(e){aboutDone=false}
}
function init(){
  TTS.init(); applySettings();
  $('#btnPrev').onclick=()=>step(-1); $('#btnNext').onclick=()=>step(1);
  $('#btnToday').onclick=()=>openDay(todayInRange());
  $('#btnMonth').onclick=backToMonth; $('#btnCal').onclick=backToMonth;
  $('#mvPrev').onclick=()=>stepMonth(-1); $('#mvNext').onclick=()=>stepMonth(1);
  $('#month').addEventListener('click',e=>{const b=e.target.closest('button[data-d]'); if(b) openDay(b.dataset.d)});
  $('#btnPrayers').onclick=()=>prayersOpen?backToCalendar():openPrayers(true);
  $('#btnBack').onclick=backToCalendar;
  $('#btnSearch').onclick=()=>{openPanel('#searchPanel');setTimeout(()=>$('#q').focus(),50);doSearch()};
  let qt; $('#q').oninput=()=>{clearTimeout(qt);qt=setTimeout(doSearch,150)};
  $('#results').onclick=e=>{const b=e.target.closest('[data-d]');if(b){closePanels();openDay(b.dataset.d)}};
  $('#btnMenu').onclick=()=>{openPanel('#menuPanel');loadAbout()};
  $$('[data-close]').forEach(b=>b.onclick=closePanels);
  $$('.panel').forEach(p=>p.addEventListener('click',e=>{if(e.target===p)closePanels()}));
  $('#fsDown').onclick=()=>{fs=FS[Math.max(0,FS.indexOf(fs)-1)]||18;LS.set('fs',fs);applySettings()};
  $('#fsUp').onclick=()=>{fs=FS[Math.min(FS.length-1,FS.indexOf(fs)+1)]||18;LS.set('fs',fs);applySettings()};
  $('#fsReset').onclick=()=>{fs=18;LS.set('fs',fs);applySettings()};
  $$('#themeSeg button').forEach(b=>b.onclick=()=>{theme=b.dataset.theme;LS.set('theme',theme);applySettings()});
  const setAll=v=>{Object.keys(open).forEach(x=>open[x]=v);LS.set('open',open);$$('#day details').forEach(d=>d.open=v)};
  $('#openAll').onclick=()=>setAll(true); $('#closeAll').onclick=()=>setAll(false);
  document.addEventListener('keydown',e=>{ if(e.target.matches('input,select,textarea'))return;
    if(e.key==='Escape')closePanels(); else if(prayersOpen) return; else if(view==='month'){ if(e.key==='ArrowLeft')stepMonth(-1); else if(e.key==='ArrowRight')stepMonth(1) } else if(e.key==='ArrowLeft')step(-1); else if(e.key==='ArrowRight')step(1) });
  const swipe=(el,fn,chk)=>{let sx=0,sy=0,t0=0,ok=false;
    el.addEventListener('touchstart',e=>{if(e.touches.length!==1){ok=false;return}sx=e.touches[0].clientX;sy=e.touches[0].clientY;t0=Date.now();ok=true},{passive:true});
    el.addEventListener('touchend',e=>{ if(!ok)return; ok=false; const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;
      if(Math.abs(dx)>60&&Math.abs(dx)>1.8*Math.abs(dy)&&Date.now()-t0<800&&!String(window.getSelection()||'')) fn(dx<0?1:-1) },{passive:true})};
  swipe($('#day'),step); swipe($('#month'),stepMonth);
  window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);
    if(h==='prayers'){ if(!prayersOpen) openPrayers(false); return }
    const mm=vmonth(h);
    if(mm){ const t=view==='day'?miOf(cur):mm; if(prayersOpen||view!=='month'||mvM!==t) showMonth(t,{noHash:t===mm}); return }
    if(valid(h)){ if(view!=='day'||prayersOpen||h!==cur) show(h); return }
    if(!h) showMonth(miOf(cur),{noHash:true}) });
  $('#foot').innerHTML='<p class="copy">Copyright © 2026–2027 ZB</p><p>Calendar and reading references: Ordo 2027 for Australia and New Zealand (Australian Catholic Bishops Conference / Liturgy Brisbane), checked against the USCCB daily readings. Bible text: Douay-Rheims Bible, Challoner revision (public domain). Saints’ lives: summaries in our own words from the Catholic Encyclopedia (1913), Butler’s Lives of the Saints and the Roman Martyrology (public domain), with sources cited. Works offline. No tracking.</p>';
  let h=location.hash.slice(1); if(!valid(h)&&!h){ const q=shareQueryDate(); if(q) h=q } cur=todayInRange(); updateNav();
  if(valid(h)) show(h); else { showMonth(vmonth(h)||miOf(cur)); if(h==='prayers') openPrayers(false) }
  loadIndex().catch(()=>{});
  if('serviceWorker' in navigator){
    Updater.register(()=>{window.RCD_SW='ready';$('#swStatus').textContent='Offline ready: the whole calendar is stored on this device.'},e=>{e=e||{message:'unsupported'};window.RCD_SW='error: '+e.message;$('#swStatus').textContent='Offline storage is not available in this browser.'});
    Updater.restore();
  } else $('#swStatus').textContent='Offline storage is not available in this browser.';
}
window.RCD={show,step,showMonth,openDay,get view(){return prayersOpen?'prayers':view},get cur(){return cur},loadMonth,openPrayers};
init();
})();
