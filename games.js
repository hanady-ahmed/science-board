/* ألعاب العلوم — موديول مستقل (sb-v82k)
   مابيعتمدش على lazy.js ولا على أي صفحة: يشتغل لوحده في أي صفحة.
   البيانات: games-data.json + تعديلات محفوظة في localStorage + مزامنة درايف (اختياري). */
(function(){
'use strict';
var KEY='sb_games_v1', MAPKEY='sb_gamemap_v1';
var EPK='sb_sync_endpoint_v1', KEK='sb_sync_key_v1';
var EP_DEFAULT='https://script.google.com/macros/s/AKfycbxbuXyj4mJgUO-Y4dmcIQ2DwgB8lxjEUhYMhnrNwuXIKKgxqWT7F_94_rsh6kS1eYbC/exec';
var GRADE_AR={prim4:'رابعة ابتدائي',prim5:'خامسة ابتدائي',prim6:'سادسة ابتدائي',prep1:'أولى إعدادي',prep2:'تانية إعدادي',prep3:'تالتة إعدادي',sec1:'أولى ثانوي',sec2:'تانية ثانوي',sec3:'تالتة ثانوي'};

function rd(k,d){ try{ var v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } }
function wr(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} }
function epGet(){ var v=''; try{ v=localStorage.getItem(EPK)||''; }catch(e){} return String(v||EP_DEFAULT||'').trim(); }
function keyGet(){ try{ return (localStorage.getItem(KEK)||'').trim(); }catch(e){ return ''; } }
function syncReady(){ return !!(epGet()&&keyGet()); }

var DATA=rd(KEY,null), MAP=rd(MAPKEY,null), LOADING=false, ERR=false, WAIT=[];

function mergeData(base, saved){
  if(!base) return saved||null;
  if(!saved||!saved.games) return base;
  var byId={}; (saved.games||[]).forEach(function(g){ if(g&&g.id) byId[g.id]=g; });
  var out=JSON.parse(JSON.stringify(base));
  out.games=(out.games||[]).map(function(g){ return byId[g.id]?byId[g.id]:g; });
  (saved.games||[]).forEach(function(g){ if(g&&g.id&&!out.games.some(function(x){return x.id===g.id;})) out.games.push(g); });
  return out;
}

function load(cb){
  if(cb) WAIT.push(cb);
  if(DATA&&!LOADING){ flush(); return; }
  if(LOADING) return;
  LOADING=true; ERR=false;
  fetch('./games-data.json',{cache:'no-store'})
    .then(function(r){ return r.ok?r.json():null; })
    .then(function(j){
      LOADING=false;
      if(!j||!j.games){ ERR=true; DATA=DATA||null; flush(); return; }
      DATA=mergeData(j, rd(KEY,null));
      if(!MAP){ MAP=rd(MAPKEY, j.gamemap||{version:1,byGrade:{},byLesson:{}}); wr(MAPKEY,MAP); }
      flush();
    })
    .catch(function(){ LOADING=false; ERR=true; flush(); });
}
function flush(){ var w=WAIT.slice(); WAIT.length=0; w.forEach(function(f){ try{ f(DATA); }catch(e){} }); }

function all(){ return (DATA&&DATA.games)||[]; }
function byId(id){ var r=all().filter(function(g){ return g.id===id; }); return r[0]||null; }

/* الربط: لعبة ← درس/صف */
function mapData(){ return MAP||rd(MAPKEY,{version:1,byGrade:{},byLesson:{}})||{byGrade:{},byLesson:{}}; }
function linkGame(grade,lessonId,gameId){
  var m=mapData();
  if(lessonId){ m.byLesson=m.byLesson||{}; var a=m.byLesson[lessonId]||[]; if(a.indexOf(gameId)<0) a.push(gameId); m.byLesson[lessonId]=a; }
  else if(grade){ m.byGrade=m.byGrade||{}; var b=m.byGrade[grade]||[]; if(b.indexOf(gameId)<0) b.push(gameId); m.byGrade[grade]=b; }
  MAP=m; wr(MAPKEY,m); return m;
}
function unlinkGame(grade,lessonId,gameId){
  var m=mapData();
  function drop(o,k){ if(!o||!o[k]) return; o[k]=o[k].filter(function(x){ return x!==gameId; }); if(!o[k].length) delete o[k]; }
  if(lessonId) drop(m.byLesson,lessonId);
  if(grade) drop(m.byGrade,grade);
  MAP=m; wr(MAPKEY,m); return m;
}

/* القاعدة: لو في ربط للدرس → هو بس. لو في ربط للصف → ألعاب الصف دي.
   لو مفيش ربط خالص → ألعاب نفس الصف، والباقي تحت «كل الألعاب».
   ممنوع لعبة صف مختلف تظهر تلقائي في درس صف تاني. */
function forLesson(grade,lessonId){
  var m=mapData(), gs=all();
  var linkedIds=(lessonId&&m.byLesson&&m.byLesson[lessonId])||null;
  if(linkedIds&&linkedIds.length){
    return {mode:'lesson', games:gs.filter(function(g){ return linkedIds.indexOf(g.id)>=0; }), others:[]};
  }
  var gradeIds=(grade&&m.byGrade&&m.byGrade[grade])||null;
  if(gradeIds&&gradeIds.length){
    return {mode:'grade', games:gs.filter(function(g){ return gradeIds.indexOf(g.id)>=0; }), others:[]};
  }
  var same=gs.filter(function(g){ return grade&&g.grade===grade; });
  var others=gs.filter(function(g){ return !grade||g.grade!==grade; });
  return {mode:same.length?'grade-auto':'all', games:same.length?same:gs, others:same.length?others:[]};
}

function saveGame(g){
  if(!g||!g.id) return false;
  var saved=rd(KEY,null)||{version:1,games:[]};
  saved.games=saved.games||[];
  var i=-1; saved.games.forEach(function(x,j){ if(x&&x.id===g.id) i=j; });
  if(i>=0) saved.games[i]=g; else saved.games.push(g);
  wr(KEY,saved);
  DATA=mergeData(DATA,saved);
  pushDrv();
  return true;
}

function pushDrv(){
  if(!syncReady()) return;
  try{
    var ep=epGet(), k=keyGet();
    var body=JSON.stringify({op:'put', id:'games.json', name:'games.json', at:Date.now(), doc:{v:1, games:rd(KEY,{version:1,games:[]}).games||[], gamemap:mapData()}, k:k});
    fetch(ep,{method:'POST',mode:'cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:body}).catch(function(){});
  }catch(e){}
}


/* ===== مساعدة حقيقية متدرّجة + تحفيز (12:51ص) ===== */
var PRAISE=['تمام! من أول مرة','إجابة من أول محاولة — كمّلي كده','من أول مرة! شغل نضيف','صح من أول مرة، برافو','من أول مرة — ذكي'];
var PRAISE_I=0;
function praise(){ PRAISE_I=(PRAISE_I+1)%PRAISE.length; return PRAISE[PRAISE_I]; }

/* levels: مصفوفة نصوص كل عنصر بيزوّد معلومة جديدة (مقارنة → العملية → الحساب) */
function makeHints(levels,host){
  levels=levels||[];
  var used=0;
  return {
    total:levels.length,
    used:function(){ return used; },
    label:function(){ return used===0?'جاوب لوحده':(used>=levels.length?'مساعدة كاملة':'بمساعدة'); },
    canAsk:function(){ return used<levels.length; },
    next:function(){
      if(used>=levels.length) return null;
      var t=levels[used]; used++;
      if(host) paintBadge(host,used);
      return {level:used, text:t, last:used>=levels.length, label:this.label()};
    }
  };
}
function paintBadge(host,n){
  try{
    var b=host.querySelector('.sbg-help');
    if(!b){ b=document.createElement('div'); b.className='sbg-help'; host.insertBefore(b,host.firstChild); }
    b.innerHTML=helpIcon()+'مساعدة ×'+n;
    b.setAttribute('data-n',String(n));
  }catch(e){}
}
function badgeHTML(n){ return n>0?('<span class="sbg-help-inline">مساعدة ×'+n+'</span>'):''; }

/* نتيجة السؤال: جاوب لوحده / بمساعدة / مساعدة كاملة */
function attemptLabel(hintObj){
  try{
    if(!hintObj) return 'جاوب لوحده';
    var u=hintObj.used(), t=hintObj.total;
    if(u===0) return 'جاوب لوحده';
    if(t&&u>=t) return 'مساعدة كاملة';
    return 'بمساعدة';
  }catch(e){ return 'جاوب لوحده'; }
}

/* احتفال أول مرة: نبضة ألوان هادية (مفيش فسفوري ولا أصفر مشبع) */
function styleOnce(){
  if(document.getElementById('sbg-style')) return;
  var st=document.createElement('style'); st.id='sbg-style';
  st.textContent='@keyframes sbgPulse{0%{box-shadow:0 0 0 0 rgba(81,205,148,.0)}30%{box-shadow:0 0 0 6px rgba(81,205,148,.35)}100%{box-shadow:0 0 0 0 rgba(81,205,148,0)}}'+
  '.sbg-first{animation:sbgPulse .9s ease-out 2;border-radius:14px;background:linear-gradient(135deg,rgba(138,154,91,.22),rgba(168,203,214,.22),rgba(124,107,176,.20));transition:background .3s}'+
  '.sbg-help{display:inline-flex;align-items:center;gap:6px;background:rgba(168,203,214,.16);color:#cfe0e2;border:1.5px solid #1d5b68;border-radius:999px;padding:4px 10px;font:800 12px system-ui,Tahoma;margin:0 0 8px}'+
  '.sbg-help-inline{display:inline-block;background:rgba(168,203,214,.16);color:#cfe0e2;border-radius:999px;padding:2px 8px;font:800 11px system-ui,Tahoma}'+
  '.sbg-praise{color:#51cd94;font:800 15px system-ui,Tahoma;margin:6px 0}';
  document.head.appendChild(st);
}
function celebrate(host,firstTry,msgHost){
  try{
    styleOnce();
    if(!firstTry) return '';
    host.classList.add('sbg-first');
    setTimeout(function(){ try{ host.classList.remove('sbg-first'); }catch(e){} },2100);
    var t=praise();
    var el=null;
    if(msgHost){ el=msgHost.querySelector('.sbg-praise'); if(!el){ el=document.createElement('div'); el.className='sbg-praise'; msgHost.appendChild(el); } }
    else { el=document.createElement('div'); el.className='sbg-praise'; host.appendChild(el); }
    el.textContent=t;
    return t;
  }catch(e){ return ''; }
}


/* ================= محرّك تشغيل الألعاب (مستقل تمامًا) ================= */
var IMGS={}, IMG_OK=false, GEN=0, RES_KEY='hanady_game_results';
function nk(s){ return String(s==null?'':s).toLowerCase().replace(/[\s\-_/.:،,]+/g,''); }
function el(tag,cls,html){ var e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }
function helpIcon(){
  return '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" style="vertical-align:-2px;margin-inline-end:4px">'+
  '<path d="M7 11V6.5a1.5 1.5 0 013 0V11m0-1.2a1.5 1.5 0 013 0V12m0-1a1.5 1.5 0 013 0v4.2c0 3-2 5.3-5 5.3h-1.6c-1.4 0-2.4-.6-3.3-1.7L4.4 15c-.6-.8-.3-1.8.6-2.1.6-.2 1.2 0 1.7.6L7 14.2" fill="none" stroke="#9be7c4" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function loadImgs(cb){
  if(IMG_OK) return cb&&cb();
  fetch('./science-images.json',{cache:'no-cache'}).then(function(r){ return r.ok?r.json():null; })
  .then(function(j){
    ((j&&j.images)||[]).forEach(function(it){
      var u='./images/'+(it.file||'');
      [it.id,it.name_ar,it.title,it.en_name].forEach(function(k){ if(k) IMGS[nk(k)]=u; });
    });
    IMG_OK=true; if(cb) cb();
  }).catch(function(){ IMG_OK=true; if(cb) cb(); });
}
function imgSrc(k){ return IMGS[nk(k)]||''; }

/* ---- CSS بتاع الألعاب (يتحقن مرة واحدة) ---- */
function gameStyle(){
  if(document.getElementById('sbg-style')) return;
  var st=document.createElement('style'); st.id='sbg-style';
  st.textContent=
  ':root{--sbg-line:#1d5b68}'+
  '.sbg-wrap{display:flex;flex-direction:column;gap:10px;font:700 14px system-ui,"Noto Kufi Arabic",Tahoma,Arial;color:#eaf6f2;direction:rtl}'+
  '.sbg-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}'+
  '.sbg-ask{font:800 12.5px system-ui,Tahoma;border:1.5px solid #1d5b68;background:#0d3540;color:#cfe0e2;border-radius:999px;padding:7px 12px;cursor:pointer}'+
  '.sbg-ask:disabled{opacity:.5}'+
  '.sbg-att{font:800 11.5px system-ui,Tahoma;color:#9fb7bd;border:1.5px dashed #1d5b68;border-radius:999px;padding:5px 10px}'+
  '.sbg-hints{display:flex;flex-direction:column;gap:6px}'+
  '.sbg-hint{background:rgba(168,203,214,.12);border:1.5px solid #1d5b68;border-radius:12px;padding:8px 11px;font:700 13px/1.7 system-ui,Tahoma;color:#dff6ef}'+
  '.sbg-hint b{color:#9be7c4;margin-inline-end:6px}'+
  '.sbg-chips{display:flex;flex-wrap:wrap;gap:8px}'+
  '.sbg-chip{font:800 13.5px system-ui,Tahoma;border:1.5px solid #1d5b68;background:#0d3540;color:#eaf6f2;border-radius:12px;padding:10px 12px;cursor:pointer;max-width:100%}'+
  '.sbg-chip.sel{border-color:#9be7c4;background:rgba(155,231,196,.14)}'+
  '.sbg-chip.done{opacity:.55;border-color:#51cd94}'+
  '.sbg-chip.wrong{border-color:#c46a6a;background:rgba(196,106,106,.16)}'+
  '.sbg-chip img{width:56px;height:56px;object-fit:contain;display:block;margin:auto}'+
  '.sbg-bins{display:flex;gap:8px;flex-wrap:wrap}'+
  '.sbg-bin{flex:1 1 130px;min-height:74px;border:1.5px dashed #1d5b68;border-radius:14px;padding:8px;cursor:pointer}'+
  '.sbg-bin>b{display:block;font:800 13px system-ui,Tahoma;color:#9be7c4;margin-bottom:6px}'+
  '.sbg-bin .it{background:rgba(155,231,196,.14);border:1.5px solid #1d5b68;border-radius:9px;padding:5px 8px;margin:4px 0;font:800 12.5px system-ui,Tahoma}'+
  '.sbg-opt{display:block;width:100%;text-align:start;font:800 13.5px system-ui,Tahoma;border:1.5px solid #1d5b68;background:#0d3540;color:#eaf6f2;border-radius:12px;padding:11px 13px;margin:6px 0;cursor:pointer}'+
  '.sbg-opt.ok{border-color:#51cd94;background:rgba(81,205,148,.18)}'+
  '.sbg-opt.no{border-color:#c46a6a;background:rgba(196,106,106,.16)}'+
  '.sbg-msg{font:800 13px system-ui,Tahoma;color:#9fb7bd;min-height:20px}'+
  '.sbg-msg.ok{color:#51cd94}.sbg-msg.no{color:#e0b36a}'+
  '.sbg-q{font:800 15.5px/1.7 system-ui,Tahoma;color:#eaf6f2}'+
  '.sbg-img{max-width:100%;max-height:190px;display:block;margin:6px auto;border-radius:12px;background:rgba(255,255,255,.04)}'+
  '.sbg-lab{position:relative;display:inline-block;max-width:100%}'+
  '.sbg-lab img{max-width:100%;max-height:260px;display:block;border-radius:12px}'+
  '.sbg-dot{position:absolute;width:26px;height:26px;border-radius:50%;border:3px solid #9be7c4;background:rgba(8,34,42,.78);box-shadow:0 0 0 2px rgba(8,34,42,.6);transform:translate(-50%,-50%);cursor:pointer}'+
  '.sbg-dot.filled{border-style:solid;background:#51cd94;color:#06231a;font:800 9px system-ui,Tahoma;display:grid;place-items:center;padding:0;width:auto;min-width:22px;border-radius:999px}'+
  '@keyframes sbgPing{0%{box-shadow:0 0 0 0 rgba(155,231,196,.55)}100%{box-shadow:0 0 0 14px rgba(155,231,196,0)}}'+
  '.sbg-dot.ping{animation:sbgPing 1s ease-out 2}'+
  '.sbg-eq{font:800 22px system-ui,Tahoma;color:#eaf6f2;display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:center;direction:ltr}'+
  '.sbg-eq input{width:48px;font:800 18px system-ui,Tahoma;text-align:center;border-radius:9px;border:1.5px solid #1d5b68;background:#0d3540;color:#eaf6f2;padding:6px}'+
  '.sbg-atoms{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;font:800 13px system-ui,Tahoma;direction:ltr}'+
  '.sbg-row{display:flex;gap:8px;flex-wrap:wrap}'+
  '.sbg-btn{font:800 13px system-ui,Tahoma;border-radius:12px;padding:10px 14px;border:1.5px solid #1d5b68;background:#0d3540;color:#eaf6f2;cursor:pointer}'+
  '.sbg-btn.go{background:#51cd94;color:#06231a;border-color:#51cd94}'+
  '.sbg-stars{text-align:center;margin:6px 0}'+
  '.sbg-big{font:800 24px system-ui,Tahoma;color:#51cd94;text-align:center;margin:6px 0}'+
  '.sbg-sub{font:700 13px system-ui,Tahoma;color:#cfe0e2;text-align:center}'+
  '.sbg-tbl{border:1.5px solid #1d5b68;border-radius:12px;overflow:auto;max-height:280px}'+
  '.sbg-tr{display:flex;gap:8px;align-items:center;padding:8px 11px;border-bottom:1px solid rgba(255,255,255,.07);font:700 12.5px system-ui,Tahoma}'+
  '.sbg-tr:last-child{border-bottom:0}'+
  '.sbg-tr .nm{flex:1}'+
  '.sbg-tag{font:800 11px system-ui,Tahoma;border-radius:999px;padding:3px 9px;border:1.5px solid #1d5b68;color:#cfe0e2}'+
  '.sbg-tag.a{color:#9be7c4;border-color:#9be7c4}'+
  '.sbg-tag.b{color:#e0b36a;border-color:#e0b36a}'+
  '.sbg-tag.c{color:#c99bd6;border-color:#c99bd6}'+
  '@keyframes sbgPulse{0%{box-shadow:0 0 0 0 rgba(81,205,148,0)}30%{box-shadow:0 0 0 6px rgba(81,205,148,.35)}100%{box-shadow:0 0 0 0 rgba(81,205,148,0)}}'+
  '.sbg-first{animation:sbgPulse .9s ease-out 2;border-radius:14px;background:linear-gradient(135deg,rgba(138,154,91,.22),rgba(168,203,214,.22),rgba(124,107,176,.20))}'+
  '.sbg-help{display:inline-flex;align-items:center;gap:6px;background:rgba(168,203,214,.16);color:#cfe0e2;border:1.5px solid #1d5b68;border-radius:999px;padding:4px 10px;font:800 12px system-ui,Tahoma;margin:0 0 8px}'+
  '.sbg-help-inline{display:inline-block;background:rgba(168,203,214,.16);color:#cfe0e2;border-radius:999px;padding:2px 8px;font:800 11px system-ui,Tahoma}'+
  '.sbg-praise{color:#51cd94;font:800 15px system-ui,Tahoma;margin:6px 0}';
  document.head.appendChild(st);
}

/* ---- بنية اللعب ---- */
function play(host,game,opts){
  opts=opts||{};
  gameStyle();
  var S={host:host,game:game,score:0,max:0,log:[],gen:++GEN,onDone:opts.onDone||null};
  host.innerHTML='';
  var wrap=el('div','sbg-wrap'); host.appendChild(wrap);
  S.wrap=wrap;
  if(!game){ wrap.appendChild(el('div','sbg-msg','اللعبة مش موجودة')); return S; }
  loadImgs(function(){ start(); });
  function start(){
    var k=game.kind;
    if(k==='quiz') quizPlay(S);
    else if(k==='match') matchPlay(S);
    else if(k==='sort') sortPlay(S);
    else if(k==='order') orderPlay(S);
    else if(k==='label') labelPlay(S);
    else if(k==='balance') balancePlay(S);
    else if(k==='unit') unitPlay(S);
    else if(k==='error') errorPlay(S);
    else S.wrap.appendChild(el('div','sbg-msg','نوع اللعبة ده لسه مش مدعوم'));
  }
  return S;
}
function hintBar(S){
  var bar=el('div','sbg-bar');
  var btn=el('button','sbg-ask',helpIcon()+'مساعدة');
  var att=el('span','sbg-att','جاوب لوحده');
  var box=el('div','sbg-hints');
  bar.appendChild(btn); bar.appendChild(att);
  S.wrap.appendChild(bar); S.wrap.appendChild(box);
  S.h={n:0,btn:btn,att:att,box:box,total:3};
  btn.onclick=function(){ askHint(S); };
  return S.h;
}
function setLevels(S,levels){ S.levels=levels||[]; S.h.total=S.levels.length; }
function resetHints(S){
  if(!S.h) return;
  S.h.n=0; S.h.box.innerHTML=''; S.h.att.textContent='جاوب لوحده';
  S.h.btn.disabled=false; S.h.btn.innerHTML=helpIcon()+'مساعدة';
}
function askHint(S){
  if(!S.h||!S.levels) return;
  if(S.h.n>=S.levels.length) return;
  var raw=S.levels[S.h.n];
  var t=(typeof raw==='function')?String(raw()):String(raw);
  S.h.n++;
  var line=el('div','sbg-hint','<b>'+S.h.n+'</b>'+esc(t));
  S.h.box.appendChild(line);
  S.h.att.textContent=attemptLabel({used:function(){ return S.h.n; },total:S.levels.length});
  if(S.h.n>=S.levels.length){ S.h.btn.disabled=true; S.h.btn.textContent='خلصت المساعدات'; }
}
function say(S,txt,ok){
  if(!S.msg){ S.msg=el('div','sbg-msg'); S.wrap.appendChild(S.msg); }
  S.msg.className='sbg-msg '+(ok?'ok':'no');
  S.msg.textContent=txt;
}
function logItem(S,name,ok){
  var att=S.h?attemptLabel({used:function(){ return S.h.n; },total:S.levels.length}):'جاوب لوحده';
  S.log.push({item:name,ok:!!ok,hints:S.h?S.h.n:0,att:att});
  return att;
}
function award(S,n){ S.score+=n; }

/* ---- صنّف ---- */
function sortPlay(S){
  var sets=(S.game.sets||[]).filter(Boolean); if(!sets.length) return say(S,'مفيش بيانات للعبة دي',false);
  var set=sets[Math.floor(Math.random()*sets.length)];
  var items=set.items.map(function(it,i){ return {id:i,t:it[0],bin:it[1]}; });
  var shuf=items.slice().sort(function(){ return Math.random()-.5; });
  var chips=el('div','sbg-chips'), bins=el('div','sbg-bins');
  S.wrap.appendChild(chips); S.wrap.appendChild(bins);
  hintBar(S);
  var sel=null, placed=0, wrong=0;
  setLevels(S,[
    (set.hints&&set.hints[0])||'الكلمات نوعين مختلفين — قارني بينهم.',
    (set.hints&&set.hints[1])||'اسألي على كل كلمة: بتنمو وتتنفس وتتكاثر؟',
    'اختاري كلمة الأول وبعدين هقولك مكانها بالظبط'
  ]);
  set.bins.forEach(function(b){
    var d=el('div','sbg-bin','<b>'+esc(b)+'</b>'); d.dataset.bin=b;
    d.onclick=function(){
      if(!sel){ say(S,'اختاري كلمة الأول من فوق',false); return; }
      var w=sel.textContent;
      if(sel.dataset.bin===b){
        d.appendChild(el('div','it',esc(w)));
        sel.remove(); sel=null; placed++;
        var att=logItem(S,'«'+w+'» → '+b,true);
        award(S,10); say(S,'صح ✓'+(att!=='جاوب لوحده'?' ('+att+')':''),true);
        if(placed===items.length) finish(S,'صنّف');
      } else {
        wrong++;
        say(S,'مش المكان الصح. لو محتاجة معلومة جديدة دوسي على «مساعدة»',false);
        if(wrong%2===0) askHint(S);
      }
    };
    bins.appendChild(d);
  });
  shuf.forEach(function(it){
    var c=el('button','sbg-chip',esc(it.t)); c.dataset.bin=it.bin;
    c.onclick=function(){
      Array.prototype.forEach.call(chips.children,function(x){ x.classList.remove('sel'); });
      c.classList.add('sel'); sel=c;
      resetHints(S);
      setLevels(S,[
        (set.hints&&set.hints[0])||'قارني الكلمة بالباقي: هي من نوع إيه؟',
        (set.hints&&set.hints[1])||'اسألي على كل كلمة: بتنمو وتتنفس وتتكاثر؟',
        '«'+it.t+'» مكانها «'+it.bin+'»'
      ]);
    };
    chips.appendChild(c);
  });
}

/* ---- طابق ---- */
function matchPlay(S){
  var pairs=(S.game.pairs||[]).filter(function(p){ return p&&p.length; });
  if(!pairs.length) return say(S,'مفيش بيانات للعبة دي',false);
  var withImg=!!S.game.withImages;
  var left=pairs.map(function(p,i){ return {i:i,t:p[0],img:p[2],h:p[3]}; });
  var right=pairs.map(function(p,i){ return {i:i,t:p[1]}; }).sort(function(){ return Math.random()-.5; });
  var grid=el('div','sbg-row'); grid.style.display='grid'; grid.style.gridTemplateColumns='1fr 1fr'; grid.style.gap='10px';
  var L=el('div','sbg-chips'), R=el('div','sbg-chips');
  L.style.flexDirection='column'; R.style.flexDirection='column';
  grid.appendChild(L); grid.appendChild(R); S.wrap.appendChild(grid);
  hintBar(S);
  var sel=null, done=0;
  setLevels(S,[
    'بصّي على الشكل أو التعريف واستبعدي اللي متطابقش.',
    'اختاري من الشمال الأول، وبعدين هديك معلومة عن الاسم الصح.',
    'اختاري عنصر من الشمال عشان أوصلك للاسم الصح'
  ]);
  left.forEach(function(p){
    var b=el('button','sbg-chip');
    var src=withImg?imgSrc(p.img):'';
    if(src) b.innerHTML='<img src="'+src+'" alt="">';
    else b.textContent=p.t;
    b.onclick=function(){
      if(b.classList.contains('done')) return;
      Array.prototype.forEach.call(L.children,function(x){ x.classList.remove('sel'); });
      b.classList.add('sel'); sel=b;
      resetHints(S);
      var correct=right.filter(function(r){ return r.i===p.i; })[0];
      var lv=[];
      if(p.h&&p.h.length){ lv=p.h.slice(); }
      else {
        lv.push('بصّي على الشكل: هو أقرب لإيه من اللي قدامك؟ استبعدي الاسم اللي متطابقش مع الشكل.');
        lv.push('الاسم الصح مكوّن من '+((correct&&correct.t||'').trim().split(/\s+/).length)+' كلمة و'+((correct&&correct.t||'').replace(/\s/g,'').length)+' حرف.');
      }
      lv.push('الاسم الصح: «'+((correct&&correct.t)||'')+'»');
      setLevels(S,lv);
    };
    L.appendChild(b);
  });
  right.forEach(function(p){
    var b=el('button','sbg-chip',esc(p.t)); b.dataset.i=p.i;
    b.onclick=function(){
      if(!sel){ say(S,'اختاري من الشمال الأول',false); return; }
      if(sel.dataset.i===String(p.i)||sel.dataset.i===p.i){
        sel.classList.add('done'); b.classList.add('done'); sel.classList.remove('sel');
        var nm=left.filter(function(x){ return x.i===p.i; })[0];
        var att=logItem(S,(nm?nm.t:p.t),true);
        sel=null; done++; award(S,10);
        say(S,'صح ✓'+(att!=='جاوب لوحده'?' ('+att+')':''),true);
        if(done===left.length) finish(S,S.game.title||'طابق');
      } else {
        b.classList.add('wrong'); setTimeout(function(){ b.classList.remove('wrong'); },600);
        say(S,'مش ده. دوسي على «مساعدة» لو عايزة معلومة تساعدك',false);
      }
    };
    R.appendChild(b);
  });
}

/* ---- اختبار ---- */
function quizPlay(S){
  var qs=(S.game.questions||[]).filter(Boolean);
  if(!qs.length) return say(S,'مفيش أسئلة',false);
  var timed=!!(S.game.timer||S.game.id==='quiz2');
  var i=0, answered=false, myGen=S.gen, tid=null;
  var head=el('div','sbg-msg'), body=el('div');
  S.wrap.appendChild(head); S.wrap.appendChild(body);
  hintBar(S);
  function stopT(){ if(tid){ clearInterval(tid); tid=null; } }
  function renderQ(){
    stopT(); answered=false; resetHints(S);
    var q=qs[i];
    head.textContent='سؤال '+(i+1)+' من '+qs.length;
    body.innerHTML='';
    if(q.img){ var s=imgSrc(q.img); if(s){ var im=el('img','sbg-img'); im.src=s; body.appendChild(im); } }
    body.appendChild(el('div','sbg-q',esc(q.q)));
    var box=el('div'); body.appendChild(box);
    setLevels(S,[
      (q.hints&&q.hints[0])||'قارني بين الخيارات: أي واحد بيوصف اللي في السؤال؟',
      (q.hints&&q.hints[1])||'القاعدة اللي بتحكم السؤال دي مش موجودة في البيانات.',
      'الإجابة الصح: «'+q.opts[q.a]+'»'
    ]);
    var tEl=null;
    if(timed){ tEl=el('span','sbg-att','⏱ 20'); if(S.h) S.h.btn.parentNode.insertBefore(tEl,S.h.btn); }
    q.opts.forEach(function(o,idx){
      var b=el('button','sbg-opt',esc(o));
      b.onclick=function(){
        if(answered) return; answered=true;
        if(idx===q.a){
          b.classList.add('ok');
          var att=logItem(S,'س'+(i+1)+': '+q.q,true);
          award(S,timed?15:10);
          say(S,'صح ✓'+(att!=='جاوب لوحده'?' ('+att+')':''),true);
          if(S.h&&S.h.n===0) celebrate(S.wrap,true,S.wrap);
        } else {
          b.classList.add('no');
          Array.prototype.forEach.call(box.children,function(x,k){ if(k===q.a) x.classList.add('ok'); });
          logItem(S,'س'+(i+1)+': '+q.q,false);
          say(S,'مش دي. الإجابة الصح مظللة، ودوسي على «مساعدة» تعرفي ليه',false);
        }
        setTimeout(function(){ if(S.gen===myGen) next(); },1200);
      };
      box.appendChild(b);
    });
    if(timed){
      var t=20;
      tid=setInterval(function(){
        if(S.gen!==myGen){ stopT(); return; }
        t--; if(tEl) tEl.textContent='⏱ '+t;
        if(t<=0){ stopT(); if(!answered){ answered=true; logItem(S,'س'+(i+1)+': '+q.q,false); say(S,'خلص الوقت',false); setTimeout(function(){ if(S.gen===myGen) next(); },800); } }
      },1000);
    }
  }
  function next(){ i++; if(i<qs.length) renderQ(); else { stopT(); finish(S,S.game.title||'اختبار'); } }
  renderQ();
}

/* ---- رتّب ---- */
function orderPlay(S){
  var sets=(S.game.sets||[]).filter(Boolean); if(!sets.length) return say(S,'مفيش بيانات',false);
  var set=sets[Math.floor(Math.random()*sets.length)];
  var shuf=set.steps.slice().sort(function(){ return Math.random()-.5; });
  S.wrap.appendChild(el('div','sbg-q','رتّبي: '+esc(set.title)));
  var chips=el('div','sbg-chips'), doneBox=el('div','sbg-chips');
  S.wrap.appendChild(chips); S.wrap.appendChild(doneBox);
  hintBar(S);
  var pos=0;
  setLevels(S,[
    (set.hints&&set.hints[0])||'فكري في أول خطوة: إيه اللي بيبدأ العملية؟',
    (set.hints&&set.hints[1])||'الترتيب: من البداية للنهاية خطوة ورا خطوة.',
    'الخطوة اللي بعدها: «'+set.steps[0]+'»'
  ]);
  shuf.forEach(function(s){
    var b=el('button','sbg-chip',esc(s));
    b.onclick=function(){
      if(b.classList.contains('done')) return;
      if(s===set.steps[pos]){
        b.classList.add('done'); b.disabled=true;
        doneBox.appendChild(el('div','sbg-chip done',(pos+1)+'. '+esc(s)));
        pos++; var att=logItem(S,s,true); award(S,10);
        say(S,'صح ✓'+(att!=='جاوب لوحده'?' ('+att+')':''),true);
        resetHints(S);
        setLevels(S,[
          (set.hints&&set.hints[0])||'',
          (set.hints&&set.hints[1])||'',
          'الخطوة اللي بعدها: «'+(set.steps[pos]||'خلصت')+'»'
        ]);
        if(pos===set.steps.length) finish(S,'رتّب الخطوات');
      } else {
        b.classList.add('wrong'); setTimeout(function(){ b.classList.remove('wrong'); },600);
        say(S,'مش دي اللي بعدها. دوسي على «مساعدة» لو محتاجة ترتيب',false);
      }
    };
    chips.appendChild(b);
  });
}

/* ---- الملصقات على الرسم ---- */
function labelPlay(S){
  var targets=(S.game.targets||[]).filter(Boolean);
  var src=imgSrc(S.game.img);
  if(!targets.length) return say(S,'مفيش بيانات',false);
  if(!src) return say(S,'صورة اللعبة مش موجودة (science-images.json)',false);
  var chips=el('div','sbg-chips'), lab=el('div','sbg-lab');
  var im=el('img'); im.src=src; lab.appendChild(im);
  S.wrap.appendChild(chips); S.wrap.appendChild(lab);
  hintBar(S);
  var sel=null, done=0;
  setLevels(S,[
    'كل جزء في الخلية له شكل ومكان مختلف — قارني بينهم.',
    'اختاري ملصق من فوق الأول عشان أديك معلومة عنه.',
    'اختاري ملصق من فوق وهنوّرلك مكانه'
  ]);
  targets.forEach(function(t,i){
    var d=el('div','sbg-dot'); d.dataset.i=i; d.style.left=t.x+'%'; d.style.top=t.y+'%';
    d.onclick=function(){
      if(!sel){ say(S,'اختاري ملصق الأول',false); return; }
      if(sel.dataset.t===t.t){
        d.classList.add('filled'); d.textContent=t.t;
        sel.classList.add('done'); sel.classList.remove('sel');
        var att=logItem(S,t.t,true); sel=null; done++; award(S,10);
        say(S,'صح ✓'+(att!=='جاوب لوحده'?' ('+att+')':''),true);
        if(done===targets.length) finish(S,'الملصقات على الرسم');
      } else say(S,'المكان ده مش «'+sel.dataset.t+'». دوسي على «مساعدة» للمعلومة',false);
    };
    lab.appendChild(d);
  });
  targets.slice().sort(function(){ return Math.random()-.5; }).forEach(function(t){
    var b=el('button','sbg-chip',esc(t.t)); b.dataset.t=t.t;
    b.onclick=function(){
      if(b.classList.contains('done')) return;
      Array.prototype.forEach.call(chips.children,function(x){ x.classList.remove('sel'); });
      b.classList.add('sel'); sel=b;
      resetHints(S);
      var lv=(t.hints&&t.hints.length?t.hints.slice():['فكري في شكل الجزء ده ومكانه.']);
      lv.push('هيّاه النقطة اللي بتعمل نبضة دلوقتي');
      setLevels(S,lv);
      /* المستوى الأخير بينوّر النقطة الصح */
      var idx=targets.indexOf(t);
      S.h.btn.addEventListener('click',function once(){
        if(S.h.n>=S.levels.length-0){
          var dots=lab.querySelectorAll('.sbg-dot');
          if(dots[idx]){ dots[idx].classList.add('ping'); setTimeout(function(){ dots[idx].classList.remove('ping'); },2100); }
          S.h.btn.removeEventListener('click',once);
        }
      });
    };
    chips.appendChild(b);
  });
}

/* ---- وازن المعادلة ---- */
var SPEC={'H₂':{H:2},'O₂':{O:2},'H₂O':{H:2,O:1},'CH₄':{C:1,H:4},'CO₂':{C:1,O:2},'N₂':{N:2},'NH₃':{N:1,H:3},
'Na':{Na:1},'Cl₂':{Cl:2},'NaCl':{Na:1,Cl:1},'Mg':{Mg:1},'MgO':{Mg:1,O:1},'CaCO₃':{Ca:1,C:1,O:3},
'CaO':{Ca:1,O:1},'HCl':{H:1,Cl:1},'Zn':{Zn:1},'ZnCl₂':{Zn:1,Cl:2},'Fe':{Fe:1},'FeS':{Fe:1},'S':{S:1}};
function balancePlay(S){
  var sets=(S.game.sets||[]).filter(Boolean); if(!sets.length) return say(S,'مفيش معادلات',false);
  var eq=sets[Math.floor(Math.random()*sets.length)];
  var row=el('div','sbg-eq'), atoms=el('div','sbg-atoms');
  S.wrap.appendChild(el('div','sbg-q','وازني المعادلة'));
  S.wrap.appendChild(row); S.wrap.appendChild(atoms);
  hintBar(S);
  var inputs=[];
  function addSpecies(f,side){
    var inp=el('input'); inp.type='number'; inp.min='1'; inp.max='9'; inp.value='1';
    inp.oninput=update;
    row.appendChild(inp); inputs.push({inp:inp,f:f,side:side});
    row.appendChild(el('span','',' '+esc(f)+' '));
  }
  eq.left.forEach(function(f,i){ if(i) row.appendChild(el('span','','+')); addSpecies(f,'L'); });
  row.appendChild(el('span','','→'));
  eq.right.forEach(function(f,i){ if(i) row.appendChild(el('span','','+')); addSpecies(f,'R'); });
  var checkBtn=el('button','sbg-btn go','تحقق'), newBtn=el('button','sbg-btn','معادلة تانية');
  var rr=el('div','sbg-row'); rr.appendChild(checkBtn); rr.appendChild(newBtn); S.wrap.appendChild(rr);
  function counts(){
    var L={},R={};
    inputs.forEach(function(o){
      var c=Math.max(1,Math.min(9,parseInt(o.inp.value||'1',10)||1));
      Object.keys(SPEC[o.f]||{}).forEach(function(k){ var t=o.side==='L'?L:R; t[k]=(t[k]||0)+(SPEC[o.f][k]*c); });
    });
    return {L:L,R:R};
  }
  function update(){
    var c=counts(), els={};
    Object.keys(c.L).forEach(function(k){ els[k]=1; }); Object.keys(c.R).forEach(function(k){ els[k]=1; });
    atoms.innerHTML=Object.keys(els).map(function(k){
      var a=c.L[k]||0,b=c.R[k]||0, ok=a===b;
      return '<span>'+esc(k)+': <b style="color:'+(ok?'#51cd94':'#e0b36a')+'">'+a+'</b> / <b style="color:'+(ok?'#51cd94':'#e0b36a')+'">'+b+'</b></span>';
    }).join('');
  }
  var AR_EL={H:'الهيدروجين',O:'الأكسجين',C:'الكربون',N:'النيتروجين',Na:'الصوديوم',Cl:'الكلور',Mg:'الماغنسيوم',Ca:'الكالسيوم',Zn:'الزنك',Fe:'الحديد',S:'الكبريت'};
  function diffText(){
    var c=counts(), out=[];
    var els={}; Object.keys(c.L).forEach(function(k){ els[k]=1; }); Object.keys(c.R).forEach(function(k){ els[k]=1; });
    Object.keys(els).forEach(function(k){
      var a=c.L[k]||0,b=c.R[k]||0;
      if(a!==b){
        var nm=AR_EL[k]||k;
        var side=(a<b)?'ناقص على اليمين':'زيادة على اليمين';
        out.push(nm+' '+side+' (شمال '+a+' · يمين '+b+')');
      }
    });
    return out.join('، و');
  }
  function solText(){
    var parts=[];
    eq.left.forEach(function(f,i){ parts.push((eq.sol[i]===1?'':eq.sol[i])+f); });
    var s=parts.join(' + ')+' → ';
    var r=[];
    eq.right.forEach(function(f,i){ var k=eq.sol[eq.left.length+i]; r.push((k===1?'':k)+f); });
    return s+r.join(' + ');
  }
  setLevels(S,[
    function(){ var d=diffText(); return d?('الذرات اللي مش متساوية: '+d):'كل الذرات متساوية — دوسي تحقق'; },
    'لازم المعامل اللي جنب الصيغة يضرب كل ذراتها. كبّري المعامل اللي ناقص على الجهة اللي فيها ذرات أقل.',
    'الحل: '+solText()
  ]);
  checkBtn.onclick=function(){
    var c=counts(), els={};
    Object.keys(c.L).forEach(function(k){ els[k]=1; }); Object.keys(c.R).forEach(function(k){ els[k]=1; });
    var ok=Object.keys(els).every(function(k){ return (c.L[k]||0)===(c.R[k]||0); });
    if(ok){ var att=logItem(S,'وازن: '+eq.left.join('+')+' → '+eq.right.join('+'),true); award(S,20); finish(S,'وازن المعادلة'); }
    else say(S,'لسه مش موزونة. الأرقام اللي بلون مختلف هي اللي مش متساوية',false);
  };
  newBtn.onclick=function(){ play(S.host,S.game,{}); };
  update();
}

/* ---- الوحدة الصح: كمية → الوحدة المناسبة من ٤ ---- */
function unitPlay(S){
  var qs=(S.game.questions||[]).filter(Boolean);
  if(!qs.length) return say(S,'مفيش أسئلة',false);
  var i=0, answered=false, myGen=S.gen;
  var head=el('div','sbg-msg'), body=el('div');
  S.wrap.appendChild(head); S.wrap.appendChild(body);
  hintBar(S);
  function renderQ(){
    answered=false; resetHints(S);
    if(S.msg){ S.msg.className='sbg-msg'; S.msg.textContent=''; }
    var q=qs[i];
    head.textContent='سؤال '+(i+1)+' من '+qs.length;
    body.innerHTML='';
    body.appendChild(el('div','sbg-q',esc(q.q)));
    var box=el('div'); box.style.display='grid'; box.style.gridTemplateColumns='1fr 1fr'; box.style.gap='8px';
    box.style.maxWidth='620px'; body.appendChild(box);
    setLevels(S,[
      (q.hints&&q.hints[0])||'الكمية اللي في السؤال نوعها إيه؟ كل كمية ليها وحداتها.',
      (q.hints&&q.hints[1])||'قارني الرقم بحجم الوحدة: الوحدة كبيرة جدًا ولا صغيرة جدًا على الرقم ده؟',
      'الوحدة الصح: «'+q.opts[q.a]+'» — '+(q.why||'')
    ]);
    q.opts.forEach(function(o,idx){
      var b=el('button','sbg-opt',esc(o));
      b.onclick=function(){
        if(answered) return; answered=true;
        if(idx===q.a){
          b.classList.add('ok');
          var att=logItem(S,'س'+(i+1)+': '+q.q,true);
          award(S,10);
          say(S,'صح ✓ '+(q.why||'')+(att!=='جاوب لوحده'?' ('+att+')':''),true);
          if(S.h&&S.h.n===0) celebrate(S.wrap,true,S.wrap);
        } else {
          b.classList.add('no');
          Array.prototype.forEach.call(box.children,function(x,k){ if(k===q.a) x.classList.add('ok'); });
          logItem(S,'س'+(i+1)+': '+q.q,false);
          say(S,'مش دي. الوحدة الصح مظللة — '+(q.why||''),false);
          var nb=el('button','sbg-btn go','السؤال اللي بعده');
          nb.onclick=function(){ if(S.gen===myGen) next(); };
          body.appendChild(nb);
        }
        if(idx===q.a) setTimeout(function(){ if(S.gen===myGen) next(); },1100);
      };
      box.appendChild(b);
    });
  }
  function next(){ i++; if(i<qs.length) renderQ(); else finish(S,S.game.title||'الوحدة الصح'); }
  renderQ();
}

/* ---- اكتشف الخطأ ---- */
function errorPlay(S){
  var sets=(S.game.sets||[]).filter(Boolean); if(!sets.length) return say(S,'مفيش بيانات',false);
  var st=sets[Math.floor(Math.random()*sets.length)];
  S.wrap.appendChild(el('div','sbg-q','فين الخطأ في المعادلة دي؟'));
  var eqEl=el('div','sbg-eq',esc(st.eq)); eqEl.style.fontSize='24px'; S.wrap.appendChild(eqEl);
  var box=el('div'); S.wrap.appendChild(box);
  hintBar(S);
  setLevels(S,[
    (st.hints&&st.hints[0])||'عدّي الذرات على الجهتين',
    (st.hints&&st.hints[1])||'شوفي الصيغة الكيميائية نفسها',
    'الإجابة الصح: «'+st.opts[st.a]+'»'
  ]);
  st.opts.map(function(o,i){ return {o:o,i:i}; }).sort(function(){ return Math.random()-.5; }).forEach(function(o){
    var b=el('button','sbg-opt',esc(o.o));
    b.onclick=function(){
      if(o.i===st.a){ b.classList.add('ok'); var att=logItem(S,st.eq,true); award(S,15); finish(S,'اكتشف الخطأ'); }
      else { b.classList.add('no'); logItem(S,st.eq,false); say(S,'مش ده. دوسي على «مساعدة» للمعلومة',false); }
    };
    box.appendChild(b);
  });
}

/* ---- شاشة النتايج ---- */
function starsFor(score,max){ var p=max>0?score/max:0; return p>=0.9?3:(p>=0.6?2:1); }
function starSvg(on){
  return '<svg viewBox="0 0 24 24" width="30" height="30" style="margin:0 3px"><path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" fill="'+(on?'#e0b36a':'rgba(255,255,255,.12)')+'" stroke="'+(on?'#e0b36a':'rgba(255,255,255,.3)')+'" stroke-width="1.4"/></svg>';
}
function tagFor(att){
  var c=att==='جاوب لوحده'?'a':(att==='مساعدة كاملة'?'c':'b');
  return '<span class="sbg-tag '+c+'">'+esc(att)+'</span>';
}
function finish(S,name){
  var max=S.log.length*10||1;
  var stars=starsFor(S.score,max);
  saveResult(name,S.score,max,S.log);
  var w=S.wrap; w.innerHTML='';
  w.appendChild(el('div','sbg-stars',[1,2,3].map(function(i){ return starSvg(i<=stars); }).join('')));
  w.appendChild(el('div','sbg-big',stars===3?'بطل':(stars===2?'عالم صغير':'برافو')));
  w.appendChild(el('div','sbg-sub','نتيجتك: '+S.score+' من '+max));
  var free=S.log.filter(function(x){ return x.att==='جاوب لوحده'; }).length;
  w.appendChild(el('div','sbg-sub','جاوب لوحده: '+free+' · بمساعدة: '+(S.log.filter(function(x){return x.att==='بمساعدة';}).length)+' · مساعدة كاملة: '+(S.log.filter(function(x){return x.att==='مساعدة كاملة';}).length)));
  if(S.log.length){
    var tbl=el('div','sbg-tbl');
    S.log.forEach(function(x){
      var tr=el('div','sbg-tr');
      tr.appendChild(el('span','nm',esc(x.item)));
      tr.appendChild(el('span','',helpIcon()+'×'+x.hints));
      tr.appendChild(el('span','',tagFor(x.att)));
      tbl.appendChild(tr);
    });
    w.appendChild(tbl);
  }
  var row=el('div','sbg-row');
  var again=el('button','sbg-btn go','العب تاني'), other=el('button','sbg-btn','لعبة تانية');
  again.onclick=function(){ play(S.host,S.game,{onDone:S.onDone}); };
  other.onclick=function(){ if(S.onDone) S.onDone(); else if(window.SBGAMES&&SBGAMES.list) SBGAMES.list(S.host); };
  row.appendChild(again); row.appendChild(other); w.appendChild(row);
  if(S.onDone) { try{ S.onDone(S); }catch(e){} }
}
function loadResults(){ try{ return JSON.parse(localStorage.getItem(RES_KEY)||'[]'); }catch(e){ return []; } }
function saveResult(game,score,max,log){
  var r=loadResults();
  r.push({g:game,s:score,m:max,t:Date.now(),log:(log||[]).map(function(x){ return {i:x.item,h:x.hints,a:x.att}; })});
  try{ localStorage.setItem(RES_KEY,JSON.stringify(r.slice(-80))); }catch(e){}
}
function resultsBoard(host){
  gameStyle();
  var r=loadResults();
  host.innerHTML='';
  var w=el('div','sbg-wrap'); host.appendChild(w);
  var total=r.reduce(function(a,x){ return a+(x.s||0); },0);
  var free=0, helped=0, full=0;
  r.forEach(function(x){ (x.log||[]).forEach(function(y){ if(y.a==='جاوب لوحده') free++; else if(y.a==='مساعدة كاملة') full++; else helped++; }); });
  w.appendChild(el('div','sbg-q','لوحة نتائج الفصل'));
  w.appendChild(el('div','sbg-sub','عدد الألعاب: '+r.length+' · مجموع النقاط: '+total+' · جاوب لوحده: '+free+' · بمساعدة: '+helped+' · مساعدة كاملة: '+full));
  var tbl=el('div','sbg-tbl');
  if(!r.length) tbl.appendChild(el('div','sbg-tr','<span class="nm">مفيش نتايج لسه</span>'));
  r.slice().reverse().forEach(function(x){
    var tr=el('div','sbg-tr');
    tr.appendChild(el('span','nm',esc(x.g||'')));
    tr.appendChild(el('span','',x.s+'/'+x.m));
    tr.appendChild(el('span','','★'.repeat(starsFor(x.s,x.m))));
    tbl.appendChild(tr);
  });
  w.appendChild(tbl);
  var row=el('div','sbg-row');
  var clr=el('button','sbg-btn','مسح النتائج');
  clr.onclick=function(){ try{ localStorage.removeItem(RES_KEY); }catch(e){} resultsBoard(host); };
  row.appendChild(clr); w.appendChild(row);
}

/* ---- قائمة الألعاب لصف/درس ---- */
function list(host,opts){
  opts=opts||{};
  gameStyle();
  var grade=opts.grade||'', lessonId=opts.lessonId||'';
  host.innerHTML='';
  var w=el('div','sbg-wrap'); host.appendChild(w);
  var got=forLesson(grade,lessonId);
  function card(g){
    var c=el('button','sbg-chip');
    c.style.cssText='display:block;width:100%;text-align:start;padding:12px';
    c.innerHTML='<b style="display:block;font-size:14.5px">'+esc(g.title)+'</b><span style="display:block;font-weight:700;font-size:12px;color:#9fb7bd;margin-top:4px">'+esc(g.desc||'')+'</span>'+
      '<span class="sbg-tag" style="margin-top:6px;display:inline-block">'+(GRADE_AR[g.grade]||g.grade||'')+'</span>';
    c.onclick=function(){ play(host,g,{onDone:function(){ list(host,opts); }}); };
    return c;
  }
  if(!got.games.length){ w.appendChild(el('div','sbg-msg','مفيش ألعاب مربوطة بالدرس ده لسه')); }
  got.games.forEach(function(g){ w.appendChild(card(g)); });
  if(got.others&&got.others.length){
    w.appendChild(el('div','sbg-sub','ألعاب تانية (مش مربوطة بالصف ده)'));
    got.others.forEach(function(g){ w.appendChild(card(g)); });
  }
}


/* ================= التثبيت في الصفحات + وضع التعديل ================= */
function overlay(){
  var m=document.getElementById('sbgModal');
  if(m) return m;
  m=el('div'); m.id='sbgModal';
  m.style.cssText='position:fixed;inset:0;z-index:200000;background:#08222a;display:none;overflow:auto;padding:10px';
  m.innerHTML='<div style="max-width:760px;margin:0 auto">'+
    '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px 2px 10px">'+
      '<b style="font:800 16px system-ui,Tahoma;color:#eaf6f2;white-space:nowrap">ألعاب العلوم</b>'+
      '<span id="sbgSub" style="font:800 11.5px system-ui,Tahoma;color:#9fb7bd;white-space:nowrap"></span>'+
      '<div style="margin-inline-start:auto;display:flex;gap:6px;flex-wrap:wrap">'+
        '<button id="sbgEdit" class="sbg-btn">تعديل الأسئلة</button>'+
        '<button id="sbgX" class="sbg-btn">رجوع للسبورة</button>'+
      '</div>'+
    '</div><div id="sbgHost"></div></div>';
  document.body.appendChild(m);
  m.querySelector('#sbgX').onclick=function(){ m.style.display='none'; };
  return m;
}
var MOUNT={grade:'',lessonId:'',editing:false};
function mount(opts){
  opts=opts||{};
  MOUNT.grade=opts.grade!=null?opts.grade:MOUNT.grade;
  MOUNT.lessonId=opts.lessonId!=null?opts.lessonId:MOUNT.lessonId;
  MOUNT.editing=!!opts.editing;
  gameStyle();
  var m=overlay();
  var sub=m.querySelector('#sbgSub');
  if(sub) sub.textContent=MOUNT.grade?(GRADE_AR[MOUNT.grade]||MOUNT.grade):'كل الصفوف';
  var eb=m.querySelector('#sbgEdit');
  eb.textContent=MOUNT.editing?'خلصت التعديل':'تعديل الأسئلة';
  eb.onclick=function(){
    MOUNT.editing=!MOUNT.editing;
    mount({editing:MOUNT.editing}); open();
  };
  return m;
}
function open(){
  var m=overlay(); m.style.display='block';
  var host=m.querySelector('#sbgHost');
  load(function(){ if(MOUNT.editing) editList(host); else list(host,{grade:MOUNT.grade,lessonId:MOUNT.lessonId}); });
}

/* ---- وضع التعديل: قائمة الألعاب ---- */
function editList(host){
  host.innerHTML='';
  var w=el('div','sbg-wrap'); host.appendChild(w);
  w.appendChild(el('div','sbg-sub','اختاري اللعبة اللي عايزة تعدّلي أسئلتها'));
  all().forEach(function(g){
    var b=el('button','sbg-chip');
    b.style.cssText='display:block;width:100%;text-align:start;padding:12px;margin:6px 0';
    b.innerHTML='<b>'+esc(g.title)+'</b> <span class="sbg-tag">'+esc(GRADE_AR[g.grade]||g.grade||'')+'</span>'+
      '<span style="display:block;font:700 11.5px system-ui;color:#9fb7bd;margin-top:4px">'+esc(g.desc||'')+'</span>';
    b.onclick=function(){ editor(host,g); };
    w.appendChild(b);
  });
}

/* ---- المحرّر ---- */
function editor(host,game){
  var kind=game.kind;
  var canEdit=(kind==='quiz'||kind==='error');
  host.innerHTML='';
  var w=el('div','sbg-wrap'); host.appendChild(w);
  var back=el('button','sbg-btn','→ رجوع لقائمة الألعاب');
  back.onclick=function(){ editList(host); };
  w.appendChild(back);
  w.appendChild(el('div','sbg-q',esc(game.title)));
  if(!canEdit){
    w.appendChild(el('div','sbg-msg','التعديل الجاهز دلوقتي للاختبارات (اختيار من متعدد). اللعبة دي بياناتها من ملف الألعاب — نقدر نضيف تعديلها بعدين.'));
    return;
  }
  var listBox=el('div'); w.appendChild(listBox);
  function items(){ return game.questions||game.sets||[]; }
  function redraw(){
    listBox.innerHTML='';
    items().forEach(function(it,idx){
      var row=el('div','sbg-tr');
      row.appendChild(el('span','nm',esc((kind==='quiz'?it.q:it.eq)||'')));
      var ed=el('button','sbg-btn','تعديل'); ed.style.padding='6px 10px';
      ed.onclick=function(){ form(idx); };
      var del=el('button','sbg-btn','حذف'); del.style.padding='6px 10px';
      del.onclick=function(){
        if(!confirm('تحذفي السؤال ده؟')) return;
        items().splice(idx,1); saveGame(game); redraw();
      };
      row.appendChild(ed); row.appendChild(del);
      listBox.appendChild(row);
    });
    var add=el('button','sbg-btn go','+ سؤال جديد');
    add.onclick=function(){ form(-1); };
    listBox.appendChild(add);
  }
  function form(idx){
    var it=idx>=0?items()[idx]:(kind==='quiz'?{q:'',opts:['','','',''],a:0}:{eq:'',opts:['','',''],a:0});
    listBox.innerHTML='';
    var f=el('div','sbg-wrap');
    var qIn=el('input'); qIn.type='text'; qIn.value=(kind==='quiz'?it.q:it.eq)||'';
    qIn.style.cssText='width:100%;font:800 14px system-ui;padding:10px;border-radius:10px;border:1.5px solid #1d5b68;background:#0d3540;color:#eaf6f2';
    qIn.placeholder=kind==='quiz'?'نص السؤال':'المعادلة (مثال: H2 + O2 -> H2O)';
    f.appendChild(el('div','sbg-sub',kind==='quiz'?'السؤال':'المعادلة'));
    f.appendChild(qIn);
    f.appendChild(el('div','sbg-sub','الاختيارات — علّمي علامة على الإجابة الصح'));
    var optIns=[];
    (it.opts||[]).forEach(function(o,i){
      var r=el('div','sbg-row'); r.style.alignItems='center';
      var radio=el('input'); radio.type='radio'; radio.name='sbgA'; radio.checked=(i===it.a);
      var inp=el('input'); inp.type='text'; inp.value=o;
      inp.style.cssText='flex:1;font:700 13px system-ui;padding:9px;border-radius:10px;border:1.5px solid #1d5b68;background:#0d3540;color:#eaf6f2';
      r.appendChild(radio); r.appendChild(inp);
      f.appendChild(r); optIns.push({radio:radio,inp:inp});
    });
    var save=el('button','sbg-btn go','حفظ');
    save.onclick=function(){
      var correct=0; optIns.forEach(function(o,i){ if(o.radio.checked) correct=i; });
      var opts=optIns.map(function(o){ return o.inp.value.trim(); });
      if(!qIn.value.trim()||opts.some(function(x){ return !x; })){ alert('املأي السؤال وكل الاختيارات'); return; }
      var txt=qIn.value.trim();
      var changed=(txt!==(kind==='quiz'?(it.q||''):(it.eq||'')))||JSON.stringify(opts)!==JSON.stringify(it.opts||[]);
      var base=kind==='quiz'?{q:txt,opts:opts,a:correct}:{eq:txt,opts:opts,a:correct};
      /* لو السؤال أو الاختيارات اتغيروا، المساعدات القديمة بتبقى غلط → تتشال */
      if(!changed && it.hints) base.hints=it.hints;
      var obj=base;
      if(idx>=0) items()[idx]=obj; else { game.questions=game.questions||[]; game.sets=game.sets||[]; items().push(obj); }
      saveGame(game); redraw();
    };
    var cancel=el('button','sbg-btn','إلغاء'); cancel.onclick=redraw;
    var row=el('div','sbg-row'); row.appendChild(save); row.appendChild(cancel);
    f.appendChild(row);
    listBox.appendChild(f);
  }
  redraw();
}

/* التثبيت التلقائي: لو في زرار #btnGames في الصفحة نستخده */
function autoMount(){
  try{
    var b=document.getElementById('btnGames');
    if(!b) return false;
    b.onclick=function(){ mount({}); open(); };
    return true;
  }catch(e){ return false; }
}

window.SBGAMES={
  hints:makeHints, badgeHTML:badgeHTML, attemptLabel:attemptLabel, celebrate:celebrate, praise:praise, styleOnce:styleOnce,
  load:load, all:all, byId:byId, gradeName:function(g){ return GRADE_AR[g]||''; },
  forLesson:forLesson, map:mapData, link:linkGame, unlink:unlinkGame, save:saveGame, sync:pushDrv,
  ready:function(){ return !!DATA; }, failed:function(){ return ERR; },
  play:play, list:list, results:resultsBoard, loadImgs:loadImgs, imgSrc:imgSrc, finish:finish,
  mount:mount, open:open, editor:editor, autoMount:autoMount
};
})();
