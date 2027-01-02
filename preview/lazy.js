(function(){
const F2='system-ui,Tahoma,Arial,sans-serif';
const CK='sb.sciimg.v1';
let D=null, busy=false, err=false, tried=false;
const S={q:'',subj:'',stage:'',lim:48};
const PRI={'أحياء':0,'علوم':1,'جيولوجيا':1.5,'فيزياء':3,'كيمياء':4};
const pri=s=>{ const v=PRI[String(s||'').trim()]; return v==null?9:v; };
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function nrm(s){ return String(s||'').replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').toLowerCase().replace(/\s+/g,' ').trim(); }
function uniq(a){ const o=[]; a.forEach(x=>{ if(x&&o.indexOf(x)<0) o.push(x); }); return o; }
function pane(){ const a=document.querySelectorAll('.libpane[data-lp="img"]'); return a.length?a[a.length-1]:null; }
function base(){ try{ return new URL('images/', location.href).href; }catch(e){ return 'images/'; } }
function load(){
if(D){ paint(); return; }
let c=null; try{ c=localStorage.getItem(CK); }catch(e){}
if(c){ try{ D=JSON.parse(c); }catch(e){ D=null; } }
paint();
if(!tried){ tried=true; fetchData(); }
}
function fetchData(){
if(busy) return Promise.resolve(); busy=true;
let url='science-images.json'; try{ url=new URL('science-images.json',location.href).href; }catch(e){}
return fetch(url,{cache:'no-cache'}).then(r=>{ if(!r.ok) throw new Error('http '+r.status); return r.json(); })
.then(j=>{ D=j; busy=false; err=false; try{ localStorage.setItem(CK, JSON.stringify(j)); }catch(e){} paint(); })
.catch(e=>{ busy=false; err=true; console.warn('science-images load failed:', e&&e.message); paint(); });
}
function items(){ return (D&&(D.images||D.items))||[]; }
function terms(it){ const L=(it&&it.labels_bi)||[]; return (Array.isArray(L)?L:[]).filter(function(x){ return x&&(x.ar||x.en); }); }
function termsText(it){ return terms(it).map(function(x){ return (x.ar?x.ar+' \u2014 ':'')+(x.en||''); }).join('\n'); }
function sheetLines(it){ return terms(it).map(function(x){ return (x.ar?x.ar+' \u2014 ':'')+(x.en||''); }); }
function fitSheetSize(lines,maxW,maxH){
const c=document.createElement('canvas').getContext('2d');
for(let sz=22;sz>=9;sz--){
c.font='700 '+sz+'px system-ui,Tahoma,Arial,sans-serif';
let w=0; lines.forEach(function(l){ w=Math.max(w,c.measureText(l).width); });
const h=lines.length*sz*1.45;
if(w<=maxW && h<=maxH) return sz;
}
return 9;
}
function sheetFor(it,img){
const lines=sheetLines(it); if(!lines.length) return false;
const W=(window.BOARD&&BOARD.state&&BOARD.state.W)||360;
const H=(window.BOARD&&BOARD.state&&BOARD.state.H)||640;
let x=Math.round((img?img.x:40)+(img?img.w:0)+14), y=Math.round(img?img.y:60);
if(x>W-140){ x=Math.round(Math.max(8,(img?img.x:8))); y=Math.round((img?img.y+img.h:60)+14); }
const maxW=Math.max(120,W-16), maxH=Math.max(120,H-16);
const c=document.createElement('canvas').getContext('2d');
let sz=16, truncated=0;
for(;sz>=10;sz--){
c.font='700 '+sz+'px system-ui,Tahoma,Arial,sans-serif';
let w=0; lines.forEach(function(l){ w=Math.max(w,c.measureText(l).width); });
const perLine=Math.max(1,Math.floor(maxH/(sz*1.45)));
if(w<=maxW && lines.length<=perLine) break;
}
if(sz<10) sz=10;
c.font='700 '+sz+'px system-ui,Tahoma,Arial,sans-serif';
const perLine=Math.max(1,Math.floor(maxH/(sz*1.45)));
let used=lines;
if(used.length>perLine){ truncated=used.length-perLine+1; used=used.slice(0,perLine-1); }
c.font='700 '+sz+'px system-ui,Tahoma,Arial,sans-serif';
let guard=0;
while(used.length>1 && guard++<60){
let w=0; used.forEach(function(l){ w=Math.max(w,c.measureText(l).width); });
if(w<=maxW) break;
let idx=0; used.forEach(function(l,i){ if(c.measureText(l).width>c.measureText(used[idx]).width) idx=i; });
used=used.slice(0,idx).concat(used.slice(idx+1));
truncated++;
}
const body=truncated?used.concat(['+ '+truncated+' كمان — من المكتبة']):used;
let tw=0; body.forEach(function(l){ tw=Math.max(tw,c.measureText(l).width); });
const th=body.length*sz*1.45;
let px=Math.round(Math.max(8,Math.min(x,Math.max(8,W-tw-8))));
let py=Math.round(Math.max(8,Math.min(y,Math.max(8,H-th-8))));
if(img){ const rightX=Math.round(img.x+img.w+14);
if(rightX+tw<=W-8 && img.y+th<=H-8){ px=rightX; py=Math.round(img.y); }
else { px=Math.round(Math.max(8,Math.min(img.x,W-tw-8))); py=Math.round(Math.max(8,Math.min(img.y+img.h+14,H-th-8))); }
}
try{
const st=(window.BOARD&&BOARD.state)||null;
if(st&&st.pages){
st.pages[st.cur].objects.push({type:'text',text:body.join('\n'),x:px,y:py,size:sz,color:'#F2F6F5'});
window.BOARD.render(); if(window.BOARD.pushHistory) window.BOARD.pushHistory();
toast(truncated?('ورقة المصطلحات اتحطت — '+truncated+' كمان في العارض'):'ورقة المصطلحات اتحطت جنب الصورة');
return true;
}
if(window.SB_PLACETEXT){ window.SB_PLACETEXT(body.join('\n'),'#F2F6F5',{x:px,y:py}); toast('ورقة المصطلحات اتحطت جنب الصورة'); return true; }
}catch(e){ console.warn('sheet',e&&e.message); }
return false;
}
function fields(it){ return nrm([it.title,it.name,(it.alt||[]).join(' '),(it.kw||[]).join(' '),it.desc,it.subj,it.stage].join(' ')); }
function paint(){
const p=pane(); if(!p) return;
if(!p.querySelector('#imgBody')){
p.innerHTML='<div class="curban"><b>رسومات علمية من مصادر برخص مفتوحة — كل صورة معاها اسمها ومصدرها.</b>'+
'<div class="curdt" id="imgDt"></div></div>'+
'<div class="cursearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4.3-4.3"/></svg>'+
'<input id="imgQ" class="curq" dir="auto" placeholder="دوّري في مكتبة الصور" value="'+esc(S.q)+'"></div>'+
'<div id="imgBody"></div>';
wire(p);
}
const dt=p.querySelector('#imgDt'); if(dt&&D&&D.at){ try{ dt.textContent='آخر تحديث: '+new Date(D.at+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'long',year:'numeric'}); }catch(e){} }
const b=p.querySelector('#imgBody'); if(!b) return;
if(err&&!D){ b.innerHTML='<div class="curnone">ملف مكتبة الصور مش متحمّل.<br>حطّي <span dir="ltr">science-images.json</span> ومجلد <span dir="ltr">images/</span> جنب السبورة.</div>'; return; }
if(!D){ b.innerHTML='<div class="curnone">بيتحمّل…</div>'; return; }
b.innerHTML=listHTML();
}
function listHTML(){
const all=items();
if(!all.length) return '<div class="curnone">مكتبة الصور لسه فاضية.</div>';
const subs=uniq(all.map(x=>x.subj)).sort((a,b)=>pri(a)-pri(b)), stgs=uniq(all.map(x=>x.stage));
const q=nrm(S.q);
let list=all.filter(it=>{
if(S.subj&&it.subj!==S.subj) return false;
if(S.stage&&it.stage!==S.stage) return false;
if(q&&fields(it).indexOf(q)<0) return false;
return true;
});
list=list.slice().sort((a,b)=>{ const d=pri(a.subj)-pri(b.subj); if(d) return d; return String(a.title||'').localeCompare(String(b.title||''),'ar'); });
let h='';
h+='<div class="curchiprow">';
h+='<button class="curchip'+(S.subj===''?' on':'')+'" data-f="subj" data-v="">كل المواد</button>';
subs.forEach(v=>{ h+='<button class="curchip'+(S.subj===v?' on':'')+'" data-f="subj" data-v="'+esc(v)+'">'+esc(v)+'</button>'; });
h+='</div><div class="curchiprow">';
h+='<button class="curchip'+(S.stage===''?' on':'')+'" data-f="stage" data-v="">كل المراحل</button>';
stgs.forEach(v=>{ h+='<button class="curchip'+(S.stage===v?' on':'')+'" data-f="stage" data-v="'+esc(v)+'">'+esc(v)+'</button>'; });
h+='</div>';
h+='<div class="curcnt">'+list.length+' صورة'+(list.length>S.lim?(' — بتشوف أول '+S.lim):'')+'</div>';
h+='<div class="imgrid">';
list.slice(0,S.lim).forEach(it=>{
const src=(it.file?(base()+it.file):(it.url||''));
h+='<div class="imcard">'+
'<div class="imthumb" data-v="'+esc(it.id||'')+'"'+(terms(it).length?' style="cursor:zoom-in"':'')+'><img loading="lazy" src="'+esc(src)+'" alt="'+esc(it.title||it.name||'')+'"></div>'+
'<div class="immeta"><span class="imt">'+esc(it.title||it.name||'')+'</span>'+
'<span class="ims">'+esc([it.subj,it.stage].filter(Boolean).join(' · '))+'</span>'+
(it.credit?'<span class="imc">'+esc(it.credit)+(it.license?' · '+esc(it.license):'')+'</span>':'')+
'</div>'+
(terms(it).length?('<div class="imterms"><div class="imth">\u0627\u0644\u0645\u0635\u0637\u0644\u062d\u0627\u062a</div>'+
terms(it).slice(0,6).map(function(x){ return '<div class="imtr"><span class="imta">'+esc(x.ar||'')+'</span><span class="imte">'+esc(x.en||'')+'</span></div>'; }).join('')+
(terms(it).length>6?'<div class="imtm">+ '+(terms(it).length-6)+' \u0643\u0645\u0627\u0646 \u2014 \u062f\u0648\u0633\u064a \u0639\u0644\u0649 \u0627\u0644\u0635\u0648\u0631\u0629</div>':'')+
'</div>'):'')+
'<div class="imbtns"><button class="copen cimgboard" data-i="'+esc(it.id||'')+'">حطيها على السبورة</button>'+
(terms(it).length?'<button class="copen cimgsheet" data-i="'+esc(it.id||'')+'">ورقة المصطلحات</button>':'')+'</div>'+
'</div>';
});
h+='</div>';
if(list.length>S.lim) h+='<div class="btnrow"><button class="copen curmore" id="imgMore">شوف '+Math.min(48,list.length-S.lim)+' كمان</button></div>';
return h;
}
function put(it,withSheet){
try{
const src=(it.file?(base()+it.file):(it.url||''));
const im=new Image();
im.crossOrigin='anonymous'; im.referrerPolicy='no-referrer';
im.onload=()=>{ try{ addImage(src,im.naturalWidth,im.naturalHeight,function(obj){ if(withSheet) sheetFor(it,obj); }); render(); pushHistory(); toast('اتحطت على السبورة'); }catch(e){ toast('مش قادر أحطها'); } };
im.onerror=()=>{ toast('الصورة مش متحمّلة — اتأكدي إن مجلد images موجود'); };
im.src=src;
}catch(e){ toast('مش قادر أحطها'); }
}
function wire(p){
p.addEventListener('click',e=>{
const ch=e.target.closest&&e.target.closest('.curchip');
if(ch){ const f=ch.dataset.f; if(f) S[f]=ch.dataset.v||''; paint(); return; }
if(e.target.id==='imgMore'){ S.lim+=48; paint(); return; }
const bd=e.target.closest&&e.target.closest('.cimgboard');
if(bd){ const it=items().find(x=>String(x.id)===bd.dataset.i); if(it) put(it); return; }
const sh=e.target.closest&&e.target.closest('.cimgsheet');
if(sh){ const it=items().find(x=>String(x.id)===sh.dataset.i); if(it){ put(it,true); } return; }
const th=e.target.closest&&e.target.closest('.imthumb');
if(th&&terms(items().find(x=>String(x.id)===th.dataset.v)||{}).length){ viewer(items().find(x=>String(x.id)===th.dataset.v)); return; }
});
let tm=null;
p.addEventListener('input',e=>{
if(e.target.id!=='imgQ') return;
S.q=e.target.value;
clearTimeout(tm); tm=setTimeout(()=>{ const b=pane(); if(b){ const body=b.querySelector('#imgBody'); if(body) body.innerHTML=listHTML(); } },160);
});
}
function usable(d){
if(!d) return false;
if(d.sample===true) return false;
const arr=(d.images||d.items||[]);
if(!arr.length) return false;
const withMeta=arr.filter(function(x){ return x && x.title && (x.credit||x.license); }).length;
return arr.length>=8 && withMeta>=Math.min(8,Math.ceil(arr.length*0.8));
}
function probe(){
const tab=document.getElementById('libtabImg');
if(!tab) return;
const show=function(ok){ tab.style.display=ok?'':'none'; };
if(D){ show(usable(D)); return; }
let c=null; try{ c=localStorage.getItem(CK); }catch(e){}
if(c){ try{ D=JSON.parse(c); }catch(e){ D=null; } }
if(D){ show(usable(D)); if(!tried){ tried=true; fetchData(); } return; }
fetchData().then(function(){ show(usable(D)); });
}
function viewer(it){
if(!it) return;
const old=document.getElementById('imViewer'); if(old) old.remove();
const L=terms(it);
const src=(it.file?(base()+it.file):(it.url||''));
const d=document.createElement('div'); d.id='imViewer';
d.style.cssText='position:fixed;inset:0;z-index:9999;background:#04191f;display:flex;flex-direction:column;padding:10px 10px calc(10px + env(safe-area-inset-bottom,0px));box-sizing:border-box';
const head=document.createElement('div');
head.style.cssText='display:flex;align-items:center;gap:8px;flex:0 0 auto;padding:2px 2px 8px';
const tt=document.createElement('div'); tt.textContent=it.title||it.name||''; tt.style.cssText='flex:1;font:900 14px system-ui,Tahoma;color:#eaf7f4';
const x=document.createElement('button'); x.type='button'; x.textContent='\u2715 \u0625\u063a\u0644\u0627\u0642';
x.style.cssText='border:1.5px solid rgba(255,210,63,.7);background:#ffd23f;color:#08222a;border-radius:999px;padding:8px 14px;font:900 12.5px system-ui,Tahoma;cursor:pointer';
x.onclick=function(){ d.remove(); };
head.appendChild(tt); head.appendChild(x); d.appendChild(head);
const im=document.createElement('img'); im.src=src; im.alt=it.title||'';
im.style.cssText='max-width:100%;max-height:42vh;object-fit:contain;border-radius:12px;background:#08222a;flex:0 0 auto;margin:0 auto';
d.appendChild(im);
if(L.length){
const box=document.createElement('div');
box.style.cssText='flex:1 1 auto;overflow:auto;-webkit-overflow-scrolling:touch;margin-top:10px;border:1px solid rgba(155,231,196,.3);border-radius:12px;background:#0d3540;padding:8px 10px';
const hh=document.createElement('div'); hh.textContent='\u0627\u0644\u0645\u0635\u0637\u0644\u062d\u0627\u062a \u2014 '+L.length;
hh.style.cssText='font:900 13px system-ui,Tahoma;color:#ffd23f;padding-bottom:6px';
box.appendChild(hh);
L.forEach(function(t){
const row=document.createElement('div');
row.style.cssText='display:flex;align-items:baseline;gap:8px;padding:6px 2px;border-top:1px solid rgba(255,255,255,.07)';
const ar=document.createElement('span'); ar.textContent=t.ar||''; ar.style.cssText='flex:1;font:800 13.5px system-ui,Tahoma;color:#eaf7f4;line-height:1.5';
const en=document.createElement('span'); en.textContent=t.en||''; en.style.cssText='flex:0 0 auto;font:700 12px system-ui,Tahoma;color:#9be7c4;direction:ltr';
row.appendChild(ar); row.appendChild(en); box.appendChild(row);
});
d.appendChild(box);
}
const acts=document.createElement('div'); acts.style.cssText='flex:0 0 auto;display:flex;gap:8px;padding-top:10px';
const pb=document.createElement('button'); pb.type='button'; pb.textContent='\u062d\u0637\u064a\u0647\u0627 \u0639\u0644\u0649 \u0627\u0644\u0633\u0628\u0648\u0631\u0629';
pb.style.cssText='flex:1;border:0;background:#51cd94;color:#08222a;border-radius:10px;padding:11px;font:900 12.5px system-ui,Tahoma;cursor:pointer';
pb.onclick=function(){ put(it); d.remove(); };
acts.appendChild(pb);
if(L.length){
const sb=document.createElement('button'); sb.type='button'; sb.textContent='\u0648\u0631\u0642\u0629 \u0627\u0644\u0645\u0635\u0637\u0644\u062d\u0627\u062a';
sb.style.cssText='flex:1;border:1.5px solid rgba(255,210,63,.7);background:transparent;color:#ffd23f;border-radius:10px;padding:11px;font:900 12.5px system-ui,Tahoma;cursor:pointer';
sb.onclick=function(){ put(it,true); d.remove(); };
acts.appendChild(sb);
}
d.appendChild(acts);
document.body.appendChild(d);
}
try{
const st=document.createElement('style');
st.textContent='.imterms{margin-top:6px;padding:6px 8px;border:1px solid rgba(155,231,196,.28);border-radius:9px;background:rgba(255,255,255,.04)}'+
'.imterms .imth{font:900 11px system-ui,Tahoma;color:#ffd23f;padding-bottom:4px}'+
'.imterms .imtr{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 6px;padding:2px 0}'+
'.imterms .imta{flex:1 1 auto;min-width:0;font:800 12px system-ui,Tahoma;color:#eaf7f4;line-height:1.45;word-break:normal;overflow-wrap:break-word;hyphens:none}'+
'.imterms .imte{flex:0 1 auto;max-width:100%;font:700 10.5px system-ui,Tahoma;color:#9be7c4;direction:ltr;white-space:normal;word-break:normal;overflow-wrap:break-word;hyphens:none;text-align:left}'+
'.imterms .imtm{font:700 10.5px system-ui,Tahoma;color:#9be7c4;padding-top:3px}'+
'.imbtns .cimgsheet{border:1px solid rgba(255,210,63,.5);background:transparent;color:#ffd23f}';
document.head.appendChild(st);
}catch(e){}
window.SB_SCIIMG={render:load,probe:probe,viewer:viewer};
})();
(function(){
const F2='system-ui,Tahoma,Arial,sans-serif';
let lib=null, loading=null, modal=null, doc=null, pageNo=1, scale=1.2, textCache=null, curUrl='', curLabel='';
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
const VER='6.5.438';
function sources(){
const local={lib:new URL('pdfjs/pdf.min.mjs',location.href).href,
wrk:new URL('pdfjs/pdf.worker.min.mjs',location.href).href};
return [local,
{lib:'https://cdn.jsdelivr.net/npm/pdfjs-dist@'+VER+'/build/pdf.min.mjs',
wrk:'https://cdn.jsdelivr.net/npm/pdfjs-dist@'+VER+'/build/pdf.worker.min.mjs'},
{lib:'https://unpkg.com/pdfjs-dist@'+VER+'/build/pdf.min.mjs',
wrk:'https://unpkg.com/pdfjs-dist@'+VER+'/build/pdf.worker.min.mjs'}];
}
function loadLib(){
if(lib) return Promise.resolve(lib);
if(loading) return loading;
const list=sources();
loading=(async function(){
let last=null;
for(const src of list){
try{
const m=await import(src.lib);
try{ m.GlobalWorkerOptions.workerSrc=src.wrk; }catch(e){}
lib=m; return m;
}catch(e){ last=e; }
}
throw last||new Error('pdf lib');
})().catch(function(e){ loading=null; throw e; });
return loading;
}
function shell(url,label){
const d=document.createElement('div');
d.className='modal open pdfmodal';
d.innerHTML='<div class="card pdfcard">'+
'<div class="pdfhead"><b>'+esc(label||'كتاب')+'</b>'+
'<button class="pdfx" data-a="close" aria-label="إغلاق">✕</button></div>'+
'<div class="pdfbar">'+
'<button data-a="prev" title="الصفحة السابقة">▶</button>'+
'<button data-a="next" title="الصفحة التالية">◀</button>'+
'<span class="pdfpg"><input id="pdfNo" type="number" min="1" value="1" aria-label="رقم الصفحة"><span id="pdfTot">من …</span></span>'+
'<span class="pdfsep"></span>'+
'<button data-a="zo" title="تصغير">−</button>'+
'<button data-a="zi" title="تكبير">+</button>'+
'</div>'+
'<div class="pdfbar pdfbar2">'+
'<div class="pdfsearch"><input id="pdfQ" dir="auto" placeholder="دوّري جوه الكتاب"><button data-a="find">دوّري</button></div>'+
'<button data-a="new" class="pdfnew">افتحي في تاب جديد</button>'+
'</div>'+
'<div class="pdfdlrow" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:2px 10px 8px">'+
'<button type="button" id="pdfDl" style="height:34px;padding:0 12px;border-radius:9px;border:1px solid rgba(155,231,196,.5);background:rgba(155,231,196,.14);color:#51cd94;font:800 12px system-ui,Tahoma;cursor:pointer">\u2913 \u0646\u0632\u0651\u0644\u064a \u0627\u0644\u0643\u062a\u0627\u0628</button>'+
'<button type="button" id="pdfDlClear" style="display:none;height:34px;padding:0 10px;border-radius:9px;border:1px solid rgba(255,210,63,.5);background:transparent;color:#ffd23f;font:800 11.5px system-ui,Tahoma;cursor:pointer">\u0627\u0645\u0633\u062d\u064a \u0623\u0642\u062f\u0645 \u0643\u062a\u0627\u0628</button>'+
'<span id="pdfDlState" style="font:700 11px system-ui,Tahoma;color:#cfe0e2"></span>'+
'</div>'+
'<div id="pdfHits" class="pdfhits"></div>'+
'<div id="pdfStage" class="pdfstage"><div class="pdfwait">بيتحمّل الكتاب…</div></div>'+
'</div>';
document.body.appendChild(d);
return d;
}
function openPdf(url,label,startPage){
curUrl=url; curLabel=label||'كتاب';
if(modal){ try{ modal.remove(); }catch(e){} modal=null; }
doc=null; textCache=null; pageNo=Math.max(1,parseInt(startPage,10)||1);
modal=shell(url,label);
const st=modal.querySelector('#pdfStage');
try{ wireBookDownload(url, modal); }catch(e){ console.warn('dl wire', e&&e.message); }
modal.addEventListener('click',function(e){
const a=e.target.closest&&e.target.closest('[data-a]');
if(!a) return;
const act=a.dataset.a;
if(act==='close'){ close(); return; }
if(act==='new'){ window.open(url,'_blank','noopener'); return; }
if(act==='prev'){ go(pageNo-1); return; }
if(act==='next'){ go(pageNo+1); return; }
if(act==='zi'){ scale=Math.min(4,scale*1.2); render(); return; }
if(act==='zo'){ scale=Math.max(.5,scale/1.2); render(); return; }
if(act==='find'){ find(); return; }
});
modal.querySelector('#pdfNo').addEventListener('change',function(e){ go(+e.target.value); });
modal.querySelector('#pdfQ').addEventListener('keydown',function(e){ if(e.key==='Enter') find(); });
const _swReady=(navigator.serviceWorker && navigator.serviceWorker.ready)?navigator.serviceWorker.ready.catch(function(){ return null; }):Promise.resolve(null);
Promise.race([_swReady, new Promise(function(r){ setTimeout(r,1500); })]).then(function(){ return loadLib(); }).then(function(m){
return m.getDocument({url:url, cMapPacked:true, disableStream:true, disableRange:false, rangeChunkSize:262144}).promise;
}).then(function(d){
doc=d; pageNo=Math.max(1,Math.min(d.numPages,parseInt(startPage,10)||1));
modal.querySelector('#pdfTot').textContent='من '+d.numPages;
modal.querySelector('#pdfNo').max=d.numPages;
try{ modal.querySelector('#pdfNo').value=pageNo; }catch(e){}
render();
}).catch(function(err){
console.warn('pdf open failed',err&&err.message);
st.innerHTML='<div class="pdfwait">الكتاب مش متحمّل هنا — ممكن يكون محتاج نت أو الملف مش متاح.<br>'+
'<button class="copen" data-a="new" style="margin-top:10px">افتحي الكتاب في تاب جديد — صفحة '+((parseInt(startPage,10)||1))+'</button></div>';
});
}
function close(){ if(modal){ try{ modal.remove(); }catch(e){} } modal=null; doc=null; textCache=null; }
function go(n){
if(!doc) return;
pageNo=Math.max(1,Math.min(doc.numPages,n));
const inp=modal&&modal.querySelector('#pdfNo'); if(inp) inp.value=pageNo;
render();
}
function render(){
if(!doc||!modal) return;
const st=modal.querySelector('#pdfStage');
doc.getPage(pageNo).then(function(p){
const vp=p.getViewport({scale:scale});
const c=document.createElement('canvas');
const dpr=Math.min(2,window.devicePixelRatio||1);
c.width=Math.floor(vp.width*dpr); c.height=Math.floor(vp.height*dpr);
c.style.width=vp.width+'px'; c.style.height=vp.height+'px';
const ctx=c.getContext('2d');
ctx.scale(dpr,dpr);
return p.render({canvasContext:ctx,viewport:vp}).promise.then(function(){ return c; });
}).then(function(c){
if(!modal) return;
const st=modal.querySelector('#pdfStage');
st.innerHTML=''; st.appendChild(c);
st.scrollTop=0;
}).catch(function(e){ console.warn('pdf render',e&&e.message); });
}
function find(){
if(!doc||!modal) return;
const q=(modal.querySelector('#pdfQ').value||'').trim();
const hits=modal.querySelector('#pdfHits');
if(!q){ hits.innerHTML=''; return; }
hits.innerHTML='<span class="pdfhint">بدوّر…</span>';
const needle=q.replace(/[\u064B-\u0652]/g,'').toLowerCase();
const jobs=[];
const from=textCache?1:1;
for(let i=from;i<=doc.numPages;i++){
jobs.push(doc.getPage(i).then(function(p){ return p.getTextContent(); }).then(function(tc){
const t=(tc.items||[]).map(function(it){ return it.str; }).join(' ').replace(/[\u064B-\u0652]/g,'').toLowerCase();
return t.indexOf(needle)>=0?i:0;
}).catch(function(){ return 0; }));
}
Promise.all(jobs).then(function(res){
if(!modal) return;
const pages=res.filter(Boolean);
if(!pages.length){ hits.innerHTML='<span class="pdfhint">مفيش نتائج لـ «'+esc(q)+'»</span>'; return; }
hits.innerHTML=pages.slice(0,12).map(function(n){
return '<button class="pdfhit" data-p="'+n+'">صفحة '+n+'</button>';
}).join('')+(pages.length>12?'<span class="pdfhint">+'+ (pages.length-12) +' صفحة</span>':'');
hits.querySelectorAll('.pdfhit').forEach(function(b){ b.onclick=function(){ go(+b.dataset.p); }; });
});
}

/* ===== تنزيل الكتاب على الجهاز (بطلب منها، مش تلقائي) ===== */
const BCACHE='sb-books-v1', BMAX=5;
function absBookUrl(u){ try{ return new URL(u,location.href).href; }catch(e){ return String(u); } }
function fmtMB(n){ return (Math.max(0,n)/1048576).toFixed(1); }
function wireBookDownload(url, modal){
const btn=modal.querySelector('#pdfDl'); if(!btn) return;
const stateEl=modal.querySelector('#pdfDlState');
const clearBtn=modal.querySelector('#pdfDlClear');
const key=absBookUrl(url);
let busy=false;
function setBtn(txt,dis){ btn.textContent=txt; btn.disabled=!!dis;
btn.style.opacity=dis&&/✓/.test(txt)?'0.85':'1';
btn.style.background=dis&&/✓/.test(txt)?'rgba(155,231,196,.22)':'rgba(155,231,196,.14)'; }
function say(t){ if(stateEl) stateEl.textContent=t||''; }
async function refresh(){
try{
const c=await caches.open(BCACHE);
const hit=await c.match(key);
const keys=await c.keys();
if(hit){ setBtn('✓ الكتاب على جهازك',true); say(keys.length+' من '+BMAX+' كتب على الجهاز'); }
else { setBtn('⤓ نزّلي الكتاب',false); say(''); }
}catch(e){ setBtn('⤓ نزّلي الكتاب',false); }
}
async function start(){
if(busy) return; busy=true;
if(clearBtn) clearBtn.style.display='none';
setBtn('بنزّل…',true); say('بجهز التنزيل…');
try{
const c=await caches.open(BCACHE);
let keys=await c.keys();
if(keys.length>=BMAX && !keys.some(function(k){ return k.url===key; })){
busy=false; setBtn('⤓ نزّلي الكتاب',false);
say('في '+keys.length+' كتب في الكاش (الحد '+BMAX+') — امسحي كتاب قديم الأول');
if(clearBtn){ clearBtn.style.display='inline-block';
clearBtn.onclick=async function(){ try{ const cc=await caches.open(BCACHE); await cc.delete(keys[0].url); }catch(e){} clearBtn.style.display='none'; say('مسحت أقدم كتاب — ببدأ التنزيل…'); start(); }; }
return;
}
const r=await fetch(key,{cache:'no-store'});
if(!r||!r.ok){ busy=false; setBtn('⤓ نزّلي الكتاب',false); say('الملف مش متاح دلوقتي — جرّبي تاني'); return; }
const total=+(r.headers.get('content-length')||0);
let got=0; const parts=[];
const frame=function(){ return new Promise(function(res){ try{ requestAnimationFrame(function(){ res(); }); }catch(e){ setTimeout(res,16); } }); };
let lastPaint=0, paints=0;
const show=async function(force){
const now=(window.performance&&performance.now)?performance.now():Date.now();
if(!force && now-lastPaint<100) return;
lastPaint=now; paints++;
say(total? ('نزّلت '+fmtMB(got)+' من '+fmtMB(total)+' ميجا · '+Math.min(99,Math.round(got/total*100))+'%') : ('نزّلت '+fmtMB(got)+' ميجا'));
await frame(); await frame();
};
await show(true);
if(r.body && r.body.getReader){
const rd=r.body.getReader();
for(;;){
const s=await rd.read(); if(s.done) break;
parts.push(s.value); got+=s.value.length;
await show(false);
}
} else { const ab=await r.arrayBuffer(); parts.push(new Uint8Array(ab)); got=ab.byteLength; await show(true); }
window.__sbDlPaints=paints;
const blob=new Blob(parts,{type:'application/pdf'});
try{ await c.put(key, new Response(blob,{headers:{'content-type':'application/pdf','content-length':String(blob.size),'accept-ranges':'bytes'}})); }
catch(e){
busy=false; setBtn('⤓ نزّلي الكتاب',false);
say(e&&e.name==='QuotaExceededError'? 'مساحة الجهاز خلصت — امسحي كتاب قديم أو فضّي مساحة' : 'مش قادر أخزّن الكتاب على الجهاز');
return;
}
busy=false;
await refresh();
keys=await c.keys();
say('اتحفظ على الجهاز ('+fmtMB(blob.size)+' ميجا) · '+keys.length+' من '+BMAX+' كتب');
}catch(e){
busy=false; setBtn('⤓ نزّلي الكتاب',false);
say('التنزيل اتقطع — جرّبي تاني');
}
}
btn.onclick=start;
refresh();
}
const __docCache={};
function getDoc(url){
if(__docCache[url]) return __docCache[url];
__docCache[url]=loadLib().then(function(m){
return m.getDocument({url:url,cMapPacked:true,disableStream:true,disableRange:false,rangeChunkSize:262144}).promise;
}).catch(function(e){ delete __docCache[url]; throw e; });
return __docCache[url];
}
function renderTo(cv,doc,pageNo2,cssW){
return doc.getPage(Math.max(1,Math.min(doc.numPages,parseInt(pageNo2,10)||1))).then(function(pg2){
const base=pg2.getViewport({scale:1});
const dpr=Math.min(window.devicePixelRatio||1,2);
const scale=(Math.max(80,cssW)/base.width)*dpr;
const vp=pg2.getViewport({scale:scale});
cv.width=Math.round(vp.width); cv.height=Math.round(vp.height);
cv.style.width=Math.round(Math.max(80,cssW))+'px';
cv.style.height=Math.round(vp.height/dpr)+'px';
const ctx=cv.getContext('2d');
return pg2.render({canvasContext:ctx,viewport:vp}).promise.then(function(){
return {w:Math.round(vp.width/dpr),h:Math.round(vp.height/dpr),pages:doc.numPages};
});
});
}
window.SB_PDF={open:openPdf,close:close,pageImage:pageImage,getDoc:getDoc,renderTo:renderTo};
function pageImage(url,pageNo2){
return getDoc(url).then(function(d){
const pn=Math.max(1,Math.min(d.numPages,parseInt(pageNo2,10)||1));
return d.getPage(pn).then(function(pg2){
const vp=pg2.getViewport({scale:2});
const cv=document.createElement('canvas'); cv.width=Math.round(vp.width); cv.height=Math.round(vp.height);
const ctx=cv.getContext('2d');
return pg2.render({canvasContext:ctx,viewport:vp}).promise.then(function(){ return {data:cv.toDataURL('image/jpeg',0.9),w:vp.width/2,h:vp.height/2}; });
});
});
}
})();
(function(){
const F2='system-ui,Tahoma,Arial,sans-serif';
const CK='sb.lidx.v1';
let L=null, busy=false, tried=false;
const S={q:''};
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function nrm(s){ return String(s||'').replace(/[\u064B-\u0652\u0670\u0640]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').toLowerCase().replace(/\s+/g,' ').trim(); }
const PRI={'أحياء':0,'العلوم':1,'العلوم المتكاملة':1,'علوم':1,'جيولوجيا':2,'الجيولوجيا':2,'فيزياء':4,'الفيزياء':4,'كيمياء':5,'الكيمياء':5};
const pri=s=>{ const v=PRI[String(s||'').trim()]; return v==null?9:v; };
function loadIdx(){
if(L||busy) return Promise.resolve(L);
let c=null; try{ c=localStorage.getItem(CK); }catch(e){}
if(c){ try{ L=JSON.parse(c); return Promise.resolve(L); }catch(e){} }
busy=true;
let url='lesson-index.json'; try{ url=new URL('lesson-index.json',location.href).href; }catch(e){}
return fetch(url,{cache:'no-cache'}).then(r=>{ if(!r.ok) throw new Error('http '+r.status); return r.json(); })
.then(j=>{ L=j; busy=false; try{ localStorage.setItem(CK, JSON.stringify(j)); }catch(e){} return j; })
.catch(e=>{ busy=false; console.warn('lesson index failed', e&&e.message); return null; });
}
function flatLessons(){
if(!L) return [];
const out=[];
(L.books||[]).forEach(b=>{
(b.lessons||[]).forEach(l=>{
out.push({title:l.title,page:l.page,page_pdf:l.page_pdf,basis:l.basis,type:l.type||'شرح',
book:b.grade+' — '+b.subject, subject:b.subject, url:b.url, country:b.country});
});
});
return out;
}
function bookUrl(u,pdf){ if(!u) return ''; const base=String(u).split('#')[0]; return pdf?base+'#page='+pdf:base; }
function lessonsFor(q){
const qn=nrm(q); if(!qn) return [];
let r=flatLessons().filter(x=>nrm(x.title+' '+x.book+' '+x.type).indexOf(qn)>=0);
r.sort((a,b)=>{
const pa=pri(a.subject), pb=pri(b.subject); if(pa!==pb) return pa-pb;
const ta=(a.type==='شرح'?0:1), tb=(b.type==='شرح'?0:1); if(ta!==tb) return ta-tb;
if(a.book!==b.book) return String(a.book).localeCompare(String(b.book),'ar');
return (a.page_pdf||0)-(b.page_pdf||0);
});
return r.slice(0,30);
}
function shell(){
return '<div class="cursearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4.3-4.3"/></svg>'+
'<input id="allQ" class="curq" dir="auto" placeholder="اكتبي اسم درس أو كتاب أو موضوع" value="'+esc(S.q)+'"></div>'+
'<div class="allrow"><button class="copen allnet" id="allNet">دوّري على النت</button>'+
'<span class="allhint" id="allHint">بحث واحد في الدروس والكتب والمنصات والمواقع</span></div>'+
'<div id="allBody"></div>';
}
function render(host){
if(!host) return;
if(!host.dataset.ready){ host.innerHTML=shell(); wire(host); host.dataset.ready='1'; }
loadIdx().then(function(){ paint(host); });
paint(host);
}
function paint(host){
const b=host.querySelector('#allBody'); if(!b) return;
const q=(S.q||'').trim();
if(!q){ b.innerHTML='<div class="curnone">اكتبي كلمة — هدور في فهرس الدروس (110 درس) وفي الكتب والمنصات والمواقع.</div>'; return; }
const qn=nrm(q);
let h='';
const les=lessonsFor(q);
if(les.length){
h+='<div class="allsec">دروس الكتب ('+les.length+')</div>';
les.forEach(x=>{
const u=bookUrl(x.url,x.page_pdf);
h+='<div class="curfile"><div class="curfx"><span class="ct">'+esc(x.title)+'</span>'+
'<span class="cmeta">'+esc(x.book)+' · '+esc(x.type)+' · '+(x.page?('صفحة '+x.page):(x.page_pdf?('صفحة '+x.page_pdf+' في الملف'):'من غير رقم صفحة'))+'</span></div>'+
'<div class="curbtns">'+(u?'<a class="copen" href="'+esc(u)+'" target="_blank" rel="noopener">افتحي</a>':'')+
(u?('<button class="copen cboard" data-url="'+esc(u)+'" data-label="'+esc(x.title+' — '+x.book)+'">حطيها على السبورة</button>'):'')+
'</div></div>';
});
}
const rows=((window.SB_CURRIC_DATA&&window.SB_CURRIC_DATA.rows)||[]).filter(r=>nrm(r.join(' ')).indexOf(qn)>=0);
rows.sort((a,b2)=>pri(a[4])-pri(b2[4]));
if(rows.length){
h+='<div class="allsec">كتب وملفات ('+rows.length+')</div>';
rows.slice(0,20).forEach(r=>{
h+='<div class="curfile"><div class="curfx"><span class="ct">'+esc(r[4]+' — '+r[2])+'</span>'+
'<span class="cmeta">'+esc(r[3]+' · '+r[1]+' · '+r[0])+'</span></div>'+
'<div class="curbtns"><a class="copen" href="'+esc(r[5])+'" target="_blank" rel="noopener">افتح</a>'+
'<button class="copen cboard" data-url="'+esc(r[5])+'" data-label="'+esc(r[4]+' — '+r[2])+'">حطيها على السبورة</button></div></div>';
});
}
const rev=(window.SB_CURRIC_REVIEW||[]).filter(x=>nrm(x.n+' '+x.d+' '+x.s).indexOf(qn)>=0);
if(rev.length){
h+='<div class="allsec">منصات مراجعة ('+rev.length+')</div>';
rev.forEach(x=>{
h+='<div class="curfile"><div class="curfx"><span class="ct">'+esc(x.n)+'</span><span class="cmeta">'+esc(x.d)+'</span></div>'+
'<div class="curbtns"><a class="copen" href="'+esc(x.u)+'" target="_blank" rel="noopener">افتح</a>'+
'<button class="copen cboard" data-url="'+esc(x.u)+'" data-label="'+esc(x.n)+'">حطيها على السبورة</button></div></div>';
});
}
if(!h) h='<div class="curnone">مفيش نتايج لـ «'+esc(q)+'» في الدروس والكتب والمنصات.<br>جرّبي «دوّري على النت».</div>';
b.innerHTML=h;
b.querySelectorAll('.cboard').forEach(btn=>{ btn.onclick=()=>{ try{ putOnBoardUrl(btn.dataset.url,btn.dataset.label); }catch(e){} }; });
}
function putOnBoardUrl(url,label){
if(window.SB_CURRIC_BOARD) return window.SB_CURRIC_BOARD(url,label);
try{ pushFit({type:'link',url:url,label:label||'لينك',x:0,y:0,w:Math.min(330,state.W-60),h:98}); render(); pushHistory(); toast('اتحطت على السبورة'); }
catch(e){ toast('مش قادر أحطها'); }
}
function wire(host){
let tm=null;
host.addEventListener('input',e=>{
if(e.target.id!=='allQ') return;
S.q=e.target.value;
clearTimeout(tm); tm=setTimeout(()=>paint(host),180);
});
host.addEventListener('click',e=>{
if(e.target.id==='allNet'){
const q=(S.q||'').trim()||'مناهج العلوم مصر';
window.open('https://www.google.com/search?q='+encodeURIComponent(q+' منهج علوم مصر pdf'),'_blank','noopener');
}
});
}
window.SB_SRCH={render:render};
})();
(function(){
let cv=null, ctx=null, lastPct=-1, lastCol='';
const SZ=250;
function host(){ return document.getElementById('tpTimer'); }
function build(){
const h=host(); if(!h||document.getElementById('vtWrap')) return;
const w=document.createElement('div');
w.id='vtWrap'; w.className='vtwrap';
w.innerHTML='<canvas id="vtCv" width="'+SZ+'" height="'+SZ+'" aria-label="مؤقت دائري"></canvas>';
const clock=h.querySelector('.clock');
if(clock&&clock.parentNode===h) h.insertBefore(w,clock); else h.insertBefore(w,h.firstChild);
cv=w.querySelector('#vtCv'); ctx=cv.getContext('2d');
sizeCanvas();
draw();
}
function sizeCanvas(){
if(!cv) return;
const box=cv.parentNode.getBoundingClientRect();
const css=Math.max(180,Math.min(280,Math.floor(box.width||SZ)));
const dpr=Math.min(2,window.devicePixelRatio||1);
cv.style.width=css+'px'; cv.style.height=css+'px';
cv.width=Math.floor(css*dpr); cv.height=Math.floor(css*dpr);
ctx.setTransform(dpr,0,0,dpr,0,0);
cv._css=css;
}
function fmt(sec){
const s=Math.max(0,Number(sec)||0), m=Math.floor(s/60), r=Math.floor(s%60);
return String(m).padStart(2,'0')+':'+String(r).padStart(2,'0');
}
function stateOf(){
const T=(typeof timer!=='undefined')?timer:null;
if(!T) return null;
const total=Math.max(1,T.total||300);
const left=Math.max(0,Math.min(total,T.left==null?total:T.left));
return {total,left,pct:left/total,running:!!T.running};
}
function colorFor(p){
if(p<=0.10) return '#ff6b35';
if(p<=0.30) return '#ffd23f';
return '#51cd94';
}
function draw(){
if(!cv||!ctx) return;
const st=stateOf(); if(!st) return;
const w=cv._css||SZ, c=w/2, r=c-10, lw=Math.max(12,w*0.085);
ctx.clearRect(0,0,w,w);
ctx.beginPath(); ctx.arc(c,c,r,0,Math.PI*2);
ctx.strokeStyle='rgba(255,255,255,.10)'; ctx.lineWidth=lw; ctx.stroke();
const col=colorFor(st.pct);
if(st.pct>0.0001){
const start=-Math.PI/2, end=start+Math.PI*2*st.pct;
ctx.beginPath(); ctx.arc(c,c,r,start,end);
ctx.strokeStyle=col; ctx.lineWidth=lw; ctx.lineCap='round'; ctx.stroke();
}
ctx.fillStyle=st.pct<=0.10?'#ff6b35':(st.pct<=0.30?'#ffd23f':'#dff6ef');
ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.direction='ltr';
ctx.font='800 '+(w*0.22)+'px system-ui,Tahoma,Arial,sans-serif';
ctx.fillText(fmt(st.left), c, c-(w*0.02));
ctx.font='700 '+(w*0.058)+'px system-ui,Tahoma,Arial,sans-serif';
ctx.fillStyle='#7e9aa2';
ctx.fillText(st.running?'شغال':'واقف', c, c+(w*0.15));
lastPct=st.pct; lastCol=col;
}
function tickLoop(){
if(!document.getElementById('vtWrap')){ build(); }
draw();
requestAnimationFrame(tickLoop);
}
build();
window.addEventListener('resize',()=>{ sizeCanvas(); draw(); });
document.addEventListener('click',e=>{
if(e.target.closest&&e.target.closest('#btnClass')){ setTimeout(()=>{ build(); sizeCanvas(); draw(); },80); }
if(e.target.closest&&e.target.closest('#tpTimer')===null){}
},true);
requestAnimationFrame(tickLoop);
window.SB_VTIMER={draw:draw,build:build};
})();
(function(){
const $=s=>document.querySelector(s);
const F=(typeof FONT!=='undefined')?FONT:'Tahoma, Arial, sans-serif';
const RTLRE=/[\u0600-\u06FF]/;
function sum(a){ let s=0; a.forEach(v=>s+=v); return s; }
function isTable(o){ return !!o&&o.type==='table'; }
function makeTable(cols,rows,title){
const pr=pageRect();
const w=Math.min(pr.w-70, 700), h=Math.min(pr.h-90, 90+ (rows-1)*86);
const cw=Math.round(w/cols);
const headH=56, rest=Math.max(60,Math.round((h-headH)/Math.max(1,rows-1)));
const rowsArr=[]; for(let i=0;i<rows;i++) rowsArr.push(i===0?headH:rest);
const cells=[];
const HEADS=['الأولى','الثانية','الثالثة'];
for(let i=0;i<rows;i++){
const r=[];
for(let j=0;j<cols;j++){
if(i===0){
if(j===cols-1) r.push('وجه المقارنة');
else r.push(HEADS[cols-2-j]||'');
} else {
r.push('');
}
}
cells.push(r);
}
const o={type:'table', x:Math.round((pr.w-sum(Array(cols).fill(cw)))/2), y:Math.round((pr.h-sum(rowsArr))/2),
cols:Array(cols).fill(cw), rows:rowsArr, cells:cells, fs:20, header:true, title:title||'جدول مقارنة', gut:20};
o.w=sum(o.cols)+o.gut; o.h=sum(o.rows);
return o;
}
function wrap(ctx,text,maxW){
const out=[];
String(text==null?'':text).split('\n').forEach(par=>{
const words=par.split(/\s+/).filter(Boolean);
if(!words.length){ out.push(''); return; }
let cur='';
words.forEach(wd=>{
const t=cur?cur+' '+wd:wd;
if(ctx.measureText(t).width>maxW&&cur){ out.push(cur); cur=wd; } else cur=t;
});
if(cur) out.push(cur);
});
return out.length?out:[''];
}
function sync(o){
o.w=sum(o.cols)+(o.gut||0); o.h=sum(o.rows);
return o;
}
function drawTable(ctx,o){
const v=(typeof state!=='undefined')?state.view.z||1:1;
if(o._lw&&Math.abs(o.w-o._lw)>0.5&&o._lw>0){ const k=o.w/o._lw; o.cols=o.cols.map(c=>c*k); }
if(o._lh&&Math.abs(o.h-o._lh)>0.5&&o._lh>0){ const k=o.h/o._lh; o.rows=o.rows.map(r=>r*k); }
o.w=sum(o.cols)+(o.gut||0); o.h=sum(o.rows); o._lw=o.w; o._lh=o.h;
const x=o.x,y=o.y,w=sum(o.cols),h=o.h;
ctx.save();
if(o.title){
const th=Math.max(26,Math.round(o.fs*1.7));
ctx.fillStyle='#ffd23f'; ctx.fillRect(x,y-th,w,th);
ctx.fillStyle='#08222a'; ctx.font='800 '+Math.round(th*0.55)+'px '+F;
ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.direction='rtl';
ctx.fillText(String(o.title).slice(0,40), x+w/2, y-th/2);
ctx.textAlign='center';
}
ctx.fillStyle='rgba(8,34,42,.94)';
ctx.fillRect(x,y,w,h);
if(o.header&&o.rows.length){ ctx.fillStyle='rgba(255,210,63,.26)'; ctx.fillRect(x,y,w,o.rows[0]); }
const c0=o.cols[o.cols.length-1]||0;
ctx.fillStyle='rgba(155,231,196,.10)'; ctx.fillRect(x+w-c0,y,c0,h);
if(o.header&&o.rows.length){ ctx.fillStyle='rgba(255,210,63,.26)'; ctx.fillRect(x+w-c0,y,c0,o.rows[0]); }
ctx.strokeStyle='rgba(155,231,196,.8)'; ctx.lineWidth=Math.max(1,1.8/v);
let cx=x;
for(let j=0;j<o.cols.length;j++){ cx+=o.cols[j]; if(j<o.cols.length-1){ ctx.beginPath(); ctx.moveTo(cx,y); ctx.lineTo(cx,y+h); ctx.stroke(); } }
let cy=y;
for(let i=0;i<o.rows.length;i++){ cy+=o.rows[i]; if(i<o.rows.length-1){ ctx.beginPath(); ctx.moveTo(x,cy); ctx.lineTo(x+w,cy); ctx.stroke(); } }
ctx.strokeStyle='#51cd94'; ctx.lineWidth=Math.max(1.6,2.4/v);
ctx.strokeRect(x,y,w,h);
ctx.textAlign='center'; ctx.textBaseline='middle';
let ry=y;
for(let i=0;i<o.rows.length;i++){
const rh=o.rows[i]; let rx=x;
for(let j=0;j<o.cols.length;j++){
const cwid=o.cols[j];
let t=String((o.cells[i]&&o.cells[i][j])||'');
if(!t&&i>0) t='اكتبي';
if(t){
const bold=(i===0)||(j===0);
let fs=Math.max(10,Math.min(o.fs, rh*0.42, cwid*0.34));
ctx.font=(bold?'800 ':'600 ')+fs+'px '+F;
const empty=(t==='اكتبي');
ctx.fillStyle=empty?'rgba(234,247,244,.32)':((i===0)?'#ffd23f':((j===o.cols.length-1)?'#51cd94':'#eaf7f4'));
ctx.direction=RTLRE.test(t)?'rtl':'ltr';
const lines=wrap(ctx,t,cwid-28);
let mw=0; lines.forEach(l=>{ mw=Math.max(mw,ctx.measureText(l).width); });
if(mw>cwid-12){ fs=Math.max(8,Math.floor(fs*((cwid-12)/mw))); ctx.font=(bold?'800 ':'600 ')+fs+'px '+F; }
const lh=fs*1.25;
let ty=ry+rh/2-(lines.length-1)*lh/2;
lines.forEach(ln=>{ ctx.fillText(ln, rx+cwid/2, ty); ty+=lh; });
}
rx+=cwid;
}
if(i>0){
const bw=15, bx=x+w+3, by=ry+Math.max(3,(rh-bw)/2-2);
ctx.save();
ctx.fillStyle='rgba(255,210,63,.85)';
ctx.beginPath();
if(ctx.roundRect){ ctx.roundRect(bx,by,bw,bw,4); } else { ctx.rect(bx,by,bw,bw); }
ctx.fill();
ctx.fillStyle='#08222a'; ctx.font='800 10px '+F; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.direction='ltr';
ctx.fillText(String(i), bx+bw/2, by+bw/2+0.5);
ctx.restore();
}
ry+=rh;
}
ctx.restore();
}
function cellAt(o,wx,wy){
if(wx<o.x||wy<o.y||wx>o.x+o.w-(o.gut||0)||wy>o.y+o.h) return null;
let rx=o.x; let j=-1;
for(let k=0;k<o.cols.length;k++){ if(wx>=rx&&wx<=rx+o.cols[k]){ j=k; break; } rx+=o.cols[k]; }
let ry=o.y; let i=-1;
for(let k=0;k<o.rows.length;k++){ if(wy>=ry&&wy<=ry+o.rows[k]){ i=k; break; } ry+=o.rows[k]; }
if(i<0||j<0) return null;
return {i,j,x:rx,y:ry,w:o.cols[j],h:o.rows[i]};
}
function tableAt(wx,wy){
const objs=(typeof pg==='function'&&pg())?pg().objects:[];
for(let k=objs.length-1;k>=0;k--){ const o=objs[k]; if(isTable(o)&&cellAt(o,wx,wy)) return o; }
return null;
}
const oDraw=window.drawObject;
window.drawObject=function(ctx,o){ if(isTable(o)){ drawTable(ctx,o); return; } return oDraw.apply(this,arguments); };
const oBox=window.bbox;
window.bbox=function(o){ if(isTable(o)){ const th=o.title?Math.max(26,Math.round((o.fs||20)*1.7)):0; return {x:o.x,y:o.y-th,w:o.w,h:o.h+th}; } return oBox.apply(this,arguments); };
const oMove=window.moveObj;
window.moveObj=function(o,dx,dy){ if(isTable(o)){ o.x+=dx; o.y+=dy; return; } return oMove.apply(this,arguments); };
function openCell(o,cell){
closeCell();
const cv=document.getElementById('drawCanvas')||document.getElementById('cv');
const r=cv?cv.getBoundingClientRect():{left:0,top:0};
const v=state.view;
const ta=document.createElement('textarea');
ta.id='tblCellEdit'; ta.dir='auto'; ta.spellcheck=false;
ta.value=(o.cells[cell.i]&&o.cells[cell.i][cell.j])||'';
const x=r.left+v.tx+cell.x*v.z, y=r.top+v.ty+cell.y*v.z;
ta.style.cssText='position:fixed;left:'+Math.round(x)+'px;top:'+Math.round(y)+'px;width:'+Math.round(cell.w*v.z)+'px;height:'+Math.round(cell.h*v.z)+'px;'+
'z-index:130;border:2px solid #ffd23f;border-radius:8px;background:#08222a;color:#eaf7f4;padding:6px;'+
'font:700 '+Math.max(12,Math.round(o.fs*v.z))+'px '+F+';resize:none;outline:none;text-align:center';
document.body.appendChild(ta);
ta.focus(); ta.select();
function commit(){
const val=ta.value.replace(/\s+$/,'');
o.cells[cell.i][cell.j]=val;
const need=measureNeed(o,cell.i,cell.j,val);
if(need>o.rows[cell.i]) o.rows[cell.i]=Math.round(need);
sync(o); closeCell(); render();
try{ pushHistory(); }catch(e){}
}
function closeCell(){ if(ta&&ta.parentNode) ta.parentNode.removeChild(ta); }
ta.addEventListener('keydown',ev=>{
if(ev.key==='Enter'&&!ev.shiftKey){ ev.preventDefault(); commit(); }
else if(ev.key==='Escape'){ ev.preventDefault(); closeCell(); }
});
ta.addEventListener('blur',()=>{ if(ta.parentNode) commit(); });
}
function measureNeed(o,i,j,text){
const c=document.createElement('canvas').getContext('2d');
const rh=o.rows[i]||60, cwid=o.cols[j]||100;
const fs=Math.max(10,Math.min(o.fs,rh*0.42,cwid*0.34));
c.font='700 '+fs+'px '+F;
const lines=wrap(c,text,cwid-14);
return lines.length*fs*1.25+16;
}
const cvEl=()=>document.getElementById('drawCanvas')||document.getElementById('cv');
function onDbl(ev){
const cv=cvEl(); if(!cv) return;
const p=(typeof toWorld==='function')?toWorld(ev):null; if(!p) return;
const o=tableAt(p.x,p.y); if(!o) return;
ev.preventDefault(); ev.stopPropagation();
const cell=cellAt(o,p.x,p.y); if(!cell) return;
state.selected=o; render();
openCell(o,cell);
}
document.addEventListener('dblclick',onDbl,true);
let bar=null;
function buildBar(){
if(bar) return bar;
bar=document.createElement('div'); bar.id='tblBar';
bar.innerHTML='<button data-a="row+">+ صف</button><button data-a="row-">− صف</button>'+
'<button data-a="col+">+ عمود</button><button data-a="col-">− عمود</button>';
document.body.appendChild(bar);
bar.addEventListener('click',ev=>{
const b=ev.target.closest('[data-a]'); if(!b) return;
const o=state.selected; if(!isTable(o)) return;
const a=b.getAttribute('data-a');
if(a==='row+'){ o.rows.push(Math.round(o.rows[o.rows.length-1]||70)); o.cells.push(o.cols.map(()=>'')); }
else if(a==='row-'&&o.rows.length>2){ o.rows.pop(); o.cells.pop(); }
else if(a==='col+'){ o.cols.push(Math.round(o.cols[o.cols.length-1]||140)); o.cells.forEach(r=>r.push('')); }
else if(a==='col-'&&o.cols.length>2){ o.cols.pop(); o.cells.forEach(r=>r.pop()); }
sync(o); render(); try{ pushHistory(); }catch(e){}
});
return bar;
}
const oRender=window.render;
window.render=function(){
const r=oRender.apply(this,arguments);
try{
const o=state.selected;
if(isTable(o)&&pg()&&pg().objects.indexOf(o)>=0){
const b=buildBar(); const cv=cvEl(); const cr=cv.getBoundingClientRect(); const v=state.view;
const sx=cr.left+v.tx+o.x*v.z, sy=cr.top+v.ty+o.y*v.z;
const th=(o.title?Math.max(26,Math.round((o.fs||20)*1.7)):0);
b.style.display='flex';
b.style.left=Math.round(Math.max(8,Math.min(sx,window.innerWidth-300)))+'px';
let bt=cr.top+v.ty+(o.y+o.h)*v.z+8;
if(bt+44>window.innerHeight-8) bt=Math.max(8, cr.top+v.ty+(o.y-th)*v.z-46);
b.style.top=Math.round(bt)+'px';
} else if(bar){ bar.style.display='none'; }
}catch(e){}
return r;
};
function panel(){
let p=document.getElementById('tblPanel');
if(p) return p;
p=document.createElement('div'); p.id='tblPanel';
p.innerHTML='<div class="tp-h"><b>جدول مقارنة</b><button type="button" class="tp-x" id="tblClose" aria-label="إغلاق" title="إغلاق">&#10005;</button></div>'+
'<button data-t="2x3"><b>٢ × ٣</b><span>عمودين و٣ صفوف</span></button>'+
'<button data-t="2x4"><b>٢ × ٤</b><span>عمودين و٤ صفوف</span></button>'+
'<button data-t="3x3"><b>٣ × ٣</b><span>٣ عواميد و٣ صفوف</span></button>'+
'<button class="tp-ai" id="tblAi"><b>اعملي الجدول</b><span>بالذكاء الاصطناعي — من موضوع الدرس</span></button>';
document.body.appendChild(p);
try{
const xb=p.querySelector('#tblClose');
if(xb&&!xb.__w){ xb.__w=1; xb.onclick=function(ev){ ev.preventDefault(); ev.stopPropagation(); p.classList.remove('open'); }; }
}catch(e){}
try{ const tb=p.querySelector('#tblAi'); if(tb&&!tb.__w){ tb.__w=1; tb.onclick=function(ev){ ev.preventDefault(); ev.stopPropagation();
var now=Date.now(); if(tb.__last&&now-tb.__last<800) return; tb.__last=now;
var s2=document.getElementById('toolSearch'); if(s2&&!String(s2.value||'').trim()){ toast('اكتبي موضوع الدرس في خانة البحث الأول'); return; }
var d=document.getElementById('btnCmds'); if(d) d.click();
setTimeout(function(){ var b2=document.querySelector('#cmdPanel [data-ai="table"]'); if(b2){ b2.click(); p.classList.remove('open'); } else { toast('جرّبي تاني بعد شوية'); } },500); }; } }catch(e){}
if(!p.__out){ p.__out=1;
document.addEventListener('pointerdown',function(ev){
try{
const el=document.getElementById('tblPanel'); if(!el||!el.classList.contains('open')) return;
if(el.contains(ev.target)) return;
if(ev.target.closest&&ev.target.closest('#btnTable,#btnCmpTable,[data-tool="table"],#tblBtn')) return;
el.classList.remove('open');
}catch(e){}
},true);
document.addEventListener('keydown',function(ev){
if(ev.key!=='Escape') return;
try{ const el=document.getElementById('tblPanel'); if(el&&el.classList.contains('open')){ el.classList.remove('open'); ev.stopPropagation(); } }catch(e){}
},true);
document.addEventListener('click',function(ev){
try{
if(!ev.target||!ev.target.closest) return;
if(!ev.target.closest('#tblClose')) return;
const el=document.getElementById('tblPanel'); if(el) el.classList.remove('open');
ev.stopPropagation();
}catch(e){}
},true);
}
p.addEventListener('click',ev=>{
const b=ev.target.closest('[data-t]'); if(!b) return;
const [c,r]=b.getAttribute('data-t').split('x').map(Number);
const o=makeTable(c,r);
try{ pushFit(o); }catch(e){ pg().objects.push(o); }
state.selected=o; state.tool='move'; render(); try{ pushHistory(); }catch(e){}
toast('الجدول اتحط — دوسي مرتين على أي خانة تكتبي فيها');
p.classList.remove('open');
});
return p;
}
window.SB_CTABLE={
open:function(){
const p=panel(); p.classList.toggle('open');
if(p.classList.contains('open')){
const b=document.getElementById('btnCmpTable'); const r=b?b.getBoundingClientRect():{left:40,top:200,bottom:240};
p.style.left=Math.round(Math.min(r.right+8,window.innerWidth-250))+'px';
const ph=Math.min(260,window.innerHeight-24);
let pt=Math.min(r.top, window.innerHeight-ph-8);
pt=Math.max(8,pt);
p.style.top=Math.round(pt)+'px';
}
},
insert:function(c,r){ const o=makeTable(c,r); pushFit(o); state.selected=o; render(); pushHistory(); return o; }
};
const btn=document.getElementById('btnCmpTable');
if(btn) btn.addEventListener('click',()=>window.SB_CTABLE.open());
})();
(function(){
const F=(typeof FONT!=='undefined')?FONT:'Tahoma, Arial, sans-serif';
const RTLRE=/[\u0600-\u06FF]/;
const COLORS=['#F2F6F5','#F5EFDC','#A8CBD6','#9CC5A8','#E8D9A0','#1F3A5F'];
function isChart(o){ return !!o&&o.type==='chart'; }
function parse(text){
const out=[];
String(text||'').split('\n').forEach(line=>{
const t=line.trim(); if(!t) return;
const m=t.match(/(-?\d+(?:\.\d+)?)/);
if(!m) return;
const val=parseFloat(m[1]);
let label=t.replace(m[1],'').replace(/[:：=\-–—]+/g,' ').replace(/\s+/g,' ').trim();
if(!label) label='قيمة';
out.push({label:label, value:val});
});
return out;
}
function sourceText(){
const p=(typeof pg==='function')?pg():null; if(!p) return '';
if(state.selected&&state.selected.type==='text') return state.selected.text;
const texts=p.objects.filter(o=>o.type==='text').map(o=>o.text).join('\n');
if(texts.trim()) return texts;
const tbl=p.objects.filter(o=>o.type==='table').pop();
if(tbl){ const rows=[]; tbl.cells.forEach(r=>rows.push(r.join(' '))); return rows.join('\n'); }
return '';
}
function draw(ctx,o){
const v=(typeof state!=='undefined')?state.view.z||1:1;
const x=o.x,y=o.y,w=o.w,h=o.h;
const data=o.data||[]; const n=data.length;
ctx.save();
ctx.fillStyle='#08222a'; ctx.strokeStyle='#51cd94'; ctx.lineWidth=Math.max(1.4,2/v);
ctx.beginPath(); ctx.rect(x,y,w,h); ctx.fill(); ctx.stroke();
if(!n){ ctx.restore(); return; }
const titleH=o.title?Math.round(Math.min(34,h*0.14)):0;
if(o.title){
ctx.fillStyle='#ffd23f'; ctx.textAlign='center'; ctx.textBaseline='middle';
ctx.font='800 '+Math.max(11,Math.min(20,titleH*0.62))+'px '+F;
ctx.direction=RTLRE.test(o.title)?'rtl':'ltr';
ctx.fillText(o.title, x+w/2, y+titleH/2);
}
const pad=18, top=y+titleH+pad*0.5, bottom=y+h-pad-26, left=x+pad, right=x+w-pad;
const max=Math.max.apply(null,data.map(d=>d.value))||1;
if(o.kind==='pie'){
const cx=x+w/2, cy=top+(bottom-top)/2, R=Math.min(w,h-titleH)*0.30;
const total=data.reduce((a,d)=>a+Math.max(0,d.value),0)||1;
let a0=-Math.PI/2;
data.forEach((d,i)=>{
const a1=a0+(Math.max(0,d.value)/total)*Math.PI*2;
ctx.beginPath(); ctx.moveTo(cx,cy); ctx.arc(cx,cy,R,a0,a1); ctx.closePath();
ctx.fillStyle=COLORS[i%COLORS.length]; ctx.fill();
ctx.strokeStyle='rgba(8,34,42,.8)'; ctx.lineWidth=2; ctx.stroke();
a0=a1;
});
ctx.textAlign='right'; ctx.textBaseline='middle';
const lx=x+w-pad-4, ly0=top+6, step=Math.min(22,(h-titleH)/Math.max(1,n));
data.forEach((d,i)=>{
const ly=ly0+i*step;
ctx.fillStyle=COLORS[i%COLORS.length]; ctx.fillRect(lx-14,ly-6,12,12);
ctx.fillStyle='#eaf7f4'; ctx.font='700 12px '+F;
ctx.direction=RTLRE.test(d.label)?'rtl':'ltr';
ctx.fillText(d.label+'  '+d.value, lx-20, ly);
});
} else {
const bw=(right-left)/n;
ctx.textAlign='center'; ctx.textBaseline='middle';
data.forEach((d,i)=>{
const bh=Math.max(2,(Math.max(0,d.value)/max)*(bottom-top));
const bx=right-bw*(i+1)+bw*0.18, by=bottom-bh, ww=bw*0.64;
ctx.fillStyle=COLORS[i%COLORS.length]; ctx.fillRect(bx,by,ww,bh);
ctx.fillStyle='#08222a'; ctx.font='800 12px '+F;
if(bh>18) ctx.fillText(String(d.value), bx+ww/2, by+10);
ctx.fillStyle='#eaf7f4'; ctx.font='700 11.5px '+F;
ctx.direction=RTLRE.test(d.label)?'rtl':'ltr';
ctx.fillText(d.label.length>10?d.label.slice(0,10)+'…':d.label, bx+ww/2, bottom+14);
});
ctx.strokeStyle='rgba(155,231,196,.5)'; ctx.lineWidth=1;
ctx.beginPath(); ctx.moveTo(left,bottom); ctx.lineTo(right,bottom); ctx.stroke();
}
ctx.restore();
}
const oDraw=window.drawObject;
window.drawObject=function(ctx,o){ if(isChart(o)){ draw(ctx,o); return; } return oDraw.apply(this,arguments); };
const oBox=window.bbox;
window.bbox=function(o){ if(isChart(o)) return {x:o.x,y:o.y,w:o.w,h:o.h}; return oBox.apply(this,arguments); };
const oMove=window.moveObj;
window.moveObj=function(o,dx,dy){ if(isChart(o)){ o.x+=dx; o.y+=dy; return; } return oMove.apply(this,arguments); };
function make(kind){
const txt=sourceText();
const data=parse(txt);
if(data.length<2){ toast('محتاجة رقمين على الأقل — اكتبي سطر لكل حاجة، مثال: نبات ٤٠'); return null; }
const pr=pageRect();
const w=Math.min(pr.w-70,620), h=Math.min(pr.h-70,380);
const o={type:'chart', kind:kind||'bar', x:Math.round((pr.w-w)/2), y:Math.round((pr.h-h)/2), w:w, h:h,
data:data.slice(0,8), title:''};
return o;
}
function insert(kind){
const o=make(kind); if(!o) return null;
try{ pushFit(o); }catch(e){ pg().objects.push(o); }
state.selected=o; state.tool='move'; render(); try{ pushHistory(); }catch(e){}
toast(kind==='pie'?'الرسم الدائري اتحط على السبورة':'الرسم العمودي اتحط على السبورة');
return o;
}
window.SB_CHART={insert:insert,parse:parse,sourceText:sourceText};
})();
(function(){
const $=s=>document.querySelector(s);
function pgOK(){ return (typeof pg==='function')?pg():null; }
function divide(n){
const p=pgOK(); if(!p) return;
const pr=pageRect(); const col='#51cd94';
const add=o=>p.objects.push(o);
if(n===2){
add({type:'shape',shape:'line',x1:pr.w/2,y1:0,x2:pr.w/2,y2:pr.h,color:col,size:3});
}else{
add({type:'shape',shape:'line',x1:pr.w/2,y1:0,x2:pr.w/2,y2:pr.h,color:col,size:3});
add({type:'shape',shape:'line',x1:0,y1:pr.h/2,x2:pr.w,y2:pr.h/2,color:col,size:3});
}
const spots = n===2
? [{t:'القسم الأول',x:pr.w*0.75},{t:'القسم التاني',x:pr.w*0.25}]
: [{t:'القسم الأول',x:pr.w*0.75,y:16},{t:'القسم التاني',x:pr.w*0.25,y:16},{t:'القسم التالت',x:pr.w*0.75,y:pr.h/2+16},{t:'القسم الرابع',x:pr.w*0.25,y:pr.h/2+16}];
spots.forEach(s=>{ add({type:'text',text:s.t,x:Math.round(s.x-52),y:Math.round(s.y||16),size:26,color:'#E8D9A0'}); });
render(); try{ pushHistory(); }catch(e){}
toast(n===2?'الصفحة اتقسمت نصين — اكتبي عنوان كل قسم':'الصفحة اتقسمت ٤ أقسام');
}
function scaleObj(o,k,b){
if(k>=0.999) return;
if(o.type==='stroke'){ o.points=o.points.map(pt=>({x:b.x+(pt.x-b.x)*k, y:b.y+(pt.y-b.y)*k, t:pt.t, pr:pt.pr})); }
else if(o.type==='text'){ o.size=Math.max(11,Math.round(o.size*k)); }
else if(o.type==='shape'){ o.x1=b.x+(o.x1-b.x)*k; o.y1=b.y+(o.y1-b.y)*k; o.x2=b.x+(o.x2-b.x)*k; o.y2=b.y+(o.y2-b.y)*k; }
else { if(o.w) o.w=o.w*k; if(o.h) o.h=o.h*k; }
}
function arrange(){
const p=pgOK(); if(!p) return;
const objs=p.objects.filter(o=>o.type!=='shape'||o.shape!=='line');
if(objs.length<2){ toast('محتاجة عنصرين على الأقل على الصفحة'); return; }
const pr=pageRect(), pad=26;
const n=objs.length, cols=Math.ceil(Math.sqrt(n)), rows=Math.ceil(n/cols);
const cw=(pr.w-pad*(cols+1))/cols, chh=(pr.h-pad*(rows+1))/rows;
objs.forEach((o,i)=>{
const r=Math.floor(i/cols), c=i%cols;
const cellX=pr.w-pad-(c+1)*cw-c*pad;      // من اليمين للشمال
const cellY=pad+r*(chh+pad);
const b=bbox(o);
const k=Math.min(1, cw/Math.max(20,b.w), chh/Math.max(20,b.h));
scaleObj(o,k,b);
const b2=bbox(o);
const dx=cellX+(cw-b2.w)/2-b2.x, dy=cellY+(chh-b2.h)/2-b2.y;
if(o.type==='stroke'){ o.points.forEach(pt=>{pt.x+=dx;pt.y+=dy;}); }
else if(o.type==='shape'){ o.x1+=dx;o.x2+=dx;o.y1+=dy;o.y2+=dy; }
else { o.x+=dx; o.y+=dy; }
});
state.selected=null; render(); try{ pushHistory(); }catch(e){}
toast('رتبت '+n+' عنصر في شبكة — Ctrl+Z يرجّعهم زي ما كانوا');
}
function focusSel(){
const o=state.selected;
if(!o){ toast('اختاري عنصر الأول (وضع التحريك ثم اضغطي عليه)'); return; }
const b=bbox(o), z=state.view.z||1;
state.spotR=Math.max(90, Math.max(b.w,b.h)*z*0.72+40);
state.lastPoint={x:b.x+b.w/2, y:b.y+b.h/2};
if(window.SB_SPOT) window.SB_SPOT.on(); else { state.spotlight=true; render(); }
toast('وضع التركيز على العنصر — Escape أو الشيب اللي فوق يقفله');
}
function startLesson(min){
const add=document.getElementById('pAdd'); if(add) add.click();
setTimeout(()=>{
const cbtn=document.getElementById('btnClass'); if(cbtn) cbtn.click();
const tab=document.querySelector('[data-tp="tpStudents"]');
if(tab) tab.click();
const inp=document.getElementById('tCustom'), set=document.getElementById('tSet'), st=document.getElementById('tStart');
if(inp&&set&&st){ inp.value=String(min||10); set.click(); setTimeout(()=>st.click(),120); }
toast('صفحة جديدة + مؤقت '+(min||10)+' دقايق — تبويب الطلاب جاهز');
},260);
}
function lockWrite(){
const b=document.getElementById('btnWrite');
if(!b){ toast('زرار الكتابة لسه بيتحمّل — جرّبي تاني'); return; }
b.click();
}
function dictate(){
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(!SR){ toast('الأمر ده محتاج كروم على اللاب — سفاري على الآيفون مش بيدعمه'); return; }
const b=document.getElementById('btnDictate');
if(!b){ toast('زرار الكتابة بالصوت لسه بيتحمّل — جرّبي تاني'); return; }
b.click();
}
function titleDate(){
const p=pgOK(); if(!p) return;
const pr=pageRect();
let d='';
try{ d=new Date().toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long',year:'numeric'}); }catch(e){ d=new Date().toLocaleDateString(); }
p.objects.push({type:'text',text:d,x:Math.round(pr.w*0.5),y:18,size:22,color:'#9CC5A8'});
render(); try{ pushHistory(); }catch(e){}
try{ if(typeof openEditor==='function') openEditor(Math.round(pr.w*0.5), 54); }catch(e){}
toast('حطيت التاريخ — اكتبي عنوان الحصة في المكان اللي فوق');
}
let panel=null;
function build(){
if(panel) return panel;
panel=document.createElement('div'); panel.id='cmdPanel';
panel.innerHTML=
'<div class="cm-top"><span>أوامر جاهزة</span><button type="button" id="cmClose" title="إغلاق" aria-label="إغلاق">&#10005;</button></div>'+
'<div class="cm-minirow"><button type="button" id="cmMore">كل الأوامر</button></div>'+
'<button data-c="newlesson"><b>درس جديد</b><span>صفحة بيضاء من غير ما يمسح اللي قبله</span></button>'+
'<button data-c="peek"><b>شوفي شاشة الطالب</b><span>معاينة للسبورة زي ما الطالبة شايفاها</span></button>'+
'<button data-c="shrink"><b>تصغير الكتابة</b><span>الخط بيكبر وإنتي بترسمي وبعدها بيصغر لوحده</span></button>'+
'<button data-c="div2"><b>قسمي السبورة لنصين</b><span>خط فاصل + عنوان لكل قسم</span></button>'+
'<button data-c="div4"><b>قسمي السبورة ٤ أقسام</b><span>أربع خانات بعناوين</span></button>'+
'<button data-c="arrange"><b>رتبي محتوى السبورة</b><span>يرتب العناصر في شبكة (مع تراجع)</span></button>'+
'<button data-c="focus"><b>تركيز على عنصر</b><span>يظلل الباقي وينوّر المختار</span></button>'+
'<div class="cm-row"><span>ارسمي رسم بياني:</span>'+
'<button data-c="bar">عمودي</button><button data-c="pie">دائري</button></div>'+
'<button data-c="lock"><b>اقفلي/افتحي الكتابة</b><span>نفس زرار «الكتابة شغالة»</span></button>'+
'<div class="cm-row"><span>ابدئي الحصة:</span>'+
'<button data-c="lesson" data-min="5">٥ د</button><button data-c="lesson" data-min="10">١٠ د</button>'+
'<button data-c="lesson" data-min="20">٢٠ د</button><button data-c="lesson" data-min="30">٣٠ د</button></div>'+
'<div class="cm-h">مؤثرات</div>'+
'<div class="cm-fx">'+
'<button data-fx="clap">تصفيق</button><button data-fx="fire">ألعاب نارية</button>'+
'<button data-fx="hearts">قلوب طايرة</button><button data-fx="angry">وش غضبان</button>'+
'<button data-fx="stars">نجوم</button><button data-fx="alert">تنبيه</button>'+
'</div>'+
'<button data-c="dictate"><b>اسمعي كلامي واكتبيه</b><span>صوت ← نص على السبورة</span></button>'+
'<button data-c="title"><b>عنوان الحصة والتاريخ</b><span>يكتب العنوان والتاريخ أعلى الصفحة</span></button>'+
'<div class="cm-h cm-ai-h">الذكاء الاصطناعي يعمل إيه</div>'+
'<button data-ai="questions" class="cm-ai"><b>اعمليلي ٥ أسئلة على الدرس اللي على السبورة</b></button>'+
'<button data-ai="summary" class="cm-ai"><b>لخّصي اللي على السبورة في ٣ نقط</b></button>'+
'<button data-ai="table" class="cm-ai"><b>اعملي جدول مقارنة بين …</b><span>الموضوع من خانة «عايزة إيه»</span></button>'+
'<button data-ai="goal" class="cm-ai"><b>اكتبيلي هدف الحصة</b></button>'+
'<button data-ai="term" class="cm-ai"><b>فسّري المصطلح اللي مختار على السبورة</b></button>'+
'<button data-ai="sections" class="cm-ai"><b>قسّمي محتوى السبورة لأقسام</b></button>'+
'<div class="cm-note">بيكتب ويحوّل بس — مش بيجيب صور ولا فيديو ولا بيدوّر في النت. ده بتطلبه من برّه.</div>'+
'<div class="cm-h cm-ai-h">اكتبي أمرك بنفسك</div>'+
'<div class="cm-free"><textarea id="cmFree" rows="2" dir="auto" aria-label="أمرك للسبورة"></textarea><button type="button" id="cmGo">نفّذي</button></div>'+
'<div id="cmFreeMsg" class="cm-fmsg"></div>'+
'<div id="cmHist" class="cm-hist"></div>'+
'<div class="cm-h">كمان</div>'+
'<button data-ai="hand" class="cm-ai"><b>حوّلي الخط اليدوي لنص</b><span>صورة السبورة ← نص مطبوع</span></button>'+
'<button data-ai="chart" class="cm-ai"><b>رسم بياني من أرقام السبورة</b><span>يقرا الأرقام ويعمل رسم</span></button>'+
'<button data-ai="lesson" class="cm-ai"><b>ابدئي الحصة بالكامل</b><span>عنوان + هدف + أسئلة بداية</span></button>';
document.body.appendChild(panel);
(function(){
const HKEY='sb_free_hist';
function hGet(){ try{ const a=JSON.parse(localStorage.getItem(HKEY)||'[]'); return Array.isArray(a)?a.filter(x=>typeof x==='string'&&x.trim()).slice(0,3):[]; }catch(e){ return []; } }
function hDraw(){
const box=document.getElementById('cmHist'); if(!box) return;
const a=hGet();
box.innerHTML=a.length?a.map((s,i)=>'<button type="button" data-h="'+i+'">'+String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))+'</button>').join(''):'';
}
function hPush(s){ const a=hGet().filter(x=>x!==s); a.unshift(s); try{ localStorage.setItem(HKEY,JSON.stringify(a.slice(0,3))); }catch(e){} hDraw(); }
function fMsg(t,kind){
const m=document.getElementById('cmFreeMsg'); if(!m) return;
if(!t){ m.textContent=''; m.style.display='none'; return; }
m.textContent=t; m.style.display='block';
m.style.color=kind==='err'?'#ff6b35':(kind==='ok'?'#51cd94':'#ffd23f');
}
function fRun(cmd){
const ta=document.getElementById('cmFree'), go=document.getElementById('cmGo');
const txt=String(cmd!=null?cmd:(ta?ta.value:'')).trim();
if(!txt){ fMsg('اكتبي الأمر الأول.'); return; }
if(ta) ta.value='';
hPush(txt);
if(!window.SB_AI||!window.SB_AI.free){ fMsg('الذكاء الاصطناعي لسه بيتحمّل — جرّبي تاني.','err'); return; }
if(go){ go.disabled=true; go.textContent='بفكر…'; }
fMsg('بفكر…');
Promise.resolve().then(()=>window.SB_AI.free(txt)).then(function(r){
fMsg((r&&r.note)||'تم.','ok');
try{ panel.classList.add('cm-mini'); panel.scrollTop=0; }catch(e){}
},function(e){
const code=e&&e.code;
if(code==='ask') fMsg(String((e&&e.q)||'تقصدي إيه بالظبط؟'),'warn');
else if(code==='emptycmd') fMsg('اكتبي الأمر الأول.','warn');
else fMsg((window.SB_AI&&window.SB_AI.msg)?window.SB_AI.msg(code):'حصلت مشكلة — جرّبي تاني.','err');
}).then(function(){ if(go){ go.disabled=false; go.textContent='نفّذي'; } });
}
const xb=document.getElementById('cmClose'), mb=document.getElementById('cmMore');
if(xb) xb.addEventListener('click',function(ev){ ev.preventDefault(); ev.stopPropagation(); try{ panel.classList.remove('open'); panel.classList.remove('cm-mini'); }catch(e){} });
if(mb) mb.addEventListener('click',function(ev){ ev.preventDefault(); ev.stopPropagation(); try{ panel.classList.remove('cm-mini'); panel.scrollTop=0; }catch(e){} });
const go=document.getElementById('cmGo'), ta=document.getElementById('cmFree'), hb=document.getElementById('cmHist');
if(go) go.addEventListener('click',function(ev){ ev.preventDefault(); ev.stopPropagation(); fRun(); });
if(ta){
ta.addEventListener('keydown',function(ev){ if(ev.key==='Enter'&&(ev.ctrlKey||ev.metaKey)){ ev.preventDefault(); fRun(); } });
ta.addEventListener('click',function(ev){ ev.stopPropagation(); });
}
if(hb) hb.addEventListener('click',function(ev){
const b=ev.target.closest('[data-h]'); if(!b) return;
ev.preventDefault(); ev.stopPropagation();
const a=hGet(); const s=a[Number(b.getAttribute('data-h'))]; if(s) fRun(s);
});
hDraw();
})();
panel.addEventListener('click',ev=>{
const fx=ev.target.closest('[data-fx]');
if(fx){ ev.preventDefault(); close(); if(window.SB_FX) window.SB_FX.play(fx.getAttribute('data-fx')); else toast('المؤثرات لسه بتتحمّل — جرّبي تاني'); return; }
const ai=ev.target.closest('[data-ai]');
if(ai){
ev.preventDefault();
if(!window.SB_AI){ toast('الذكاء الاصطناعي لسه بيتحمّل — جرّبي تاني'); return; }
if(!window.SB_AI.ready()){ toast('الأمر ده محتاج تفعيل المزامنة الأول — من إعدادات المزامنة'); return; }
const name=ai.getAttribute('data-ai'); close();
window.SB_AI.run(()=>window.SB_AI.cmds[name]());
return;
}
const b=ev.target.closest('[data-c]'); if(!b) return;
const c=b.getAttribute('data-c');
close();
if(c==='newlesson'){ if(window.SB_NEWLESSON) window.SB_NEWLESSON(); else toast('لسه بيتحمّل — جرّبي تاني'); }
else if(c==='peek'){ if(window.SB_PEEK) window.SB_PEEK.open(); else toast('لسه بيتحمّل — جرّبي تاني'); }
else if(c==='shrink'){ if(window.SB_SHRINK) window.SB_SHRINK.set(!window.SB_SHRINK.get()); else toast('لسه بيتحمّل — جرّبي تاني'); }
else if(c==='div2') divide(2);
else if(c==='div4') divide(4);
else if(c==='arrange') arrange();
else if(c==='focus') focusSel();
else if(c==='bar'||c==='pie'){ if(window.SB_CHART) window.SB_CHART.insert(c); else toast('الرسم البياني لسه بيتحمّل — جرّبي تاني'); }
else if(c==='lock') lockWrite();
else if(c==='dictate') dictate();
else if(c==='title') titleDate();
else if(c==='lesson') startLesson(Number(b.getAttribute('data-min'))||10);
});
return panel;
}
function close(){ if(panel) panel.classList.remove('open'); }
function open(){
const p=build();
if(p.classList.contains('open')){ close(); return; }
try{ p.classList.remove('cm-mini'); }catch(e){}
const b=document.getElementById('btnCmds'); const r=b?b.getBoundingClientRect():{left:60,top:120,right:200};
p.classList.add('open');
const pw=p.offsetWidth||310, ph=p.offsetHeight||420;
p.style.left=Math.round(Math.max(6,Math.min(r.right+10,window.innerWidth-pw-6)))+'px';
p.style.top=Math.round(Math.max(6,Math.min(r.top,window.innerHeight-ph-6)))+'px';
}
document.addEventListener('click',ev=>{ if(!ev.target.closest('#cmdPanel')&&!ev.target.closest('#btnCmds')) close(); });
document.addEventListener('keydown',ev=>{ if(ev.key==='Escape') close(); });
const btn=document.getElementById('btnCmds');
if(btn) btn.addEventListener('click',ev=>{ ev.stopPropagation(); open(); });
window.SB_CMDS={open:open,divide:divide,arrange:arrange,focus:focusSel,startLesson:startLesson,lock:lockWrite};
})();
(function(){
const $=s=>document.querySelector(s);
const AR=/[\u0600-\u06FF]/;
function nrm(s){
return String(s==null?'':s).toLowerCase()
.replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g,'')
.replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
.replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/گ/g,'ك').replace(/پ/g,'ب')
.replace(/[^\w\u0600-\u06FF]+/g,' ').replace(/\s+/g,' ').trim();
}
const SYN={
'خليه':'خلايا cell cells نواه','خلية':'خلايا cell cells نواه',
'قلب':'قلوب heart','نبات':'نباتات زرع plant leaf ورقه','ماء':'مياه مويه water h2o',
'حيوان':'حيوانات animal','دم':'blood','ورقه':'leaf نبات','بكتيريا':'جراثيم bacteria',
'فيروس':'فيروسات virus','dna':'حمض نووي وراثه جينات','جزئ':'جزيء molecule ذره',
'ضوء':'photosynthesis ضوئي','تنفس':'respiration','انقسام':'mitosis meiosis'
};
function expand(q){
const n=nrm(q); const out=[n];
Object.keys(SYN).forEach(k=>{ const kn=nrm(k); if(n.indexOf(kn)>=0||kn.indexOf(n)===0) SYN[k].split(/\s+/).forEach(w=>out.push(nrm(w))); });
if(SYN[n]) SYN[n].split(/\s+/).forEach(w=>out.push(nrm(w)));
return out.filter(Boolean);
}
const CATS={
paneStickers:'أشكال علمية', paneSymbols:'رموز كيميائية', paneNotes:'استيكي وخلفية',
paneAnim:'رسومات متحركة', pane3d:'مجسمات 3D', panePhet:'تجارب معملية', paneReact:'ردود سريعة'
};
let IDX=null, IMGS=null;
function buildIndex(){
if(IDX) return IDX;
IDX=[];
const drawer=document.getElementById('drawer')||document.body;
const panes=[...drawer.querySelectorAll('.pane')];
panes.forEach(p=>{
let cat=CATS[p.id];
if(!cat&&p.id){ const tb=document.querySelector('[data-pane="'+p.id+'"]'); if(tb) cat=tb.textContent.trim(); }
cat=cat||'رسومات';
[...p.querySelectorAll('button')].forEach(b=>{
if(b.closest('.ttabs')) return;
const label=(b.textContent||'').replace(/\s+/g,' ').trim() || b.getAttribute('title') || '';
if(!label||label.length>40) return;
IDX.push({cat:cat, label:label, kw:nrm(label+' '+(b.getAttribute('title')||'')), el:b, kind:'btn'});
});
});
const d3=document.getElementById('d3pick');
if(d3) [...d3.children].forEach(b=>{
IDX.push({cat:'مجسمات 3D', label:(b.textContent||'').trim(), kw:nrm((b.textContent||'')+' '+(b.title||'')), el:b, kind:'btn'});
});
return IDX;
}
function loadImages(){
if(IMGS) return Promise.resolve(IMGS);
return fetch('science-images.json',{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject())
.then(j=>{ IMGS=(j.images||j.items||[]).map(it=>({
cat:'صور علمية', label:it.title||it.name||'', kind:'img', it:it,
kw:nrm([it.title,it.name,(it.alt||[]).join(' '),(it.kw||[]).join(' '),it.desc,it.subj,it.stage].join(' '))
})); return IMGS; })
.catch(()=>{ IMGS=[]; return IMGS; });
}
function score(item, terms){
let s=0; const lab=nrm(item.label);
terms.forEach(t=>{
if(!t) return;
if(lab===t) s+=100;
else if(lab.indexOf(t)===0) s+=60;
else if(lab.indexOf(t)>=0) s+=40;
else if(item.kw.indexOf(t)>=0) s+=18;
});
return s;
}
function run(q){
const box=document.getElementById('findRes'); if(!box) return;
const n=nrm(q);
if(n.length<2){ box.innerHTML=''; box.classList.remove('open'); return; }
const terms=expand(q);
const base=buildIndex();
const all=base.concat(IMGS||[]);
let hits=all.map(it=>({it:it, s:score(it,terms)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,40);
if(!hits.length){
const near=all.filter(it=>it.label&&nrm(it.label).slice(0,2)===n.slice(0,2)).slice(0,3);
const sug=near.length?near:all.slice(0,3);
box.innerHTML='<div class="fd-none">مفيش نتيجة لـ«'+esc(q)+'»</div>'+
(sug.length?'<div class="fd-sub">قريب من ده:</div>'+sug.map((s,i)=>'<button class="fd-row" data-sug="'+i+'"><span class="fd-t">'+esc(s.label)+'</span><span class="fd-c">'+esc(s.cat)+'</span></button>').join(''):'');
box.classList.add('open');
[...box.querySelectorAll('[data-sug]')].forEach(b=>{
b.onclick=()=>{ const s=sug[+b.dataset.sug]; pick(s); };
});
return;
}
const groups={}; hits.forEach(h=>{ (groups[h.it.cat]=groups[h.it.cat]||[]).push(h.it); });
let h='';
Object.keys(groups).forEach(cat=>{
h+='<div class="fd-sub">'+esc(cat)+' <i>'+groups[cat].length+'</i></div>';
groups[cat].slice(0,6).forEach(it=>{
h+='<button class="fd-row" data-lab="'+esc(it.label)+'" data-cat="'+esc(cat)+'"><span class="fd-t">'+esc(it.label)+'</span>'+(it.kind==='img'?'<span class="fd-c">صورة</span>':'')+'</button>';
});
});
box.innerHTML=h; box.classList.add('open');
[...box.querySelectorAll('.fd-row')].forEach(b=>{
b.onclick=()=>{ const it=all.find(x=>x.label===b.dataset.lab&&x.cat===b.dataset.cat); if(it) pick(it); };
});
}
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function pick(item){
if(!item) return;
if(item.kind==='btn'&&item.el){ try{ item.el.click(); toast('اتحط: '+item.label); }catch(e){} return; }
if(item.kind==='img'){
const it=item.it;
const src=(it.file?new URL(it.file,location.href).href:(it.url||''));
const im=new Image(); im.crossOrigin='anonymous'; im.referrerPolicy='no-referrer';
im.onload=()=>{ try{ addImage(src,im.naturalWidth,im.naturalHeight); render(); pushHistory(); toast('الصورة اتحطت على السبورة'); }catch(e){ toast('مش قادر أحطها'); } };
im.onerror=()=>{ toast('الصورة مش متحمّلة — اتأكدي إن مجلد images موجود'); };
im.src=src;
}
}
function mount(){
const drawer=document.getElementById('drawer'); if(!drawer) return;
if(document.getElementById('findBox')) return;
const box=document.createElement('div'); box.id='findBox';
box.innerHTML='<div class="fb-in"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4.3-4.3"/></svg>'+
'<input id="findQ" dir="auto" placeholder="دوّري في كل الرسومات" aria-label="بحث شامل"><button id="findClr" title="مسح">×</button></div>'+
'<div id="findRes"></div>';
const head=drawer.querySelector('.dhead');
if(head&&head.nextSibling) drawer.insertBefore(box, head.nextSibling); else drawer.insertBefore(box, drawer.firstChild);
const inp=box.querySelector('#findQ');
let tm=null;
inp.addEventListener('input',()=>{ clearTimeout(tm); tm=setTimeout(()=>{ loadImages().then(()=>run(inp.value)); },140); });
inp.addEventListener('focus',()=>{ loadImages(); });
box.querySelector('#findClr').onclick=()=>{ inp.value=''; run(''); inp.focus(); };
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount); else mount();
setTimeout(mount,500);
window.SB_FIND={run:run,index:buildIndex};
})();
(function(){
let cv=null, ctx2=null, raf=null, t0=0, kind=null, parts=[];
let AC=null;
function ac(){ if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){ AC=null; } } if(AC&&AC.state==='suspended'){ try{ AC.resume(); }catch(e){} } return AC; }
function tone(f,dur,type,vol,slide){
const a=ac(); if(!a) return;
const o=a.createOscillator(), g=a.createGain();
o.type=type||'sine'; o.frequency.setValueAtTime(f,a.currentTime);
if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(60,slide),a.currentTime+dur);
g.gain.setValueAtTime(0.0001,a.currentTime);
g.gain.exponentialRampToValueAtTime(vol||0.12,a.currentTime+0.012);
g.gain.exponentialRampToValueAtTime(0.0001,a.currentTime+dur);
o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime+dur+0.02);
}
function noise(dur,vol,hp){
const a=ac(); if(!a) return;
const n=Math.floor(a.sampleRate*dur), buf=a.createBuffer(1,n,a.sampleRate), d=buf.getChannelData(0);
for(let i=0;i<n;i++){ d[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.2); }
const s=a.createBufferSource(); s.buffer=buf;
const f=a.createBiquadFilter(); f.type='highpass'; f.frequency.value=hp||900;
const g=a.createGain(); g.gain.value=vol||0.18;
s.connect(f); f.connect(g); g.connect(a.destination); s.start();
}
function sound(k){
if(!ac()) return;
if(k==='clap'){ for(let i=0;i<6;i++) setTimeout(()=>noise(0.12,0.16,1200),i*95); }
else if(k==='fire'){ for(let i=0;i<3;i++) setTimeout(()=>{ noise(0.18,0.14,700); tone(900,0.35,'triangle',0.05,220); },i*260); }
else if(k==='hearts'){ [660,880,1046].forEach((f,i)=>setTimeout(()=>tone(f,0.18,'sine',0.07),i*110)); }
else if(k==='angry'){ tone(150,0.28,'sawtooth',0.07,90); setTimeout(()=>tone(120,0.22,'sawtooth',0.06,80),160); }
else if(k==='stars'){ [1046,1318,1568,2093].forEach((f,i)=>setTimeout(()=>tone(f,0.14,'sine',0.05),i*80)); }
else if(k==='alert'){ tone(880,0.12,'square',0.06); setTimeout(()=>tone(1180,0.14,'square',0.06),170); }
}
function ensure(){
if(cv) return;
cv=document.createElement('canvas'); cv.id='fxCanvas';
cv.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:125;display:none';
document.body.appendChild(cv);
}
function size(){ const dpr=Math.min(2,window.devicePixelRatio||1); cv.width=Math.floor(innerWidth*dpr); cv.height=Math.floor(innerHeight*dpr); ctx2=cv.getContext('2d'); ctx2.setTransform(dpr,0,0,dpr,0,0); }
function heart(g,x,y,s){ g.beginPath(); g.moveTo(x,y+s*0.35); g.bezierCurveTo(x,y-s*0.1,x-s,y-s*0.1,x-s,y-s*0.5); g.bezierCurveTo(x-s,y-s*1.05,x-s*0.1,y-s*1.05,x,y-s*0.55); g.bezierCurveTo(x+s*0.1,y-s*1.05,x+s,y-s*1.05,x+s,y-s*0.5); g.bezierCurveTo(x+s,y-s*0.1,x,y-s*0.1,x,y+s*0.35); g.closePath(); g.fill(); }
function star(g,x,y,s,n){ n=n||5; g.beginPath(); for(let i=0;i<n*2;i++){ const r=i%2?s*0.45:s; const a=-Math.PI/2+i*Math.PI/n; g[i?'lineTo':'moveTo'](x+Math.cos(a)*r,y+Math.sin(a)*r); } g.closePath(); g.fill(); }
function face(g,x,y,s,t){
g.beginPath(); g.arc(x,y,s,0,Math.PI*2); g.fillStyle='#ff6b35'; g.fill();
g.strokeStyle='#08222a'; g.lineWidth=s*0.09; g.lineCap='round';
g.beginPath(); g.moveTo(x-s*0.45,y-s*0.35); g.lineTo(x-s*0.12,y-s*0.12); g.stroke();
g.beginPath(); g.moveTo(x+s*0.45,y-s*0.35); g.lineTo(x+s*0.12,y-s*0.12); g.stroke();
g.beginPath(); g.arc(x,y+s*0.55,s*0.42,Math.PI*1.15,Math.PI*1.85); g.stroke();
}
function rr(g,x,y,w,h,r){ g.beginPath(); if(g.roundRect){ g.roundRect(x,y,w,h,r); } else { g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); } }
function drawHand(g,x,y,s,flip){
g.save(); g.translate(x,y); g.scale(flip,1);
g.fillStyle='#f4fbf8'; g.strokeStyle='#0d3540'; g.lineWidth=Math.max(2,s*0.045); g.lineJoin='round';
const pw=s*0.80, ph=s*0.92, r=s*0.24;
rr(g,-pw/2,-s*0.04,pw,ph,r); g.fill(); g.stroke();
const fw=s*0.17, gapf=s*0.035;
for(let i=0;i<4;i++){
const fh=s*(0.62-i*0.07);
const fx=-pw/2+s*0.055+i*(fw+gapf);
rr(g,fx,-s*0.04-fh,fw,fh+s*0.12,fw*0.5); g.fill(); g.stroke();
}
rr(g,-pw/2-s*0.19,s*0.14,s*0.24,s*0.44,s*0.11); g.fill(); g.stroke();
g.restore();
}
function start(k){
try{ if(window.SB_SND) SB_SND.play(k); }catch(e){}
ensure(); size(); cv.style.display='block';
kind=k; t0=performance.now(); parts=[];
const W=innerWidth,H=innerHeight;
if(k==='hearts'){ for(let i=0;i<22;i++) parts.push({x:W*0.15+Math.random()*W*0.7,y:H*0.85+Math.random()*60,vx:(Math.random()-.5)*40,vy:-90-Math.random()*110,s:14+Math.random()*16,c:['#ff6b35','#ff9fb2','#ffd23f'][i%3]}); }
if(k==='fire'){
const W2=W,H2=H;
[{t:0.00,x:W2*0.30,y:H2*0.30},{t:0.42,x:W2*0.66,y:H2*0.22},{t:0.84,x:W2*0.46,y:H2*0.40},{t:1.26,x:W2*0.78,y:H2*0.34}]
.forEach(b=>{ parts.push({kind:'rocket',t0:b.t,dur:0.52,tx:b.x,ty:b.y,x0:W2*0.5+(b.x-W2*0.5)*0.35,y0:H2+24}); });
}
if(k==='stars'){ for(let i=0;i<26;i++) parts.push({x:Math.random()*W,y:Math.random()*H,s:8+Math.random()*16,c:i%2?'#ffd23f':'#51cd94',tw:Math.random()*6.28}); }
if(k==='clap'){ window.__clapBeat=-1; }
sound(k);
if(!raf) loop();
}
function loop(){
raf=requestAnimationFrame(loop);
const t=(performance.now()-t0)/1000, W=innerWidth, H=innerHeight;
ctx2.clearRect(0,0,W,H);
const life=2.6, k=kind;
if(t>life){ cv.style.display='none'; cancelAnimationFrame(raf); raf=null; return; }
const fade=Math.max(0,Math.min(1,(life-t)/0.5));
ctx2.save(); ctx2.globalAlpha=fade;
if(k==='hearts'){ parts.forEach(p=>{ p.x+=p.vx*0.016; p.y+=p.vy*0.016; p.vy+=8*0.016; ctx2.fillStyle=p.c; heart(ctx2,p.x,p.y,p.s); }); }
else if(k==='fire'||k==='clap'){
const warm=['#cdba51','#ffd23f','#ffb347','#ff8c42','#ff6b35','#ffe066'];
function burst(bx,by,n,sp0){
for(let i=0;i<n;i++){
const a=Math.random()*Math.PI*2, sp=sp0*(0.35+Math.random()*0.65);
parts.push({kind:'spark',x:bx,y:by,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,s:1.6+Math.random()*2.6,
c:warm[i%warm.length],trail:[],ttl:0.85+Math.random()*0.5});
}
}
parts.forEach(p=>{
if(p.kind==='rocket'){
const e=(t-p.t0)/p.dur;
if(e<0) return;
if(e>=1){ if(!p.done){ p.done=true; burst(p.tx,p.ty,64,300); } return; }
const x=p.x0+(p.tx-p.x0)*e, y=p.y0+(p.ty-p.y0)*e;
ctx2.strokeStyle='rgba(255,210,63,.75)'; ctx2.lineWidth=2.6; ctx2.lineCap='round';
ctx2.beginPath(); ctx2.moveTo(x,y); ctx2.lineTo(x+(p.tx-p.x0)*0.02,y+22); ctx2.stroke();
ctx2.fillStyle='#cdba51'; ctx2.beginPath(); ctx2.arc(x,y,3.4,0,6.283); ctx2.fill();
return;
}
if(p.kind==='ring') return;
p.ttl-=0.016; if(p.ttl<=0) return;
p.vy+=300*0.016; p.vx*=0.992; p.vy*=0.995;
p.x+=p.vx*0.016; p.y+=p.vy*0.016;
p.trail.push({x:p.x,y:p.y}); if(p.trail.length>5) p.trail.shift();
const a=Math.max(0,Math.min(1,p.ttl/0.9));
ctx2.strokeStyle=p.c; ctx2.globalAlpha=a*0.55; ctx2.lineWidth=Math.max(1,p.s*0.7);
ctx2.beginPath(); p.trail.forEach((q,i)=>{ i?ctx2.lineTo(q.x,q.y):ctx2.moveTo(q.x,q.y); }); ctx2.stroke();
ctx2.globalAlpha=a; ctx2.fillStyle=p.c;
ctx2.beginPath(); ctx2.arc(p.x,p.y,Math.max(0.8,p.s*a),0,6.283); ctx2.fill();
});
if(k==='clap'){
const period=0.72, bi=Math.floor(t/period), ph=(t%period)/period;
if(bi!==window.__clapBeat){ window.__clapBeat=bi;
for(let i=0;i<26;i++){ const a=Math.random()*Math.PI*2, sp=120+Math.random()*220;
parts.push({kind:'spark',x:W/2,y:H/2,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,s:2.2+Math.random()*2.4,
c:['#ffffff','#51cd94','#ffd23f'][i%3],trail:[],ttl:0.75}); }
}
ctx2.globalAlpha=fade;
const gap=90+ (1-Math.min(1,ph*1.6))*120;
const sz=Math.min(W,H)*0.16;
drawHand(ctx2, W/2-gap, H/2, sz, 1);
drawHand(ctx2, W/2+gap, H/2, sz, -1);
}
ctx2.globalAlpha=fade;
}
else if(k==='stars'){ parts.forEach(p=>{ ctx2.fillStyle=p.c; ctx2.globalAlpha=fade*(0.55+0.45*Math.sin(t*9+p.tw)); star(ctx2,p.x,p.y,p.s,5); }); ctx2.globalAlpha=fade; }
else if(k==='angry'){ const sh=Math.sin(t*26)*7; const R=Math.min(W,H)*0.20;
const g=ctx2.createRadialGradient(W/2,H/2,R*1.2,W/2,H/2,Math.max(W,H)*0.75);
g.addColorStop(0,'rgba(255,107,53,0)'); g.addColorStop(1,'rgba(255,107,53,'+(0.18+0.10*Math.sin(t*8)).toFixed(2)+')');
ctx2.fillStyle=g; ctx2.fillRect(0,0,W,H);
face(ctx2,W/2+sh,H/2,R,t); }
else if(k==='alert'){ const pulse=1+0.12*Math.sin(t*10); ctx2.strokeStyle='#ffd23f'; ctx2.lineWidth=6;
ctx2.beginPath(); ctx2.arc(W/2,H/2,90*pulse,0,6.283); ctx2.stroke();
ctx2.beginPath(); ctx2.arc(W/2,H/2,150*pulse,0,6.283); ctx2.globalAlpha=fade*0.4; ctx2.stroke(); ctx2.globalAlpha=fade;
ctx2.fillStyle='#ffd23f'; ctx2.beginPath(); ctx2.arc(W/2,H/2,34,0,6.283); ctx2.fill(); }
ctx2.restore();
}
window.SB_FX={play:start};
})();
(function(){
const F=(typeof FONT!=='undefined')?FONT:'Tahoma, Arial, sans-serif';
function isEq(o){ return !!o&&o.type==='eq'; }
function formulaParts(f){
const s=String(f||''); const out=[]; let i=0;
while(i<s.length){
const c=s[i];
if(c==='^'){ let j=i+1; let t='';
if(s[j]==='('){ const k=s.indexOf(')',j); t=s.slice(j+1,k<0?s.length:k); j=(k<0?s.length:k+1); }
else { let k=j; while(k<s.length&&/[0-9+\-]/.test(s[k])) k++; t=s.slice(j,k); j=k; }
if(t) out.push({s:t,m:'sup'}); i=j; continue; }
if(/[0-9]/.test(c)){ let j=i; while(j<s.length&&/[0-9]/.test(s[j])) j++; out.push({s:s.slice(i,j),m:'sub'}); i=j; continue; }
if(/[A-Z]/.test(c)){ let j=i+1; if(j<s.length&&/[a-z]/.test(s[j])) j++; out.push({s:s.slice(i,j),m:'n'}); i=j; continue; }
if(/[a-z]/.test(c)){ let j=i; while(j<s.length&&/[a-z]/.test(s[j])) j++; out.push({s:s.slice(i,j),m:'n'}); i=j; continue; }
out.push({s:c,m:'n'}); i++;
}
return out;
}
function sideParts(arr,showStates){
const out=[];
(arr||[]).forEach((sp,k)=>{
if(k) out.push({s:' + ',m:'n'});
const co=Number(sp.coefficient);
if(co&&co!==1) out.push({s:String(co),m:'n'});
formulaParts(sp.formula).forEach(p=>out.push(p));
if(showStates&&sp.state) out.push({s:'('+sp.state+')',m:'st'});
});
return out;
}
function eqTokens(eq){
const showStates=eq.states_included!==false;
const tk=[];
sideParts(eq.reactants,showStates).forEach(t=>tk.push(t));
tk.push({s:' ',m:'n'});
tk.push({s:'arrow',m:'arrow',cond:(eq.conditions||[]).join(' ')||''});
tk.push({s:' ',m:'n'});
sideParts(eq.products,showStates).forEach(t=>tk.push(t));
return tk;
}
function textTokens(text){
const out=[]; const s=String(text||'').replace(/\s+/g,' ').trim();
let i=0, prevEl=false;
while(i<s.length){
const c=s[i];
if(c===' '){ out.push({s:' ',m:'n'}); i++; continue; }
if(c==='+'){ out.push({s:' + ',m:'n'}); i++; prevEl=false; continue; }
if(s.substr(i,2)==='->'){ out.push({s:'arrow',m:'arrow',cond:''}); i+=2; prevEl=false; continue; }
if(c==='→'||c==='⟶'||c==='⇌'){ out.push({s:'arrow',m:'arrow',cond:c==='⇌'?'⇌':''}); i++; prevEl=false; continue; }
if(c==='('){ const j=s.indexOf(')',i); if(j>i){ out.push({s:s.slice(i,j+1),m:'st'}); i=j+1; prevEl=false; continue; } }
if(/[0-9]/.test(c)){ let j=i; while(j<s.length&&/[0-9]/.test(s[j])) j++; out.push({s:s.slice(i,j), m: prevEl?'sub':'n'}); i=j; continue; }
if(/[A-Z]/.test(c)){ let j=i+1; if(j<s.length&&/[a-z]/.test(s[j])) j++; out.push({s:s.slice(i,j),m:'n'}); i=j; prevEl=true; continue; }
out.push({s:c,m:'n'}); i++; prevEl=false;
}
return out;
}
function tokensOf(o){ return (o&&o.parts)?o.parts:(o&&o.text?textTokens(o.text):[]); }
function drawEq(ctx,o){
const tk=tokensOf(o);
const fs=Math.max(12,Math.min(o.h*0.58,72));
const arrowW=fs*1.75;
ctx.save();
ctx.direction='ltr'; ctx.textAlign='left'; ctx.textBaseline='middle';
const font=px=>'800 '+px+'px '+F;
const pxOf=t=>t.m==='sub'||t.m==='sup'||t.m==='st'?fs*0.6:fs;
let total=0;
tk.forEach(t=>{ const px=pxOf(t); ctx.font=font(px); t._w=(t.m==='arrow')?arrowW:ctx.measureText(t.s).width; total+=t._w; });
const cy=o.y+o.h/2;
if(o.name){
ctx.font='700 '+Math.max(10,Math.round(fs*0.3))+'px '+F; ctx.fillStyle='#51cd94';
ctx.direction='rtl'; ctx.textAlign='center';
ctx.fillText(o.name, o.x+total/2, o.y-Math.max(10,fs*0.24));
ctx.direction='ltr'; ctx.textAlign='left';
}
let x=o.x;
tk.forEach(t=>{
const px=pxOf(t); ctx.font=font(px);
if(t.m==='arrow'){
const midY=cy, x0=x+fs*0.12, x1=x+arrowW-fs*0.12;
ctx.strokeStyle='#ffd23f'; ctx.fillStyle='#ffd23f'; ctx.lineWidth=Math.max(2,fs*0.06);
ctx.beginPath(); ctx.moveTo(x0,midY); ctx.lineTo(x1,midY); ctx.stroke();
const ah=fs*0.16;
ctx.beginPath(); ctx.moveTo(x1,midY); ctx.lineTo(x1-ah*1.6,midY-ah); ctx.lineTo(x1-ah*1.6,midY+ah); ctx.closePath(); ctx.fill();
if(t.cond){
ctx.font='700 '+Math.round(fs*0.42)+'px '+F; ctx.fillStyle='#ff6b35'; ctx.textAlign='center';
ctx.fillText(t.cond, (x0+x1)/2, midY-fs*0.42); ctx.textAlign='left';
}
} else {
if(t.m==='st') ctx.fillStyle='#51cd94';
else if(t.m==='sub'||t.m==='sup') ctx.fillStyle=o.color||'#eaf7f4';
else ctx.fillStyle=o.color||'#eaf7f4';
const dy=t.m==='sub'?fs*0.26:(t.m==='sup'?-fs*0.28:0);
ctx.fillText(t.s, x, cy+dy);
}
x+=t._w;
});
ctx.restore();
o.w=Math.max(40,total); o._w=o.w;
}
const oDraw=window.drawObject;
window.drawObject=function(ctx,o){ if(isEq(o)){ drawEq(ctx,o); return; } return oDraw.apply(this,arguments); };
const oBox=window.bbox;
window.bbox=function(o){ if(isEq(o)){ const tk=tokensOf(o); let w=o.w||120;
if(!o.w&&tk.length){ try{ const c=document.createElement('canvas').getContext('2d'); const fs=Math.max(12,Math.min(o.h*0.58,72));
let t=0; tk.forEach(x=>{ c.font='800 '+(x.m==='sub'||x.m==='sup'||x.m==='st'?fs*0.6:fs)+'px '+F; t+=(x.m==='arrow')?fs*1.75:c.measureText(x.s).width; }); w=t; }catch(e){} }
return {x:o.x,y:o.y-(o.name?22:0),w:w||120,h:o.h+(o.name?22:0)}; }
return oBox.apply(this,arguments); };
const oMove=window.moveObj;
window.moveObj=function(o,dx,dy){ if(isEq(o)){ o.x+=dx; o.y+=dy; return; } return oMove.apply(this,arguments); };
function measure(o){
const c=document.createElement('canvas').getContext('2d');
const fs=Math.max(12,Math.min(o.h*0.58,72));
let total=0;
tokensOf(o).forEach(t=>{ const px=(t.m==='sub'||t.m==='sup'||t.m==='st')?fs*0.6:fs;
c.font='800 '+px+'px '+F; total+=(t.m==='arrow')?fs*1.75:c.measureText(t.s).width; });
o.w=Math.max(60,total);
return o.w;
}
function insert(eq){
if(!eq) return null;
const pr=pageRect();
const h=Math.min(74,Math.max(36,pr.h*0.072));
const o={type:'eq',parts:eqTokens(eq),name:eq.name_ar||'',x:0,y:0,w:300,h:h,color:(String(state.pageBg||'').indexOf('light')===0?'#1F3A5F':'#F2F6F5'),src:eq.id||''};
measure(o);
o.x=Math.round(Math.max(20,(pr.w-o.w)/2));
const existing=((typeof pg==='function'&&pg())?pg().objects:[]).filter(x=>x.type==='eq').length;
try{ pushFit(o); }catch(e){ pg().objects.push(o); }
o.y=Math.round(Math.min(pr.h-o.h-30, pr.h*0.18 + existing*(o.h+52)));
state.selected=o; state.tool='move'; render(); try{ pushHistory(); }catch(e){}
toast('المعادلة اتحطت على السبورة');
return o;
}
let DATA=null, loading=null, painted=false;
function load(){
if(DATA) return Promise.resolve(DATA);
if(loading) return loading;
loading=fetch('equations.json',{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject())
.then(j=>{ DATA=(j.equations||j.items||j||[]); loading=null; return DATA; })
.catch(()=>{ DATA=[]; loading=null; return DATA; });
return loading;
}
function nrm(s){ return String(s==null?'':s).toLowerCase().replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/\s+/g,' ').trim(); }
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function htmlParts(parts){
return parts.map(t=>{
const e=esc(t.s);
if(t.m==='sub') return '<sub>'+e+'</sub>';
if(t.m==='sup') return '<sup>'+e+'</sup>';
if(t.m==='st') return '<span class="stt">'+e+'</span>';
if(t.m==='arrow') return '<span class="eqar">⟶</span>'+(t.cond?'<sup class="eqcd">'+esc(t.cond)+'</sup>':'');
return e;
}).join('');
}
function htmlEq(eq){ return htmlParts(eqTokens(eq)); }
function gradeOf(eq){ const g=eq.grade||{}; return [g.grade||'',g.term||''].filter(Boolean).join(' · '); }
function paint(){
const p=document.getElementById('paneEq'); if(!p) return;
if(!p.querySelector('#eqBody')){
p.innerHTML='<h4>معادلات كيميائية جاهزة</h4>'+
'<div class="cursearch"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4.3-4.3"/></svg>'+
'<input id="eqQ" class="curq" dir="auto" placeholder="اسم التفاعل أو النوع أو الصف"></div>'+
'<div id="eqBody"><div class="curnone">بيحمّل المعادلات…</div></div>';
p.querySelector('#eqQ').addEventListener('input',()=>list());
}
list();
}
function list(){
const p=document.getElementById('paneEq'); if(!p) return;
const body=p.querySelector('#eqBody'); if(!body) return;
if(!DATA){ body.innerHTML='<div class="curnone">بيحمّل المعادلات…</div>'; return; }
const q=nrm((p.querySelector('#eqQ')||{}).value||'');
const arr=(DATA||[]).filter(eq=>{
if(!q) return true;
const hay=nrm([eq.name_ar,eq.type,eq.type_note,gradeOf(eq),(eq.reactants||[]).map(r=>r.formula).join(' '),(eq.products||[]).map(r=>r.formula).join(' '),eq.equation_text].join(' '));
return hay.indexOf(q)>=0;
});
if(!arr.length){ body.innerHTML='<div class="curnone">مفيش معادلة بالاسم ده</div>'; return; }
body.innerHTML=arr.map((eq,i)=>
'<div class="eqcard"><div class="eqt">'+esc(eq.name_ar||'')+'</div>'+
'<div class="eqs" dir="ltr">'+htmlEq(eq)+'</div>'+
'<div class="eqm">'+esc([eq.type,gradeOf(eq)].filter(Boolean).join(' · '))+'</div>'+
(eq.notes?'<div class="eqn">'+esc(eq.notes)+'</div>':'')+
'<button class="copen" data-eq="'+i+'">حطيها على السبورة</button></div>').join('');
body.querySelectorAll('[data-eq]').forEach(b=>{ b.onclick=()=>{ insert(arr[+b.dataset.eq]); }; });
}
function ensure(){
if(painted) return;
painted=true;
paint();
load().then(()=>list());
}
document.addEventListener('click',ev=>{
if(ev.target.closest&&ev.target.closest('[data-pane="paneEq"]')) setTimeout(ensure,20);
});
if(document.getElementById('paneEq')&&document.getElementById('paneEq').offsetParent) ensure();
window.SB_EQ={insert:insert,load:load,ensure:ensure};
})();
(function(){
const $=s=>document.querySelector(s);
const F=(typeof FONT!=='undefined')?FONT:'Tahoma, Arial, sans-serif';
let last={count:0,cap:200};
function ready(){ return !!(window.SB_GEN_READY&&SB_GEN_READY()); }
const MSG={
nosync:'الذكاء الاصطناعي مش متاح دلوقتي — جرّبي تاني.',
auth:'الذكاء الاصطناعي مش متاح دلوقتي — جرّبي تاني.',
http503:'جوجل مشغول دلوقتي — جرّبي تاني بعد لحظة.',
http429:'جوجل مشغول دلوقتي — جرّبي تاني بعد لحظة.',
busy:'جوجل مشغول دلوقتي — جرّبي تاني بعد لحظة.',
net:'مفيش اتصال بالنت — الأمر ده محتاج نت. السبورة شغالة عادي من غيره.',
badjson:'الرد رجع مش مفهوم — جرّبي تاني بعد شوية.',
limit:'وصلنا سقف طلبات اليوم (٢٠٠) — بيتصفّر ١٠ الصبح.',
empty:'مفيش محتوى كفاية على السبورة — اكتبي شوية الأول.',
def:'حصلت مشكلة في الطلب — جرّبي تاني.'
};
function msg(code){ return MSG[code]||MSG.def; }
async function ask(prompt,opt){
opt=opt||{};
const o=Object.assign({},opt.body||{},opt);
let j;
try{
j=await SB_GEN({prompt:prompt,json:o.json||false,system:o.system||'',temp:o.temp,max:o.max,image:o.image});
}catch(e){ throw {code:(e&&e.code)||'def'}; }
if(typeof j.count==='number'){ last.count=j.count; if(typeof j.cap==='number') last.cap=j.cap; warnCap(); }
return j;
}
function warnCap(){
if(!last.cap) return;
const left=last.cap-last.count;
if(left<=20&&left>0) toast('فاضل '+left+' طلب ذكاء اصطناعي النهاردة');
else if(left<=0) toast(MSG.limit);
}
function boardText(){
const p=(typeof pg==='function')?pg():null; if(!p) return '';
const out=[];
(p.objects||[]).forEach(o=>{
if(o.type==='text'&&o.text) out.push(String(o.text));
else if(o.type==='table'){ (o.cells||[]).forEach(r=>{ const line=r.filter(Boolean).join(' | '); if(line.trim()) out.push(line); }); }
else if(o.type==='eq') out.push((o.name?o.name+': ':'')+o.text);
else if(o.type==='chart'&&o.data) out.push(o.title?o.title:'' + o.data.map(d=>d.label+' '+d.value).join(' · '));
});
return out.join('\n').trim();
}
function stripFence(s){ return String(s||'').replace(/^```[a-z]*\s*/i,'').replace(/```\s*$/,'').trim(); }
function parseJSON(s){
const t=stripFence(s);
try{ return JSON.parse(t); }catch(e){}
const i=t.indexOf('{'), j=t.lastIndexOf('}');
if(i>=0&&j>i){ try{ return JSON.parse(t.slice(i,j+1)); }catch(e){} }
return null;
}
function placeText(txt,opts){
opts=opts||{};
const p=(typeof pg==='function')?pg():null; if(!p) return null;
const pr=pageRect();
const clean=String(txt||'').trim();
if(!clean) return null;
const chunks=[]; let rest=clean;
while(rest.length>900){ let cut=rest.lastIndexOf('\n',900); if(cut<300) cut=900; chunks.push(rest.slice(0,cut)); rest=rest.slice(cut).trim(); }
if(rest) chunks.push(rest);
let lastObj=null;
chunks.forEach((c,i)=>{
const lines=c.split('\n').length;
const size=Math.max(15,Math.min(26,Math.round(26-(lines>12?8:0))));
const o={type:'text',text:c,x:Math.round(pr.w*0.06),y:Math.round(pr.h*0.10+i*(pr.h*0.42)),size:size,color:opts.color||(String(state.pageBg||'').indexOf('light')===0?'#1F3A5F':'#F2F6F5')};
try{ pushFit(o); }catch(e){ p.objects.push(o); }
lastObj=o;
});
render(); try{ pushHistory(); }catch(e){}
return lastObj;
}
function makeTableFrom(headers,rows,title){
const p=(typeof pg==='function')?pg():null; if(!p) return null;
const pr=pageRect();
const cols=Math.max(2,Math.min(5,headers.length||2));
const all=[headers].concat(rows||[]).map(r=>Array.isArray(r)?r.slice().reverse():r);
const nrows=Math.max(2,Math.min(8,all.length));
const w=Math.max(180,Math.round(pr.w-44));
const cw=Math.round(w/cols);
const FS0=(cols>=5?11:(cols===4?12:13));
/* ارتفاع كل صف على قد كلامه، وبعدين صغّر الكل لو مش داخل الصفحة */
const rowsArr=[];
for(let i=0;i<nrows;i++){
let need=i===0?50:44;
for(let j=0;j<cols;j++){
const t=String((all[i]&&all[i][j])||'');
const perLine=Math.max(4,Math.floor((cw-16)/(FS0*0.52)));
const lines=Math.max(1,Math.ceil(t.length/perLine));
need=Math.max(need,Math.round(lines*FS0*1.35+12));
}
rowsArr.push(Math.min(i===0?110:190,need));
}
let tot=rowsArr.reduce((a,b)=>a+b,0);
let k=1;
if(tot>pr.h-56) k=(pr.h-56)/tot;
if(k<1){ for(let i=0;i<rowsArr.length;i++) rowsArr[i]=Math.max(28,Math.round(rowsArr[i]*k)); }
const fs=Math.max(11,Math.round(FS0*Math.min(1,k)));
const cells=[]; for(let i=0;i<nrows;i++){ const r=[]; for(let j=0;j<cols;j++){ r.push(String((all[i]&&all[i][j])||'')); } cells.push(r); }
const o={type:'table',cols:Array(cols).fill(cw),rows:rowsArr,cells:cells,fs:fs,header:true,title:title||'',gut:20};
o.w=cols*cw+o.gut; o.h=rowsArr.reduce((a,b)=>a+b,0);
const sp=freeSpot(o.w,o.h);
try{ pushFit(o); }catch(e){ p.objects.push(o); }
o.x=sp.x; o.y=sp.y;
if(o.y+o.h>pr.h-8) o.y=Math.max(8,pr.h-8-o.h);
if(o.title) o.y=Math.max(o.y, Math.round(o.fs*1.7)+12);
render(); try{ pushHistory(); }catch(e){}
return o;
}
function boxes(){ const p=(typeof pg==='function')?pg():null; if(!p) return [];
return (p.objects||[]).filter(o=>o.type!=='stroke').map(o=>{ try{ const b=bbox(o); return b; }catch(e){ return null; } }).filter(Boolean); }
function freeSpot(w,h){
const pr=pageRect(), M=16, GAP=14;
const bs=boxes();
let maxY=M;
bs.forEach(b=>{ maxY=Math.max(maxY,b.y+b.h+GAP); });
const fits=(x,y)=>!bs.some(b=>!(x+w+M<b.x||x>b.x+b.w+M||y+h+M<b.y||y>b.y+b.h+M));
const cx=Math.round((pr.w-w)/2);
if(maxY+h<=pr.h-8&&fits(cx,maxY)) return {x:cx,y:Math.round(maxY)};
for(let y=M;y+h<=pr.h-8;y+=34){ for(let x=pr.w-w-M;x>=M;x-=34){ if(fits(x,y)) return {x:Math.round(x),y:Math.round(y)}; } }
return {x:cx,y:Math.round(Math.max(M,Math.min(pr.h-h-8,maxY)))};
}
function makeChart(data,title,kind){
const p=(typeof pg==='function')?pg():null; if(!p||!data||!data.length) return null;
const pr=pageRect();
const w=Math.min(pr.w-70,560), h=Math.min(pr.h-70,340);
const o={type:'chart',kind:kind||'bar',x:0,y:0,w:w,h:h,data:data.slice(0,8),title:title||''};
const sp=freeSpot(w,h);
try{ pushFit(o); }catch(e){ p.objects.push(o); }
o.x=sp.x; o.y=sp.y;
if(o.y+o.h>pr.h-8) o.y=Math.max(8,pr.h-8-o.h);
render(); try{ pushHistory(); }catch(e){}
return o;
}
async function run(fn,btn){
if(!ready()){ toast(MSG.nosync); return; }
const t=toastBusy('بشتغل على ده…');
try{ const r=await fn(); if(t) t(); return r; }
catch(e){ if(t) t(); toast(msg(e&&e.code)); throw e; }
}
function toastBusy(txt){
try{
let box=document.getElementById('toastStack'); if(!box) return null;
const el=document.createElement('div'); el.className='tmsg busy'; el.textContent=txt; box.appendChild(el);
return ()=>{ if(el.parentNode) el.parentNode.removeChild(el); };
}catch(e){ return null; }
}
function topicFromSearch(){ const i=document.getElementById('toolSearch'); return i?String(i.value||'').trim():''; }
const CMDS={
async table(){
let topic=topicFromSearch()||boardText().slice(0,300);
if(!topic){
let ans='';
try{ ans=String(window.prompt('الجدول عن إيه؟ اكتبي الموضوع','')||'').trim(); }catch(e){ ans=''; }
if(!ans){ toast('اكتبي الموضوع الأول'); return; }
topic=ans;
}
const sys='انت مدرّسة علوم. رجّع JSON فقط بالشكل: {"headers":["المعيار","عنصر ١","عنصر ٢"],"rows":[["...","...","..."]]} بالعربي، ٤ إلى ٦ صفوف، مختصر ومناسب للعرض على سبورة.';
const j=await ask('اعملي جدول مقارنة عن: '+topic,{body:{json:true,system:sys,temp:0.4,max:700}});
const d=parseJSON(j.text);
if(!d||!d.headers){ placeText(j.text); toast('الذكاء رجّع رد مش جدول — حطيته على السبورة كنص، جرّبي تاني'); return; }
makeTableFrom(d.headers,d.rows||[],topic.slice(0,40));
toast('الجدول اتحط على السبورة');
},
async sections(){
const t=boardText();
if(!t){ toast(MSG.empty); return; }
const j=await ask('دي ملاحظات على السبورة:\n'+t.slice(0,2500)+'\nاقترحي ٢ إلى ٤ عناوين أقسام قصيرة بالعربي، سطر لكل عنوان، من غير ترقيم.',
{body:{temp:0.3,max:200}});
const titles=String(j.text||'').split('\n').map(s=>s.replace(/^[-•\d.\s]+/,'').trim()).filter(Boolean).slice(0,4);
if(!titles.length){ toast('الرد رجع فاضي — جرّبي تاني'); return; }
if(window.SB_CMDS&&titles.length>=4) window.SB_CMDS.divide(4); else if(window.SB_CMDS) window.SB_CMDS.divide(2);
const p=pg(); const pr=pageRect();
const spots = titles.length>=4
? [[0.75,0.06],[0.25,0.06],[0.75,0.54],[0.25,0.54]]
: [[0.75,0.06],[0.25,0.06]];
titles.slice(0,spots.length).forEach((ttl,i)=>{
p.objects.push({type:'text',text:ttl,x:Math.round(pr.w*spots[i][0]-60),y:Math.round(pr.h*spots[i][1]),size:26,color:'#E8D9A0'});
});
render(); try{ pushHistory(); }catch(e){}
toast('العناوين اتحطت على الأقسام');
},
async summary(){
const t=boardText();
if(!t){ toast(MSG.empty); return; }
const j=await ask('لخّصي محتوى السبورة ده في ٣ نقط بالعربي، كل نقطة في سطر لوحدها، من غير مقدمة ولا كلام زيادة:\n'+t.slice(0,2500),
{body:{temp:0.3,max:400}});
const txt=String(j.text||'').trim();
if(!txt){ toast('الرد رجع فاضي — جرّبي تاني'); return; }
placeText(txt,{color:'#9CC5A8'});
toast('الملخص اتحط على السبورة');
},
async goal(){
const t=boardText();
if(!t){ toast(MSG.empty); return; }
const j=await ask('من محتوى السبورة ده اكتبي هدف الحصة في سطر واحد بالعربي، يبدأ بـ«بنهاية الحصة يكون الطالب قادر على»:\n'+t.slice(0,2000),
{body:{temp:0.3,max:200}});
const txt=String(j.text||'').trim();
if(!txt){ toast('الرد رجع فاضي — جرّبي تاني'); return; }
placeText(txt,{color:'#E8D9A0'});
toast('هدف الحصة اتحط على السبورة');
},
async questions(){
const t=boardText();
if(!t){ toast(MSG.empty); return; }
const j=await ask('من محتوى الدرس ده اكتبي ٥ أسئلة قصيرة بالعربي (سؤال في كل سطر) تناسب مراجعة سريعة:\n'+t.slice(0,2500),
{body:{temp:0.6,max:600}});
placeText(String(j.text||'').trim(),{color:'#9CC5A8'});
toast('الأسئلة اتحطت على السبورة');
},
async term(){
const sel=(typeof state!=='undefined'&&state.selected&&state.selected.type==='text')?state.selected.text:'';
const word=(sel||topicFromSearch()||'').trim();
if(!word){ toast('اختاري نص على السبورة أو اكتبي المصطلح في خانة البحث'); return; }
const j=await ask('المصطلح: '+word+'\nاكتبي: المصطلح بالإنجليزي، ثم تعريفه في سطر واحد بالعربي، ثم مثال في سطر.',
{body:{temp:0.4,max:300}});
placeText(String(j.text||'').trim());
toast('المصطلح اتحط على السبورة');
},
async chart(){
const t=boardText();
if(!t){ toast(MSG.empty); return; }
const j=await ask('من الأرقام اللي في النص ده رجّعي JSON فقط بالشكل {"title":"...","kind":"bar","items":[{"label":"...","value":12}]} بالعربي.\n'+t.slice(0,2000),
{body:{json:true,temp:0.2,max:400}});
const d=parseJSON(j.text);
if(!d||!d.items||!d.items.length){ toast('مفيش أرقام واضحة في السبورة'); return; }
makeChart(d.items.map(x=>({label:String(x.label||''),value:Number(x.value)||0})),d.title||'',d.kind==='pie'?'pie':'bar');
toast('الرسم البياني اتحط على السبورة');
},
async hand(){
const cv=document.getElementById('drawCanvas')||document.getElementById('cv');
if(!cv){ toast('مش لاقي السبورة'); return; }
const img=downscale(cv,1000);
if(!img){ toast('مش قادر أجهز صورة السبورة'); return; }
const j=await ask('دي صورة سبورة مكتوبة بخط اليد. اكتبي اللي فيها كنص عربي مطبوع، سطر لكل سطر، من غير أي كلام زيادة. لو مفيش كتابة واضحة اكتبي: لا يوجد.',
{body:{image:{mime:'image/jpeg',data:img},temp:0.1,max:700}});
const txt=String(j.text||'').trim();
if(!txt||/لا يوجد/.test(txt)){ toast('مفيش كتابة واضحة في الصورة'); return; }
placeText(txt);
toast('الخط اليدوي اتحول لنص');
},
async lesson(){
const t=boardText();
const j=await ask('جهزي بداية حصة عن: '+(t?t.slice(0,800):'موضوع علوم')+'\nاكتبي بالعربي: عنوان الحصة، ثم هدف الحصة في سطر، ثم ٣ أسئلة بداية.',
{body:{temp:0.5,max:500}});
if(window.SB_CMDS) window.SB_CMDS.startLesson(10);
setTimeout(()=>placeText(String(j.text||'').trim()),400);
toast('بداية الحصة اتجهزت');
}
};
const FREE_SYS='انت مساعدة سبورة علوم لمدرّسة مصرية. حوّلي أمر المدرّسة لـJSON فقط، من غير أي كلام حواليه. الأشكال المسموحة:\n'+
'{"act":"text","text":"النص","color":"#51cd94"} لكتابة نص على السبورة\n'+
'{"act":"table","title":"...","headers":["..",".."],"rows":[["..",".."]]} لجدول\n'+
'{"act":"chart","title":"...","kind":"bar","items":[{"label":"..","value":12}]} لرسم بياني\n'+
'{"act":"divide","parts":2} لتقسيم السبورة (٢ أو ٤)\n'+
'{"act":"arrange"} لترتيب العناصر\n'+
'{"act":"lock"} لقفل أو فتح الكتابة\n'+
'{"act":"lesson","minutes":10} لبدء حصة\n'+
'{"act":"fx","name":"clap|fire|hearts|angry|stars|alert"} لمؤثر\n'+
'{"act":"ask","q":"سؤال قصير"} لو الأمر مش واضح\n'+
'لو الأمر مش واضح أو ناقص معلومة مهمة، ارجّعي {"act":"ask","q":"..."} بسؤال واحد قصير بالعربي. متخمنيش أبدًا.\n'+
'ممنوع أي كلام بره الـJSON.';
function freeAct(d){
const act=String((d&&d.act)||'');
if(act==='ask') throw {code:'ask', q:String(d.q||'تقصدي إيه بالظبط؟')};
if(act==='text'){
const t=String(d.text||'').trim();
if(!t) throw {code:'ask', q:'اكتبيلي النص اللي عايزاه على السبورة.'};
let col='#eaf7f4'; if(/^#[0-9a-f]{6}$/i.test(String(d.color||''))) col=String(d.color);
placeText(t,{color:col}); return 'اتكتب على السبورة';
}
if(act==='table'){
const hd=(d.headers||[]).map(x=>String(x==null?'':x)).filter(x=>x.trim());
if(hd.length<2) throw {code:'ask', q:'الجدول عن إيه بالظبط؟ اكتبيلي الموضوع أو الأعمدة.'};
const rows=(d.rows||[]).map(r=>(Array.isArray(r)?r:[]).map(x=>String(x==null?'':x)));
makeTableFrom(hd.slice(0,5),rows.slice(0,7),String(d.title||'').slice(0,40)); return 'الجدول اتحط على السبورة';
}
if(act==='chart'){
const items=(d.items||[]).filter(x=>x&&typeof x.value!=='undefined'&&String(x.label==null?'':x.label).trim())
.map(x=>({label:String(x.label).slice(0,24),value:Number(x.value)||0}));
if(!items.length) throw {code:'ask', q:'الرسم البياني من أنهي أرقام؟'};
makeChart(items.slice(0,8),String(d.title||'').slice(0,40),d.kind==='pie'?'pie':'bar'); return 'الرسم البياني اتحط على السبورة';
}
if(act==='divide'){ const n=Number(d.parts)===4?4:2; if(window.SB_CMDS) window.SB_CMDS.divide(n); return 'السبورة اتقسمت'; }
if(act==='arrange'){ if(window.SB_CMDS) window.SB_CMDS.arrange(); return 'المحتوى اترتب'; }
if(act==='lock'){ if(window.SB_CMDS) window.SB_CMDS.lock(); return 'الكتابة اتقفلت أو اتفتحت'; }
if(act==='lesson'){ const m=Number(d.minutes)||10; if(window.SB_CMDS) window.SB_CMDS.startLesson(m); return 'الحصة بدأت ('+m+' د)'; }
if(act==='fx'){
const nm=String(d.name||'').toLowerCase();
if(['clap','fire','hearts','angry','stars','alert'].indexOf(nm)>=0&&window.SB_FX){ window.SB_FX.play(nm); return 'المؤثر اشتغل'; }
throw {code:'ask', q:'أنهي مؤثر بالظبط؟'};
}
throw {code:'ask', q:'مش عارفة أنفّذ الأمر ده. اكتبيه بطريقة تانية.'};
}
async function freeCmd(cmd){
const q=String(cmd||'').trim();
if(!q) throw {code:'emptycmd'};
if(q.length<3) throw {code:'ask', q:'تقصدي إيه بالظبط؟'};
const bt=boardText();
const j=await ask('محتوى السبورة:\n'+(bt?bt.slice(0,1800):'(السبورة فاضية)')+'\n\nأمر المدرّسة: '+q,{body:{json:true,system:FREE_SYS,temp:0.2,max:600}});
const d=parseJSON(j.text);
if(!d) throw {code:'ask', q:'مش فهمت الأمر ده. اكتبيه بطريقة تانية.'};
return {note:freeAct(d)||'تم.'};
}
function downscale(cv,maxW){
try{
const k=Math.min(1,maxW/cv.width);
const c=document.createElement('canvas'); c.width=Math.round(cv.width*k); c.height=Math.round(cv.height*k);
const g=c.getContext('2d'); g.fillStyle='#08222a'; g.fillRect(0,0,c.width,c.height); g.drawImage(cv,0,0,c.width,c.height);
return c.toDataURL('image/jpeg',0.72).split(',')[1];
}catch(e){ return null; }
}
window.SB_AI={ready:ready,ask:ask,run:run,cmds:CMDS,boardText:boardText,last:()=>last,placeText:placeText,free:freeCmd,msg:msg};
window.addEventListener('unhandledrejection',function(ev){
try{
const r=ev.reason||{};
const c=r.code||(r.status?('http'+r.status):'');
if(!c) return;
toast(msg(c));
}catch(e){}
});
})();
(function(){
const $=s=>document.querySelector(s);
let DATA=null, three=null, threeLoading=null;
let renderer=null, scene=null, camera=null, mesh=null, raf=null, container=null;
const CAMS={
'plant-cell':{el:0.45,az:0.75},
'animal-cell':{el:0.35,az:0.70},
'heart':{el:0.12,az:0.50},
'heart-cutaway':{el:0.12,az:0.50},
'eye':{el:0.12,az:0.55},
'lungs':{el:0.10,az:0.45},
'flower-orchid':{el:0.18,az:0.60},
'plant-sunflower':{el:0.18,az:0.60},
'water-molecule':{el:0.22,az:0.55},
'atom':{el:0.30,az:0.60},
'atom-bohr-sodium':{el:0.09,az:0.00},
'volcano':{el:0.28,az:0.60},
'volcano-simple':{el:0.25,az:0.60},
'earth-layers':{el:0.61,az:0.70},
'solar-system':{el:0.61,az:0.60}
};
let rot={x:0.3,y:0.6}, dist=3.2, dist0=3.2, rot0={x:-0.25,y:0.6}, spin=true, cur=null, yawLimit=null;
let resumeT=null; const SPIN_SPEED=0.009;
function loadScript(src){
return new Promise((res,rej)=>{
const s=document.createElement('script'); s.src=src;
s.onload=()=>res(); s.onerror=()=>rej(new Error('load '+src));
document.body.appendChild(s);
});
}
function loadThree(){
if(three) return Promise.resolve(three);
if(threeLoading) return threeLoading;
threeLoading=loadScript('vendor/three.min.js')
.then(()=>loadScript('vendor/GLTFLoader.js'))
.then(()=>{ three=window.THREE; if(!three) throw new Error('no THREE'); return three; })
.catch(e=>{ threeLoading=null; throw e; });
return threeLoading;
}
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function loadList(){
if(DATA) return Promise.resolve(DATA);
return fetch('models.json',{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject())
.then(j=>{ DATA=(j.models||j.items||j||[]); return DATA; })
.catch(()=>{ DATA=[]; return DATA; });
}
function pane(){ return document.getElementById('pane3d'); }
function shotSrc(m){
const raw=m&&(m.screenshot||m.shot||m.thumb||m.preview||m.cover);
if(!raw) return '';
let u=String(raw).trim();
if(!u) return '';
if(/^(https?:|data:|\/)/.test(u)) return u;
if(/^shots\//.test(u)) return u;
return 'shots/'+u;
}
function paint(){
const p=pane(); if(!p) return;
const list=(DATA||[]);
if(!list.length){
p.innerHTML='<h4>مجسمات 3D</h4><div class="curnone">ملف models.json مش موجود أو فاضي — حطيه جانب السبورة مع مجلد models.</div>';
return;
}
const bySubj={};
list.forEach(m=>{ (bySubj[m.subject||'مجسمات']=bySubj[m.subject||'مجسمات']||[]).push(m); });
let h='<h4>مجسمات 3D — اسحبي بإيدك تلفيه، وبإصبعين تقرّبي</h4>';
Object.keys(bySubj).forEach(sub=>{
const arr=bySubj[sub].slice().sort((a,b)=>(b.primary?1:0)-(a.primary?1:0));
h+='<div class="m3sub">'+esc(sub)+'</div><div class="m3list">';
arr.forEach(m=>{
const shot=shotSrc(m);
h+='<button class="m3card" data-id="'+esc(m.id)+'">'+
'<span class="m3shot">'+(shot?('<img loading="lazy" alt="'+esc(m.name||m.name_ar||m.id)+'" src="'+esc(shot)+'" onerror="this.style.display=\'none\';this.parentNode.classList.add(\'m3shotfail\')">'):'')+'</span>'+
'<b>'+esc(m.name||m.name_ar||m.id)+'</b>'+
(m.primary?'':'<i>بديل</i>')+
'<span>'+esc(m.stage||'')+'</span>'+
'<u class="m3put" data-put="'+esc(m.id)+'">حطيه حيّ على السبورة</u></button>';
});
h+='</div>';
});
h+='<div class="m3view" id="m3view"><button type="button" class="m3placef off" id="m3placef" disabled>حطيه على السبورة</button></div>'+
'<div class="m3meta" id="m3meta"></div>'+
'<div class="m3ctl"><button id="m3reset">رجّع الزاوية الأصلية</button><button id="m3full">ملء الشاشة</button><button id="m3close">\u2715 \u0625\u063a\u0644\u0627\u0642</button><button id="m3place" class="off" disabled>حطيها على السبورة</button></div>'+
'<div class="hint">المجسم بيتحمّل لما تدوسي عليه بس. الأسماء والوصف من models.json.</div>';
p.innerHTML=h;
p.querySelectorAll('[data-id]').forEach(b=>{ b.onclick=()=>{ open(b.getAttribute('data-id')); if(window.innerWidth<=760) big(true); }; });
p.querySelectorAll('.m3put').forEach(b=>{ b.onclick=(ev)=>{ ev.preventDefault(); ev.stopPropagation();
const mid=b.getAttribute('data-put'); const mm=(DATA||[]).find(x=>x.id===mid)||{};
if(window.SB_M3D_LIVE&&window.SB_M3D_LIVE.place){ try{ window.SB_M3D_LIVE.place(mid,(mm.name_ar||mm.name||mid)); if(window.innerWidth<=760) big(false); return; }catch(e){ console.warn('live3d',e&&e.message); } }
placeModelById(mid,b); }; });
const pf=document.getElementById('m3placef'); if(pf) pf.onclick=()=>placeOnBoard();
document.getElementById('m3reset').onclick=()=>{ rot=Object.assign({},rot0); userZoom=false; applyFit(false); spin=true; draw(); };
const pb=document.getElementById('m3place'); if(pb) pb.onclick=placeOnBoard;
const cl=document.getElementById('m3close');
if(cl) cl.onclick=()=>{ try{ big(false); }catch(e){} const v=document.getElementById('m3view'); if(v){ v.classList.remove('m3big'); } const meta=document.getElementById('m3meta'); if(meta) meta.innerHTML=''; setPlaceBtn(false); try{ cur=null; }catch(e){} };
document.getElementById('m3full').onclick=()=>{
const v=document.getElementById('m3view'); if(!v) return;
big(!v.classList.contains('m3big'));
};
container=document.getElementById('m3view');
}
function spinner(txt){
const v=container; if(!v) return;
let sp=v.querySelector('.m3spin');
if(!sp){ sp=document.createElement('div'); sp.className='m3spin'; v.appendChild(sp); }
sp.innerHTML='<i></i><span>'+esc(txt)+'</span>';
sp.style.display='flex';
}
function spinnerOff(){ const v=container; if(!v) return; const sp=v.querySelector('.m3spin'); if(sp) sp.style.display='none'; }
function fail(txt){
const v=container; if(!v) return;
let f=v.querySelector('.m3fail');
if(!f){ f=document.createElement('div'); f.className='m3fail'; v.appendChild(f); }
f.innerHTML='<b>'+esc(txt)+'</b><button id="m3retry">جرّبي تاني</button>';
f.style.display='flex';
const hh=document.getElementById('m3hint'); if(hh) hh.style.display='none';
const b=f.querySelector('#m3retry'); if(b) b.onclick=()=>{ f.style.display='none'; if(cur) open(cur.id); };
}
function open(id){
const m=(DATA||[]).find(x=>x.id===id); if(!m||!container) return;
cur=m;
const lim=(m.yaw_limit!=null?Number(m.yaw_limit):(/sodium|atom/i.test(String(m.id))?45:null));
yawLimit=(isFinite(lim)&&lim>0)?lim*Math.PI/180:null;
const cp=(m.camera&&typeof m.camera==='object')?m.camera:(CAMS[m.id]||{el:0.30,az:0.65});
const el=isFinite(cp.el!=null?cp.el:cp.elevation)?Number(cp.el!=null?cp.el:cp.elevation):0.30;
const az=isFinite(cp.az!=null?cp.az:cp.azimuth)?Number(cp.az!=null?cp.az:cp.azimuth):0.65;
let ry=az; if(yawLimit) ry=Math.max(-yawLimit,Math.min(yawLimit,ry));
rot0={x:el,y:ry}; rot={x:el,y:ry}; userZoom=false;
const meta=document.getElementById('m3meta');
if(meta) meta.innerHTML='<b>'+esc(m.name||m.name_ar||'')+'</b><span>'+esc(m.description||m.description_ar||'')+'</span>';
spinner('بيتحمّل '+ (m.name||m.name_ar||'') +'…'); setPlaceBtn(false);
try{ setTimeout(function(){ if(container&&container.scrollIntoView) container.scrollIntoView({block:'center',behavior:'smooth'}); },60); }catch(e){}
const v=container.querySelector('.m3fail'); if(v) v.style.display='none';
loadThree().then(()=>loadModel(m)).then(()=>{ spinnerOff(); setPlaceBtn(true); const h=document.getElementById('m3hint'); if(h) h.style.display='none'; }).catch(e=>{
spinnerOff(); setPlaceBtn(false);
const msg404=/three|GLTF/.test(String(e&&e.message))
? 'مش قادر أحمّل عارض المجسمات — اتأكدي إن مجلد vendor موجود'
: 'المجسم ده لسه مش مرفوع على السبورة'+(m.name_ar||m.name?' — '+(m.name_ar||m.name):'');
fail(msg404);
});
}
let half=null, userZoom=false, fitPts=null, fitDirty=true;
const SPIN_AMP=0.30; /* اللفة التلقائية ذهابًا وإيابًا حوالي ١٧ درجة */
function applyFit(force){
if(!half||!camera||!container) return;
const T=window.THREE; if(!T) return;
const W=container.clientWidth||300, H=container.clientHeight||280;
camera.aspect=W/H; camera.updateProjectionMatrix();
const lim=0.94; /* هامش ٦٪ من كل ناحية */
let corners=fitPts;
if(!corners||!corners.length){
corners=[];
for(let a=-1;a<=1;a+=2)for(let b=-1;b<=1;b+=2)for(let c=-1;c<=1;c+=2) corners.push(new T.Vector3(a*half.x,b*half.y,c*half.z));
}
function needDist(rx,ry){
const cy=Math.cos(ry), sy=Math.sin(ry), cx=Math.cos(rx), sx=Math.sin(rx);
let d=Math.max(half.x,half.y,half.z)*3+2;
for(let it=0;it<6;it++){
camera.position.set(Math.sin(ry)*cx*d, Math.sin(rx)*d, Math.cos(ry)*cx*d);
camera.lookAt(0,0,0); camera.updateMatrixWorld(true); camera.updateProjectionMatrix();
let r=0;
corners.forEach(p=>{ const v=p.clone().project(camera); const ax=Math.abs(v.x)/lim, ay=Math.abs(v.y)/lim; if(ax>r)r=ax; if(ay>r)r=ay; });
if(!isFinite(r)||r<=0) break;
if(r>1.001||r<0.985){ d=d*r; } else break;
}
return d;
}
const ry0=rot0?rot0.y:0.6, rx0=rot0?rot0.x:0.3;
let d=needDist(rx0,ry0);
if(yawLimit){ d=Math.max(d, needDist(rx0,ry0+yawLimit), needDist(rx0,ry0-yawLimit)); }
else { d=Math.max(d, needDist(rx0,ry0+SPIN_AMP), needDist(rx0,ry0-SPIN_AMP)); }
dist=dist0=Math.max(1.2,d);
if(force) userZoom=false;
}
function fitView(){
try{ if(!renderer||!container||!camera) return;
const w=container.clientWidth||300, h=container.clientHeight||280;
renderer.setSize(w,h); camera.aspect=w/h; camera.updateProjectionMatrix();
if(!userZoom){ fitDirty=true; applyFit(false); } }catch(e){}
}
function big(on){
const v=document.getElementById('m3view'); if(!v) return;
if(on){ v.classList.add('m3big'); document.body.classList.add('m3bigbody'); }
else { v.classList.remove('m3big'); document.body.classList.remove('m3bigbody'); }
let x=v.querySelector('.m3exit');
if(on&&!x){ x=document.createElement('button'); x.className='m3exit'; x.textContent='رجّع للسبورة'; x.onclick=()=>big(false); v.appendChild(x); }
if(!on&&x) x.parentNode.removeChild(x);
setTimeout(fitView,60); setTimeout(fitView,340);
}
window.SB_M3_PROJ=function(){
try{
if(!mesh||!camera||!renderer) return null;
const T=window.THREE; const b=new T.Box3().setFromObject(mesh);
const W=renderer.domElement.clientWidth, H=renderer.domElement.clientHeight;
let minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;
[b.min.x,b.max.x].forEach(x=>[b.min.y,b.max.y].forEach(y=>[b.min.z,b.max.z].forEach(z=>{
const v=new T.Vector3(x,y,z).project(camera);
const sx=(v.x*0.5+0.5)*W, sy=(-v.y*0.5+0.5)*H;
if(sx<minX)minX=sx; if(sx>maxX)maxX=sx; if(sy<minY)minY=sy; if(sy>maxY)maxY=sy;
})));
return {W:W,H:H,minX:Math.round(minX),maxX:Math.round(maxX),minY:Math.round(minY),maxY:Math.round(maxY)};
}catch(e){ return null; }
};
window.SB_M3_BIG=big;
window.SB_M3_STATE=function(){ return {y:rot.y,lim:yawLimit,cur:cur&&cur.id,loaded:!!mesh}; };
function initGL(){
if(renderer) return;
const T=window.THREE;
renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
try{ renderer.setClearColor(0x000000,0); }catch(e){}
try{ renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.18; }catch(e){}
renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
try{ renderer.outputEncoding=T.sRGBEncoding; }catch(e){}
renderer.setSize(container.clientWidth,container.clientHeight||280);
renderer.domElement.className='m3cv';
container.insertBefore(renderer.domElement, container.firstChild);
scene=new T.Scene();
camera=new T.PerspectiveCamera(45, (container.clientWidth||300)/(container.clientHeight||280), 0.01, 100);
scene.add(new T.AmbientLight(0xffffff,0.55));
try{ scene.add(new T.HemisphereLight(0xffffff,0x8fb3b8,0.7)); }catch(e){}
const d1=new T.DirectionalLight(0xffffff,1.7); d1.position.set(3,5,4); scene.add(d1);
const rim=new T.DirectionalLight(0xcfeaff,0.85); rim.position.set(-3,1.5,-4); scene.add(rim);
const d2=new T.DirectionalLight(0xffffff,0.55); d2.position.set(-4,-2,-3); scene.add(d2);
const d3=new T.DirectionalLight(0xffffff,0.35); d3.position.set(0,-4,2); scene.add(d3);
window.addEventListener('resize',()=>{ fitDirty=true; if(!renderer||!container) return; renderer.setSize(container.clientWidth,container.clientHeight||280); camera.aspect=(container.clientWidth||300)/(container.clientHeight||280); camera.updateProjectionMatrix(); });
wireTouch(renderer.domElement);
}
function samplePoints(mesh){
const T=window.THREE, pts=[], v=new T.Vector3();
try{
mesh.updateMatrixWorld(true);
mesh.traverse(o=>{
if(!o.isMesh||!o.geometry||!o.geometry.attributes||!o.geometry.attributes.position) return;
const pa=o.geometry.attributes.position, n=pa.count;
const step=Math.max(1,Math.floor(n/600));
for(let i=0;i<n;i+=step){ v.fromBufferAttribute(pa,i); o.localToWorld(v); pts.push(v.clone()); }
});
}catch(e){}
return pts;
}
function loadModel(m){
const T=window.THREE;
initGL();
return new Promise((res,rej)=>{
const ld=new T.GLTFLoader();
const url=(m.file?new URL('models/'+m.file,location.href).href:'');
if(!url) return rej(new Error('nofile'));
ld.load(url, g=>{
if(mesh){ scene.remove(mesh); mesh.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(mm=>mm.dispose&&mm.dispose()); } }); }
mesh=g.scene;
const box=new T.Box3().setFromObject(mesh), size=new T.Vector3(), ctr=new T.Vector3();
box.getSize(size); box.getCenter(ctr);
const maxd=Math.max(size.x,size.y,size.z)||1;
const s=2/maxd;
mesh.scale.setScalar(s);
mesh.position.set(-ctr.x*s,-ctr.y*s,-ctr.z*s);
scene.add(mesh);
half={x:size.x*0.5*s,y:size.y*0.5*s,z:size.z*0.5*s};
fitPts=samplePoints(mesh);
spin=true; fitDirty=true; applyFit(true);
camera.near=0.05; camera.far=Math.max(50, dist*20); camera.updateProjectionMatrix();
draw(); res();
}, xhr=>{ if(xhr&&xhr.total) spinner('بيتحمّل '+Math.round(xhr.loaded/xhr.total*100)+'%'); }, err=>rej(err));
});
}
function draw(){
if(!renderer||!scene||!camera) return;
if(raf){ cancelAnimationFrame(raf); raf=null; }
const T=window.THREE;
let _lastAsp=0;
function frame(){
raf=requestAnimationFrame(frame);
try{ if(fitDirty&&half&&!userZoom&&renderer){ fitDirty=false; applyFit(false); } }catch(e){}
if(spin&&mesh){ if(yawLimit){ rot.y=Math.sin(performance.now()/1800)*yawLimit; } else { rot.y+=SPIN_SPEED; } }
const r=dist, cy=Math.cos(rot.x)*r, cz=Math.sin(rot.x)*r;
camera.position.set(Math.sin(rot.y)*cy, Math.sin(rot.x)*r, Math.cos(rot.y)*cy);
camera.lookAt(0,0,0);
renderer.render(scene,camera);
}
frame();
}
function wireTouch(el){
let drag=null, pinch=null;
el.style.touchAction='none';
el.addEventListener('pointerdown',e=>{ spin=false; drag={x:e.clientX,y:e.clientY,rx:rot.x,ry:rot.y}; try{ el.setPointerCapture(e.pointerId); }catch(_){} });
el.addEventListener('pointermove',e=>{
if(pinch){ return; }
if(!drag) return;
let ny=drag.ry+(e.clientX-drag.x)*0.01;
if(yawLimit) ny=Math.max(-yawLimit,Math.min(yawLimit,ny));
rot.y=ny;
rot.x=Math.max(-1.35,Math.min(1.35, drag.rx+(e.clientY-drag.y)*0.01));
});
el.addEventListener('pointerup',()=>{ drag=null; clearTimeout(resumeT); resumeT=setTimeout(function(){ spin=true; },2200); });
el.addEventListener('pointercancel',()=>{ drag=null; clearTimeout(resumeT); resumeT=setTimeout(function(){ spin=true; },2200); });
el.addEventListener('wheel',e=>{ e.preventDefault(); userZoom=true; dist=Math.max(1.2,Math.min(8,dist+(e.deltaY>0?0.25:-0.25))); },{passive:false});
el.addEventListener('touchstart',e=>{
if(e.touches.length===2){
const dx=e.touches[0].clientX-e.touches[1].clientX, dy=e.touches[0].clientY-e.touches[1].clientY;
pinch={d:Math.hypot(dx,dy), dist0:dist}; drag=null;
}
},{passive:true});
el.addEventListener('touchmove',e=>{
if(pinch&&e.touches.length===2){
const dx=e.touches[0].clientX-e.touches[1].clientX, dy=e.touches[0].clientY-e.touches[1].clientY;
const d=Math.hypot(dx,dy);
userZoom=true; dist=Math.max(1.2,Math.min(8, pinch.dist0*(pinch.d/d)));
}
},{passive:true});
el.addEventListener('touchend',e=>{ if(e.touches.length<2) pinch=null; });
}
function placeOnBoard(){
try{
if(!renderer||!mesh||!cur){ toast('افتحي مجسم الأول وبعدين حطيه'); return; }
renderer.render(scene,camera);
let url='';
try{
const cv=renderer.domElement, w0=cv.width||600, h0=cv.height||600;
const oc=document.createElement('canvas'); oc.width=w0; oc.height=h0;
const c2=oc.getContext('2d');
/* خلفية شفافة — المجسم وظله بس */
try{ c2.clearRect(0,0,w0,h0); }catch(e){}
/* ظل ناعم تحت المجسم */
try{
const sh=c2.createRadialGradient(w0*0.5,h0*0.86,0,w0*0.5,h0*0.86,w0*0.30);
sh.addColorStop(0,'rgba(4,20,26,.34)'); sh.addColorStop(0.55,'rgba(4,20,26,.16)'); sh.addColorStop(1,'rgba(4,20,26,0)');
c2.save(); c2.translate(w0*0.5,h0*0.86); c2.scale(1,0.30); c2.translate(-w0*0.5,-h0*0.86);
c2.fillStyle=sh; c2.fillRect(w0*0.1,h0*0.4,w0*0.8,h0*0.6); c2.restore();
}catch(e){}
try{ c2.filter='saturate(1.38) contrast(1.14) brightness(1.06)'; }catch(e){}
c2.drawImage(cv,0,0,w0,h0);
try{ c2.filter='none'; }catch(e){}
url=oc.toDataURL('image/png');
}catch(e){ try{ url=renderer.domElement.toDataURL('image/png'); }catch(e2){} }
if(!url){ toast('مش قادر آخد صورة المجسم — جرّبي تاني'); return; }
const v=state.view, z=v.z||1;
const vx=(-v.tx)/z, vy=(-v.ty)/z, vw=state.W/z, vh=state.H/z;
const mg=24/z;                       /* هامش ٢٤ بكسل على الأقل من حدود الشاشة */
const iw=Math.min(vw*0.62,520,Math.max(140,vw-2*mg)), ih=Math.round(iw*0.9);
const ix=vx+(vw-iw)/2, iy=vy+vh*0.04;
const im=new Image();
try{ IMG_CACHE[url]=im; }catch(e){}
im.onload=function(){
const imgObj=pushFit({type:'image',src:url,x:ix,y:iy,w:iw,h:ih});
if(imgObj){ imgObj.x=Math.round(ix); imgObj.y=Math.round(iy); imgObj.w=iw; imgObj.h=ih; }
const nm=(cur.name_ar||cur.name||'').trim();
let ds=(cur.description_ar||cur.description||'').trim();
if(ds.length>110) ds=ds.slice(0,108).replace(/\s+\S*$/,'')+'…';   /* ٣ سطور بالكتير */
const meta=[cur.subject,cur.stage].filter(Boolean).join(' · ');
const card=[nm,ds,meta].filter(Boolean).join('\n');
const size=Math.max(14,Math.min(24,Math.round(vw*0.042)));
const tObj=pushFit({type:'text',text:card,x:vx+vw*0.06,y:iy+ih+Math.round(vh*0.03),size:size,color:'#F2F6F5'});
if(tObj){
tObj.x=Math.round(vx+mg); tObj.y=Math.round(iy+ih+Math.round(vh*0.03));
const ls=String(tObj.text||'').split('\n');
if(ls.length>5){
const cut=ls.slice(0,4);
cut[3]=cut[3].replace(/\s*$/,'')+'…';
tObj.text=cut.concat([ls[ls.length-1]]).join('\n');
}
}
render(); pushHistory();
toast('المجسم وبياناته اتحطوا على السبورة');
};
im.onerror=function(){ toast('مش قادر آخد صورة المجسم — جرّبي تاني'); };
im.src=url;
}catch(e){ try{ toast('مش قادر أحط المجسم — جرّبي تاني'); }catch(_){} }
}
function setPlaceBtn(on,txt){
const f=document.getElementById('m3placef'), c=document.getElementById('m3place');
if(f){ f.disabled=!on; f.classList.toggle('off',!on); if(txt) f.textContent=txt; }
if(c){ c.disabled=!on; c.classList.toggle('off',!on); }
}
function placeModelById(id,btn){
const m=(DATA||[]).find(x=>x.id===id); if(!m) return;
if(cur&&cur.id===id&&renderer&&mesh){ placeOnBoard(); return; }
if(btn){ btn.classList.add('busy'); btn.textContent='بيتحمّل…'; }
const done=function(){ if(btn){ btn.classList.remove('busy'); btn.textContent='حطيها على السبورة'; } };
open(id);
let n=0;
const iv=setInterval(function(){
n++;
if(renderer&&mesh&&cur&&cur.id===id){ clearInterval(iv); done(); placeOnBoard(); return; }
if(n>=100){ clearInterval(iv); done(); toast('المجسم مش راضي يتحمّل — جرّبي تاني'); }
},200);
}
let painted=false;
function ensure(){
if(painted) return; painted=true;
loadList().then(()=>{ paint(); });
}
document.addEventListener('click',e=>{
if(e.target.closest&&e.target.closest('[data-pane="pane3d"]')) setTimeout(ensure,20);
});
window.SB_M3D={open:open,list:()=>DATA,ensure:ensure};
})();
const GAMES=[
{id:'sort',level:'ابتدائي',title:'صنّف',desc:'اسحب الكلمة لمكانها الصح: حي / غير حي، أو صلب / سائل / غاز.'},
{id:'match',level:'ابتدائي',title:'طابق',desc:'وصّلي كل صورة باسمها.'},
{id:'quiz1',level:'ابتدائي',title:'اختبار سريع بالصور',desc:'٥ أسئلة بصور و٤ اختيارات.'},
{id:'label',level:'إعدادي',title:'اسحب الملصقات على الرسم',desc:'خلية نباتية: نواة، غشاء، جدار، سيتوبلازم.'},
{id:'order',level:'إعدادي',title:'رتّب الخطوات',desc:'دورة الماء أو مراحل الهضم بالترتيب.'},
{id:'terms',level:'إعدادي',title:'طابق المصطلح بتعريفه',desc:'أسموزية، انتشار، غشاء شبه منفذ.'},
{id:'balance',level:'ثانوي',title:'وازن المعادلة',desc:'غيّري الأرقام لحد ما الذرات تتساوى على الجهتين.'},
{id:'error',level:'ثانوي',title:'اكتشف الخطأ',desc:'في معادلة فيها خطأ واحد، اختاري الخطأ.'},
{id:'quiz2',level:'ثانوي',title:'سؤال بعدّاد ونقاط',desc:'أسئلة علوم بعدّاد وقت ونقاط.'}
];
let gLevel='ابتدائي', gCur=null, gScore=0, gTimerId=null, gGen=0;
function gEl(tag,cls,html){ const e=document.createElement(tag); if(cls) e.className=cls; if(html!=null) e.innerHTML=html; return e; }
function buildGamesModal(){
const m=gEl('div','modal'); m.id='gamesModal';
m.innerHTML='<div class="card"><div class="chead"><b>ألعاب العلوم</b><button class="x" id="gamesClose">&#10005;</button></div>'+
'<div class="ttabs" id="gLevels"></div><div id="gList" class="ggrid"></div>'+
'<div id="gPlay" style="display:none"><div class="gtop"><button class="btn" id="gBack">→ رجوع للألعاب</button>'+
'<span class="sc" id="gScore">النقاط: 0</span></div><div class="gbody" id="gBody"></div></div></div>';
document.body.appendChild(m);
m.addEventListener('click',e=>{ if(e.target===m) closeGames(); });
m.querySelector('#gamesClose').onclick=closeGames;
m.querySelector('#gBack').onclick=()=>{ stopGTimer(); showGamesList(); };
['ابتدائي','إعدادي','ثانوي'].forEach(l=>{
const b=gEl('button','ttab',l); b.dataset.lv=l;
b.onclick=()=>{ gLevel=l; showGamesList(); };
m.querySelector('#gLevels').appendChild(b);
});
}
function openGames(){ if(!$('#gamesModal')) buildGamesModal(); if(typeof wireResultsBtn==='function') wireResultsBtn(); $('#gamesModal').classList.add('open'); showGamesList(); }
function closeGames(){ stopGTimer(); $('#gamesModal').classList.remove('open'); }
function stopGTimer(){ if(gTimerId){ clearInterval(gTimerId); gTimerId=null; } }
function showGamesList(){
stopGTimer();
$('#gPlay').style.display='none'; $('#gList').style.display='grid';
$$('#gLevels .ttab').forEach(b=>b.classList.toggle('active',b.dataset.lv===gLevel));
const list=$('#gList'); list.innerHTML='';
GAMES.filter(g=>g.level===gLevel).forEach(g=>{
const c=gEl('div','gcard','<b>'+g.title+'</b><span>'+g.desc+'</span>');
c.onclick=()=>startGame(g); list.appendChild(c);
});
}
function startGame(g){
gCur=g; gScore=0; gGen++; stopGTimer();
$('#gList').style.display='none'; $('#gPlay').style.display='block';
$('#gScore').textContent='النقاط: 0';
$('#gBody').innerHTML='';
g.render($('#gBody'));
}
function addScore(n){ gScore+=n; $('#gScore').textContent='النقاط: '+gScore; }
function msg(host,txt,ok){ const m=host.querySelector('.gmsg')||gEl('div','gmsg'); m.className='gmsg '+(ok?'ok':'no'); m.textContent=txt;
if(!m.parentNode) host.appendChild(m); }
const SORT_SETS=[
{bins:['حي','غير حي'],items:[['قطة','حي'],['شجرة','حي'],['بكتيريا','حي'],['طائر','حي'],['صخرة','غير حي'],['ماء','غير حي'],['كرسي','غير حي'],['هواء','غير حي']]},
{bins:['صلب','سائل','غاز'],items:[['حديد','صلب'],['ملح','صلب'],['خشب','صلب'],['ماء','سائل'],['زيت','سائل'],['عصير','سائل'],['أكسجين','غاز'],['بخار الماء','غاز'],['ثاني أكسيد الكربون','غاز']]}
];
GAMES.find(g=>g.id==='sort').render=function(host){
const set=SORT_SETS[Math.floor(Math.random()*SORT_SETS.length)];
const items=set.items.map((it,i)=>({id:i,t:it[0],bin:it[1]}));
const shuffled=items.slice().sort(()=>Math.random()-0.5);
host.innerHTML='<div class="gchips" id="sortChips"></div><div class="gbins" id="sortBins"></div><div class="gmsg"></div>';
const bins=host.querySelector('#sortBins'); const chips=host.querySelector('#sortChips');
let sel=null, placed=0;
set.bins.forEach(b=>{
const d=gEl('div','gbin','<b>'+b+'</b>'); d.dataset.bin=b;
d.onclick=()=>{
if(!sel) return msg(host,'اختاري كلمة الأول',false);
if(sel.dataset.bin===b){
d.appendChild(gEl('div','it',sel.textContent)); sel.remove(); sel=null; placed++;
addScore(10); msg(host,'صح ✓',true);
if(placed===items.length) reportCard(host,'صنّف',gScore,items.length*10);
} else { msg(host,'حاول تاني، مش المكان الصح',false); }
};
bins.appendChild(d);
});
shuffled.forEach(it=>{
const c=gEl('button','gchip',it.t); c.dataset.bin=it.bin;
c.onclick=()=>{ $$('#sortChips .gchip').forEach(x=>x.classList.remove('sel')); c.classList.add('sel'); sel=c; };
chips.appendChild(c);
});
};
function matchGame(host,pairs,useImages,title){
const left=pairs.map((p,i)=>({i,t:p[0],img:p[2]})), right=pairs.map((p,i)=>({i,t:p[1]})).sort(()=>Math.random()-0.5);
host.innerHTML='<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px"><div id="mL" class="gchips" style="flex-direction:column"></div>'+
'<div id="mR" class="gchips" style="flex-direction:column"></div></div><div class="gmsg"></div>';
const L=host.querySelector('#mL'), R=host.querySelector('#mR'); let sel=null, done=0;
left.forEach(p=>{
const b=gEl('button','gchip');
if(useImages&&p.img) b.innerHTML='<img src="'+IMGS[p.img].src+'" style="width:54px;height:54px;object-fit:contain;display:block;margin:auto">';
else b.textContent=p.t;
b.dataset.i=p.i;
b.onclick=()=>{ if(b.classList.contains('done')) return;
$$('#mL .gchip').forEach(x=>x.classList.remove('sel')); b.classList.add('sel'); sel=b; };
L.appendChild(b);
});
right.forEach(p=>{
const b=gEl('button','gchip',p.t); b.dataset.i=p.i;
b.onclick=()=>{
if(!sel) return msg(host,'اختاري من الشمال الأول',false);
if(sel.dataset.i===b.dataset.i){
sel.classList.add('done'); b.classList.add('done'); sel.classList.remove('sel');
sel=null; done++; addScore(10); msg(host,'صح ✓',true);
if(done===left.length) reportCard(host,title||'طابق',gScore,left.length*10);
} else { b.classList.add('wrong'); setTimeout(()=>b.classList.remove('wrong'),600); msg(host,'حاول تاني',false); }
};
R.appendChild(b);
});
}
GAMES.find(g=>g.id==='match').render=function(host){
matchGame(host,[['خلية نباتية','خلية نباتية','plantcell'],['خلية حيوانية','خلية حيوانية','animalcell'],
['ورقة','ورقة','leaf'],['بكتيريا','بكتيريا','bacteria'],['دورق','دورق','flask'],['ميكروسكوب','ميكروسكوب','microscope']],true,'طابق الصورة بالاسم');
};
GAMES.find(g=>g.id==='terms').render=function(host){
matchGame(host,[['الأسموزية','حركة الماء من التركيز العالي للأقل عبر غشاء شبه منفذ'],
['الانتشار','انتشار الجزيئات من التركيز العالي للتركيز الأقل'],
['غشاء شبه منفذ','غشاء بيسمح لبعض الجزيئات تعدي ويمنع غيرها']],false,'طابق المصطلح بتعريفه');
};
const QUIZ1=[
{img:'plantcell',q:'إيه ده؟',opts:['خلية نباتية','خلية حيوانية','بكتيريا','جزيء ماء'],a:0},
{img:'bacteria',q:'الكائن ده بيتكاثر إزاي؟',opts:['بالانقسام','بالبذور','بالبيض','مش بيتكاثر'],a:0},
{img:'leaf',q:'الورقة بتصنع الأكل عن طريق…',opts:['البناء الضوئي','التنفس','الهضم','النتح'],a:0},
{img:'flask',q:'الدورق ده بنستخدمه في…',opts:['التجارب','الرسم','القياس فقط','التبريد'],a:0},
{img:'water',q:'جزيء الماء مكون من…',opts:['ذرتي هيدروجين وذرة أكسجين','ذرتي أكسجين وهيدروجين','٣ ذرات هيدروجين','ذرة كربون وأكسجين'],a:0}
];
const QUIZ2=[
{q:'إيه اللي بيحصل للخلية النباتية في مية مقطرة؟',opts:['بتفقد الماء وتصغر','بتنتفخ','مفيش تغيير','بتنفجر'],a:0},
{q:'أي غاز بيتنفسه النبات في الضوء والظلام؟',opts:['الأكسجين','النيتروجين','الهيدروجين','الميثان'],a:0},
{q:'وحدة بناء الكائن الحي هي…',opts:['الخلية','النسيج','العضو','الجهاز'],a:0},
{q:'في المعادلة 2H₂ + O₂ → 2H₂O، عدد ذرات الأكسجين في النواتج…',opts:['٢','١','٤','٣'],a:0},
{q:'الأنزيمات بتشتغل في…',opts:['الجهاز الهضمي','الرئتين فقط','القلب فقط','المخ فقط'],a:0}
];
function quizGame(host,qs,withTimer){
let i=0, answered=false; const myGen=gGen;
function renderQ(){
stopGTimer(); answered=false;
const q=qs[i];
host.innerHTML='<div style="display:flex;align-items:center;gap:10px"><span style="font-size:12px;color:#8fb3b8">سؤال '+(i+1)+' من '+qs.length+'</span>'+
(withTimer?'<span id="qTime" style="margin-inline-start:auto;font-weight:800;color:#ffd23f">20</span>':'')+'</div>'+
(q.img?'<img class="gimg" src="'+IMGS[q.img].src+'">':'')+
'<div class="gq">'+q.q+'</div><div id="qOpts"></div><div class="gmsg"></div>';
const box=host.querySelector('#qOpts');
q.opts.forEach((o,idx)=>{
const b=gEl('button','gopt',o);
b.onclick=()=>{
if(answered) return; answered=true;
if(idx===q.a){ b.classList.add('ok'); addScore(withTimer?15:10); msg(host,'صح ✓',true); }
else { b.classList.add('no'); box.querySelectorAll('.gopt')[q.a].classList.add('ok'); msg(host,'حاول تاني — الإجابة الصح مظللة',false); }
setTimeout(()=>{ if(gGen===myGen) next(); },1100);
};
box.appendChild(b);
});
if(withTimer){
let t=20; const el=host.querySelector('#qTime');
gTimerId=setInterval(()=>{
t--; if(el) el.textContent=t;
if(gGen!==myGen){ stopGTimer(); return; }
if(t<=0){ stopGTimer(); if(!answered){ answered=true; msg(host,'خلص الوقت',false); setTimeout(()=>{ if(gGen===myGen) next(); },900); } }
},1000);
}
}
function next(){ i++; if(i<qs.length) renderQ(); else { stopGTimer(); reportCard(host,'اختبار',gScore,qs.length*(withTimer?15:10)); } }
renderQ();
}
GAMES.find(g=>g.id==='quiz1').render=h=>quizGame(h,QUIZ1,false);
GAMES.find(g=>g.id==='quiz2').render=h=>quizGame(h,QUIZ2,true);
GAMES.find(g=>g.id==='label').render=function(host){
const targets=[{t:'نواة',x:39,y:44},{t:'غشاء بلازمي',x:50,y:16},{t:'جدار خلوي',x:8,y:50},{t:'سيتوبلازم',x:70,y:74}];
host.innerHTML='<div class="gchips" id="labChips"></div><div class="labwrap"><img src="'+IMGS.plantcell.src+'">'+
targets.map((t,i)=>'<div class="labdot" data-i="'+i+'" style="left:'+t.x+'%;top:'+t.y+'%"></div>').join('')+
'</div><div class="gmsg"></div>';
let sel=null, done=0;
targets.slice().sort(()=>Math.random()-0.5).forEach(t=>{
const b=gEl('button','gchip',t.t); b.dataset.t=t.t;
b.onclick=()=>{ if(b.classList.contains('done')) return;
$$('#labChips .gchip').forEach(x=>x.classList.remove('sel')); b.classList.add('sel'); sel=b; };
host.querySelector('#labChips').appendChild(b);
});
host.querySelectorAll('.labdot').forEach(dot=>{
dot.onclick=()=>{
if(!sel) return msg(host,'اختاري ملصق الأول',false);
const want=targets[+dot.dataset.i].t;
if(sel.dataset.t===want){
dot.classList.add('filled'); dot.textContent=want; sel.classList.add('done'); sel.classList.remove('sel');
sel=null; done++; addScore(10); msg(host,'صح ✓',true);
if(done===targets.length) reportCard(host,'الملصقات على الرسم',gScore,targets.length*10);
} else msg(host,'حاول تاني، المكان ده مش '+sel.dataset.t,false);
};
});
};
const ORDER_SETS=[
{title:'دورة الماء',steps:['تبخر ماء البحر بالشمس','تكاثف البخار وتكوين السحب','سقوط المطر','تجمع الماء في الأنهار والبحار']},
{title:'مراحل الهضم',steps:['المضغ في الفم','البلع والمرور في المريء','الهضم في المعدة','الامتصاص في الأمعاء الدقيقة','الإخراج']}
];
GAMES.find(g=>g.id==='order').render=function(host){
const set=ORDER_SETS[Math.floor(Math.random()*ORDER_SETS.length)];
const shuffled=set.steps.slice().sort(()=>Math.random()-0.5);
host.innerHTML='<div class="gq">رتّبي: '+set.title+'</div><div class="gchips" id="ordChips"></div>'+
'<div id="ordDone" class="gchips" style="min-height:40px"></div><div class="gmsg"></div>';
let pos=0;
shuffled.forEach(s=>{
const b=gEl('button','gchip',s);
b.onclick=()=>{
if(b.classList.contains('done')) return;
if(s===set.steps[pos]){
b.classList.add('done'); b.disabled=true;
const n=gEl('div','gchip done',(pos+1)+'. '+s); host.querySelector('#ordDone').appendChild(n);
pos++; addScore(10); msg(host,'صح ✓',true);
if(pos===set.steps.length) reportCard(host,'رتّب الخطوات',gScore,set.steps.length*10);
} else { b.classList.add('wrong'); setTimeout(()=>b.classList.remove('wrong'),600); msg(host,'حاول تاني، الخطوة اللي بعدها مش دي',false); }
};
host.querySelector('#ordChips').appendChild(b);
});
};
const SPEC={'H₂':{H:2},'O₂':{O:2},'H₂O':{H:2,O:1},'CH₄':{C:1,H:4},'CO₂':{C:1,O:2},'N₂':{N:2},'NH₃':{N:1,H:3},
'Na':{Na:1},'Cl₂':{Cl:2},'NaCl':{Na:1,Cl:1},'Mg':{Mg:1},'MgO':{Mg:1,O:1},'CaCO₃':{Ca:1,C:1,O:3},
'CaO':{Ca:1,O:1},'HCl':{H:1,Cl:1},'Zn':{Zn:1},'ZnCl₂':{Zn:1,Cl:2},'H₂':{H:2},'Fe':{Fe:1},'FeS':{Fe:1},'S':{S:1}};
const EQ_SETS=[
{left:['H₂','O₂'],right:['H₂O'],sol:[2,1,2]},
{left:['CH₄','O₂'],right:['CO₂','H₂O'],sol:[1,2,1,2]},
{left:['N₂','H₂'],right:['NH₃'],sol:[1,3,2]},
{left:['Na','Cl₂'],right:['NaCl'],sol:[2,1,2]},
{left:['Mg','O₂'],right:['MgO'],sol:[2,1,2]}
];
GAMES.find(g=>g.id==='balance').render=function(host){
const eq=EQ_SETS[Math.floor(Math.random()*EQ_SETS.length)];
window.__eqSol=eq.sol;
host.innerHTML='<div class="gq">وازني المعادلة</div><div class="eq" id="eqRow"></div><div class="atoms" id="atomRow"></div>'+
'<div class="btnrow"><button class="btn go" id="eqCheck">تحقق</button><button class="btn" id="eqNew">معادلة تانية</button></div><div class="gmsg"></div>';
const row=host.querySelector('#eqRow');
const inputs=[];
function addSpecies(f,side,idx){
const inp=gEl('input','coef'); inp.type='number'; inp.min=1; inp.max=9; inp.value=1;
inp.oninput=()=>update();
row.appendChild(inp); inputs.push({inp,f,side});
row.appendChild(gEl('span','','&nbsp;'+f+'&nbsp;'));
}
eq.left.forEach((f,i)=>{ if(i) row.appendChild(gEl('span','plus','+')); addSpecies(f,'L',i); });
row.appendChild(gEl('span','plus','→'));
eq.right.forEach((f,i)=>{ if(i) row.appendChild(gEl('span','plus','+')); addSpecies(f,'R',i); });
function counts(){
const L={},R={};
inputs.forEach(({inp,f,side})=>{
const c=Math.max(1,Math.min(9,parseInt(inp.value||'1',10)));
Object.keys(SPEC[f]||{}).forEach(k=>{ const t=side==='L'?L:R; t[k]=(t[k]||0)+SPEC[f][k]*c; });
});
return {L,R};
}
function update(){
const {L,R}=counts(); const els=[...new Set([...Object.keys(L),...Object.keys(R)])];
host.querySelector('#atomRow').innerHTML=els.map(k=>{
const a=L[k]||0,b=R[k]||0;
return '<span style="margin:0 8px">'+k+': <b style="color:'+(a===b?'#51cd94':'#ff6b35')+'">'+a+'</b> / <b style="color:'+(a===b?'#51cd94':'#ff6b35')+'">'+b+'</b></span>';
}).join('');
}
host.querySelector('#eqCheck').onclick=()=>{
const {L,R}=counts();
const els=[...new Set([...Object.keys(L),...Object.keys(R)])];
const ok=els.every(k=>(L[k]||0)===(R[k]||0));
if(ok){ addScore(20); reportCard(host,'وازن المعادلة',gScore,20); }
else msg(host,'لسه مش موزونة — بصّي على الأرقام الحمرا',false);
};
host.querySelector('#eqNew').onclick=()=>startGame(gCur);
update();
};
const ERR_SETS=[
{eq:'H₂ + O₂ → H₂O',opts:['المعادلة مش موزونة','الرموز الكيميائية غلط','النواتج نوعها غلط'],a:0},
{eq:'CaCO₃ → CaO + O₂',opts:['الغاز الناتج غلط، المفروض CO₂','المتفاعل غلط','مفيش خطأ'],a:0},
{eq:'2Na + Cl₂ → 2NaCl',opts:['مفيش خطأ، المعادلة صح','المعاملات غلط','الصيغة NaCl غلط'],a:0},
{eq:'2H₂O → 2H₂ + O₂',opts:['مفيش خطأ، معادلة تحلل الماء صح','المعاملات غلط','المتفاعل غلط'],a:0},
{eq:'Mg + O₂ → MgO₂',opts:['صيغة الناتج غلط، المفروض MgO','المتفاعلات غلط','مفيش خطأ'],a:0}
];
GAMES.find(g=>g.id==='error').render=function(host){
const s=ERR_SETS[Math.floor(Math.random()*ERR_SETS.length)];
host.innerHTML='<div class="gq">فين الخطأ في المعادلة دي؟</div><div class="eq" style="font-size:24px">'+s.eq+'</div>'+
'<div id="errOpts"></div><div class="gmsg"></div>';
const box=host.querySelector('#errOpts');
const order=s.opts.map((o,i)=>({o,i})).sort(()=>Math.random()-0.5);
order.forEach(({o,i})=>{
const b=gEl('button','gopt',o);
b.onclick=()=>{
if(i===s.a){ b.classList.add('ok'); addScore(15); reportCard(host,'اكتشف الخطأ',gScore,15); }
else { b.classList.add('no'); msg(host,'حاول تاني',false); }
};
box.appendChild(b);
});
};
(function(){
const rail=$('#rail');
const b=document.createElement('button');
b.className='tbtn'; b.id='btnGames';
b.innerHTML='<svg viewBox="0 0 24 24"><rect x="2" y="6" width="20" height="12" rx="5"/><path d="M7 12h4M9 10v4M15 11h.01M17.5 13.5h.01"/></svg><span>ألعاب</span>';
b.onclick=openGames;
rail.insertBefore(b, $('#btnSettings'));
})();
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&$('#gamesModal')) closeGames(); });
const RES_KEY='hanady_game_results';
function loadResults(){ try{ return JSON.parse(localStorage.getItem(RES_KEY)||'[]'); }catch(e){ return []; } }
function saveResult(game,score,max){
const r=loadResults(); r.push({g:game,s:score,m:max,t:Date.now()});
try{ localStorage.setItem(RES_KEY,JSON.stringify(r.slice(-60))); }catch(e){}
}
function starsFor(score,max){
const p=max>0?score/max:0;
return p>=0.9?3:(p>=0.6?2:1);
}
function starSvg(filled){
return '<svg viewBox="0 0 24 24" width="30" height="30" style="margin:0 3px">'+
'<path d="M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z" '+
'fill="'+(filled?'#ffd23f':'rgba(255,255,255,.12)')+'" stroke="'+(filled?'#ffd23f':'rgba(255,255,255,.3)')+'" stroke-width="1.4"/></svg>';
}
function reportCard(host,game,score,max){
saveResult(game,score,max);
const st=starsFor(score,max);
const badge=st===3?'بطل':(st===2?'عالم صغير':'برافو');
const line=st===3?'أداء ممتاز، كمّلي كده!':(st===2?'حلو أوي، جرّبي تاني وتوصلي للتلات نجوم':'بداية كويسة، حاولي تاني وإنتي هتبقي بطل');
host.innerHTML='<div style="text-align:center;padding:8px 0 4px">'+
'<div style="font-size:13px;color:#8fb3b8;font-weight:700">'+game+'</div>'+
'<div style="margin:8px 0 2px">'+[1,2,3].map(i=>starSvg(i<=st)).join('')+'</div>'+
'<div style="font-size:26px;font-weight:800;color:#51cd94;margin:6px 0">'+badge+'</div>'+
'<div style="font-size:13.5px;font-weight:700;color:#cfe0e2">'+line+'</div>'+
'<div style="font-size:15px;font-weight:800;color:#ffd23f;margin-top:10px">نتيجتك: '+score+' من '+max+'</div>'+
'<div class="btnrow" style="justify-content:center;margin-top:16px">'+
'<button class="btn go" id="againBtn">العب تاني</button>'+
'<button class="btn" id="otherBtn">لعبة تانية</button></div></div>';
host.querySelector('#againBtn').onclick=()=>startGame(gCur);
host.querySelector('#otherBtn').onclick=showGamesList;
}
function resultsBoard(host){
const r=loadResults();
const total=r.reduce((a,x)=>a+(x.s||0),0);
const stars=r.reduce((a,x)=>a+starsFor(x.s,x.m),0);
host.innerHTML='<div class="gq">لوحة نتائج الفصل</div>'+
'<div style="font-size:13px;color:#cfe0e2;font-weight:700;margin-bottom:10px">عدد الألعاب: '+r.length+
' · مجموع النقاط: <b style="color:#ffd23f">'+total+'</b> · النجوم: <b style="color:#ffd23f">'+stars+'</b></div>'+
'<div style="max-height:300px;overflow:auto;border:1px solid rgba(255,255,255,.12);border-radius:12px">'+
(r.length?r.slice().reverse().map(x=>'<div style="display:flex;gap:8px;padding:9px 12px;border-bottom:1px solid rgba(255,255,255,.07);font-size:12.5px">'+
'<span style="flex:1">'+x.g+'</span><span style="color:#51cd94;font-weight:800">'+x.s+'/'+x.m+'</span>'+
'<span style="color:#ffd23f">'+('★'.repeat(starsFor(x.s,x.m)))+'</span></div>').join('')
:'<div style="padding:14px;font-size:12.5px;color:#8fb3b8">مفيش نتايج لسه. العبي لعبة وارجعي هنا.</div>')+
'</div><div class="btnrow"><button class="btn org" id="resClear">مسح النتائج</button>'+
'<button class="btn" id="resBack">رجوع للألعاب</button></div>';
host.querySelector('#resClear').onclick=()=>{ try{ localStorage.removeItem(RES_KEY); }catch(e){} resultsBoard(host); };
host.querySelector('#resBack').onclick=showGamesList;
}
function wireResultsBtn(){
const modal=$('#gamesModal'); if(!modal) return;
const head=modal.querySelector('.chead');
if(!head||head.querySelector('#resBtn')) return;
const b=document.createElement('button');
b.className='btn'; b.id='resBtn'; b.style.cssText='margin-inline-start:auto;height:36px;font-size:12px';
b.textContent='لوحة النتائج';
b.onclick=()=>{ stopGTimer(); $('#gList').style.display='none'; $('#gPlay').style.display='block';
$('#gScore').textContent=''; resultsBoard($('#gBody')); };
head.insertBefore(b,head.querySelector('#gamesClose'));
}
function drawBgImage(ctx,page){
const b=page&&page.bgImage;
if(!b||!b.src) return;
const img=IMG_CACHE[b.src];
if(!img||!img.complete) return;
ctx.save();
ctx.globalAlpha=Math.max(.05,Math.min(1,b.opacity==null?0.75:b.opacity));
const sc=b.scale||1;
const w=img.naturalWidth*sc, h=img.naturalHeight*sc;
const x=(b.x==null)?(state.W-w)/2:b.x, y=(b.y==null)?(state.H-h)/2:b.y;
ctx.drawImage(img,x,y,w,h);
ctx.restore();
}
$('#bgImgBtn').onclick=()=>$('#fileBg').click();
const _bgRail=document.getElementById('btnBgPhoto');
if(_bgRail) _bgRail.onclick=()=>{ const _b=document.getElementById('bgImgBtn'); if(_b) _b.click(); else { const _f=document.getElementById('fileBg'); if(_f) _f.click(); } };
$('#fileBg').onchange=e=>{
const f=e.target.files[0]; e.target.value='';
if(!f) return;
const fr=new FileReader();
fr.onload=()=>{
const im=new Image();
im.onload=()=>{ IMG_CACHE[fr.result]=im;
pg().bgImage={src:fr.result,opacity:.75,scale:Math.min(1,(state.W-20)/im.naturalWidth),x:null,y:null};
paintBg(); render(); pushHistory(); toast('الصورة بقت خلفية السبورة'); };
im.src=fr.result;
};
fr.readAsDataURL(f);
};
$('#bgImgOpacity').oninput=e=>{ if(!pg().bgImage) return; pg().bgImage.opacity=+e.target.value/100; paintBg(); };
$('#bgImgScale').oninput=e=>{ if(!pg().bgImage) return; pg().bgImage.scale=+e.target.value/100; paintBg(); };
$('#bgImgClear').onclick=()=>{ if(!pg().bgImage) return; delete pg().bgImage; paintBg(); pushHistory(); toast('اتشالت الخلفية'); };
state.spotlight=false; state.spotR=150;
function drawSpotlight(ctx){
if(!state.spotlight) return;
const p=state.lastPoint||{x:state.W/2,y:state.H/2}, R=state.spotR/state.view.z;
ctx.save();
ctx.beginPath();
ctx.rect(-4000,-4000,state.W+8000,state.H+8000);
ctx.arc(p.x,p.y,R,0,Math.PI*2,true);
ctx.fillStyle='rgba(4,18,23,.86)'; ctx.fill('evenodd');
ctx.beginPath(); ctx.arc(p.x,p.y,R,0,Math.PI*2);
ctx.strokeStyle='rgba(255,210,63,.55)'; ctx.lineWidth=2/state.view.z; ctx.stroke();
ctx.restore();
}
function spotChip(){ return document.getElementById('spotBtn'); }
function spotNarrow(){ try{ return !!(window.matchMedia&&window.matchMedia('(max-width:980px)').matches); }catch(e){ return false; } }
function spotChipPaint(){
try{ if(window.SB_FLOAT&&window.SB_FLOAT.paint) window.SB_FLOAT.paint(); }catch(e){}
}
function spotOn(){
state.spotlight=true;
const b=$('#btnSpot'); if(b) b.classList.add('active');
spotChipPaint(); render();
}
function spotOff(){
state.spotlight=false;
const b=$('#btnSpot'); if(b) b.classList.remove('active');
spotChipPaint(); render(); toast('وضع التركيز اتقفل'); return true;
}
window.addEventListener('resize',function(){ try{ spotChipPaint(); }catch(e){} });
setTimeout(function(){ try{ spotChipPaint(); }catch(e){} },1200);
window.SB_SPOT={on:spotOn,off:spotOff,isOn:function(){ return !!state.spotlight; }};
$('#btnSpot').onclick=()=>{ if(state.spotlight) spotOff(); else spotOn(); };
document.addEventListener('keydown',function(ev){
if(ev.key==='Escape'&&state.spotlight){ ev.preventDefault(); ev.stopPropagation(); spotOff(); }
},true);
document.addEventListener('pointerdown',function(ev){
if(!state.spotlight) return;
const t=ev.target;
if(t&&t.closest&&t.closest('#floatBar')) return;
let inside=false;
try{
const c=dctx.canvas, r=c.getBoundingClientRect();
if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom) return;
const v=state.view, p=state.lastPoint||{x:state.W/2,y:state.H/2};
const sx=r.left+v.tx+v.z*p.x, sy=r.top+v.ty+v.z*p.y;
inside=Math.hypot(ev.clientX-sx,ev.clientY-sy)<=state.spotR;
}catch(e){ inside=false; }
if(inside) return;
ev.stopPropagation(); ev.preventDefault(); spotOff();
},true);
STICKERS.bunsen={label:'لهب بنزن',svg:svgHead
+'<rect x="70" y="120" width="60" height="60" rx="6" fill="rgba(155,231,196,.10)" stroke="'+MINT+'" stroke-width="4"/>'
+'<path d="M100 120V96" stroke="'+MINT+'" stroke-width="6"/>'
+'<path d="M100 92c-16-14 6-26 0-42 14 12 20 26 6 42-2 3-4 3-6 0z" fill="rgba(255,210,63,.55)" stroke="'+YEL+'" stroke-width="3"/>'
+'<path d="M100 84c-7-8 3-14 0-22 7 7 9 14 3 22z" fill="'+ORG+'" opacity=".8"/>'
+'<path d="M56 180h88" stroke="'+MINT+'" stroke-width="5" stroke-linecap="round"/>'
+'<text x="100" y="146" font-family="sans-serif" font-size="11" fill="'+MINT+'" text-anchor="middle">GAZ</text>'
+'</svg>'};
STICKERS.balance={label:'ميزان',svg:svgHead
+'<path d="M100 40v110" stroke="'+MINT+'" stroke-width="5"/>'
+'<path d="M40 58h120" stroke="'+MINT+'" stroke-width="5" stroke-linecap="round"/>'
+'<path d="M40 58l-16 34h32z" fill="none" stroke="'+YEL+'" stroke-width="3"/>'
+'<path d="M160 58l-16 34h32z" fill="none" stroke="'+YEL+'" stroke-width="3"/>'
+'<circle cx="100" cy="34" r="7" fill="'+YEL+'"/>'
+'<path d="M60 168h80" stroke="'+MINT+'" stroke-width="6" stroke-linecap="round"/>'
+'<path d="M100 150l-14 18h28z" fill="rgba(155,231,196,.25)" stroke="'+MINT+'" stroke-width="3"/>'
+'</svg>'};
STICKERS.battery={label:'بطارية',svg:svgHead
+'<rect x="26" y="72" width="126" height="56" rx="8" fill="rgba(255,210,63,.14)" stroke="'+YEL+'" stroke-width="5"/>'
+'<rect x="152" y="88" width="20" height="24" rx="4" fill="'+YEL+'"/>'
+'<path d="M52 88v24M64 100h-24" stroke="'+MINT+'" stroke-width="4"/>'
+'<path d="M120 100h24" stroke="'+ORG+'" stroke-width="4"/>'
+'<text x="86" y="106" font-family="sans-serif" font-size="13" font-weight="bold" fill="'+YEL+'">+ −</text>'
+'</svg>'};
STICKERS.lamp={label:'لمبة',svg:svgHead
+'<circle cx="100" cy="86" r="36" fill="rgba(255,210,63,.22)" stroke="'+YEL+'" stroke-width="4"/>'
+'<path d="M100 60v28M88 74l12 14 12-14" fill="none" stroke="'+ORG+'" stroke-width="3.5"/>'
+'<path d="M82 120h36l-6 16H88z" fill="none" stroke="'+MINT+'" stroke-width="4"/>'
+'<path d="M76 148h48M82 160h36" stroke="'+MINT+'" stroke-width="4" stroke-linecap="round"/>'
+[0,1,2,3,4,5,6,7].map(i=>{const a=i*Math.PI/4;return '<path d="M'+(100+Math.cos(a)*44).toFixed(0)+' '+(86+Math.sin(a)*44).toFixed(0)
+'l'+(Math.cos(a)*12).toFixed(0)+' '+(Math.sin(a)*12).toFixed(0)+'" stroke="'+YEL+'" stroke-width="3"/>';}).join('')
+'</svg>'};
STICKERS.wire={label:'سلك',svg:svgHead
+'<path d="M18 120c30-60 70 60 100 0s50 20 64 0" fill="none" stroke="'+ORG+'" stroke-width="6" stroke-linecap="round"/>'
+'<circle cx="18" cy="120" r="7" fill="'+MINT+'"/><circle cx="182" cy="120" r="7" fill="'+MINT+'"/>'
+'<path d="M60 96l14 8-14 8M140 136l-14-8 14-8" stroke="'+SKY+'" stroke-width="3" fill="none"/>'
+'</svg>'};
STICKERS.magnet={label:'مغناطيس',svg:svgHead
+'<path d="M58 40v60a42 42 0 0084 0V40h-26v60a16 16 0 01-32 0V40z" fill="rgba(255,107,53,.14)" stroke="'+ORG+'" stroke-width="5"/>'
+'<rect x="58" y="40" width="26" height="22" fill="'+MINT+'"/><rect x="116" y="40" width="26" height="22" fill="'+YEL+'"/>'
+'<path d="M40 152h20M140 152h20M50 166h-14M150 166h14" stroke="'+SKY+'" stroke-width="3"/>'
+'</svg>'};
STICKERS.lens={label:'عدسة',svg:svgHead
+'<ellipse cx="100" cy="100" rx="42" ry="66" fill="rgba(125,211,252,.16)" stroke="'+SKY+'" stroke-width="5"/>'
+'<path d="M100 34v132" stroke="rgba(125,211,252,.5)" stroke-width="2" stroke-dasharray="6 6"/>'
+'<path d="M30 100h-14M170 100h14" stroke="'+YEL+'" stroke-width="3"/>'
+'<path d="M60 100h80" stroke="rgba(255,210,63,.35)" stroke-width="2" stroke-dasharray="4 5"/>'
+'<text x="100" y="188" font-family="sans-serif" font-size="12" fill="'+SKY+'" text-anchor="middle">F</text>'
+'</svg>'};
STICKERS.beaker={label:'كأس ماء',svg:svgHead
+'<path d="M56 40h88l-8 118a14 14 0 01-14 12H78a14 14 0 01-14-12z" fill="rgba(125,211,252,.10)" stroke="'+MINT+'" stroke-width="5"/>'
+'<path d="M62 108h76l-6 50a12 12 0 01-12 10H80a12 12 0 01-12-10z" fill="rgba(125,211,252,.35)" stroke="'+SKY+'" stroke-width="3"/>'
+'<path d="M56 40h88" stroke="'+MINT+'" stroke-width="6"/>'
+'<path d="M144 62h14M144 82h10" stroke="'+YEL+'" stroke-width="3"/>'
+'<circle cx="92" cy="128" r="4" fill="'+MINT+'"/><circle cx="112" cy="142" r="3" fill="'+MINT+'"/>'
+'</svg>'};
STICKERS.thermometer={label:'ترمومتر',svg:svgHead
+'<rect x="86" y="26" width="28" height="112" rx="14" fill="rgba(255,255,255,.06)" stroke="'+MINT+'" stroke-width="4"/>'
+'<circle cx="100" cy="156" r="22" fill="rgba(255,107,53,.5)" stroke="'+ORG+'" stroke-width="4"/>'
+'<rect x="94" y="86" width="12" height="52" rx="6" fill="'+ORG+'"/>'
+[0,1,2,3,4].map(i=>'<path d="M114 '+(46+i*18)+'h10" stroke="'+YEL+'" stroke-width="3"/>').join('')
+'<text x="132" y="52" font-family="sans-serif" font-size="11" fill="'+YEL+'">°C</text>'
+'</svg>'};
Object.keys(STICKERS).forEach(k=>{
if(IMGS[k]) return;
const im=new Image();
im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(STICKERS[k].svg);
IMGS[k]=im;
});
buildUI();
function drawTool(ctx,o){
const cx=o.x+o.w/2, cy=o.y+o.h/2;
ctx.save();
ctx.translate(cx,cy); ctx.rotate(o.rot||0); ctx.translate(-cx,-cy);
if(o.kind==='ruler'){
const w=o.w, h=o.h;
ctx.fillStyle='rgba(255,210,63,.20)'; ctx.strokeStyle='rgba(255,210,63,.85)'; ctx.lineWidth=2;
ctx.beginPath(); ctx.rect(o.x,o.y,w,h); ctx.fill(); ctx.stroke();
ctx.strokeStyle='rgba(255,210,63,.75)'; ctx.fillStyle='#ffe27a';
ctx.font='10px '+FONT; ctx.textAlign='center'; ctx.textBaseline='top';
for(let i=0;i<=w;i+=10){
const big=i%100===0, mid=i%50===0;
const len=big?18:(mid?12:6);
ctx.beginPath(); ctx.moveTo(o.x+i,o.y); ctx.lineTo(o.x+i,o.y+len); ctx.stroke();
if(big) ctx.fillText(String(Math.round(i/38)), o.x+i, o.y+20);
}
ctx.textAlign='left'; ctx.fillText('cm', o.x+6, o.y+h-16);
} else {
const r=o.w/2, cx2=o.x+r, cy2=o.y+o.h;
ctx.fillStyle='rgba(125,211,252,.18)'; ctx.strokeStyle='rgba(125,211,252,.85)'; ctx.lineWidth=2;
ctx.beginPath(); ctx.moveTo(cx2-r,cy2); ctx.arc(cx2,cy2,r,Math.PI,0); ctx.closePath(); ctx.fill(); ctx.stroke();
ctx.strokeStyle='rgba(125,211,252,.8)'; ctx.fillStyle='#cdeffd';
ctx.font='10px '+FONT; ctx.textAlign='center'; ctx.textBaseline='middle';
for(let a=0;a<=180;a+=5){
const rad=(180-a)*Math.PI/180, big=a%30===0;
const L=big?16:(a%10===0?10:5);
const x1=cx2+Math.cos(rad)*r, y1=cy2-Math.sin(rad)*r;
const x2=cx2+Math.cos(rad)*(r-L), y2=cy2-Math.sin(rad)*(r-L);
ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
if(big) ctx.fillText(String(a), cx2+Math.cos(rad)*(r-28), cy2-Math.sin(rad)*(r-28));
}
ctx.beginPath(); ctx.moveTo(cx2-r,cy2); ctx.lineTo(cx2+r,cy2); ctx.stroke();
ctx.beginPath(); ctx.arc(cx2,cy2,4,0,Math.PI*2); ctx.fillStyle='#7dd3fc'; ctx.fill();
}
ctx.restore();
}
function rotHandlePos(o){
const cx=o.x+o.w/2, cy=o.y+o.h/2, d=26/state.view.z;
const a=o.rot||0;
return {x:cx+Math.sin(a)*d, y:cy-Math.cos(a)*d};
}
function drawRotHandle(ctx,o){
const p=rotHandlePos(o), r=7/state.view.z;
ctx.save();
ctx.beginPath(); ctx.arc(p.x,p.y,r,0,Math.PI*2);
ctx.fillStyle='#7dd3fc'; ctx.fill();
ctx.strokeStyle='#08222a'; ctx.lineWidth=1.5/state.view.z; ctx.stroke();
const c=bbox(o);
ctx.beginPath(); ctx.moveTo(c.x+c.w/2,c.y); ctx.lineTo(p.x,p.y);
ctx.strokeStyle='rgba(125,211,252,.6)'; ctx.stroke();
ctx.restore();
}
function toLocal(o,p){
const cx=o.x+o.w/2, cy=o.y+o.h/2, a=-(o.rot||0);
const dx=p.x-cx, dy=p.y-cy;
return {x:cx+dx*Math.cos(a)-dy*Math.sin(a), y:cy+dx*Math.sin(a)+dy*Math.cos(a)};
}
function rotHandleHit(o,p){
const l=toLocal(o,p), h=rotHandlePos(o), hh=14/state.view.z;
return Math.hypot(l.x-h.x, l.y-h.y)<=hh;
}
function addRuler(){ pushFit({type:'tool',kind:'ruler',x:(state.W/2-state.view.tx)/state.view.z-230,
y:(state.H/2-state.view.ty)/state.view.z-32,w:460,h:64,rot:0}); render(); pushHistory(); toast('مسطرة: اسحبيها أو لفّيها من الدايرة الزرقا'); }
function addProtractor(){ pushFit({type:'tool',kind:'protractor',x:(state.W/2-state.view.tx)/state.view.z-150,
y:(state.H/2-state.view.ty)/state.view.z-80,w:300,h:150,rot:0}); render(); pushHistory(); toast('منقلة: اسحبيها أو لفّيها من الدايرة الزرقا'); }
$('#btnRuler').onclick=addRuler;
$('#btnProtractor').onclick=addProtractor;
Object.assign(window.BOARD,{drawBgImage,drawTool,addRuler,addProtractor,rotHandleHit,toLocal});
const PHET=[
['build-an-atom','بناء الذرة'],['states-of-matter','حالات المادة'],
['states-of-matter-basics','أساسيات حالات المادة'],['balancing-chemical-equations','موازنة المعادلات'],
['neuron','الخلية العصبية'],['gene-expression-essentials','التعبير الجيني'],
['natural-selection','الانتخاب الطبيعي'],['diffusion','الانتشار'],
['concentration','التركيز'],['molarity','المولارية'],['density','الكثافة'],
['acid-base-solutions','الأحماض والقواعد'],['ph-scale','مقياس pH'],
['balloons-and-static-electricity','الكهرباء الساكنة'],['circuit-construction-kit-dc','الدوائر الكهربية'],
['under-pressure','تحت الضغط']
];
function openPhet(sim,label){
if(!navigator.onLine){ toast('تجارب PhET محتاجة نت — السبورة شغالة عادي'); return; }
if(mediaDoc()) closeMedia(true);
const url='https://phet.colorado.edu/sims/html/'+sim+'/latest/'+sim+'_ar.html';
pg().media={id:uid('m'),kind:'phet',x:26,y:10,w:Math.min(780,state.W-60),h:Math.min(560,state.H-26),
src:url,interact:true,label:label||sim};
ensureMedia(); pushHistory();
toast('بتحمّل تجربة «'+(label||sim)+'» — محتاجة نت');
}
(function(){
const pane=$('#panePhet'); if(!pane) return;
const box=document.createElement('div'); box.className='stgrid'; box.id='phetGrid';
PHET.forEach(([sim,label])=>{
const b=document.createElement('button'); b.className='st';
b.innerHTML='<span style="font-size:13px;font-weight:800;line-height:1.5;padding:10px 4px">'+label+'</span>';
b.onclick=()=>openPhet(sim,label);
box.appendChild(b);
});
pane.appendChild(box);
})();
Object.assign(window.BOARD,{openPhet,PHET});
STICKERS.flower={label:'الزهرة',svg:svgHead
+'<path d="M100 78v96" stroke="'+MINT+'" stroke-width="5"/>'
+'<path d="M100 128c-26-6-34-26-34-26 22-4 32 8 34 26z" fill="rgba(155,231,196,.2)" stroke="'+MINT+'" stroke-width="3"/>'
+'<path d="M100 148c26-6 34-26 34-26-22-4-32 8-34 26z" fill="rgba(155,231,196,.2)" stroke="'+MINT+'" stroke-width="3"/>'
+[0,1,2,3,4].map(i=>{const a=-Math.PI/2+i*Math.PI*2/5;
return '<ellipse cx="'+(100+Math.cos(a)*34).toFixed(0)+'" cy="'+(72+Math.sin(a)*34).toFixed(0)+'" rx="20" ry="30" transform="rotate('+((i*72)).toFixed(0)+' '+(100+Math.cos(a)*34).toFixed(0)+' '+(72+Math.sin(a)*34).toFixed(0)+')" fill="rgba(249,168,212,.35)" stroke="'+PINK+'" stroke-width="3"/>';}).join('')
+'<circle cx="100" cy="72" r="17" fill="rgba(255,210,63,.35)" stroke="'+YEL+'" stroke-width="3"/>'
+'<circle cx="100" cy="72" r="6" fill="'+YEL+'"/>'
+'<path d="M84 104q16 14 32 0" fill="none" stroke="'+ORG+'" stroke-width="4"/>'
+'<path d="M78 112q22 20 44 0" fill="none" stroke="'+ORG+'" stroke-width="3" opacity=".7"/>'
+'</svg>'};
(function(){ if(IMGS.flower) return; const im=new Image();
im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(STICKERS.flower.svg); IMGS.flower=im; buildUI(); })();
const LABEL_SETS=[
{img:'plantcell',title:'الخلية النباتية',t:[['جدار خلوي',7,50],['غشاء بلازمي',50,16],['نواة',39,44],['سيتوبلازم',70,74]]},
{img:'flower',title:'الزهرة',t:[['بتلات',50,18],['المتك',50,36],['المبيض',50,77],['السبلات',50,62]]},
{img:'microscope',title:'الميكروسكوب',t:[['العدسة العينية',55,15],['أنبوبة',50,33],['المسرح',62,56],['العدسة الشيئية',45,52]]},
{img:'watercycle',title:'دورة الماء',t:[['تبخر',28,62],['تكاثف',60,28],['مطر',78,66],['تجمع المياه',22,86]]}
];
GAMES.push({id:'label3',level:'إعدادي',title:'اسحب وسمّي الرسم',desc:'اسحبي الاسم على المكان الصح: خلية، زهرة، ميكروسكوب، دورة ماء.',render:function(host){
const set=LABEL_SETS[Math.floor(Math.random()*LABEL_SETS.length)];
host.innerHTML='<div class="gq">'+set.title+' — اسحبي الاسم على الدايرة</div>'+
'<div class="gchips" id="dlChips"></div>'+
'<div class="labwrap" id="dlWrap" style="margin-top:8px"><img src="'+IMGS[set.img].src+'">'+
set.t.map((x,i)=>'<div class="labdot" data-i="'+i+'" style="left:'+x[1]+'%;top:'+x[2]+'%"></div>').join('')+
'</div><div class="gmsg"></div>';
let done=0;
const chips=set.t.map((x,i)=>({label:x[0],i}));
chips.sort(()=>Math.random()-0.5);
chips.forEach(c=>{
const b=document.createElement('button'); b.className='gchip'; b.textContent=c.label; b.dataset.i=c.i;
b.style.touchAction='none';
b.addEventListener('pointerdown',ev=>{
ev.preventDefault();
const r=b.getBoundingClientRect();
const ghost=b.cloneNode(true); ghost.className='gchip sel';
ghost.style.cssText='position:fixed;z-index:99;pointer-events:none;opacity:.9;left:'+(ev.clientX-r.width/2)+'px;top:'+(ev.clientY-r.height/2)+'px';
document.body.appendChild(ghost);
const mv=e2=>{ ghost.style.left=(e2.clientX-r.width/2)+'px'; ghost.style.top=(e2.clientY-r.height/2)+'px'; };
const up=e2=>{
document.removeEventListener('pointermove',mv); document.removeEventListener('pointerup',up);
ghost.remove();
const el=document.elementFromPoint(e2.clientX,e2.clientY);
const dot=el&&el.classList&&el.classList.contains('labdot')?el:null;
if(!dot) return;
if(dot.dataset.i===b.dataset.i && !dot.classList.contains('filled')){
dot.classList.add('filled'); dot.textContent=c.label;
b.classList.add('done'); b.disabled=true; done++; addScore(10); msg(host,'صح ✓',true);
if(done===set.t.length) reportCard(host,'سمّي الرسم',gScore,set.t.length*10);
} else if(!dot.classList.contains('filled')) msg(host,'حاول تاني — مش المكان الصح',false);
};
document.addEventListener('pointermove',mv); document.addEventListener('pointerup',up);
});
host.querySelector('#dlChips').appendChild(b);
});
}});
const ELS=[[1,"H","Hydrogen",1.01,"diatomic nonmetal",1,1],[2,"He","Helium",4.0,"noble gas",18,1],[3,"Li","Lithium",6.94,"alkali metal",1,2],[4,"Be","Beryllium",9.01,"alkaline earth metal",2,2],[5,"B","Boron",10.81,"metalloid",13,2],[6,"C","Carbon",12.01,"polyatomic nonmetal",14,2],[7,"N","Nitrogen",14.01,"diatomic nonmetal",15,2],[8,"O","Oxygen",16.0,"diatomic nonmetal",16,2],[9,"F","Fluorine",19.0,"diatomic nonmetal",17,2],[10,"Ne","Neon",20.18,"noble gas",18,2],[11,"Na","Sodium",22.99,"alkali metal",1,3],[12,"Mg","Magnesium",24.3,"alkaline earth metal",2,3],[13,"Al","Aluminium",26.98,"post-transition metal",13,3],[14,"Si","Silicon",28.09,"metalloid",14,3],[15,"P","Phosphorus",30.97,"polyatomic nonmetal",15,3],[16,"S","Sulfur",32.06,"polyatomic nonmetal",16,3],[17,"Cl","Chlorine",35.45,"diatomic nonmetal",17,3],[18,"Ar","Argon",39.95,"noble gas",18,3],[19,"K","Potassium",39.1,"alkali metal",1,4],[20,"Ca","Calcium",40.08,"alkaline earth metal",2,4],[21,"Sc","Scandium",44.96,"transition metal",3,4],[22,"Ti","Titanium",47.87,"transition metal",4,4],[23,"V","Vanadium",50.94,"transition metal",5,4],[24,"Cr","Chromium",52.0,"transition metal",6,4],[25,"Mn","Manganese",54.94,"transition metal",7,4],[26,"Fe","Iron",55.84,"transition metal",8,4],[27,"Co","Cobalt",58.93,"transition metal",9,4],[28,"Ni","Nickel",58.69,"transition metal",10,4],[29,"Cu","Copper",63.55,"transition metal",11,4],[30,"Zn","Zinc",65.38,"transition metal",12,4],[31,"Ga","Gallium",69.72,"post-transition metal",13,4],[32,"Ge","Germanium",72.63,"metalloid",14,4],[33,"As","Arsenic",74.92,"metalloid",15,4],[34,"Se","Selenium",78.97,"polyatomic nonmetal",16,4],[35,"Br","Bromine",79.9,"diatomic nonmetal",17,4],[36,"Kr","Krypton",83.8,"noble gas",18,4],[37,"Rb","Rubidium",85.47,"alkali metal",1,5],[38,"Sr","Strontium",87.62,"alkaline earth metal",2,5],[39,"Y","Yttrium",88.91,"transition metal",3,5],[40,"Zr","Zirconium",91.22,"transition metal",4,5],[41,"Nb","Niobium",92.91,"transition metal",5,5],[42,"Mo","Molybdenum",95.95,"transition metal",6,5],[43,"Tc","Technetium",98.0,"transition metal",7,5],[44,"Ru","Ruthenium",101.07,"transition metal",8,5],[45,"Rh","Rhodium",102.91,"transition metal",9,5],[46,"Pd","Palladium",106.42,"transition metal",10,5],[47,"Ag","Silver",107.87,"transition metal",11,5],[48,"Cd","Cadmium",112.41,"transition metal",12,5],[49,"In","Indium",114.82,"post-transition metal",13,5],[50,"Sn","Tin",118.71,"post-transition metal",14,5],[51,"Sb","Antimony",121.76,"metalloid",15,5],[52,"Te","Tellurium",127.6,"metalloid",16,5],[53,"I","Iodine",126.9,"diatomic nonmetal",17,5],[54,"Xe","Xenon",131.29,"noble gas",18,5],[55,"Cs","Cesium",132.91,"alkali metal",1,6],[56,"Ba","Barium",137.33,"alkaline earth metal",2,6],[57,"La","Lanthanum",138.91,"lanthanide",3,6],[58,"Ce","Cerium",140.12,"lanthanide",3,6],[59,"Pr","Praseodymium",140.91,"lanthanide",3,6],[60,"Nd","Neodymium",144.24,"lanthanide",3,6],[61,"Pm","Promethium",145.0,"lanthanide",3,6],[62,"Sm","Samarium",150.36,"lanthanide",3,6],[63,"Eu","Europium",151.96,"lanthanide",3,6],[64,"Gd","Gadolinium",157.25,"lanthanide",3,6],[65,"Tb","Terbium",158.93,"lanthanide",3,6],[66,"Dy","Dysprosium",162.5,"lanthanide",3,6],[67,"Ho","Holmium",164.93,"lanthanide",3,6],[68,"Er","Erbium",167.26,"lanthanide",3,6],[69,"Tm","Thulium",168.93,"lanthanide",3,6],[70,"Yb","Ytterbium",173.04,"lanthanide",3,6],[71,"Lu","Lutetium",174.97,"lanthanide",3,6],[72,"Hf","Hafnium",178.49,"transition metal",4,6],[73,"Ta","Tantalum",180.95,"transition metal",5,6],[74,"W","Tungsten",183.84,"transition metal",6,6],[75,"Re","Rhenium",186.21,"transition metal",7,6],[76,"Os","Osmium",190.23,"transition metal",8,6],[77,"Ir","Iridium",192.22,"transition metal",9,6],[78,"Pt","Platinum",195.08,"transition metal",10,6],[79,"Au","Gold",196.97,"transition metal",11,6],[80,"Hg","Mercury",200.59,"transition metal",12,6],[81,"Tl","Thallium",204.38,"post-transition metal",13,6],[82,"Pb","Lead",207.2,"post-transition metal",14,6],[83,"Bi","Bismuth",208.98,"post-transition metal",15,6],[84,"Po","Polonium",209.0,"post-transition metal",16,6],[85,"At","Astatine",210.0,"metalloid",17,6],[86,"Rn","Radon",222.0,"noble gas",18,6],[87,"Fr","Francium",223.0,"alkali metal",1,7],[88,"Ra","Radium",226.0,"alkaline earth metal",2,7],[89,"Ac","Actinium",227.0,"actinide",3,7],[90,"Th","Thorium",232.04,"actinide",3,7],[91,"Pa","Protactinium",231.04,"actinide",3,7],[92,"U","Uranium",238.03,"actinide",3,7],[93,"Np","Neptunium",237.0,"actinide",3,7],[94,"Pu","Plutonium",244.0,"actinide",3,7],[95,"Am","Americium",243.0,"actinide",3,7],[96,"Cm","Curium",247.0,"actinide",3,7],[97,"Bk","Berkelium",247.0,"actinide",3,7],[98,"Cf","Californium",251.0,"actinide",3,7],[99,"Es","Einsteinium",252.0,"actinide",3,7],[100,"Fm","Fermium",257.0,"actinide",3,7],[101,"Md","Mendelevium",258.0,"actinide",3,7],[102,"No","Nobelium",259.0,"actinide",3,7],[103,"Lr","Lawrencium",266.0,"actinide",3,7],[104,"Rf","Rutherfordium",267.0,"transition metal",4,7],[105,"Db","Dubnium",268.0,"transition metal",5,7],[106,"Sg","Seaborgium",269.0,"transition metal",6,7],[107,"Bh","Bohrium",270.0,"transition metal",7,7],[108,"Hs","Hassium",269.0,"transition metal",8,7],[109,"Mt","Meitnerium",278.0,"unknown, probably transition metal",9,7],[110,"Ds","Darmstadtium",281.0,"unknown, probably transition metal",10,7],[111,"Rg","Roentgenium",282.0,"unknown, probably transition metal",11,7],[112,"Cn","Copernicium",285.0,"transition metal",12,7],[113,"Nh","Nihonium",286.0,"unknown, probably transition metal",13,7],[114,"Fl","Flerovium",289.0,"post-transition metal",14,7],[115,"Mc","Moscovium",286.0,"unknown, probably post-transition metal",15,7],[116,"Lv","Livermorium",293.0,"unknown, probably post-transition metal",16,7],[117,"Ts","Tennessine",294.0,"unknown, probably metalloid",17,7],[118,"Og","Oganesson",295.0,"unknown, predicted to be noble gas",18,7],[119,"Uue","Ununennium",315.0,"unknown, but predicted to be an alkali metal",1,8]];
const EL_AR={1:'هيدروجين',2:'هيليوم',3:'ليثيوم',4:'بيريليوم',5:'بورون',6:'كربون',7:'نيتروجين',8:'أكسجين',9:'فلور',10:'نيون',
11:'صوديوم',12:'ماغنسيوم',13:'ألومنيوم',14:'سيليكون',15:'فوسفور',16:'كبريت',17:'كلور',18:'أرجون',19:'بوتاسيوم',20:'كالسيوم',
21:'سكانديوم',22:'تيتانيوم',23:'فاناديوم',24:'كروم',25:'منجنيز',26:'حديد',27:'كوبالت',28:'نيكل',29:'نحاس',30:'زنك',
31:'جاليوم',32:'جرمانيوم',33:'زرنيخ',34:'سيلينيوم',35:'بروم',36:'كريبتون',37:'روبيديوم',38:'سترانشيوم',39:'إيتريوم',40:'زركونيوم',
41:'نيوبيوم',42:'موليبدنوم',44:'روتينيوم',45:'روديوم',46:'بلاديوم',47:'فضة',48:'كادميوم',50:'قصدير',51:'أنتيمون',52:'تيلوريوم',
53:'يود',54:'زينون',55:'سيزيوم',56:'باريوم',57:'لانثانم',58:'سيريوم',73:'تانتالم',74:'تنجستن',76:'أوزميوم',77:'إيريديوم',
78:'بلاتين',79:'ذهب',80:'زئبق',82:'رصاص',83:'بزموت',86:'رادون',88:'راديوم',92:'يورانيوم',94:'بلوتونيوم'};
const CAT_AR={'diatomic nonmetal':'لافلز','polyatomic nonmetal':'لافلز','noble gas':'غاز نبيل',
'alkali metal':'فلز قلوي','alkaline earth metal':'فلز قلوي أرضي','transition metal':'فلز انتقالي',
'post-transition metal':'فلز بعد انتقالي','metalloid':'شبه فلز','lanthanide':'لانثانيد','actinide':'أكتينيد','unknown':'غير معروف'};
const CAT_COL={'diatomic nonmetal':'#7dd3fc','polyatomic nonmetal':'#7dd3fc','noble gas':'#c4b5fd',
'alkali metal':'#ff6b35','alkaline earth metal':'#ffb27a','transition metal':'#ffd23f',
'post-transition metal':'#51cd94','metalloid':'#f9a8d4','lanthanide':'#a5d8ff','actinide':'#fca5a5','unknown':'#94a3b8'};
function elCard(e){
const ar=EL_AR[e[0]];
$('#tblInfo').innerHTML='<div class="elbig"><div class="elsym">'+e[1]+'</div>'+
'<div><div class="elname">'+(ar?ar+' — ':'')+e[2]+'</div>'+
'<div class="elmeta">العدد الذري: '+e[0]+' · الكتلة: '+e[3]+' · '+CAT_AR[e[4]]+' · مجموعة '+(e[5]||'-')+' · دورة '+e[6]+'</div></div></div>'+
'<div class="btnrow" style="margin-top:10px"><button class="btn go" id="elToBoard">حطي الرمز على السبورة</button>'+
'<button class="btn" id="elCardBtn">حطي بطاقة العنصر</button></div>';
$('#elToBoard').onclick=()=>{ insertSymbol(e[1]); toast(e[1]+' اتحط على السبورة'); };
$('#elCardBtn').onclick=()=>{
const t=(ar?ar+' ('+e[1]+')':'('+e[1]+')')+'\n'+e[0]+' · '+e[3];
pushFit({type:'text',text:t,x:(state.W/2-state.view.tx)/state.view.z-120,y:(state.H/2-state.view.ty)/state.view.z-60,color:'#E8D9A0',size:34});
render(); pushHistory(); $('#tableModal').classList.remove('open'); toast('البطاقة اتحطت');
};
}
function elCell(e,col,row){
const b=document.createElement('button');
b.className='elcell'; b.dataset.z=e[0];
b.style.gridColumn=col; b.style.gridRow=row;
b.style.borderColor=CAT_COL[e[4]]||'#94a3b8';
b.innerHTML='<span class="z">'+e[0]+'</span><b>'+e[1]+'</b><span class="m">'+e[3]+'</span>';
b.title=(EL_AR[e[0]]||e[2])+' — '+CAT_AR[e[4]]+' — '+e[3];
b.onclick=()=>elCard(e);
return b;
}
function buildTable(){
const g=$('#tblGrid'); if(!g||g.dataset.done) return;
g.dataset.done='1';
const FBLOCK={'lanthanide':[], 'actinide':[]};
ELS.forEach(e=>{
if(e[4]==='lanthanide'||e[4]==='actinide'){ FBLOCK[e[4]].push(e); return; }
if(e[5]<1||e[5]>18||e[6]<1||e[6]>7) return;
g.appendChild(elCell(e,e[5],e[6]));
});
const ph=(range,syms,row,cat)=>{
const b=document.createElement('button');
b.className='elph'; b.style.gridColumn=3; b.style.gridRow=row;
b.style.borderColor=CAT_COL[cat];
b.innerHTML='<span class="phr">'+range+'</span><b>'+syms+'</b>';
b.title=CAT_AR[cat]+' — '+range;
b.onclick=()=>{ toast(CAT_AR[cat]+': '+range); };
return b;
};
g.appendChild(ph('57–71','La–Lu',6,'lanthanide'));
g.appendChild(ph('89–103','Ac–Lr',7,'actinide'));
FBLOCK.lanthanide.forEach((e,i)=>g.appendChild(elCell(e,3+i,9)));
FBLOCK.actinide.forEach((e,i)=>g.appendChild(elCell(e,3+i,10)));
const la=document.createElement('div'); la.className='elnote';
la.textContent='الصفّين الأخيرين: اللانثانيدات (57–71) والأكتينيدات (89–103) — مكانهم في الجدول الرئيسي مكتوب 57–71 و89–103.';
g.parentNode.insertBefore(la,g.nextSibling);
}
$('#btnTable').onclick=()=>{ $('#tableModal').classList.add('open'); buildTable(); };
$('#tblClose').onclick=()=>$('#tableModal').classList.remove('open');
$('#tblSearch').addEventListener('input',e=>{
const q=e.target.value.trim().toLowerCase();
$$('#tblGrid .elcell').forEach(b=>{
const e2=ELS.find(x=>String(x[0])===b.dataset.z);
const hit=!q||String(e2[1]).toLowerCase().startsWith(q)||(EL_AR[e2[0]]||'').indexOf(q)>=0||e2[2].toLowerCase().startsWith(q);
b.style.opacity=hit?'1':'.18';
});
});
function boardPngUrl(){
const {dpr}=state, page=pg(), pr=pageRect(), W=pr.w, H=pr.h;
const out=document.createElement('canvas');
out.width=Math.round(W*dpr); out.height=Math.round(H*dpr);
const c=out.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0);
drawBackground(c,W,H,page.bg);
if(typeof drawBgImage==='function') drawBgImage(c,page);
if(typeof drawWatermark==='function') drawWatermark(c,W,H);
c.save(); c.beginPath(); c.rect(0,0,W,H); c.clip();
page.objects.forEach(o=>{ if(o.type==='curtain') return; if(!objectVisible(o)) return; drawObject(c,o); });
c.restore();
drawNotesTo(c);
return out.toDataURL('image/png');
}
function printBoard(){
closeEditorNow();
const url=boardPngUrl();
const w=window.open('','_blank');
if(!w){ toast('المتصفح منع فتح نافذة الطباعة'); return; }
const back=location.href.split('#')[0];
w.document.write('<html dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
'<title>Hanady\'s Biology Board — '+stamp()+'</title>'+
'<style>@page{size:landscape;margin:8mm}html,body{margin:0;background:#08222a}'+
'.pbar{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:10px;padding:10px 12px;background:#0d3540;border-bottom:2px solid #1d5b68}'+
'.pbar .back{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;background:#ffd23f;color:#08222a;border:0;border-radius:12px;padding:14px 16px;font:800 16px system-ui,Tahoma,Arial,sans-serif;cursor:pointer}'+
'.pbar .pr{background:#12434d;color:#51cd94;border:1.5px solid #51cd94;border-radius:12px;padding:13px 16px;font:800 14px system-ui,Tahoma,Arial,sans-serif;cursor:pointer}'+
'.pbar .x{width:48px;height:48px;display:flex;align-items:center;justify-content:center;background:#12434d;color:#dff6ef;border:1.5px solid #1d5b68;border-radius:12px;cursor:pointer}'+
'img{width:100%;height:auto;display:block;background:#fff}'+
'@media print{.pbar{display:none!important}}'+
'</style></head><body>'+
'<div class="pbar">'+
'<button class="back" id="pBack">رجوع للسبورة &#8594;</button>'+
'<button class="pr" id="pPrint">طباعة</button>'+
'<button class="x" id="pX" title="إغلاق">&#10005;</button>'+
'</div>'+
'<img id="pImg" src="'+url+'">'+
'<scr'+'ipt>'+
'var BACK='+JSON.stringify(back)+';'+
'function goBack(){ try{ if(window.opener&&!window.opener.closed){ window.close(); } }catch(e){}'+
'  setTimeout(function(){ try{ if(!window.closed){ location.replace(BACK); } }catch(e){} },180); }'+
'document.getElementById("pBack").onclick=goBack;'+
'document.getElementById("pX").onclick=goBack;'+
'document.getElementById("pPrint").onclick=function(){ try{ window.print(); }catch(e){} };'+
'document.getElementById("pImg").onload=function(){ setTimeout(function(){ try{ window.print(); }catch(e){} },350); };'+
'window.onbeforeprint=function(){};'+
'</scr'+'ipt>'+
'</body></html>');
w.document.close();
}
$('#btnPrint').onclick=printBoard;
Object.assign(window.BOARD,{buildTable,elCard,printBoard,boardPngUrl,ELS,EL_AR});
function parseFormula(f){
let i=0, out={};
function seq(endChar){
const res={};
while(i<f.length){
const ch=f[i];
if(endChar&&ch===endChar){ i++; return res; }
if(ch==='('||ch==='['){ i++; const inner=seq(ch==='('?')':']');
let num=''; while(i<f.length&&/[0-9]/.test(f[i])) num+=f[i++];
const k=num?parseInt(num,10):1;
Object.keys(inner).forEach(el=>res[el]=(res[el]||0)+inner[el]*k); continue; }
if(/[A-Z]/.test(ch)){
let sym=ch; i++;
while(i<f.length&&/[a-z]/.test(f[i])) sym+=f[i++];
let num=''; while(i<f.length&&/[0-9]/.test(f[i])) num+=f[i++];
res[sym]=(res[sym]||0)+(num?parseInt(num,10):1); continue;
}
i++;
}
return res;
}
out=seq(null);
return out;
}
function splitSide(s){ return s.split('+').map(x=>x.trim()).filter(Boolean); }
function parseEq(eq){
const m=eq.replace(/[→⇌=]/g,'->').split('->');
if(m.length!==2) return null;
return {left:splitSide(m[0]).map(sp=>({sp,f:parseFormula(sp.replace(/^\d+/,''))})),
right:splitSide(m[1]).map(sp=>({sp,f:parseFormula(sp.replace(/^\d+/,''))}))};
}
function countSide(list,coefs){
const tot={};
list.forEach((it,i)=>{
const c=coefs?coefs[i]:1;
Object.keys(it.f).forEach(el=>tot[el]=(tot[el]||0)+it.f[el]*c);
});
return tot;
}
function balanceReport(eq){
const p=parseEq(eq);
if(!p) return {ok:false,err:'اكتبي المعادلة بالشكل: H2 + O2 -> H2O'};
const L=countSide(p.left), R=countSide(p.right);
const els=Array.from(new Set(Object.keys(L).concat(Object.keys(R)))).sort();
const diff=els.map(el=>({el,l:L[el]||0,r:R[el]||0}));
return {ok:diff.every(d=>d.l===d.r), diff:diff, parsed:p};
}
function autoBalance(eq){
const p=parseEq(eq);
if(!p) return {err:'اكتبي المعادلة بالشكل: H2 + O2 -> H2O'};
const n=p.left.length, m=p.right.length;
if(n+m>5) return {err:'المعادلة كبيرة — ٥ مواد كحد أقصى (مثال: 2H2 + O2 -> 2H2O)'};
const els=Array.from(new Set([].concat(
...p.left.map(x=>Object.keys(x.f)),...p.right.map(x=>Object.keys(x.f))))).sort();
const coefs=new Array(n+m).fill(1);
const MAX=8;
let found=null;
(function rec(idx){
if(found) return;
if(idx===n+m){
const L=countSide(p.left,coefs.slice(0,n)), R=countSide(p.right,coefs.slice(n));
if(els.every(el=>(L[el]||0)===(R[el]||0))) found=coefs.slice();
return;
}
for(let c=1;c<=MAX;c++){ coefs[idx]=c; rec(idx+1); if(found) return; }
})(0);
if(!found) return {err:'مش لاقي معاملات صحيحة لحد ٨'};
const txtL=p.left.map((x,i)=>(found[i]>1?found[i]:'')+x.sp).join(' + ');
const txtR=p.right.map((x,i)=>(found[n+i]>1?found[n+i]:'')+x.sp).join(' + ');
return {coefs:found,text:txtL+' → '+txtR};
}
/* chemical formulas typed in the equation editor get the same auto-format as the text tool:
H2O -> H₂O , Ca(OH)2 -> Ca(OH)₂ , SO4-2 -> SO₄²⁻ . Plain math (x2, y1, 2/3) is left alone. */
function chemRun(str){
return String(str).split(/(\s+)/).map(t=>{
if(!t||/^\s+$/.test(t)) return t;
if(!/[A-Z]/.test(t)) return t;      // no element symbol here: leave math variables as typed
if(typeof fmtToken!=='function') return t;
return fmtToken(t);
}).join('');
}
function mathLayout(str){
let i=0;
function parseGroup(){
const items=[]; let buf='';
const flush=()=>{ if(buf){ items.push({t:'txt',s:chemRun(buf)}); buf=''; } };
while(i<str.length){
const ch=str[i];
if(ch==='}'){ i++; break; }
if(str.startsWith('\\frac',i)){
flush(); i+=5;
const a=readBraced(), b=readBraced();
items.push({t:'frac',a:mathLayout(a),b:mathLayout(b)}); continue;
}
if(str.startsWith('\\sqrt',i)){
flush(); i+=5;
const a=readBraced(); items.push({t:'sqrt',a:mathLayout(a)}); continue;
}
if(ch==='^'||ch==='_'){
flush(); i++; const g=readBraced(); items.push({t:ch==='^'?'sup':'sub',a:mathLayout(g)}); continue;
}
buf+=ch; i++;
}
flush(); return items;
}
function readBraced(){
if(str[i]==='{'){ i++; let d=1, s='';
while(i<str.length&&d>0){ if(str[i]==='{')d++; if(str[i]==='}'){d--; if(!d)break;} s+=str[i++]; }
i++; return s; }
return str[i++]||'';
}
return parseGroup();
}
function measureMath(items,fs,ctx){
let w=0,h=fs*1.2,d=fs*0.32;
items.forEach(it=>{
if(it.t==='txt'){ ctx.font=fs+'px '+FONT; w+=ctx.measureText(it.s).width; }
else if(it.t==='frac'){ const a=measureMath(it.a,fs*0.85,ctx), b=measureMath(it.b,fs*0.85,ctx);
w+=Math.max(a.w,b.w)+10; h=Math.max(h,a.h+b.h+6); d=Math.max(d,b.h+4); }
else if(it.t==='sqrt'){ const a=measureMath(it.a,fs,ctx); w+=a.w+16; h=Math.max(h,a.h+6); }
else { const a=measureMath(it.a,fs*0.7,ctx); w+=a.w+2; if(it.t==='sup') h=Math.max(h,a.h+fs*0.45); }
});
return {w:w,h:h,d:d};
}
function drawMath(ctx,items,x,y,fs){ /* y = baseline */
items.forEach(it=>{
if(it.t==='txt'){ ctx.font=fs+'px '+FONT; ctx.textBaseline='alphabetic'; ctx.fillText(it.s,x,y);
x+=ctx.measureText(it.s).width; return; }
if(it.t==='frac'){
const a=measureMath(it.a,fs*0.85,ctx), b=measureMath(it.b,fs*0.85,ctx);
const w=Math.max(a.w,b.w)+10;
drawMath(ctx,it.a,x+(w-a.w)/2,y-a.h-4,fs*0.85);
ctx.beginPath(); ctx.moveTo(x+2,y-4); ctx.lineTo(x+w-2,y-4); ctx.lineWidth=Math.max(1.4,fs*0.06); ctx.stroke();
drawMath(ctx,it.b,x+(w-b.w)/2,y+b.h+2,fs*0.85);
x+=w; return;
}
if(it.t==='sqrt'){
const a=measureMath(it.a,fs,ctx);
ctx.beginPath();
ctx.moveTo(x,y-fs*0.1); ctx.lineTo(x+5,y+4); ctx.lineTo(x+10,y-a.h+2);
ctx.lineTo(x+a.w+14,y-a.h+2); ctx.lineWidth=Math.max(1.4,fs*0.06); ctx.stroke();
drawMath(ctx,it.a,x+12,y,fs);
x+=a.w+16; return;
}
if(it.t==='sup'){ const a=measureMath(it.a,fs*0.7,ctx); drawMath(ctx,it.a,x,y-fs*0.45,fs*0.7); x+=a.w+2; return; }
if(it.t==='sub'){ const a=measureMath(it.a,fs*0.7,ctx); drawMath(ctx,it.a,x,y+fs*0.3,fs*0.7); x+=a.w+2; return; }
});
}
function renderEquation(cv,str,fs){
const c=cv.getContext('2d');
c.setTransform(1,0,0,1,0,0);
const items=mathLayout(str||'');
const m=measureMath(items,fs||48,c);
const W=Math.max(320,m.w+40), H=Math.max(120,m.h+m.d+40);
cv.width=W*2; cv.height=H*2; cv.style.width=W+'px'; cv.style.height=H+'px';
c.setTransform(2,0,0,2,0,0);
c.clearRect(0,0,W,H);
c.fillStyle='#0b2a33'; c.fillRect(0,0,W,H);
c.fillStyle='#e8f6f2'; c.strokeStyle='#e8f6f2';
c.direction='ltr'; c.textAlign='left';
drawMath(c,items,20,20+m.h,fs||48);
return {W:W,H:H};
}
function eqInsert(snippet){
const ta=$('#eqInput'); if(!ta) return;
const p=ta.selectionStart, e=ta.selectionEnd;
ta.setRangeText(snippet,p,e,'end'); ta.focus(); eqPreview();
}
function eqPreview(){ const cv=$('#eqCanvas'); if(!cv) return; renderEquation(cv,$('#eqInput').value||'',46); }
$('#btnEq').onclick=()=>{ $('#eqModal').classList.add('open'); eqPreview(); };
$('#eqClose').onclick=()=>$('#eqModal').classList.remove('open');
$$('.etab').forEach(t=>t.onclick=()=>{
$$('.etab').forEach(x=>x.classList.remove('active'));
$$('.epane').forEach(x=>x.classList.remove('active'));
t.classList.add('active'); $('#'+t.dataset.ep).classList.add('active');
if(t.dataset.ep==='epEditor') eqPreview();
});
$('#eqInput').addEventListener('input',eqPreview);
$$('[data-ins]').forEach(b=>b.onclick=()=>eqInsert(b.dataset.ins));
function eqToBoard(){
const cv=$('#eqCanvas'); if(!cv) return;
const url=cv.toDataURL('image/png');
const im=new Image();
im.onload=()=>{
IMG_CACHE[url]=im;
const v=state.view, w=cv.width/2, h=cv.height/2;
const x=(state.W/2-v.tx)/v.z-w/2, y=(state.H/2-v.ty)/v.z-h/2;
pushFit({type:'image',src:url,x:x,y:y,w:w,h:h});
render(); pushHistory(); $('#eqModal').classList.remove('open'); toast('المعادلة اتحطت على السبورة');
};
im.src=url;
}
$('#eqToBoard').onclick=eqToBoard;
$('#balCheck').onclick=()=>{
const eq=$('#balInput').value;
const r=balanceReport(eq);
const out=$('#balOut');
if(r.err){ out.innerHTML='<div class="gmsg no">'+r.err+'</div>'; return; }
const rows=r.diff.map(d=>'<div class="balrow"><span>'+d.el+'</span>'+
'<b class="'+(d.l===d.r?'ok':'no')+'">'+d.l+'</b><span class="vs">مقابل</span>'+
'<b class="'+(d.l===d.r?'ok':'no')+'">'+d.r+'</b></div>').join('');
out.innerHTML='<div class="gmsg '+(r.ok?'ok':'no')+'">'+(r.ok?'المعادلة موزونة ✓':'مش موزونة — الأرقام الحمرا هي اللي مش متساوية')+'</div>'+rows;
};
$('#balAuto').onclick=()=>{
const eq=$('#balInput').value;
const r=autoBalance(eq);
const out=$('#balOut');
if(!r||r.err){ out.innerHTML='<div class="gmsg no">'+((r&&r.err)||'مش قادر')+'</div>'; return; }
out.innerHTML='<div class="gmsg ok">المعادلة الموزونة:</div><div class="baleq">'+r.text+'</div>';
};
$('#balToBoard').onclick=()=>{
const eq=$('#balInput').value;
const r=autoBalance(eq);
const txt=(r&&r.text)?r.text:eq;
insertSymbol(typeof fmtChem==='function'?fmtChem(txt):txt);
$('#eqModal').classList.remove('open');
toast('المعادلة اتحطت كنص على السبورة');
};
Object.assign(window.BOARD,{parseFormula,parseEq,balanceReport,autoBalance,mathLayout,renderEquation,eqToBoard});
/* The board stays one offline file: PeerJS is inlined above as #peerLib and only loaded
when the teacher turns this on. Nothing here runs unless she asks for it. */
const STUD={on:false, code:'', peer:null, locked:false, conns:new Map(), focus:null,
dirty:false, starting:false, libFailed:false};
const STUD_SILENT_MS=18000, STUD_TICK_MS=2000;
const STUD_CODE_KEY='hanady_lesson_code';
const STUD_LINK_KEY='hanady_student_link';
let studTimer=null;
const ASK={hands:[],asks:[],balOk:true};
const MIR={on:true, lastRev:-1, lastAt:0, timer:null, bytes:0, sent:0};
function mirPlan(){
const n=[...STUD.conns.values()].filter(x=>x.live).length;
if(n<=3) return {w:1000,q:0.58,ms:700};
if(n<=8) return {w:820,q:0.5,ms:900};
if(n<=15) return {w:680,q:0.45,ms:1200};
return {w:520,q:0.4,ms:1600};
}
function studMirrorShot(maxW,q){
const page=pg(); if(!page) return '';
const W=state.W, H=state.H;
const sc=Math.min(1,maxW/Math.max(1,W));
const out=document.createElement('canvas');
out.width=Math.max(2,Math.round(W*sc)); out.height=Math.max(2,Math.round(H*sc));
const c=out.getContext('2d');
c.setTransform(sc,0,0,sc,0,0);
drawBackground(c,W,H,page.bg);
if(typeof drawBgImage==='function') drawBgImage(c,page);
if(typeof drawWatermark==='function') drawWatermark(c,W,H);
c.save(); c.beginPath(); c.rect(0,0,W,H); c.clip();
window.__mirroring=true;
try{
page.objects.forEach(o=>{ if(o.type==='curtain') return;
if(o.type==='image'&&o.share!==true) return;   /* الصور بتفضل خاصة لحد ما تشاركيها */
if(typeof objectVisible==='function'&&!objectVisible(o)) return; drawObject(c,o); });
} finally { window.__mirroring=false; }
c.restore();
drawNotesTo(c);
return out.toDataURL('image/jpeg',q);
}
function studMediaPayload(){
try{
const m=(typeof mediaDoc==='function')?mediaDoc():null;
if(!m||m.share!==true) return null;
const W=state.W||1, H=state.H||1;
let name=m.name||'';
if(!name){
if(m.kind==='pdf') name='كتاب PDF'+(m.page?(' — صفحة '+m.page):'');
else if(m.kind==='pdframe') name='كتاب PDF';
else if(m.kind==='video') name='فيديو';
else name='ملف';
}
const src=String(m.src||'');
const url=/^https?:\/\//i.test(src)?src:'';
const cl=(v)=>Math.max(0,Math.min(1,v));
const fx=cl(m.x/W), fy=cl(m.y/H);
return {fx:+fx.toFixed(4), fy:+fy.toFixed(4), fw:+(cl(m.w/W)).toFixed(4), fh:+(cl(m.h/H)).toFixed(4),
kind:m.kind||'file', name:String(name).slice(0,60), url:url};
}catch(e){ return null; }
}
function studGotLost(st){
try{ st.lost=(st.lost||0)+1; }catch(e){}
const n=(st&&st.num)?('طالب رقم '+st.num):'طالب';
toast(n+' مش فاهم — ممكن تسأليه');
studRenderList&&studRenderList();
const chip=document.getElementById('studStat');
if(chip){ chip.textContent='إشارة: '+n+' مش فاهم'; }
}
function studGotBalance(st,eq){
try{
let m=document.getElementById('balChip');
if(!m){
m=document.createElement('div'); m.id='balChip';
m.style.cssText='position:fixed; left:50%; transform:translateX(-50%); bottom:96px; z-index:70; display:flex; gap:8px; align-items:center;'+
'background:#0b2a33; border:1px solid rgba(155,231,196,.4); border-radius:14px; padding:10px 12px; box-shadow:0 12px 30px rgba(0,0,0,.5);'+
'font:800 12px system-ui,Tahoma,Arial,sans-serif; color:#dff6ef; max-width:calc(100vw - 24px)';
document.body.appendChild(m);
}
m.innerHTML='<span style="direction:ltr">'+String(eq).slice(0,40)+'</span>';
const b=document.createElement('button');
b.textContent='حطيها على السبورة';
b.style.cssText='border:0; border-radius:9px; padding:8px 12px; background:#ffd23f; color:#08222a; font:800 12px system-ui,Tahoma,Arial,sans-serif';
b.onclick=()=>{
try{
pushFit({type:'text',text:eq,x:0,y:0,color:'#E8D9A0',size:40});
render(); pushHistory(); m.remove();
toast('المعادلة اتحطت على السبورة');
}catch(e){ toast('مش قادر أحطها'); }
};
m.appendChild(b);
const x=document.createElement('button');
x.textContent='×';
x.style.cssText='border:0; border-radius:8px; padding:8px 10px; background:rgba(255,255,255,.1); color:#dff6ef; font:800 12px system-ui';
x.onclick=()=>m.remove();
m.appendChild(x);
toast('طالب وزّن معادلة — دوسي «حطيها على السبورة»');
}catch(e){ console.warn('balance chip',e); }
}
function askRender(){
const box=document.getElementById('askPanel'); if(!box) return;
const hands=ASK.hands, asks=ASK.asks;
if(!hands.length&&!asks.length){ box.style.display='none'; box.innerHTML=''; return; }
box.style.display='block';
let html='';
if(hands.length){
html+='<div class="askttl">إيدين مرفوعة ('+hands.length+')</div>';
hands.forEach((h,i)=>{ html+='<div class="askrow"><span>طالب رقم '+h.num+'</span><button data-h="'+i+'" class="askmini">تم</button></div>'; });
}
if(asks.length){
html+='<div class="askttl">أسئلة ('+asks.length+')</div>';
asks.forEach((a,i)=>{ html+='<div class="askrow"><span>طالب رقم '+a.num+': '+a.q.replace(/[<>]/g,'')+'</span><button data-q="'+i+'" class="askmini">تم</button></div>'; });
}
box.innerHTML=html;
box.querySelectorAll('[data-h]').forEach(b=>b.onclick=()=>{ ASK.hands.splice(+b.dataset.h,1); askRender(); });
box.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{ ASK.asks.splice(+b.dataset.q,1); askRender(); });
}
function studGotHand(st,up){
const num=(st&&st.num)||0;
ASK.hands=ASK.hands.filter(h=>h.num!==num);
if(up) ASK.hands.push({num:num,at:Date.now()});
askRender();
try{ toast(up?('طالب رقم '+num+' رفع إيده'):('طالب رقم '+num+' نزّل إيده')); }catch(e){}
}
function studGotAsk(st,q){
const num=(st&&st.num)||0;
ASK.asks.push({num:num,q:q,at:Date.now()});
askRender();
try{ toast('سؤال من طالب رقم '+num); }catch(e){}
}
function studBalSet(v){
ASK.balOk=!!v;
const b=document.getElementById('studBal');
if(b){ b.textContent='نموذج الموازنة للطلاب: '+(ASK.balOk?'مفتوح':'مقفول');
b.classList.toggle('on',ASK.balOk); }
studBroadcast({t:'bal',ok:ASK.balOk});
try{ toast(ASK.balOk?'الطلاب يقدروا يستخدموا نموذج الموازنة':'نموذج الموازنة مقفول للطلاب'); }catch(e){}
}
function studMirrorSend(){
if(!MIR.on||!STUD.on) return;
const live=[...STUD.conns.values()].filter(x=>x.live);
if(!live.length) return;
const plan=mirPlan();
let img=studMirrorShot(plan.w,plan.q);
if(img.length>240000) img=studMirrorShot(Math.round(plan.w*0.7),Math.max(0.32,plan.q-0.1));
MIR.bytes=img.length; MIR.sent++;
const md=studMediaPayload();
live.forEach(st=>{ try{ st.conn.send({t:'mirror',img:img,ar:state.W/Math.max(1,state.H),media:md}); }catch(e){} });
MIR.lastRev=state.rev||0; MIR.lastAt=Date.now();
}
function studMirrorStart(){
if(MIR.timer) return;
MIR.timer=setInterval(()=>{
if(!MIR.on||!STUD.on) return;
if(![...STUD.conns.values()].some(x=>x.live)) return;
const plan=mirPlan();
if(Date.now()-MIR.lastAt<plan.ms) return;
if((state.rev||0)===MIR.lastRev) return;
try{ studMirrorSend(); }catch(e){ console.warn('mirror',e); }
},250);
}
function studMirrorStop(){ if(MIR.timer){ clearInterval(MIR.timer); MIR.timer=null; } }
function studMirrorSet(v){
MIR.on=!!v;
const b=$('#studMirror'); if(b) b.classList.toggle('on',MIR.on);
studBroadcast({t:'mirror',off:!MIR.on});
if(MIR.on){ MIR.lastRev=-1; studMirrorSend(); }
toast(MIR.on?'الطلاب هيشوفوا السبورة':'الطلاب مش هيشوفوا السبورة');
}
function studBroadcast(m){
STUD.conns.forEach(st=>{ if(st.live){ try{ st.conn.send(m); }catch(e){} } });
}
const STUD_COLORS=['#E8D9A0','#9CC5A8','#A8CBD6','#D8A7C0','#B9AEDD','#C97B4A','#F5EFDC','#1F3A5F','#F2F6F5','#3E6B4A'];
let studColorIx=0;
function studSavedCode(){ try{ return localStorage.getItem(STUD_CODE_KEY)||''; }catch(e){ return ''; } }
function studSaveCode(c){ try{ localStorage.setItem(STUD_CODE_KEY,c); }catch(e){} }
function studClearCode(){ try{ localStorage.removeItem(STUD_CODE_KEY); }catch(e){} }
function studSavedLink(){ try{ return localStorage.getItem(STUD_LINK_KEY)||''; }catch(e){ return ''; } }
function studSaveLink(v){ try{ localStorage.setItem(STUD_LINK_KEY,v); }catch(e){} }
function ensureQrLib(){
if(window.qrcode) return Promise.resolve(true);
return new Promise((res,rej)=>{
const el=document.getElementById('qrLib');
const src=((el&&el.getAttribute('data-external'))||'qrlib.js')+'?v='+(window.SB_VER||'0');
const sc=document.createElement('script');
sc.src=src;
sc.onload=()=>window.qrcode?res(true):rej(new Error('مكتبة الـQR مش عايزة تحمّل'));
sc.onerror=()=>{
if(el&&el.textContent&&el.textContent.length>2000){
try{
const url=URL.createObjectURL(new Blob([el.textContent],{type:'text/javascript'}));
const s2=document.createElement('script'); s2.src=url;
s2.onload=()=>res(true); s2.onerror=()=>rej(new Error('مكتبة الـQR مش عايزة تحمّل'));
document.head.appendChild(s2); return;
}catch(e){}
}
rej(new Error('مكتبة الـQR مش عايزة تحمّل'));
};
document.head.appendChild(sc);
});
}
const STUD_PAGE_DEFAULT='https://hanady-ahmed.github.io/science-board/student.html';
function fixStudentUrl(u){
const t=String(u||'').trim();
if(!t) return '';
return t.replace(/student-board\.html/gi,'student.html');
}
function studPageUrl(){
const saved=fixStudentUrl(studSavedLink());
if(saved) return saved;
try{
const u=new URL(location.href);
if(u.protocol==='file:'){
u.hash=''; u.search='';
u.pathname=u.pathname.replace(/[^/]*$/,'student.html');
return u.href;
}
if(u.protocol==='http:'||u.protocol==='https:'){
u.hash=''; u.search='';
u.pathname=u.pathname.replace(/[^/]*$/,'student.html');
return u.href;
}
}catch(e){}
return STUD_PAGE_DEFAULT;
}
function studQrTarget(){
const base=studPageUrl();
if(!base||!STUD.code) return '';
return base+(base.indexOf('?')>=0?'&':'?')+'code='+STUD.code;
}
async function studRenderQr(){
const box=$('#studQr'), note=$('#studQrNote');
if(!box) return;
const target=studQrTarget();
if(!target){ box.innerHTML=''; if(note) note.textContent=''; return; }
try{
await ensureQrLib();
const qr=window.qrcode(0,'M');
qr.addData(target);
qr.make();
box.innerHTML=qr.createSvgTag({cellSize:4,margin:1,scalable:true});
}catch(e){
box.innerHTML='';
if(note){ note.textContent='مش قادرة أعمل كود QR دلوقتي — استخدمي الكود المكتوب.'; note.className='studqr-note bad'; }
return;
}
if(note){
const isFile=target.indexOf('file:')===0;
note.className='studqr-note'+(isFile?' bad':'');
note.textContent=isFile
? 'الـQR ده على ملف جوّه جهازك (file://) — ينفع تجربة بس، الطلاب مش هيقدروا يفتحوه. حطي لينك صفحة الطالب فوق عشان يشتغل معاهم.'
: 'الطلاب يصوّروا الـQR بالكاميرا فيفتح لهم صفحة الطالب بالكود جاهز.';
}
}
function studNewCode(){ let c=''; for(let i=0;i<4;i++) c+=Math.floor(Math.random()*10); return c; }
function studPeerId(code){ return 'hn-sci-'+code; }
function studNextNum(){
const used=new Set([...STUD.conns.values()].map(x=>x.num).filter(Boolean));
let n=1; while(used.has(n)) n++; return n;
}
function studNextColor(){ const c=STUD_COLORS[studColorIx%STUD_COLORS.length]; studColorIx++; return c; }
function studSay(msg,bad){
const el=$('#studStat'); if(!el) return;
el.textContent=msg; el.className='studstat'+(bad?' bad':'');
}
const PEER_SOURCES=[
'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js',
'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js',
'https://cdnjs.cloudflare.com/ajax/libs/peerjs/1.5.4/peerjs.min.js'
];
function loadScriptOnce(url){
return new Promise((res,rej)=>{
const s=document.createElement('script');
s.src=url; s.onload=()=>res(true); s.onerror=()=>rej(new Error('failed '+url));
document.head.appendChild(s);
});
}
async function ensurePeerLib(){
if(window.Peer) return true;
const inline=document.getElementById('peerLib');
if(inline&&inline.textContent.trim().length>1000){
const url=URL.createObjectURL(new Blob([inline.textContent],{type:'text/javascript'}));
await loadScriptOnce(url);
if(window.Peer) return true;
}
let last=null;
for(const src of PEER_SOURCES){
try{ await loadScriptOnce(src); if(window.Peer) return true; }catch(e){ last=e; }
}
throw new Error('مكتبة الاتصال مش عايزة تحمّل'+(last?' — جرّبي تاني':''));
}
function studDirty(){ if(STUD.dirty) return; STUD.dirty=true;
requestAnimationFrame(()=>{ STUD.dirty=false; try{ render(); }catch(e){} }); }
const SB_ICE=[
{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']},
{urls:['stun:global.stun.twilio.com:3478']},
{urls:'turn:openrelay.metered.ca:80',username:'openrelayproject',credential:'openrelayproject'},
{urls:'turn:openrelay.metered.ca:443',username:'openrelayproject',credential:'openrelayproject'},
{urls:'turn:openrelay.metered.ca:443?transport=tcp',username:'openrelayproject',credential:'openrelayproject'},
{urls:'turns:openrelay.metered.ca:443?transport=tcp',username:'openrelayproject',credential:'openrelayproject'}
];
function studCreatePeer(code,attempt){
attempt=attempt||1;
return new Promise((resolve,reject)=>{
let done=false;
let peer;
try{ peer=new Peer(studPeerId(code),{debug:2,config:{iceServers:SB_ICE,iceCandidatePoolSize:4}}); }
catch(e){ return reject(e); }
const t=setTimeout(()=>{ if(done) return; done=true; try{peer.destroy();}catch(e){}
reject(new Error('السيرفر مش بيرد')); },16000);
peer.on('open',()=>{ if(done) return; done=true; clearTimeout(t); resolve(peer); });
peer.on('connection',c=>studAccept(c));
peer.on('disconnected',()=>{ if(STUD.peer&&STUD.peer===peer){ try{peer.reconnect();}catch(e){} } });
peer.on('error',err=>{
const type=(err&&err.type)||'';
if(!done){
done=true; clearTimeout(t); try{peer.destroy();}catch(e){}
if(type==='unavailable-id'&&attempt<4){ studCreatePeer(studNewCode(),attempt+1).then(resolve,reject); return; }
if(type==='browser-incompatible') return reject(new Error('المتصفح مش بيدعم الاتصال المباشر'));
if(type==='network'||type==='server-error'||type==='socket-error'||type==='socket-closed')
return reject(new Error('سيرفر الاتصال مش متاح'));
return reject(err instanceof Error?err:new Error('مشكلة في الاتصال: '+type));
}
if(type==='network'||type==='server-error'||type==='socket-error'){
studSay('الاتصال بالسيرفر اتقطع — السبورة شغالة عادي، والطلاب اللي متوصلين بيفضلوا زي ما هم.',true);
}
});
});
}
function studPrepCode(){
try{
if(STUD.on) return STUD.code;
if(!STUD.code){ const c=(typeof studSavedCode==='function'&&studSavedCode())||studNewCode(); STUD.code=c; try{ studSaveCode(c); }catch(e){} }
const el=document.getElementById('studCode'); if(el) el.textContent=STUD.code;
const lk=document.getElementById('studLink'); if(lk&&!String(lk.value||'').trim()) lk.value=studPageUrl();
if(typeof studRenderQr==='function') studRenderQr();
return STUD.code;
}catch(e){ console.warn('studPrep',e&&e.message); return ''; }
}
try{ window.SB_STUD_PREP=studPrepCode; setTimeout(function(){ try{ studPrepCode(); }catch(e){} }, 2200); }catch(e){}
async function studStart(){
if(STUD.on||STUD.starting) return;
studPrepCode();
STUD.starting=true;
$('#studToggle').disabled=true;
studSay('بجرّب أفتح غرفة للطلاب…');
try{
if(!navigator.onLine) throw new Error('مفيش نت على الجهاز');
await ensurePeerLib();
const saved=studSavedCode();
const code=saved||studNewCode();
const peer=await studCreatePeer(code,1);
STUD.peer=peer; STUD.code=peer.id.replace('hn-sci-',''); STUD.on=true; STUD.locked=false;
studSaveCode(STUD.code);
$('#studCode').textContent=STUD.code;
$('#studBox').style.display='';
$('#studToggle').textContent='اقفلي استقبال الطلاب';
$('#studToggle').classList.add('on');
$('#studLock').disabled=false; $('#studLock').textContent='قفلي الكتابة';
studSay('الغرفة جاهزة — مستنية الطلاب يكتبوا الكود '+STUD.code,false);
$('#studLink').value=studPageUrl();
console.warn('[stud] room ready, code =', STUD.code, 'peer id =', STUD.peer&&STUD.peer.id);
studRenderQr();
studMirrorStart();
studRenderList();
}catch(e){
const m=(e&&e.message)||'مش قادرة أفتح الغرفة';
studSay('مش قادرة أفتح غرفة الطلاب: '+m+'. السبورة شغالة عادي من غير الطلاب — جرّبي تاني بعد شوية.',true);
}finally{
STUD.starting=false;
$('#studToggle').disabled=false;
}
}
function studStop(){
if(!STUD.on) return;
STUD.conns.forEach(st=>{ try{ st.conn.send({t:'bye'}); }catch(e){} try{ st.conn.close(); }catch(e){} });
STUD.conns.clear();
try{ STUD.peer&&STUD.peer.destroy(); }catch(e){}
studStopHeartbeat(); studMirrorStop();
STUD.peer=null; STUD.on=false; STUD.code=''; STUD.locked=false; STUD.focus=null;
studFocusChip();
$('#studBox').style.display='none';
$('#studToggle').textContent='اسمحي للطلاب بالكتابة';
$('#studToggle').classList.remove('on');
$('#studLock').disabled=true;
studSay('الطلاب اتقفلوا. السبورة شغالة عادي.',false);
studRenderList(); render();
}
function studAccept(conn){
const sid=conn.peer;
console.warn('[stud] incoming connection from', sid, 'open =', conn.open);
conn.on('open',()=>console.warn('[stud] conn open with', sid));
try{ const pc=conn.peerConnection; if(pc){ pc.oniceconnectionstatechange=()=>console.warn('[stud] iceConnectionState =', pc.iceConnectionState); pc.onconnectionstatechange=()=>console.warn('[stud] connectionState =', pc.connectionState); } }catch(e){}
const st={sid:sid, conn:conn, num:studNextNum(), name:'', color:studNextColor(), stars:0,
live:true, lost:false, lastSeen:Date.now(), ready:false, strokes:new Map(), joined:Date.now()};
st.name='طالب '+st.num;
STUD.conns.set(sid,st);
conn.on('data',d=>{ try{ studOnData(st,d); }catch(e){ console.warn('stud data',e); } });
conn.on('close',()=>{ console.warn('[stud] conn closed with', sid, 'after', Math.round((Date.now()-st.joined)/1000)+'s'); st.live=false; st.lost=false; studRenderList(); studSay(studSummary(),false); studCheckFocus(); studFocusChip(); });
conn.on('error',(e)=>{ console.warn('[stud] conn error with', sid, e&&e.type||e&&e.message||e); st.live=false; studRenderList(); });
try{ conn.send({t:'hello',locked:STUD.locked,color:st.color,name:st.name,mirror:MIR.on,balOk:ASK.balOk,ar:state.W/Math.max(1,state.H)}); }catch(e){}
studStartHeartbeat(); studMirrorStart();
setTimeout(()=>{ if(st.live&&MIR.on){ try{ st.conn.send({t:'mirror',img:studMirrorShot(mirPlan().w,mirPlan().q),ar:state.W/Math.max(1,state.H),media:studMediaPayload()}); }catch(e){} } },600);
studRenderList(); studSay(studSummary(),false);
}
function studSummary(){
const all=[...STUD.conns.values()];
if(!all.length) return 'الغرفة جاهزة — مستنية الطلاب يكتبوا الكود '+STUD.code;
const live=all.filter(s=>s.live).length;
const lost=all.filter(s=>!s.live&&s.lost).length;
return live+' طالب متوصل من '+all.length+' جرّبوا الدخول'+(lost?' — '+lost+' النت عنده وقع':'');
}
function studStartHeartbeat(){
if(studTimer) return;
studTimer=setInterval(()=>{
const now=Date.now();
let changed=false;
STUD.conns.forEach(st=>{
if(st.conn&&st.conn.open){ try{ st.conn.send({t:'ping'}); }catch(e){} }
if(st.live&&now-(st.lastSeen||st.joined)>STUD_SILENT_MS){
st.live=false; st.lost=true; changed=true;
}
});
if(changed){ studRenderList(); studSay(studSummary(),false); studCheckFocus(); }
},STUD_TICK_MS);
}
function studStopHeartbeat(){ if(studTimer){ clearInterval(studTimer); studTimer=null; } }
function studFocusChip(){
const el=$('#focusChip'); if(!el) return;
const st=STUD.focus?STUD.conns.get(STUD.focus):null;
if(!st||!STUD.focus){ STUD.focus=null; el.style.display='none'; return; }
el.innerHTML='بتشوفي كتابة <b>'+st.name+'</b> بس — دوسي هنا للكل';
el.style.display='block';
}
function studCheckFocus(){
if(!STUD.focus) return;
const st=STUD.conns.get(STUD.focus);
if(!st||!st.live){
STUD.focus=null; studFocusChip(); render(); studRenderList();
}
}
function studOnData(st,d){
if(d&&d.t==='lost'){ studGotLost(st); return; }
if(d&&d.t==='balance'&&d.eq){ studGotBalance(st,d.eq); return; }
if(d&&d.t==='hand'){ studGotHand(st,!!d.up); return; }
if(d&&d.t==='ask'&&d.q){ studGotAsk(st,String(d.q).slice(0,160)); return; }
if(!d||typeof d!=='object') return;
st.lastSeen=Date.now();
if(!st.live){ st.live=true; st.lost=false; studRenderList(); studSay(studSummary(),false); }
if(d.t==='ping'){ try{ st.conn.send({t:'pong'}); }catch(e){} return; }
if(d.t==='pong') return;
if(d.t==='who'&&d.name){ st.realName=String(d.name).trim().slice(0,24); studNameToRoster(st); studRenderList(); return; }
if(d.t==='hi'){
st.ready=true; st.live=true;
if(d.name){ st.realName=String(d.name).trim().slice(0,24); studNameToRoster(st); }
[...STUD.conns.values()].forEach(o=>{
if(o!==st&&!o.live&&o.name===st.name){ try{ o.conn.close(); }catch(e){} STUD.conns.delete(o.sid); }
});
try{ st.conn.send({t:'hello',locked:STUD.locked,color:st.color,name:st.name,balOk:ASK.balOk,ar:state.W/Math.max(1,state.H)}); }catch(e){}
studRenderList(); studSay(studSummary(),false); return;
}
if(!st.ready){ st.ready=true; }
const page=pg(); if(!page) return;
const W=state.W, H=state.H;
if(d.t==='begin'){
const o={type:'stroke', tool:'pen', color:d.color||st.color, size:Math.max(1,Math.min(40,(d.sw||0.004)*W)),
points:[], owner:st.sid, soid:String(d.id||''), student:st.name};
page.objects.push(o); st.strokes.set(o.soid,o); studDirty(); return;
}
if(d.t==='pts'){
const o=st.strokes.get(String(d.id||'')); if(!o) return;
(d.p||[]).forEach(pp=>{ o.points.push({x:pp[0]*W, y:pp[1]*H}); });
studDirty(); return;
}
if(d.t==='end'){ pushHistory(); studDirty(); return; }
if(d.t==='del'){
const ids=(d.ids||[]).map(String);
page.objects=page.objects.filter(o=>!(o.owner===st.sid&&ids.indexOf(o.soid)>=0));
ids.forEach(i=>st.strokes.delete(i));
pg().objects=page.objects; pushHistory(); studDirty(); return;
}
if(d.t==='clear'){ studWipe(st.sid,true); return; }
}
function studWipe(sid,quiet){
const page=pg(); if(!page) return;
const before=page.objects.length;
page.objects=page.objects.filter(o=>o.owner!==sid);
if(page.objects.length!==before){ pushHistory(); studDirty(); }
const st=STUD.conns.get(sid); if(st) st.strokes.clear();
if(STUD.focus===sid){ STUD.focus=null; studFocusChip(); render(); }
if(!quiet) toast('اتمسحت كتابة الطالب');
}
function studRename(sid){
const st=STUD.conns.get(sid); if(!st) return;
const nm=prompt('اسم الطالب',st.name);
if(nm===null) return;
const clean=String(nm).trim().slice(0,24);
if(!clean) return;
st.name=clean;
try{ st.conn.send({t:'name',name:clean}); }catch(e){}
studRenderList(); studFocusChip(); toast('بقى اسمه '+clean);
}
function studStar(sid){
const st=STUD.conns.get(sid); if(!st) return;
st.stars=(st.stars||0)+1;
try{ st.conn.send({t:'star',n:st.stars}); }catch(e){}
studRenderList();
toast('نجمة لـ '+st.name);
}
function studFocus(sid){
STUD.focus=(STUD.focus===sid)?null:sid;
render(); studRenderList(); studFocusChip();
}
function studLock(v){
STUD.locked=(v===undefined)?!STUD.locked:!!v;
STUD.conns.forEach(st=>{ try{ st.conn.send({t:'lock',v:STUD.locked}); }catch(e){} });
$('#studLock').textContent=STUD.locked?'افتحي الكتابة تاني':'قفلي الكتابة';
$('#studLock').classList.toggle('on',STUD.locked);
toast(STUD.locked?'الكتابة عند الطلاب اتقفلت':'الكتابة اتفتحت للطلاب');
}
function studNameToRoster(st){
if(!st||!st.realName) return;
const box=document.getElementById('namesBox'); if(!box) return;
const cur=box.value.split('\n').map(function(x){ return x.trim(); }).filter(Boolean);
if(cur.indexOf(st.realName)>=0){ st.rosterName=st.realName; return; }
let nm=st.realName, i=2;
while(cur.indexOf(nm)>=0){ nm=st.realName+' ('+(i++)+')'; }
cur.push(nm);
box.value=cur.join('\n');
st.rosterName=nm;
try{ if(typeof syncNames==='function') syncNames(); }catch(e){}
try{ if(typeof renderNamesCount==='function') renderNamesCount(); }catch(e){}
}
function studRenderList(){
const box=$('#studList'); if(!box) return;
const all=[...STUD.conns.values()].sort((a,b)=>a.joined-b.joined);
if(!all.length){ box.innerHTML='<div class="studempty">مفيش طلاب دخلوا لسه.</div>'; return; }
const seen={};
all.forEach(st=>{ const k=(st.realName||st.name); seen[k]=(seen[k]||0)+1; });
const used={};
box.innerHTML=all.map(st=>{
const focus=(STUD.focus===st.sid);
let label=(st.realName||st.name);
const key=(st.realName||st.name);
if(seen[key]>1){ used[key]=(used[key]||0)+1; label=key+' '+used[key]; }
return '<div class="strow'+(st.live?'':' off')+(focus?' focus':'')+'">'+
'<span class="sdot" style="background:'+st.color+'"></span>'+
'<b>'+label.replace(/[<>&]/g,'')+'</b>'+
'<span class="sstate">'+(st.live?'متوصل':(st.lost?'النت وقع':'خرج'))+'</span>'+
(st.stars?'<span class="sstars">'+st.stars+'</span>':'')+
'<span class="sact">'+
'<button data-rename="'+st.sid+'" title="غيّري الاسم">'+
'<svg viewBox="0 0 24 24"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M14 6l4 4"/></svg></button>'+
'<button data-star="'+st.sid+'" title="نجمة">'+
'<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6 6.1.8-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.4l6.1-.8z"/></svg></button>'+
'<button data-focus="'+st.sid+'" title="'+(focus?'شوفي الكل':'شوفي كتابته بس')+'">'+
'<svg viewBox="0 0 24 24"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg></button>'+
'<button data-wipe="'+st.sid+'" title="امسحي كتابته">'+
'<svg viewBox="0 0 24 24"><path d="M7 20h11"/><path d="M5 15l7-7 6 6-5 5H9z"/><path d="M9 11l4 4"/></svg></button>'+
'</span></div>';
}).join('');
box.querySelectorAll('[data-rename]').forEach(b=>b.onclick=()=>studRename(b.dataset.rename));
box.querySelectorAll('[data-star]').forEach(b=>b.onclick=()=>studStar(b.dataset.star));
box.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>studFocus(b.dataset.focus));
box.querySelectorAll('[data-wipe]').forEach(b=>b.onclick=()=>studWipe(b.dataset.wipe,false));
}
function studInstructions(){
const link=studPageUrl();
const txt='سبورة أ. هنادي — كود الدرس: '+STUD.code+'\n'+
(link?('افتحي اللينك: '+link+(link.indexOf('?')>=0?'&':'?')+'code='+STUD.code+'\n'):'')+
'أو افتحي ملف student.html وصوّري كود الـQR بكاميرا التلفون — هتدخلي على طول.\n'+
'مش محتاجة تكتبي اسمك ولا الكود، بتاخدي رقم على طول.';
try{ navigator.clipboard.writeText(txt); toast('التعليمات اتنسخت'); }
catch(e){ toast('مش قادر أنسخ — اكتبي الكود: '+STUD.code); }
}
function studParentText(){
const t=studQrTarget();
if(!t) return '';
return 'Hanady\'s Biology Board — أ. هنادي أحمد.\nافتح اللينك ده وهتدخل على طول من غير ما تكتب أي حاجة:\n'+t;
}
function studSendLink(){
const t=studQrTarget();
if(!t){ toast('حطي لينك صفحة الطالب الأول (فوق)'); return; }
const url='https://wa.me/?text='+encodeURIComponent(studParentText());
try{ window.open(url,'_blank','noopener'); }catch(e){}
toast('هتفتح واتساب بالرسالة جاهزة');
}

/* ---- إرسال لينك الصفحة للطلاب المتصلين + سحب ٦٠ ثانية ---- */
let SEND_ROOM={busy:false, until:0, n:0, timer:null, bar:null, lastUrl:''};
function roomLive(){ try{ return [...STUD.conns.values()].filter(x=>x.live); }catch(e){ return []; } }
function sbModal(title,body,okText,onOk,cancelText){
try{
var old=document.getElementById('sbModal'); if(old) old.remove();
var w=document.createElement('div'); w.id='sbModal';
w.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(3,14,18,.62);display:flex;align-items:center;justify-content:center;padding:18px';
var c=document.createElement('div');
c.style.cssText='background:#0d3540;border:1.5px solid #1d5b68;border-radius:16px;max-width:420px;width:100%;padding:18px 18px 14px;box-shadow:0 18px 50px rgba(0,0,0,.6);font-family:system-ui,Tahoma,Arial;color:#eaf6f2';
c.innerHTML='<div style="font:900 16px system-ui;color:#ffd23f;margin-bottom:8px">'+title+'</div>'+
'<div style="font:700 13.5px system-ui;color:#cfe0e2;line-height:1.8;margin-bottom:14px">'+body+'</div>'+
'<div style="display:flex;gap:8px"><button id="sbMok" style="flex:1;height:42px;border-radius:11px;border:0;background:#51cd94;color:#08222a;font:900 14px system-ui;cursor:pointer">'+okText+'</button>'+
'<button id="sbMcancel" style="flex:1;height:42px;border-radius:11px;border:1.5px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07);color:#dbeef0;font:900 14px system-ui;cursor:pointer">'+(cancelText||'إلغاء')+'</button></div>';
w.appendChild(c); document.body.appendChild(w);
function close(){ try{ w.remove(); }catch(e){} }
c.querySelector('#sbMok').onclick=function(){ close(); try{ onOk(); }catch(e){} };
c.querySelector('#sbMcancel').onclick=close;
w.onclick=function(ev){ if(ev.target===w) close(); };
}catch(e){}
}
function recallBar(n){
try{
if(SEND_ROOM.bar){ SEND_ROOM.bar.remove(); SEND_ROOM.bar=null; }
if(SEND_ROOM.timer){ clearInterval(SEND_ROOM.timer); SEND_ROOM.timer=null; }
var b=document.createElement('div'); b.id='sbRecall';
var __sm=window.innerWidth<=640;
b.style.cssText='position:fixed;'+(__sm?'left:10px;right:10px;bottom:250px;flex-direction:column;text-align:center;':'left:50%;transform:translateX(-50%);bottom:92px;')+';z-index:99999;display:flex;align-items:center;gap:8px;background:rgba(8,34,42,.98);border:1.5px solid #1d5b68;border-radius:14px;padding:10px 14px;box-shadow:0 14px 34px rgba(0,0,0,.55);font:800 13px system-ui,Tahoma;color:#dbeef0';
var txt=document.createElement('span'); txt.textContent='اتبعث لـ'+n+' طالب — اسحب خلال ٦٠ ثانية';
var btn=document.createElement('button'); btn.textContent='اسحب';
btn.style.cssText='border:0;border-radius:10px;background:#ff6b35;color:#fff;font:900 13px system-ui;padding:9px 14px;cursor:pointer'+(window.innerWidth<=640?';width:100%':'');
btn.onclick=function(){
try{ studBroadcast({t:'page',recall:true}); }catch(e){}
try{ b.remove(); }catch(e){}
SEND_ROOM.bar=null; SEND_ROOM.until=0;
if(SEND_ROOM.timer){ clearInterval(SEND_ROOM.timer); SEND_ROOM.timer=null; }
toast('اتسحب — الطلاب مش هيشوفوا اللينك');
};
b.appendChild(txt); b.appendChild(btn); document.body.appendChild(b);
SEND_ROOM.bar=b; SEND_ROOM.until=Date.now()+60000;
var left=60;
SEND_ROOM.timer=setInterval(function(){
left--;
try{
if(left<=0){ clearInterval(SEND_ROOM.timer); SEND_ROOM.timer=null; if(b) b.remove(); SEND_ROOM.bar=null; SEND_ROOM.until=0; return; }
var sp=b.querySelector('span'); if(sp) sp.textContent='اتبعث لـ'+n+' طالب — اسحب خلال '+left+' ثانية';
}catch(e){}
},1000);
}catch(e){}
}
function studSendToRoom(){
try{
if(SEND_ROOM.busy){ return; }                 /* منع الإرسال المزدوج بالضغط السريع */
if(!STUD.on){ toast('الغرفة مش مفتوحة — دوسي «شغّلي الغرفة» الأول'); return; }
var live=roomLive(), n=live.length;
if(!n){ toast('مفيش طلاب متصلين دلوقتي'); return; }
var url=''; try{ url=studPageUrl(); }catch(e){}
if(!url){ toast('مفيش لينك صفحة طالب — حطيه فوق الأول'); return; }
SEND_ROOM.busy=true;
try{ document.querySelectorAll('.toast,#toast,.toastmsg').forEach(function(t){ t.style.display='none'; t.textContent=''; }); }catch(e){}
sbModal('هيبعت لـ'+n+' طالب — أبعته؟',
 'هيبعت لينك صفحة الكتاب للطلاب المتصلين دلوقتي، وتقدري تسحبيه خلال ٦٠ ثانية.',
 'أبعته',
 function(){
  try{ studBroadcast({t:'page',url:url,at:Date.now()}); }catch(e){}
  SEND_ROOM.lastUrl=url;
  toast('اتبعث لـ'+n+' طالب');
  recallBar(n);
  setTimeout(function(){ SEND_ROOM.busy=false; },2500);
 },
 'إلغاء');
setTimeout(function(){ if(SEND_ROOM.busy&&!document.getElementById('sbModal')) SEND_ROOM.busy=false; },8000);
}catch(e){ try{ SEND_ROOM.busy=false; }catch(_){} }
}
window.SB_STUD={sendRoom:function(){ studSendToRoom(); },broadcast:function(m){ studBroadcast(m); },stud:STUD,conns:function(){ return STUD.conns; }};
function studCopyLink(){
const t=studQrTarget();
if(!t){ toast('حطي لينك صفحة الطالب الأول (فوق)'); return; }
try{
navigator.clipboard.writeText(t).then(()=>toast('اللينك اتنسخ — حطيه في أي مكان'))
.catch(()=>toast('مش قادر أنسخ — اللينك: '+t));
}catch(e){ toast('مش قادر أنسخ — اللينك: '+t); }
}
$('#studToggle').onclick=()=>{ STUD.on?studStop():studStart(); };
{ const sb=$('#studBal'); if(sb) sb.onclick=()=>studBalSet(!ASK.balOk); }
$('#studLock').onclick=()=>studLock();
$('#studNew').onclick=()=>{ studClearCode(); if(!STUD.on){ studStart(); return; } studStop(); setTimeout(studStart,150); };
$('#studCopy').onclick=studInstructions;
{ const a=$('#studSend'); if(a) a.onclick=studSendLink; const b=$('#studCopyLink'); if(b) b.onclick=studCopyLink; }
try{ const sr=document.getElementById('studSendRoom'); if(sr) sr.onclick=function(ev){ ev.preventDefault(); studSendToRoom(); }; }catch(e){}
try{ var ws1=document.getElementById('wsStudents'), ws2=document.getElementById('wsAnswers');
if(ws1&&!ws1.__w){ ws1.__w=1; ws1.onclick=function(){ window.SB_WORKSHEET.print(false); }; }
if(ws2&&!ws2.__w){ ws2.__w=1; ws2.onclick=function(){ window.SB_WORKSHEET.print(true); }; } }catch(e){}
try{ const sh=document.getElementById('studShot'); if(sh&&!sh.__w){ sh.__w=1; sh.onclick=function(){ try{ window.SB_SHOT.send(); }catch(e){ toast('مش قادر آخد صورة'); } }; } }catch(e){}
try{
const lc=document.getElementById('studLinkCopy');
if(lc&&!lc.__wired){ lc.__wired=1; lc.onclick=()=>{
try{
const base=(document.getElementById('studLink')||{}).value||studPageUrl();
const c=STUD.code||'';
const full=base+(base.indexOf('?')>=0?'&':'?')+'code='+c;
if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(full).then(()=>toast('اتنسخ اللينك — ابعته للطلاب'),()=>toast('مش قادر أنسخ — حددي اللينك بصباعك')); }
else { toast('مش قادر أنسخ — حددي اللينك بصباعك'); }
}catch(e){ toast('مش قادر أنسخ'); }
}; }
}catch(e){}
$('#studLinkSave').onclick=()=>{
const v=$('#studLink').value.trim();
if(v&&!/^https?:\/\//i.test(v)){ toast('اللينك لازم يبدأ بـ https://'); return; }
studSaveLink(v); studRenderQr(); toast(v?'اتحفظ اللينك':'اتمسح اللينك');
};
$('#studLink').addEventListener('keydown',e=>{ if(e.key==='Enter') $('#studLinkSave').click(); });
$('#studQr').onclick=()=>$('#studQr').classList.toggle('zoom');
$('#studMirror').onclick=()=>studMirrorSet(!MIR.on);
$('#focusChip').onclick=()=>{ STUD.focus=null; render(); studRenderList(); studFocusChip(); };
$('#btnStudents').onclick=()=>{
$('#classModal').classList.add('open');
const t=$$('.ttab').find(x=>x.dataset.tp==='tpStudents');
if(t) t.click();
studRenderList();
};
Object.assign(window.BOARD,{STUD,studStart,studStop,studWipe,studStar,studLock,MIR,studMirrorSet,studMirrorShot});
$('#btnAddFile').onclick=()=>$('#addModal').classList.add('open');
$('#addClose').onclick=()=>$('#addModal').classList.remove('open');
$('#addModal').addEventListener('click',e=>{ if(e.target.id==='addModal') e.currentTarget.classList.remove('open'); });
$('#addImage').onclick=()=>{ $('#addModal').classList.remove('open'); $('#fileImg').click(); };
$('#addPdf').onclick=()=>{ $('#addModal').classList.remove('open'); $('#filePdf').click(); };
$('#addVideo').onclick=()=>{ $('#addModal').classList.remove('open'); $('#fileVideo').click(); };
/* Only openly licensed libraries: no Google/Bing scraping, no unclear licences.
Needs internet; everything else in the board stays offline. */
const IMG_TERMS={
'دورة حياة':'life cycle','دورة حياة الفراشة':'butterfly life cycle','دورة حياة الضفدع':'frog life cycle',
'دورة حياة النبات':'plant life cycle','دورة حياة الحيوان':'animal life cycle','دورة حياة الانسان':'human life cycle',
'دورة الماء':'water cycle','دورة الكربون':'carbon cycle','دورة النيتروجين':'nitrogen cycle','دورة الصخور':'rock cycle',
'الجهاز التنفسي':'respiratory system','الجهاز العصبي':'nervous system','الجهاز الهضمي':'digestive system',
'الجهاز الدوري':'circulatory system','الجهاز الإخراجي':'excretory system','الجهاز التناسلي':'reproductive system',
'الجهاز العضلي':'muscular system','الجهاز المناعي':'immune system','الهيكل العظمي':'skeleton',
'الانقسام الميتوزي':'mitosis','الانقسام الميوزي':'meiosis','الانقسام الخلوي':'cell division',
'الهرم الغذائي':'food pyramid','السلسلة الغذائية':'food chain','الشبكة الغذائية':'food web',
'التكاثر اللاجنسي':'asexual reproduction','التكاثر الجنسي':'sexual reproduction',
'الخلية النباتية':'plant cell','الخلية الحيوانية':'animal cell','الخلية الجذعية':'stem cell',
'التمثيل الضوئي':'photosynthesis','البناء الضوئي':'photosynthesis','التنفس الخلوي':'cellular respiration',
'الغشاء البلازمي':'plasma membrane','جدار الخلوي':'cell wall','الغشاء الخلوي':'cell membrane',
'الحمض النووي':'DNA','الشفرة الوراثية':'genetic code','الطاقة الحركية':'kinetic energy','طاقة الوضع':'potential energy',
'الحرارة النوعية':'specific heat','ضغط الدم':'blood pressure','السكر في الدم':'blood sugar',
'الصخور الرسوبية':'sedimentary rocks','الصخور النارية':'igneous rocks','الصخور المتحولة':'metamorphic rocks',
'الاحتباس الحراري':'global warming','الاحتباس الحرارى':'global warming','تغير المناخ':'climate change',
'الجهاز البولي':'urinary system','جهاز المناعة':'immune system','كريات الدم':'blood cells',
'الفراشة':'butterfly','الفراشات':'butterflies','الضفدع':'frog','الضفادع':'frogs',
'البكتيريا النافعة':'beneficial bacteria','الطفيليات':'parasites','الفطريات':'fungi',
'خلية':'cell','خلايا':'cells','نباتية':'plant','حيوانية':'animal','نبات':'plant','نباتات':'plants',
'نواة':'nucleus','ميتوكوندريا':'mitochondria','بلاستيدة':'chloroplast','خضراء':'chloroplast',
'جدار':'wall','غشاء':'membrane','سيتوبلازم':'cytoplasm','رايبوسوم':'ribosome','فجوة':'vacuole',
'ورقة':'leaf','أوراق':'leaves','جذر':'root','ساق':'stem','زهرة':'flower','بذرة':'seed','ثمرة':'fruit',
'بكتيريا':'bacteria','فيروس':'virus','فطر':'fungus','طحالب':'algae','أميبا':'amoeba','براميسيوم':'paramecium',
'ميكروسكوب':'microscope','مجهر':'microscope','مجهرية':'microscope','دورق':'flask','مخروطي':'erlenmeyer',
'أنبوبة':'test tube','اختبار':'test tube','ميزان':'balance','لهب':'flame','بنزن':'bunsen burner',
'ذرة':'atom','جزيء':'molecule','جزيئات':'molecules','تفاعل':'reaction','معادلة':'equation',
'جدول':'table','دوري':'periodic','عنصر':'element','عناصر':'elements','حمض':'acid','قاعدة':'base',
'ضوء':'light','كهرباء':'electricity','دائرة':'circuit','مغناطيس':'magnet','طاقة':'energy',
'قوة':'force','حركة':'motion','جاذبية':'gravity','سرعة':'speed','ضغط':'pressure','حرارة':'heat',
'دورة':'cycle','ماء':'water','تبخر':'evaporation','تكاثف':'condensation','أمطار':'rain',
'شمس':'sun','قمر':'moon','أرض':'earth','كوكب':'planet','كواكب':'planets','مجرة':'galaxy','فضاء':'space',
'جهاز':'system','هضمي':'digestive','قلب':'heart','رئة':'lungs','عظام':'skeleton','دم':'blood',
'عضلة':'muscle','عصبي':'nervous','تنفسي':'respiratory','كروموسوم':'chromosome','وراثة':'genetics',
'تكاثر':'reproduction','هضم':'digestion','تنفس':'respiration','انقسام':'mitosis',
'خريطة':'map','رسم':'diagram','توضيحي':'diagram','مخطط':'chart',
'صورة':'','صور':'','عن':''
};
const IMG_GENERIC={'cycle':1,'cell':1,'cells':1,'plant':1,'animal':1,'system':1,'diagram':1,
'water':1,'life':1,'chart':1,'map':1,'energy':1,'table':1};
function stripAl(w){ return String(w).replace(/^ال/,''); }
const IMG_HINT={'خلية':'cell biology','خلايا':'cell biology','طاقة':'energy physics','ضوء':'light physics',
'مادة':'states of matter','جهاز':'human body system','نبات':'plant botany','حيوان':'animal zoology'};
function imgTermsFromArabic(q){
const raw=String(q).replace(/[،,؟?!.؛:]/g,' ').replace(/\s+/g,' ').trim();
if(!raw) return '';
const words=raw.split(' ');
const keys=Object.keys(IMG_TERMS).sort((a,b)=>b.split(' ').length-a.split(' ').length||b.length-a.length);
const matched=[]; let unmatched=0; let i=0;
while(i<words.length){
let hit=null;
for(const k of keys){
const kw=k.split(' ');
if(i+kw.length>words.length) continue;
let ok=true;
for(let j=0;j<kw.length;j++){
if(words[i+j]!==kw[j]&&stripAl(words[i+j])!==stripAl(kw[j])){ ok=false; break; }
}
if(ok){ hit={k:k,len:kw.length}; break; }
}
if(hit){
const en=IMG_TERMS[hit.k];
if(en) matched.push({en:en,phrase:hit.len>1,key:hit.k});
i+=hit.len;
} else { unmatched++; i++; }
}
const en=matched.map(m=>m.en).filter(Boolean);
if(!en.length) return '';
const anyPhrase=matched.some(m=>m.phrase);
const out=anyPhrase?en.join(' '):en.slice().reverse().join(' ');
if(unmatched>0&&en.every(w=>IMG_GENERIC[w])) return '';
/* one vague word on its own ("دورة" -> cycle) brings car engines; either aim it at the science
sense we know, or refuse politely */
if(en.length===1&&!anyPhrase&&IMG_GENERIC[en[0]]){
const key=matched[0].key||'';
if(IMG_HINT[key]) return IMG_HINT[key];
return '';
}
return out;
}
function imgStatus(msg,bad){ const el=$('#imgStat'); if(!el) return; el.textContent=msg||''; el.className='imgstat'+(bad?' bad':''); }
async function imgTranslate(q){
const raw=String(q||'').trim();
if(!raw) return '';
if(/^[A-Za-z0-9\-\s]+$/.test(raw)) return raw;
if(!(window.SB_GEN_READY&&SB_GEN_READY())) return imgTermsFromArabic(raw);
const prompt='Turn this Arabic science-classroom image search into 2 to 5 short English search keywords for an image library. '+
'Reply with the keywords only, no quotes, no explanation. Query: '+raw;
try{
const r=await SB_GEN({prompt:prompt,temp:0,max:40});
const t=String(r.text||'').replace(/["'\n]/g,' ').trim();
if(t) return t.slice(0,80);
}catch(e){}
return imgTermsFromArabic(raw);
}
function imgStripTags(h){ return String(h||'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim(); }
async function searchCommons(q,limit){
const first=String(q||'').trim();
const words=first.split(/\s+/).filter(Boolean);
const variants=[first, first+' diagram', (words[0]||first)];
let lastErr=null;
for(let attempt=0;attempt<3;attempt++){
const qq=variants[attempt]||first;
const url='https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*'+
'&generator=search&gsrsearch='+encodeURIComponent(qq)+'&gsrnamespace=6&gsrlimit='+(limit||18)+
'&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=900';
try{
const r=await fetch(url,{mode:'cors',headers:{'Accept':'application/json'}});
if(!r.ok) throw new Error('كومنز رجّع خطأ '+r.status);
const j=await r.json();
if(j.error){
lastErr=new Error(j.error.info||j.error.code||'مشكلة في بحث كومنز');
if(attempt<2){ await new Promise(s=>setTimeout(s,600)); continue; }
throw lastErr;
}
const pages=(j.query&&j.query.pages)||{};
const got=Object.keys(pages).map(k=>{
const p=pages[k], ii=(p.imageinfo||[])[0]||{}, em=ii.extmetadata||{};
return {source:'Wikimedia Commons', title:(p.title||'').replace(/^File:/,'').replace(/\.[a-z0-9]+$/i,''),
thumb:ii.thumburl||ii.url, full:ii.url, page:ii.descriptionurl||('https://commons.wikimedia.org/wiki/'+encodeURIComponent(p.title||'')),
license:imgStripTags((em.LicenseShortName||{}).value)||'غير محدّد',
artist:imgStripTags((em.Artist||{}).value).slice(0,60), w:ii.width, h:ii.height,
desc:imgStripTags((em.ImageDescription||{}).value).slice(0,400),
cats:imgStripTags((em.Categories||{}).value).slice(0,300)};
}).filter(x=>x.thumb);
if(got.length) return got;
if(attempt<2){ await new Promise(s=>setTimeout(s,600)); continue; }
return [];
}catch(e){
lastErr=e;
if(attempt<2){ await new Promise(s=>setTimeout(s,600)); continue; }
throw e;
}
}
if(lastErr) throw lastErr;
return [];
}
async function searchOpenverse(q,limit){
let cool=0; try{ cool=Number(localStorage.getItem('sb_ov_cd')||0)||0; }catch(e){}
if(cool>Date.now()) throw new Error('أوبن-فيرس محظور مؤقتًا — استنى شوية');
const url='https://api.openverse.org/v1/images/?q='+encodeURIComponent(q)+'&page_size='+(limit||18)+
'&license_type=all-cc&mature=false';
const r=await fetch(url,{mode:'cors',headers:{'Accept':'application/json'}});
if(r.status===429){
let waitMs=6*3600*1000;
try{ const ra=Number(r.headers.get('retry-after')||0); if(ra>0) waitMs=Math.min(24*3600*1000, ra*1000); }catch(e){}
try{ localStorage.setItem('sb_ov_cd', String(Date.now()+waitMs)); }catch(e){}
throw new Error('أوبن-فيرس محظور مؤقتًا (429)');
}
if(!r.ok) throw new Error('أوبن-فيرس رجّع خطأ '+r.status);
const j=await r.json();
return (j.results||[]).map(it=>({
source:'Openverse', title:(it.title||'').slice(0,90)||'صورة',
thumb:it.thumbnail||it.url, full:it.url, page:it.foreign_landing_url||it.url,
license:((it.license||'').toUpperCase()+(it.license_version?' '+it.license_version:'')).trim()||'CC',
artist:(it.creator||'').slice(0,60), w:it.width, h:it.height
})).filter(x=>x.thumb);
}
const IMG_STOP={'the':1,'a':1,'an':1,'of':1,'and':1,'in':1,'on':1,'with':1,'for':1,'to':1,'by':1,'diagram':0,'image':0};
function imgTokens(kw){
return String(kw||'').toLowerCase().replace(/[^a-z0-9\s-]/g,' ').split(/\s+/)
.filter(t=>t.length>2&&!IMG_STOP[t]);
}
const DIAG_TITLE=['diagram','illustration','scheme','drawing','labelled','labeled','labels','chart',
'infographic','vector','svg','cross section','cross-section','schematic','graphic','structure of','anatomy'];
const DIAG_BODY=['diagram','illustration','scheme','drawing','label','labels','labelled','labeled','chart',
'infographic','vector','schematic','anatomy','cross section','cross-section','outline'];
const PHOTO_TITLE=['photograph','photo','bubble chamber','apparatus','specimen','museum','laboratory equipment'];
const PHOTO_BODY=['photograph','photo of','bubble chamber','specimen','apparatus'];
function imgScore(it,tokens){
const title=String(it.title||'').toLowerCase();
const body=(String(it.desc||'')+' '+String(it.cats||'')).toLowerCase();
let s=0;
tokens.forEach(t=>{
if(title.indexOf(t)>=0) s+=6;
else if(body.indexOf(t)>=0) s+=2;
});
if(DIAG_TITLE.some(w=>title.indexOf(w)>=0)) s+=4;
if(DIAG_BODY.some(w=>body.indexOf(w)>=0)) s+=2;
if(/\.svg(\?|$)/i.test(String(it.full||''))) s+=3;
if(PHOTO_TITLE.some(w=>title.indexOf(w)>=0)) s-=3;
if(PHOTO_BODY.some(w=>body.indexOf(w)>=0)) s-=1;
if(/^[a-z\u00c0-\u024f'.-]+ [a-z\u00c0-\u024f'.-]+( [a-z\u00c0-\u024f'.-]+)?$/i.test(title)&&s<3) s-=4;
if(/portrait|self-portrait|headshot/i.test(title+body)&&s<3) s-=3;
return s;
}
const LANG_EXCLUDED=[
['thai',/[\u0E00-\u0E7F]/],['cyrillic',/[\u0400-\u04FF]/],
['cjk',/[\u4E00-\u9FFF\u3040-\u30FF\uAC00-\uD7AF]/],
['indic',/[\u0900-\u097F\u0980-\u09FF\u0B80-\u0BFF\u0C00-\u0C7F\u0D00-\u0D7F]/],
['hebrew',/[\u0590-\u05FF]/]
];
const LANG_NAMES={'tamil':'ta','hindi':'hi','russian':'ru','vietnamese':'vi','latvian':'lv','latin':'la',
'czech':'cs','ukrainian':'uk','japanese':'ja','chinese':'zh','korean':'ko','thai':'th','hebrew':'he',
'bengali':'bn','telugu':'te','malayalam':'ml','kannada':'kn','marathi':'mr','gujarati':'gu','punjabi':'pa',
'persian':'fa','urdu':'ur','greek':'el','turkish':'tr','polish':'pl','german':'de','french':'fr',
'spanish':'es','portuguese':'pt','italian':'it','dutch':'nl','swedish':'sv','danish':'da','norwegian':'no',
'finnish':'fi','hungarian':'hu','romanian':'ro','bulgarian':'bg','serbian':'sr','croatian':'hr','slovak':'sk',
'slovenian':'sl','estonian':'et','lithuanian':'lt','icelandic':'is','indonesian':'id','malay':'ms',
'swahili':'sw','breton':'br','esperanto':'eo','basque':'eu','catalan':'ca','galician':'gl','welsh':'cy','irish':'ga',
'afrikaans':'af','arabic':'ar','english':'en','bosnian':'bs','macedonian':'mk','albanian':'sq','belarusian':'be',
'georgian':'ka','armenian':'hy','azerbaijani':'az','kazakh':'kk','uzbek':'uz','nepali':'ne','sinhala':'si',
'khmer':'km','lao':'lo','burmese':'my','mongolian':'mn','amharic':'am','yoruba':'yo','zulu':'zu','xhosa':'xh',
'lat':'lv','br':'br','eng':'en','ara':'ar','rus':'ru','ger':'de','fre':'fr','spa':'es','por':'pt','ita':'it',
'dut':'nl','swe':'sv','dan':'da','nor':'no','fin':'fi','hun':'hu','rom':'ro','bul':'bg','ser':'sr','cro':'hr',
'slo':'sl','est':'et','lit':'lt','ice':'is','ind':'id','may':'ms','swa':'sw','chi':'zh','jpn':'ja','kor':'ko',
'tam':'ta','hin':'hi','vie':'vi','ukr':'uk','cze':'cs','pol':'pl','tur':'tr','gre':'el','per':'fa','urd':'ur',
'heb':'he','tha':'th','ben':'bn','tel':'te','mal':'ml','kan':'kn','mar':'mr','guj':'gu'};
const LANG_CODES={'en':'en','ar':'ar','ta':'ta','hi':'hi','ru':'ru','vi':'vi','lv':'lv','la':'la','cs':'cs',
'uk':'uk','ja':'ja','zh':'zh','ko':'ko','th':'th','he':'he','bn':'bn','te':'te','ml':'ml','kn':'kn','mr':'mr',
'gu':'gu','pa':'pa','fa':'fa','ur':'ur','el':'el','tr':'tr','pl':'pl','de':'de','fr':'fr','es':'es','pt':'pt',
'it':'it','nl':'nl','sv':'sv','da':'da','no':'no','fi':'fi','hu':'hu','ro':'ro','bg':'bg','sr':'sr','hr':'hr',
'sk':'sk','sl':'sl','et':'et','lt':'lt','is':'is','id':'id','ms':'ms','sw':'sw','eo':'eo','eu':'eu','ca':'ca',
'gl':'gl','cy':'cy','ga':'ga','af':'af','bs':'bs','mk':'mk','sq':'sq','be':'be','ka':'ka','hy':'hy','az':'az',
'kk':'kk','uz':'uz','ne':'ne','si':'si','km':'km','lo':'lo','my':'my','mn':'mn','am':'am','yo':'yo','zu':'zu',
'xh':'xh','lat':'lv','br':'br','eng':'en','ara':'ar','rus':'ru','fre':'fr','ger':'de','spa':'es','por':'pt',
'ita':'it','dut':'nl','swe':'sv','dan':'da','nor':'no','fin':'fi','hun':'hu','rom':'ro','bul':'bg','ser':'sr',
'cro':'hr','slo':'sl','est':'et','lit':'lt','ice':'is','ind':'id','may':'ms','swa':'sw','esp':'es','chi':'zh',
'jpn':'ja','kor':'ko','tam':'ta','hin':'hi','vie':'vi','ukr':'uk','cze':'cs','pol':'pl','tur':'tr','gre':'el',
'per':'fa','urd':'ur','heb':'he','tha':'th','ben':'bn','tel':'te','mal':'ml','kan':'kn','mar':'mr','guj':'gu'};
function imgLang(title){
const t=String(title||'');
if(/[\u0600-\u06FF]/.test(t)) return 'ar';
for(const [name,re] of LANG_EXCLUDED) if(re.test(t)) return name;
const low=t.toLowerCase();
const words=low.split(/[^a-z]+/).filter(Boolean);
for(const w of words){ if(LANG_NAMES[w]) return LANG_NAMES[w]==='ar'?'ar':(LANG_NAMES[w]==='en'?'en':LANG_NAMES[w]); }
const m=low.match(/[-\s]([a-z]{2})$/);
if(m&&LANG_CODES[m[1]]){ const c=LANG_CODES[m[1]]; return c==='ar'?'ar':(c==='en'?'en':c); }
return 'en';
}
function imgRank(items,kw){
const tokens=imgTokens(kw);
const scored=items.map(it=>{
it.lang=imgLang(it.title);
let s=imgScore(it,tokens);
if(it.lang==='ar') s+=7;               /* an Arabic-labelled diagram is the best thing for her class */
return {it:it,s:s};
});
if(!tokens.length) return {items:items,foreignOnly:false};
const good=scored.filter(x=>x.s>0).sort((a,b)=>b.s-a.s).map(x=>x.it);
const rest=scored.filter(x=>x.s<=0).sort((a,b)=>b.s-a.s).map(x=>x.it);
let pool=good.concat(rest.slice(0,Math.max(0,6-good.length)));
const usable=pool.filter(it=>it.lang==='ar'||it.lang==='en');
if(usable.length) return {items:pool.filter(it=>it.lang==='ar'||it.lang==='en'),foreignOnly:false};
return {items:pool,foreignOnly:pool.length>0};
}
const LOCAL_IMGS=[
{t:'خلية نباتية',k:'خلية نبات نباتية بلاستيدة جدار خلوي فجوة plant cell',src:'images/plant-cell.webp'},
{t:'خلية حيوانية',k:'خلية حيوان حيوانية نواة ميتوكوندريا animal cell',src:'images/animal-cell.webp'},
{t:'القلب',k:'قلب دوري دم شرايين heart',src:'images/heart.webp'},
{t:'البناء الضوئي',k:'بناء ضوئي نبات ورقة كلوروفيل ضوء photosynthesis',src:'images/photosynthesis.webp'},
{t:'الجهاز التنفسي',k:'تنفس رئة رئتين قصبة هوائية respiratory lung',src:'images/respiratory-system.webp'},
{t:'دورة الماء',k:'ماء دورة تبخر تكاثف مطر سحاب water cycle',src:'images/water-cycle.webp'},
{t:'تصفيق',k:'تصفيق برافو تشجيع clap',src:'stickers/01-clap.png'},
{t:'كأس',k:'كأس فوز جايزة trophy',src:'stickers/02-trophy.png'},
{t:'فخور',k:'فخور فخورة proud',src:'stickers/03-proud.png'},
{t:'بفكر',k:'تفكير بفكر سرحان think',src:'stickers/04-think.png'},
{t:'فكرة',k:'فكرة لمبة نور bulb idea',src:'stickers/05-bulb.png'},
{t:'تشجيع',k:'تشجيع تحميس cheer',src:'stickers/06-cheer.png'},
{t:'صه',k:'صه سكوت هدوء shush',src:'stickers/07-shush.png'},
{t:'غلط',k:'غلط خطأ مش صح wrong',src:'stickers/08-wrong.png'},
{t:'ضحك',k:'ضحك هزار laugh',src:'stickers/09-laugh.png'},
{t:'شاطر',k:'شاطر ممتاز برافو thumbsup',src:'stickers/10-thumbsup.png'},
{t:'نجمة',k:'نجمة نجم نجاح star',src:'stickers/11-star.png'},
{t:'صاروخ',k:'صاروخ انطلاق rocket',src:'stickers/12-rocket.png'}
];
function imgNrm(s){
return String(s==null?'':s).toLowerCase()
.replace(/[\u064B-\u065F\u0670\u0640]/g,'')
.replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه')
.replace(/[^\w\u0600-\u06FF]+/g,' ').replace(/\s+/g,' ').trim();
}
function imgLocalMatch(q){
const n=imgNrm(q); if(!n) return [];
const toks=n.split(' ').filter(w=>w.length>1);
const out=[];
LOCAL_IMGS.forEach(it=>{
const hay=imgNrm(it.t+' '+it.k);
let hit=(hay.indexOf(n)>=0);
if(!hit) hit=toks.some(w=>hay.indexOf(w)>=0);
if(hit) out.push({source:'مكتبتك', title:it.t, thumb:it.src, full:it.src, page:'', license:'من مكتبة السبورة', artist:'', w:0, h:0, local:true});
});
return out.slice(0,12);
}
function imgCard(it,ix){
const c=document.createElement('button');
c.className='imgcard'; c.dataset.ix=ix;
c.innerHTML='<div class="imgthumb"><img alt="" loading="lazy" src="'+it.thumb.replace(/"/g,'%22')+'"></div>'+
'<div class="imgmeta"><b>'+it.title.replace(/[<>&]/g,'').slice(0,46)+'</b>'+
(it.lang&&it.lang!=='ar'&&it.lang!=='en'?'<span class="imglang">لغة تانية</span>':'')+
'<span class="imgsrc">'+it.source+' · '+it.license.replace(/[<>&]/g,'')+'</span>'+
(it.artist?'<span class="imgart">'+it.artist.replace(/[<>&]/g,'')+'</span>':'')+'</div>'+
'<div class="imgput">حطيها على السبورة</div>';
c.onclick=()=>imgPlace(it,c);
return c;
}
let IMG_RESULTS=[];
function imgRenderGrid(items){
IMG_RESULTS=items;
const g=$('#imgGrid'); g.innerHTML='';
items.forEach((it,i)=>g.appendChild(imgCard(it,i)));
}
function imgDataUrl(blob){
return new Promise((res,rej)=>{ const fr=new FileReader(); fr.onload=()=>res(fr.result); fr.onerror=rej; fr.readAsDataURL(blob); });
}
async function imgPlace(it,cardEl){
if(cardEl){ cardEl.classList.add('busy'); }
imgStatus('بتحمّل الصورة…');
try{
let url=it.thumb;
let r=await fetch(url,{mode:'cors'});
if(!r.ok) throw new Error('التحميل رجّع '+r.status);
const blob=await r.blob();
if(!/^image\//.test(blob.type)) throw new Error('الملف مش صورة ('+(blob.type||'غير معروف')+')');
const dataUrl=await imgDataUrl(blob);
const im=new Image();
await new Promise((res,rej)=>{ im.onload=res; im.onerror=()=>rej(new Error('الصورة مش عايزة تفتح')); im.src=dataUrl; });
IMG_CACHE[dataUrl]=im;
const maxW=state.W*0.42, maxH=state.H*0.55;
let w=im.naturalWidth||520, h=im.naturalHeight||360;
const sc=Math.min(maxW/w, maxH/h, 1.6);
w=Math.round(w*sc); h=Math.round(h*sc);
const v=state.view;
const x=(state.W/2-v.tx)/v.z-w/2, y=(state.H/2-v.ty)/v.z-h/2;
pushFit({type:'image',src:dataUrl,x:x,y:y,w:w,h:h,credit:it.source+' · '+it.license});
render(); pushHistory();
imgStatus('');
$('#imgSearchModal').classList.remove('open');
toast('الصورة اتحطت على السبورة — '+it.source+' · '+it.license);
}catch(e){
console.warn('image place failed:',(e&&e.message)||e);
imgStatus('مش قادرة أحمّل الصورة دي، جرّبي صورة تانية، أو افتحي صفحة المصدر من اللينك تحت.',true);
if(cardEl){ cardEl.classList.remove('busy'); cardEl.classList.add('failed'); }
const a=document.createElement('a');
a.href=it.page; a.target='_blank'; a.rel='noopener';
a.textContent='افتحي صفحة المصدر';
a.className='imgfallback';
const g=$('#imgGrid');
if(!g.querySelector('.imgfallback')) g.appendChild(a);
}
}
async function imgSearch(){
if(imgMode==='videos') return vidSearch();
const raw=$('#imgQuery').value.trim();
if(!raw){ imgStatus('اكتبي اللي عايزة صورته',true); return; }
if(!navigator.onLine){ imgStatus('مفيش نت — البحث عن الصور محتاج إنترنت',true); return; }
$('#imgSearchGo').disabled=true;
imgStatus('بترجم الكلمة وأدوّر…');
try{
const kw=await imgTranslate(raw);
const kwEl=$('#imgKw');
if(kwEl){ kwEl.textContent=kw?'كلمات البحث بالإنجليزي: '+kw:''; }
if(!kw){
imgStatus('مفيش نتايج واضحة للكلمة دي، جرّبي كلمة أبسط أو أكتر تحديدًا (زي «دورة الماء» أو «فراشة»)',true);
$('#imgGrid').innerHTML='';
return;
}
imgStatus('بدوّر على «'+(kw||raw)+'»…');
let items=[];
let failed=0, tried=0;
tried++;
try{ items=items.concat(await searchCommons((kw||raw)+' filetype:bitmap',30)); }
catch(e){ failed++; console.warn('image search / commons:',e&&e.message||e); }
if(kw&&/\u0600-\u06FF/.test(raw)){
try{ items=items.concat(await searchCommons(raw+' filetype:bitmap',20)); }
catch(e){ console.warn('image search / commons-ar:',e&&e.message||e); }
}
if(imgRank(items,kw||raw).items.length<8){
tried++;
try{ items=items.concat(await searchOpenverse(kw||raw,30)); }
catch(e){ failed++; console.warn('image search / openverse:',e&&e.message||e); }
}
const seen={}; items=items.filter(it=>{ const k=String(it.full||it.thumb||''); if(!k||seen[k]) return false; seen[k]=1; return true; });
const ranked=imgRank(items,kw||raw);
items=ranked.items;
const locals=imgLocalMatch(kw||raw);
if(!items.length){
if(locals.length){
imgStatus('مصادر النت مش راجعة نتايج دلوقتي — دي صور من مكتبتك',false);
imgRenderGrid(locals);
return;
}
imgStatus(failed>=tried?'مش قادرة أوصل للبحث دلوقتي، جرّبي تاني بعد شوية':'مفيش نتايج للكلمة دي، جرّبي كلمة تانية أو بالإنجليزي',true);
$('#imgGrid').innerHTML='';
return;
}
if(locals.length){
items=locals.concat(items);
imgStatus('فيه '+locals.length+' صورة من مكتبتك فوق، وبعدها نتايج النت',false);
}
const toks=imgTokens(kw||raw);
const titleHit=items.slice(0,5).some(it=>{
const ti=String(it.title||'').toLowerCase();
return toks.some(tk=>ti.indexOf(tk)>=0);
});
if(toks.length&&!titleHit){
imgStatus('دي نتايج قريبة من «'+(kw||raw)+'» — لو مش اللي عايزاه جرّبي كلمة تانية أو بالإنجليزي',false);
imgRenderGrid(items);
return;
}
imgRenderGrid(items);
imgStatus(ranked.foreignOnly
? items.length+' صورة — مفيش نسخة عربية أو إنجليزية للكلمة دي، دي نتايج بلغات تانية'
: items.length+' صورة — دوسي على أي صورة تتحط على السبورة');
}catch(e){
console.warn('image search failed:',(e&&e.message)||e);
imgStatus('مش قادرة أوصل للبحث دلوقتي، جرّبي تاني بعد شوية',true);
}finally{
$('#imgSearchGo').disabled=false;
}
}
$('#btnImgSearch').onclick=()=>{ $('#imgSearchModal').classList.add('open'); setTimeout(()=>$('#imgQuery').focus(),80); };
$('#imgSearchClose').onclick=()=>$('#imgSearchModal').classList.remove('open');
$('#imgSearchGo').onclick=imgSearch;
$('#imgQuery').addEventListener('keydown',e=>{ if(e.key==='Enter') imgSearch(); });
$('#imgSearchModal').addEventListener('click',e=>{ if(e.target.id==='imgSearchModal') e.currentTarget.classList.remove('open'); });
Object.assign(window.BOARD,{imgSearch,imgPlace,imgTranslate,searchCommons,searchOpenverse});
let imgMode='images';
function setImgMode(m){
imgMode=m;
const bI=$('#modeImages'), bV=$('#modeVideos');
if(bI) bI.classList.toggle('active',m==='images');
if(bV) bV.classList.toggle('active',m==='videos');
if($('#ytBox')) $('#ytBox').style.display=(m==='videos')?'block':'none';
if($('#imgQuery')) $('#imgQuery').placeholder=(m==='videos')?'فيديو تمثيل ضوئي · دورة الماء':'صورة خلية نباتية · دورة الماء · ميكروسكوب';
if($('#imgGrid')) $('#imgGrid').innerHTML='';
imgStatus('');
}
async function searchCommonsVideos(q,limit){
const url='https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*'+
'&generator=search&gsrsearch='+encodeURIComponent(q+' filetype:video')+'&gsrnamespace=6&gsrlimit='+(limit||20)+
'&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=480';
for(let attempt=0;attempt<2;attempt++){
const r=await fetch(url,{mode:'cors',headers:{'Accept':'application/json'}});
if(!r.ok) throw new Error('كومنز رجّع خطأ '+r.status);
const j=await r.json();
if(j.error){
if(/too-busy|ratelimit/i.test(j.error.code||'')&&attempt===0){ await new Promise(x=>setTimeout(x,900)); continue; }
throw new Error(j.error.info||j.error.code||'مشكلة في البحث');
}
const pages=(j.query&&j.query.pages)||{};
return Object.keys(pages).map(k=>{
const p=pages[k], ii=(p.imageinfo||[])[0]||{}, em=ii.extmetadata||{};
return {source:'Wikimedia Commons', title:(p.title||'').replace(/^File:/,'').replace(/\.[a-z0-9]+$/i,''),
url:ii.url, mime:ii.mime||'', thumb:ii.thumburl||'', page:ii.descriptionurl||'',
license:imgStripTags((em.LicenseShortName||{}).value)||'غير محدّد',
artist:imgStripTags((em.Artist||{}).value).slice(0,50)};
}).filter(x=>x.url&&/^video\/(webm|mp4)/.test(x.mime)&&['ar','en'].indexOf(imgLang(x.title))>=0);
}
return [];
}
function videoCard(it){
const c=document.createElement('button');
c.className='imgcard';
c.innerHTML='<div class="imgthumb"><img alt="" loading="lazy" src="'+String(it.thumb||'').replace(/"/g,'%22')+'"></div>'+
'<div class="imgmeta"><b>'+String(it.title).replace(/[<>&]/g,'').slice(0,48)+'</b>'+
'<span class="imgsrc">'+it.source+' · '+String(it.license).replace(/[<>&]/g,'')+'</span></div>'+
'<div class="imgput">شغّليه على السبورة</div>';
c.onclick=()=>placeVideo(it,c);
return c;
}
function placeVideo(it,cardEl){
try{
if(mediaDoc()) closeMedia(true);
const w=Math.min(700,state.W-90), h=Math.round(w*9/16);
pg().media={id:uid('m'),kind:'video',x:(state.W-w)/2,y:(state.H-h)/2,w:w,h:h,src:it.url,remote:true,name:it.title||''};
ensureMedia(); pushHistory();
$('#imgSearchModal').classList.remove('open');
toast('الفيديو اتحط — شغّليه من الشريط اللي تحته');
}catch(e){
console.warn('video place',e);
imgStatus('مش قادرة أحط الفيديو ده، جرّبي واحد تاني',true);
if(cardEl) cardEl.classList.remove('busy');
}
}
function ytId(u){
const m=String(u||'').match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/);
return m?m[1]:'';
}
async function addYoutubeLink(url){
const id=ytId(url);
if(!id){ imgStatus('ده مش لينك يوتيوب واضح — الصقي لينك الفيديو كامل',true); return; }
imgStatus('بتأكد إن الفيديو يشتغل برّه يوتيوب…');
let blocked=false;
try{
const r=await fetch('https://noembed.com/embed?url=https://www.youtube.com/watch?v='+id);
const j=await r.json();
if(j&&j.error) blocked=true;
}catch(e){ /* offline check not available - try anyway */ }
if(blocked){ imgStatus('الفيديو ده صاحبه مقفّل تشغيله خارج يوتيوب — جرّبي فيديو تاني',true); return; }
try{
if(mediaDoc()) closeMedia(true);
const w=Math.min(700,state.W-90), h=Math.round(w*9/16);
pg().media={id:uid('m'),kind:'iframe',x:(state.W-w)/2,y:(state.H-h)/2,w:w,h:h,
src:'https://www.youtube.com/embed/'+id+'?rel=0&playsinline=1',interact:true,remote:true,name:'YouTube'};
ensureMedia(); pushHistory();
$('#imgSearchModal').classList.remove('open');
toast('الفيديو اتحط على السبورة — شغّليه من مكانه');
}catch(e){
console.warn('yt add',e);
imgStatus('مش قادر أحط الفيديو ده',true);
}
}
$('#modeImages').onclick=()=>setImgMode('images');
$('#modeVideos').onclick=()=>setImgMode('videos');
$('#ytAdd').onclick=()=>addYoutubeLink($('#ytUrl').value.trim());
$('#ytUrl').addEventListener('keydown',e=>{ if(e.key==='Enter') addYoutubeLink(e.target.value.trim()); });
async function vidSearch(){
const raw=$('#imgQuery').value.trim();
if(!raw){ imgStatus('اكتبي اللي عايزة فيديو عنه',true); return; }
if(!navigator.onLine){ imgStatus('مفيش نت — البحث عن فيديو محتاج إنترنت',true); return; }
$('#imgSearchGo').disabled=true;
imgStatus('بدوّر على فيديو…');
try{
const kw=await imgTranslate(raw);
if($('#imgKw')) $('#imgKw').textContent=kw?'كلمات البحث بالإنجليزي: '+kw:'';
const items=await searchCommonsVideos(kw||raw,20);
if(!items.length){
imgStatus('مفيش فيديو واضح للكلمة دي — جرّبي كلمة تانية، أو الصقي لينك يوتيوب فوق',true);
$('#imgGrid').innerHTML=''; return;
}
const g=$('#imgGrid'); g.innerHTML='';
items.forEach(it=>g.appendChild(videoCard(it)));
imgStatus(items.length+' فيديو — دوسي على واحد يتشغّل على السبورة');
}catch(e){
console.warn('video search failed:',(e&&e.message)||e);
imgStatus('مش قادر أوصل للبحث دلوقتي — جرّبي تاني، أو الصقي لينك يوتيوب فوق',true);
}finally{ $('#imgSearchGo').disabled=false; }
}
Object.assign(window.BOARD,{searchCommonsVideos,addYoutubeLink,placeVideo,setImgMode});
(function(){
const $s=s=>document.querySelector(s), $$s=s=>[...document.querySelectorAll(s)];
const norm=s=>(s||'').toString()
.replace(/[\u064B-\u0652\u0670\u0640]/g,'')
.replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
.replace(/[^\p{L}\p{N}]+/gu,' ').trim().toLowerCase();
const stripAl=w=>{
if(w.length>4&&/^(وال|بال|كال|لل|ال)/.test(w)) return w.replace(/^(وال|بال|كال|لل|ال)/,'');
if(w.length>3&&w.indexOf('ال')===0) return w.slice(2);
return w;
};
const STOP=new Set(['ازاي','عايزه','عايز','اشرح','فين','ايه','لي','من','علي','على','في','و','او','ان','انا','هو','هي','بتاع','ده','دي','كده','يا','ممكن','مش','هت','حاجه','حاجة']);
const toks=s=>norm(s).split(' ').filter(Boolean).map(stripAl).filter(w=>w&&!STOP.has(w));
const SYN={
pen:'قلم رسم ايد خطوط ارسم عايزه ارسم ازاي ارسم شخبطه اكتب باليد',
highlighter:'تحديد تظليل هايلايت علمه فوق الكلام هايلايتر',
eraser:'ممحه امسح شيل مسح ممحاه',
text:'كتابه نص اكتب اكتبي حروف مطبوع كلمه',
move:'تحريك سحب نقل حرك حركي عنصر',
pan:'تحريك الشاشه تمرير اسحب السبوره',
arrow:'سهم اسهم اتجاه سهام',
line:'خط مستقيم سطر',
circle:'دايره دايره بيضاوي شكل دايري',
rect:'مستطيل مربع',
triangle:'مثلث زاويه',
curtain:'ستاره تغطيه اخفي ساتره',
note:'استيكي نوت ملاحظه ورقه لاصقه استيكي نوتس',
img:'استيكر استيكرات علميه خليه ورقه ميكروسكوب',
addfile:'اضافه ملف صوره فيديو من الجهاز ارفع حمل',
imgsearch:'بحث صور فيديو مكتبه مفتوحه نت',
laser:'ليزر مؤشر نور اشارة',
clean:'تنعيم تحسين الرسم نظف',
ocr:'قراءه الكتابه اليدويه تحويل نص اقرا كتابتي',
eq:'معادله كسر جذر رياضيات كيمياء موازنه معادلات',
table:'جدول دوري عناصر كيمياء تفاعلي الجدول الدوري',
lab:'تجربه دفتر ساعه ايقاف جدول بيانات رسم بياني',
rec:'تسجيل حصه فيديو تحميل سجل',
pdf:'كتاب pdf منهج ملف بي دي اف الكتب',
video:'فيديو يوتيوب مقطع فيلم',
ruler:'مسطره قياس طول',
protractor:'منقله زاويه قياس زوايا',
spot:'تركيز اضاءه تركيز الضوء سبوت',
drawer:'مكتبه اشكال رموز خلفيات خلفيه',
students:'طلاب الطلاب كود اشترك لينك الطالب سبورات الطلاب طالب',
settings:'اعدادات مفتاح قراءه جيميناي',
btnUndo:'تراجع رجع الغلط امحي الاخير رجوع',
btnRedo:'اعاده كرر',
btnSave:'احفظ نزل سيف صوره صوره السبوره png',
btnSaveFile:'احفظ ملف سيف حفظ السبوره ملف',
btnOpenFile:'فتح ملف افتح سبوره',
btnPrint:'طباعه طبع ورقه برنت',
btnTheme:'ثيم فاتح غامق الوان الوضع لايت',
btnFull:'عرض شاشه كامله كبر الشاشه برزنتيشن عرض تقديمي',
btnClass:'ادوات الحصه مؤقت وقت تايمر',
zIn:'تكبير كبر زوم',zOut:'تصغير صغر',zReset:'ملاءمه ضبط'
};
const DRAWINGS=[
['plant','الخلية النباتية','خلية نباتية خليه نباتيه بلاستيدات'],
['animal','الخلية الحيوانية','خلية حيوانية خليه حيوانيه'],
['mitosis','الانقسام الميتوزي','ميتوزي انقسام خليه انقسام الخلايا'],
['leaf','الورقة والبناء الضوئي','ورقة بناء ضوئي ورقه ضوئيphotosynthesis'],
['flower','الزهرة والتلقيح','زهرة تلقيح زهره لقاح نحله'],
['water','دورة الماء','دورة الماء دوره الماء تبخر مطر'],
['dna','الحمض النووي DNA','dna حمض نووي جينات'],
['heart','القلب والدورة الدموية','قلب دورة دموية شرايين'],
['osmosis','الانتشار والأسموزية','اسموزيه انتشار اسموزية غشاء'],
['plantparts','أجزاء النبات','اجزاء النبات جذر ساق ورقه زهره ثمره'],
['plantlife','دورة حياة النبات','دورة حياه النبات بذره انبات نمو'],
['foodchain','السلسلة الغذائية','سلسله غذائيه منتج مستهلك محللات'],
['matter','حالات المادة وتغيّراتها','حالات الماده صلب سائل غاز انصهار تبخر تجمد'],
['photoresp','البناء الضوئي والتنفس','بناء ضوئي تنفس خلايا طاقه'],
['circulation','الجهاز الدوري','جهاز دوري دم شرايين اورده'],
['nervous','الجهاز العصبي','جهاز عصبي مخ نيورون نخاع'],
['mattertypes','العنصر والمركب والمخلوط','عنصر مركب مخلوط ذرات'],
['chemreaction','التفاعل الكيميائي','تفاعل كيميائي معادله متفاعلات نواتج'],
['forcemotion','القوة والحركة','قوه حركه نيوتن عجله احتكاك'],
['light','الضوء والانعكاس والانكسار','ضوء انعكاس انكسار مرايا عدسه'],
['solar','المجموعة الشمسية','مجموعه شمسيه كواكب شمس'],
['circuit','الدائرة الكهربائية','دائره كهربائيه بطاريه مصباح مفتاح'],
['magnet','المغناطيس وأقطابه','مغناطيس اقطاب مجال'],
['digestive','الجهاز الهضمي','جهاز هضمي معده امعاء'],
['respiratory','الجهاز التنفسي','جهاز تنفسي رئه قصبه'],
['rockcycle','دورة الصخر','دورة الصخر صخور رسوبي ناري متحول'],
['mitosismeiosis','الميتوزي والمنصف','ميتوزي منصف انقسام اختزالي'],
['protein','تخليق البروتين','بروتين تخليق نسخ ترجمه mrna'],
['mendel','قوانين مندل','مندل وراثه جينات بانيت'],
['immune','الجهاز المناعي','مناعه اجسام مضاده تطعيم'],
['hormones','الهرمونات والغدد','هرمونات غدد انسولين'],
['cellresp','التنفس الخلوي','تنفس خلوي atp ميتوكوندريا'],
['equilibrium','الاتزان الكيميائي','اتزان كيميائي لوشاتلييه'],
['ph','الأحماض والقواعد','حمض قاعده ph تعادل'],
['organic','الكيمياء العضوية','عضويه هيدروكربون الكان'],
['motion','الحركة في خط مستقيم','حركه سرعه عجله'],
['waves','الموجات والصوت','موجات صوت تردد طول موجي'],
['static','الكهرباء الساكنه والتيار','كهرباء ساكنه تيار اوم'],
['atom','الذرة والفيزياء الحديثة','ذره بروتون نيوترون نظائر'],
['plantrepro','التكاثر في النبات','تكاثر نبات تلقيح اخصاب'],
['excretory','الجهاز الإخراجي','اخراج كليه بول نفرون'],
['electromagnet','الكهرباء والمغناطيسية','مغناطيس كهربائي محرك مجال']
];
const searchBox=document.getElementById('toolSearch');
const resBox=document.getElementById('toolResults');
let TARGETS=[];
function buildTargets(){
TARGETS=[];
document.querySelectorAll('#rail .tbtn').forEach(b=>{
const id=b.id||b.dataset.tool;
const lbl=(b.querySelector('span')||{}).textContent||b.textContent||'';
TARGETS.push({kind:'rail',el:b,id,label:lbl,syn:SYN[id]||'',hay:''});
});
Object.keys(SYN).forEach(id=>{
if(!/^btn|^z[A-Z]/.test(id)) return;
const el=document.getElementById(id); if(!el) return;
const lbl=(el.querySelector('span')||{}).textContent||el.textContent||'';
if(TARGETS.some(t=>t.id===id)) return;
TARGETS.push({kind:'hdr',el,id,label:lbl,syn:SYN[id]||'',hay:''});
});
DRAWINGS.forEach(d=>TARGETS.push({kind:'drawing',id:d[0],label:d[1],syn:d[2],hay:''}));
TARGETS.push({kind:'animall',id:'animall',label:'رسومات متحركة',syn:'رسومات متحركه رسم خطوه خطوه صوره بتترسم شرح متحرك انيميشن انيميشن تعليمي',hay:''});
TARGETS.push({kind:'curric',id:'curric',label:'المناهج',syn:'منهج مناهج كتاب كتب pdf كتاب المدرسة كتاب المدرسه رسمي فهرس دروس مواصفات امتحان تقييم اسبوعي',hay:''});
TARGETS.forEach(t=>{
t.lab=norm(t.label+' '+t.id+' '+t.id.replace(/^btn/,''));
t.hay=t.lab+' '+norm(t.syn||'');
});
}
function score(t,q,qt){
if(!q) return 0;
let sc=0;
if(t.hay.indexOf(q)>=0) sc+=14;
qt.forEach(w=>{
if(!w) return;
if(t.lab.indexOf(w)>=0) sc+=5;
else if(t.hay.indexOf(w)>=0) sc+=2;
});
return sc;
}
function openAnim(id){
const dr=document.getElementById('drawer'); if(dr) dr.classList.remove('hidden');
const tab=[...document.querySelectorAll('.tab')].find(x=>x.dataset.pane==='paneAnim');
if(tab) tab.click();
if(id&&id!=='animall'&&window.ANIMPICK) window.ANIMPICK(id);
}
function doSearch(){
const raw=searchBox.value.trim();
const q=norm(raw), qt=toks(raw);
document.querySelectorAll('#rail .tbtn').forEach(b=>b.style.opacity='');
document.querySelectorAll('#rail .rg').forEach(r=>r.style.display='');
if(!q){ resBox.style.display='none'; resBox.innerHTML=''; return []; }
const hits=TARGETS.map(t=>({t,sc:score(t,q,qt)})).filter(h=>h.sc>0)
.sort((a,b)=>b.sc-a.sc||(a.t.kind==='drawing'?0:1)).slice(0,8);
document.querySelectorAll('#rail .tbtn').forEach(b=>{
const id=b.id||b.dataset.tool;
const ok=hits.some(h=>h.t.kind==='rail'&&h.t.id===id);
b.style.opacity=ok?'':'0.3';
});
resBox.innerHTML='';
if(!hits.length){
const m=document.createElement('div'); m.className='nores';
m.textContent='مفيش نتيجة لـ «'+raw+'» — جرّبي:';
resBox.appendChild(m);
['pen','eraser','text','btnStudents'].forEach(id=>{
const t=TARGETS.find(x=>x.id===id); if(!t) return;
resBox.appendChild(chipBtn(t.label,()=>{ runTarget(t); }));
});
} else {
hits.forEach(h=>resBox.appendChild(chipBtn((h.t.kind==='drawing'?'✎ ':'')+h.t.label,()=>runTarget(h.t))));
}
resBox.style.display='block';
return hits;
}
function chipBtn(label,fn){
const b=document.createElement('button'); b.className='rchip'; b.textContent=label;
b.onclick=fn; return b;
}
function runTarget(t){
if(t.kind==='rail'){ t.el.click(); t.el.scrollIntoView({block:'nearest'}); }
else if(t.kind==='hdr'){ t.el.click(); }
else if(t.kind==='drawing'||t.kind==='animall'){ openAnim(t.id); }
else if(t.kind==='curric'){ if(window.SB_CURRIC) window.SB_CURRIC.open(); }
searchBox.value=''; doSearch();
toast('تم: '+t.label);
}
if(searchBox&&resBox){
buildTargets();
searchBox.addEventListener('input',doSearch);
document.querySelectorAll('#searchChips .chip').forEach(c=>{
c.onclick=()=>{
searchBox.value=c.textContent;
const h=doSearch();
if(h&&h.length&&h[0].sc>=12) runTarget(h[0].t);
};
});
setTimeout(buildTargets,1500);
}
const A=[];
const CAP=t=>t;
const F='font-family="system-ui,Tahoma,Arial,sans-serif"';
const leg=(y,items)=>items.map((it,i)=>{
const x=442-i*112;
return `<rect x="${x-8}" y="${y-10}" width="18" height="18" rx="5" fill="${it[1]}"/>`+
`<text x="${x-16}" y="${y+5}" fill="#dff6ef" font-size="16" font-weight="700" text-anchor="end">${it[0]}</text>`;
}).join('');
const L=(x,y,t,c,s)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${s||14}" font-weight="800" text-anchor="middle">${t}</text>`;
const AR=(x1,y1,x2,y2,c,w)=>`<path d="M${x1},${y1} L${x2},${y2}" stroke="${c}" stroke-width="${w||3.5}" stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="${(w||3.5)+1.6}" fill="${c}"/>`;
const BOX=(x,y,w,h,c,f)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${f||'#12434d'}" stroke="${c}" stroke-width="2.5"/>`;
A.push({id:'plant',stage:'m',subj:'bio',name:'الخلية النباتية',mode:'add',steps:[
{cap:'١) الجدار الخلوي: غلاف سميك من السليلوز بيحدد شكل الخلية ويحميها.',
svg:`<rect x="70" y="46" width="340" height="232" rx="34" fill="none" stroke="#52cc6c" stroke-width="11"/>`},
{cap:'٢) الغشاء البلازمي: طبقة رقيقة جوه الجدار بتنظّم اللي بيدخل ويخرج من الخلية.',
svg:`<rect x="84" y="60" width="312" height="204" rx="26" fill="none" stroke="#51cd94" stroke-width="3.5"/>`},
{cap:'٣) السيتوبلازم: سائل هلامي بيملا الخلية وبيحصل فيه أغلب التفاعلات.',
svg:`<rect x="86" y="62" width="308" height="200" rx="25" fill="#12434d"/>`},
{cap:'٤) النواة: مركز التحكم، جواها الحمض النووي DNA والنينوكليوس.',
svg:`<circle cx="152" cy="130" r="36" fill="#ffd23f"/><circle cx="152" cy="130" r="13" fill="#ff6b35"/>`},
{cap:'٥) البلاستيدات الخضراء: فيها الكلوروفيل، وهنا بيحصل البناء الضوئي.',
svg:`<ellipse cx="268" cy="102" rx="33" ry="15" fill="#4caf50" transform="rotate(-16 268 102)"/>
<ellipse cx="318" cy="154" rx="28" ry="13" fill="#4caf50" transform="rotate(14 318 154)"/>
<ellipse cx="118" cy="216" rx="28" ry="13" fill="#4caf50" transform="rotate(-8 118 216)"/>
<ellipse cx="268" cy="102" rx="8" ry="4" fill="#08222a" opacity=".45" transform="rotate(-16 268 102)"/>`},
{cap:'٦) الفجوة العصارية الكبيرة: بتخزن المية والأملاح، وهي اللي بتخلي الخلية متشددة.',
svg:`<ellipse cx="252" cy="212" rx="80" ry="42" fill="#51cd94" opacity=".32" stroke="#51cd94" stroke-width="2"/>`},
{cap:'٧) الميتوكوندريا: بيت التنفس الخلوي، بتطلع الطاقة ATP.',
svg:`<ellipse cx="340" cy="232" rx="21" ry="10" fill="#ff6b35" transform="rotate(-14 340 232)"/>
<ellipse cx="104" cy="164" rx="21" ry="10" fill="#ff6b35" transform="rotate(16 104 164)"/>`},
{cap:'٨) الخلاصة: جدار خلوي + بلاستيدات + فجوة كبيرة — وده اللي بيميّز الخلية النباتية.',
svg:`<line x1="40" y1="288" x2="440" y2="288" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
${leg(316,[['النواة','#ffd23f'],['بلاستيدات','#4caf50'],['فجوة','#51cd94'],['ميتوكوندريا','#ff6b35']])}`}
]});
const BLOB='M240,52 C318,48 392,96 396,172 C400,248 322,296 238,294 C150,292 82,250 78,168 C74,94 158,56 240,52 Z';
A.push({id:'animal',stage:'m',subj:'bio',name:'الخلية الحيوانية',mode:'add',steps:[
{cap:'١) الغشاء البلازمي: الخلية الحيوانية مالهاش جدار، فشكلها غير منتظم.',
svg:`<path d="${BLOB}" fill="none" stroke="#51cd94" stroke-width="6"/>`},
{cap:'٢) السيتوبلازم: بيحوي العضيات كلها وبيسمح بحركة المواد جواه.',
svg:`<path d="${BLOB}" fill="#12434d"/>`},
{cap:'٣) النواة: جواها الكروموسومات اللي فيها الصفات الوراثية.',
svg:`<circle cx="178" cy="150" r="44" fill="#ffd23f"/><circle cx="178" cy="150" r="15" fill="#ff6b35"/>`},
{cap:'٤) الميتوكوندريا: أكتر عددًا في الخلية الحيوانية لأنها بتستهلك طاقة أكتر.',
svg:`<ellipse cx="308" cy="112" rx="32" ry="14" fill="#ff6b35" transform="rotate(-16 308 112)"/>
<ellipse cx="316" cy="212" rx="28" ry="12" fill="#ff6b35" transform="rotate(12 316 212)"/>`},
{cap:'٥) الشبكة الإندوبلازمية والجسم الجولجي: نقل وتجهيز البروتينات.',
svg:`<path d="M104,206 q22,-15 44,0 q22,15 44,0" fill="none" stroke="#51cd94" stroke-width="4"/>
<path d="M104,226 q22,-15 44,0 q22,15 44,0" fill="none" stroke="#51cd94" stroke-width="4"/>
<path d="M286,254 q18,-24 36,0 q-18,11 -36,0" fill="none" stroke="#ffd23f" stroke-width="4"/>
<path d="M286,270 q18,-24 36,0 q-18,11 -36,0" fill="none" stroke="#ffd23f" stroke-width="4"/>`},
{cap:'٦) الخلاصة: مفيش جدار خلوي ولا بلاستيدات — الفرق الأساسي عن الخلية النباتية.',
svg:`<line x1="40" y1="288" x2="440" y2="288" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
${leg(316,[['النواة','#ffd23f'],['ميتوكوندريا','#ff6b35'],['شبكة إندوبلازمية','#51cd94'],['جسم جولجي','#ffd23f']])}`}
]});
const CELL=`<ellipse cx="240" cy="168" rx="132" ry="112" fill="#12434d" stroke="#51cd94" stroke-width="4"/>`;
const chr=(x,y,rot,c)=>`<rect x="${x}" y="${y}" width="10" height="52" rx="5" fill="${c}" transform="rotate(${rot} ${x+5} ${y+26})"/>`;
A.push({id:'mitosis',stage:'m',subj:'bio',name:'الانقسام الميتوزي',mode:'frame',steps:[
{cap:'١) الطور التمهيدي: الكروموسومات بتظهر خيوط قصيرة، والغلاف النووي بيختفي.',
svg:CELL+`<circle cx="240" cy="168" r="74" fill="none" stroke="#ffd23f" stroke-width="3" stroke-dasharray="8 7"/>
<path d="M214,132 l30,30 M244,132 l-30,30" stroke="#ff6b35" stroke-width="7" stroke-linecap="round"/>
<path d="M246,186 l30,30 M276,186 l-30,30" stroke="#ffd23f" stroke-width="7" stroke-linecap="round"/>
<path d="M200,196 l24,24 M224,196 l-24,24" stroke="#ff6b35" stroke-width="6" stroke-linecap="round" opacity=".8"/>`},
{cap:'٢) الطور الاستوائي: الكروموسومات بتصطف على خط استواء الخلية.',
svg:CELL+`<line x1="112" y1="168" x2="368" y2="168" stroke="#51cd94" stroke-width="2" stroke-dasharray="7 7"/>
${chr(168,140,0,'#ff6b35')}${chr(200,140,0,'#ffd23f')}${chr(232,140,0,'#ff6b35')}${chr(264,140,0,'#ffd23f')}
<circle cx="240" cy="56" r="6" fill="#51cd94"/><circle cx="240" cy="280" r="6" fill="#51cd94"/>
<path d="M240,62 L172,140 M240,62 L300,140 M240,274 L172,196 M240,274 L300,196" stroke="rgba(155,231,196,.5)" stroke-width="2"/>`},
{cap:'٣) الطور الانفصالي: كل كروماتيد بيتسحب ناحية قطب، فبيبقى عندنا مجموعتين.',
svg:CELL+`<circle cx="240" cy="56" r="7" fill="#51cd94"/><circle cx="240" cy="280" r="7" fill="#51cd94"/>
<path d="M240,62 L186,118 M240,62 L222,118 M240,62 L258,118 M240,62 L294,118" stroke="rgba(155,231,196,.55)" stroke-width="2"/>
<path d="M240,274 L186,218 M240,274 L222,218 M240,274 L258,218 M240,274 L294,218" stroke="rgba(155,231,196,.55)" stroke-width="2"/>
<path d="M176,116 l16,16 M192,116 l-16,16" stroke="#ff6b35" stroke-width="6" stroke-linecap="round"/>
<path d="M216,116 l16,16 M232,116 l-16,16" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/>
<path d="M256,116 l16,16 M272,116 l-16,16" stroke="#ff6b35" stroke-width="6" stroke-linecap="round"/>
<path d="M288,116 l16,16 M304,116 l-16,16" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/>
<path d="M176,204 l16,16 M192,204 l-16,16" stroke="#ff6b35" stroke-width="6" stroke-linecap="round"/>
<path d="M216,204 l16,16 M232,204 l-16,16" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/>
<path d="M256,204 l16,16 M272,204 l-16,16" stroke="#ff6b35" stroke-width="6" stroke-linecap="round"/>
<path d="M288,204 l16,16 M304,204 l-16,16" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/>`},
{cap:'٤) الطور النهائي: غلافان نوويان جداد، والخلية بتتقسم لنصين متساويين.',
svg:`<ellipse cx="168" cy="168" rx="80" ry="106" fill="#12434d" stroke="#51cd94" stroke-width="4"/>
<ellipse cx="312" cy="168" rx="80" ry="106" fill="#12434d" stroke="#51cd94" stroke-width="4"/>
<circle cx="168" cy="168" r="38" fill="none" stroke="#ffd23f" stroke-width="3"/>
<circle cx="312" cy="168" r="38" fill="none" stroke="#ffd23f" stroke-width="3"/>
<circle cx="168" cy="168" r="12" fill="#ff6b35"/><circle cx="312" cy="168" r="12" fill="#ff6b35"/>
<path d="M240,62 q-16,106 0,212" stroke="#ffd23f" stroke-width="3" fill="none" stroke-dasharray="8 7"/>`}
]});
A.push({id:'leaf',stage:'m',subj:'bio',name:'الورقة والبناء الضوئي',mode:'add',steps:[
{cap:'١) الورقة: مصنع الغذاء في النبات، وسطحها العريض بيستقبل أكبر قدر من الضوء.',
svg:`<path d="M240,64 C330,64 372,120 372,176 C372,236 314,276 240,276 C166,276 108,236 108,176 C108,120 150,64 240,64 Z"
fill="#1d6b3f" stroke="#52cc6c" stroke-width="5"/>`},
{cap:'٢) العروق: بتنقل المية والأملاح لكل جزء في الورقة.',
svg:`<path d="M240,70 L240,270" stroke="#51cd94" stroke-width="5"/>
<path d="M240,120 L172,96 M240,120 L308,96 M240,168 L150,150 M240,168 L330,150 M240,216 L176,232 M240,216 L304,232"
stroke="#51cd94" stroke-width="3"/>`},
{cap:'٣) ضوء الشمس: الطاقة اللي بتشغّل التفاعل، وبيمتصها الكلوروفيل الأخضر.',
svg:`<circle cx="62" cy="52" r="22" fill="#ffd23f"/>
<path d="M96,52 h26 M92,74 l20,14 M92,30 l20,-14" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/>
<text x="62" y="96" fill="#ffd23f" font-size="14" font-weight="800" text-anchor="middle">ضوء</text>`},
{cap:'٤) المدخلات: ثاني أكسيد الكربون من الهوا، والمية من الجذور عن طريق العروق.',
svg:`<path d="M30,196 h66" stroke="#51cd94" stroke-width="4" stroke-linecap="round"/>
<path d="M96,196 l-13,-8 v16 z" fill="#51cd94"/>
<text x="30" y="182" fill="#51cd94" font-size="15" font-weight="800">CO₂</text>
<path d="M168,336 v-58" stroke="#4fc3f7" stroke-width="4" stroke-linecap="round"/>
<path d="M168,278 l-8,13 h16 z" fill="#4fc3f7"/>
<text x="168" y="356" fill="#4fc3f7" font-size="15" font-weight="800" text-anchor="middle">H₂O</text>`},
{cap:'٥) المخرجات: أكسجين بيطلع للهوا، وجلوكوز (غذاء) بيتخزن في النبات.',
svg:`<path d="M300,96 q34,-30 62,-40" stroke="#ffd23f" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M362,56 l-14,2 l6,13 z" fill="#ffd23f"/>
<text x="392" y="46" fill="#ffd23f" font-size="15" font-weight="800" text-anchor="middle">O₂</text>
<path d="M368,214 q30,10 52,26" stroke="#ff6b35" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M420,240 l-3,-14 l-12,9 z" fill="#ff6b35"/>
<text x="438" y="212" fill="#ff6b35" font-size="15" font-weight="800" text-anchor="end">جلوكوز</text>`},
{cap:'٦) الخلاصة: مية + ثاني أكسيد كربون + ضوء ← جلوكوز + أكسجين، وبيحصل في البلاستيدات الخضراء.',
svg:`<line x1="30" y1="300" x2="450" y2="300" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
<text x="240" y="330" fill="#ffd23f" font-size="15" font-weight="800" text-anchor="middle" direction="rtl">مية + ثاني أكسيد كربون + ضوء ← جلوكوز + أكسجين</text>`}
]});
A.push({id:'flower',stage:'p',subj:'bio',name:'الزهرة والتلقيح',mode:'add',steps:[
{cap:'١) الساق والأوراق: بتحمل الزهرة وبتوصلها المية والأملاح.',
svg:`<path d="M240,140 L240,330" stroke="#4caf50" stroke-width="8"/>
<path d="M240,250 q-60,-30 -80,10 q50,26 80,-10 Z" fill="#4caf50"/>
<path d="M240,286 q60,-30 80,10 q-50,26 -80,-10 Z" fill="#4caf50"/>`},
{cap:'٢) البتلات: ألوانها وريحتها بتجذب النحل والفراشات.',
svg:`<ellipse cx="240" cy="70" rx="34" ry="46" fill="#ff6b9d"/>
<ellipse cx="180" cy="100" rx="32" ry="44" fill="#ff8fb3" transform="rotate(-40 180 100)"/>
<ellipse cx="300" cy="100" rx="32" ry="44" fill="#ff8fb3" transform="rotate(40 300 100)"/>
<ellipse cx="150" cy="160" rx="30" ry="40" fill="#ff6b9d" transform="rotate(-75 150 160)"/>
<ellipse cx="330" cy="160" rx="30" ry="40" fill="#ff6b9d" transform="rotate(75 330 160)"/>`},
{cap:'٣) المبيض: الجزء السفلي اللي جواه البويضات، وبعد التلقيح بيكوّن الثمرة.',
svg:`<ellipse cx="240" cy="176" rx="46" ry="30" fill="#ffd23f"/>
<circle cx="222" cy="176" r="7" fill="#ff6b35"/><circle cx="240" cy="182" r="7" fill="#ff6b35"/>
<circle cx="258" cy="176" r="7" fill="#ff6b35"/>`},
{cap:'٤) السداة: الخيط والمتك اللي فوقه حبوب اللقاح الصفراء.',
svg:`<path d="M240,166 L240,86" stroke="#51cd94" stroke-width="4"/>
<circle cx="240" cy="80" r="11" fill="#ffd23f"/>
<circle cx="228" cy="72" r="3" fill="#cdba51"/><circle cx="248" cy="70" r="3" fill="#cdba51"/>
<circle cx="240" cy="62" r="3" fill="#cdba51"/>`},
{cap:'٥) الميسم: سطح لزج في قمة المدقة بيمسك حبوب اللقاح.',
svg:`<path d="M300,176 L300,74" stroke="#52cc6c" stroke-width="4"/>
<circle cx="300" cy="68" r="10" fill="#51cd94"/>
<text x="330" y="62" fill="#51cd94" font-size="15" font-weight="700" text-anchor="middle">الميسم</text>`},
{cap:'٦) التلقيح: حبة لقاح بتنتقل من المتك للميسم، وبعدها بيبدأ تكوين البذرة والثمرة.',
svg:`<path d="M250,74 q40,-42 46,4" stroke="#ffd23f" stroke-width="3" fill="none" stroke-dasharray="6 5"/>
<path d="M292,86 l4,-14 l-14,2 z" fill="#ffd23f"/>
<circle cx="266" cy="58" r="4" fill="#cdba51"/><circle cx="276" cy="52" r="4" fill="#cdba51"/>
<line x1="40" y1="292" x2="440" y2="292" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
<text x="240" y="330" fill="#ffd23f" font-size="16" font-weight="700" text-anchor="middle" direction="rtl">حبة لقاح ← الميسم ← الإخصاب ← بذرة وثمرة</text>`}
]});
A.push({id:'water',stage:'p',subj:'earth',name:'دورة الماء',mode:'add',steps:[
{cap:'١) البحر: أكبر خزان للمية على سطح الأرض.',
svg:`<path d="M30,300 q60,-22 120,0 q60,22 120,0 q60,-22 120,0 L390,350 L30,350 Z" fill="#1d6fa5"/>
<path d="M30,300 q60,-22 120,0 q60,22 120,0 q60,-22 120,0" stroke="#4fc3f7" stroke-width="3" fill="none"/>`},
{cap:'٢) الشمس: مصدر الطاقة اللي بيحرّك الدورة كلها.',
svg:`<circle cx="392" cy="62" r="30" fill="#ffd23f"/>
<path d="M392,20 v-12 M392,104 v12 M350,62 h-12 M434,62 h12 M362,32 l-9,-9 M422,92 l9,9 M422,32 l9,-9 M362,92 l-9,9"
stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/>`},
{cap:'٣) التبخّر: حرارة الشمس بتحوّل مية البحر لبخار بيطلع لفوق.',
svg:`<path d="M120,286 q-14,-46 4,-84" stroke="#51cd94" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M126,196 l-12,10 l16,8 z" fill="#51cd94"/>
<path d="M196,286 q-14,-46 4,-84" stroke="#51cd94" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M202,196 l-12,10 l16,8 z" fill="#51cd94"/>
<text x="150" y="176" fill="#51cd94" font-size="16" font-weight="700" text-anchor="middle">تبخّر</text>`},
{cap:'٤) التكاثف: البخار بيبرد فوق وبيتحول لقطرات صغيرة مكوّنة السحاب.',
svg:`<ellipse cx="150" cy="104" rx="62" ry="34" fill="#cfe8f5"/>
<ellipse cx="196" cy="88" rx="46" ry="30" fill="#e6f4fb"/>
<ellipse cx="108" cy="92" rx="40" ry="26" fill="#e6f4fb"/>
<text x="150" y="150" fill="#cfe8f5" font-size="15" font-weight="700" text-anchor="middle">تكاثف</text>`},
{cap:'٥) التساقط: القطرات بتكبر وتنزل مطر أو تلج.',
svg:`<path d="M118,124 v34 M150,130 v40 M182,124 v34 M134,140 v30 M166,140 v30" stroke="#4fc3f7" stroke-width="4" stroke-linecap="round"/>
<path d="M118,158 l-4,-8 h8 z M150,170 l-4,-8 h8 z M182,158 l-4,-8 h8 z M134,170 l-4,-8 h8 z M166,170 l-4,-8 h8 z" fill="#4fc3f7"/>`},
{cap:'٦) الجريان: المية بترجع للبحر تاني، والدورة بتتكرر من غير توقف.',
svg:`<path d="M60,236 q120,44 240,20" stroke="#4fc3f7" stroke-width="4" fill="none" stroke-dasharray="8 6"/>
<path d="M300,256 l-16,-4 l6,-12 z" fill="#4fc3f7"/>
<text x="240" y="212" fill="#51cd94" font-size="16" font-weight="700" text-anchor="middle">جريان ← البحر</text>
<line x1="40" y1="292" x2="440" y2="292" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>`}
]});
A.push({id:'dna',stage:'s',subj:'bio',name:'الحمض النووي DNA',mode:'add',steps:[
{cap:'١) الشكل الحلزوني: سلسلتان ملفوفتان حوالين بعض زي السلم الملفوف.',
svg:`<path d="M150,40 C230,90 230,130 150,180 C70,230 70,270 150,320" stroke="#51cd94" stroke-width="6" fill="none"/>
<path d="M330,40 C250,90 250,130 330,180 C410,230 410,270 330,320" stroke="#ffd23f" stroke-width="6" fill="none"/>`},
{cap:'٢) الدرجات: القواعد النيتروجينية بتربط السلسلتين زي درجات السلم.',
svg:`<path d="M172,62 h136 M196,92 h88 M172,122 h136 M196,152 h88 M172,196 h136 M196,226 h88 M172,256 h136 M196,286 h88"
stroke="#cfe8f5" stroke-width="4" stroke-linecap="round" opacity=".8"/>`},
{cap:'٣) أزواج القواعد: A مع T، وG مع C — الترتيب هو اللي بيحمل الصفات.',
svg:`<text x="240" y="82" fill="#ff6b35" font-size="15" font-weight="800" text-anchor="middle">A — T</text>
<text x="240" y="112" fill="#4fc3f7" font-size="15" font-weight="800" text-anchor="middle">G — C</text>
<text x="240" y="142" fill="#ff6b35" font-size="15" font-weight="800" text-anchor="middle">T — A</text>
<text x="240" y="172" fill="#4fc3f7" font-size="15" font-weight="800" text-anchor="middle">C — G</text>
<text x="240" y="212" fill="#ff6b35" font-size="15" font-weight="800" text-anchor="middle">A — T</text>
<text x="240" y="242" fill="#4fc3f7" font-size="15" font-weight="800" text-anchor="middle">G — C</text>`},
{cap:'٤) السلسلتان متعاكستان في الاتجاه، وده اللي بيخلي اللف صح.',
svg:`<text x="150" y="24" fill="#51cd94" font-size="14" font-weight="800" text-anchor="middle">5′</text>
<text x="330" y="24" fill="#ffd23f" font-size="14" font-weight="800" text-anchor="middle">3′</text>
<text x="150" y="342" fill="#51cd94" font-size="14" font-weight="800" text-anchor="middle">3′</text>
<text x="330" y="342" fill="#ffd23f" font-size="14" font-weight="800" text-anchor="middle">5′</text>`},
{cap:'٥) الخلاصة: DNA بيحمل التعليمات اللي بتحدد صفات الكائن الحي.',
svg:`<line x1="40" y1="330" x2="440" y2="330" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
<text x="240" y="356" fill="#ffd23f" font-size="16" font-weight="700" text-anchor="middle" direction="rtl">الجين ← DNA ← الكروموسوم ← النواة</text>`}
]});
A.push({id:'heart',stage:'m',subj:'bio',name:'القلب والدورة الدموية',mode:'add',steps:[
{cap:'١) القلب: عضلة بتدفع الدم لكل الجسم، بحجم قبضة الإيد.',
svg:`<path d="M240,300 C150,240 96,196 96,140 C96,96 134,70 172,70 C204,70 228,88 240,112 C252,88 276,70 308,70 C346,70 384,96 384,140 C384,196 330,240 240,300 Z"
fill="#c62828" stroke="#ff6b35" stroke-width="4"/>`},
{cap:'٢) أربع حجرات: أذينان فوق وبطينان تحت، وبينهم صمامات بتمنع رجوع الدم.',
svg:`<path d="M240,120 L240,272" stroke="#08222a" stroke-width="3" opacity=".7"/>
<path d="M120,178 h240" stroke="#08222a" stroke-width="3" opacity=".7"/>
<text x="300" y="150" fill="#fff" font-size="13" font-weight="800" text-anchor="middle">أذين أيسر</text>
<text x="180" y="150" fill="#fff" font-size="13" font-weight="800" text-anchor="middle">أذين أيمن</text>
<text x="300" y="226" fill="#fff" font-size="13" font-weight="800" text-anchor="middle">بطين أيسر</text>
<text x="180" y="226" fill="#fff" font-size="13" font-weight="800" text-anchor="middle">بطين أيمن</text>`},
{cap:'٣) الشرايين (أحمر): بتطلع الدم المؤكسج من البطين الأيسر لكل الجسم.',
svg:`<path d="M300,120 q10,-70 -10,-96" stroke="#ff3b30" stroke-width="8" fill="none" stroke-linecap="round"/>
<path d="M290,26 l-14,10 l16,10 z" fill="#ff3b30"/>
<text x="374" y="96" fill="#ff8f88" font-size="15" font-weight="800" text-anchor="middle">شرايين</text>`},
{cap:'٤) الأوردة (أزرق): بترجّع الدم غير المؤكسج من الجسم للقلب.',
svg:`<path d="M180,120 q-14,-70 8,-96" stroke="#4fc3f7" stroke-width="8" fill="none" stroke-linecap="round"/>
<path d="M188,26 l14,10 l-16,10 z" fill="#4fc3f7"/>
<text x="112" y="96" fill="#9adcf9" font-size="15" font-weight="800" text-anchor="middle">أوردة</text>`},
{cap:'٥) الرئتان: الدم بيمر عليهم ياخد أكسجين ويطلع ثاني أكسيد الكربون.',
svg:`<ellipse cx="176" cy="72" rx="30" ry="42" fill="#e6b3c8" opacity=".85"/>
<ellipse cx="304" cy="72" rx="30" ry="42" fill="#e6b3c8" opacity=".85"/>
<text x="240" y="70" fill="#08222a" font-size="14" font-weight="800" text-anchor="middle">رئتان</text>`},
{cap:'٦) الخلاصة: القلب ← شرايين ← الجسم ← أوردة ← القلب، والدورة بتتكرر.',
svg:`<line x1="40" y1="312" x2="440" y2="312" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
<text x="240" y="340" fill="#ffd23f" font-size="16" font-weight="700" text-anchor="middle" direction="rtl">قلب ← شرايين ← جسم ← أوردة ← قلب</text>`}
]});
A.push({id:'osmosis',stage:'m',subj:'bio',name:'الانتشار والأسموزية',mode:'add',steps:[
{cap:'١) الوعاء: نبدأ بمحلولين على جنبي غشاء شبه منفذ.',
svg:`<rect x="70" y="70" width="340" height="220" rx="16" fill="#0f3b45" stroke="#51cd94" stroke-width="4"/>
<rect x="72" y="72" width="168" height="216" fill="#12434d"/>
<rect x="240" y="72" width="168" height="216" fill="#123a52"/>`},
{cap:'٢) الغشاء شبه المنفذ: بيمرّ منه المية والجزيئات الصغيرة بس.',
svg:`<line x1="240" y1="72" x2="240" y2="288" stroke="#ffd23f" stroke-width="5" stroke-dasharray="10 8"/>
<text x="240" y="308" fill="#ffd23f" font-size="14" font-weight="800" text-anchor="middle">غشاء شبه منفذ</text>`},
{cap:'٣) التركيز مختلف: جزيئات كتير على الشمال وقليلة على اليمين.',
svg:`<circle cx="110" cy="120" r="9" fill="#ff6b35"/><circle cx="160" cy="150" r="9" fill="#ff6b35"/>
<circle cx="120" cy="200" r="9" fill="#ff6b35"/><circle cx="180" cy="230" r="9" fill="#ff6b35"/>
<circle cx="140" cy="255" r="9" fill="#ff6b35"/><circle cx="196" cy="108" r="9" fill="#ff6b35"/>
<circle cx="300" cy="150" r="9" fill="#ff6b35"/><circle cx="340" cy="240" r="9" fill="#ff6b35"/>`},
{cap:'٤) الانتشار: الجزيئات بتتحرك من التركيز العالي للقليل لحد ما تتوازن.',
svg:`<path d="M214,140 h52" stroke="#51cd94" stroke-width="4" stroke-linecap="round"/>
<path d="M266,140 l-12,-8 v16 z" fill="#51cd94"/>
<path d="M266,210 h-52" stroke="#51cd94" stroke-width="4" stroke-linecap="round"/>
<path d="M214,210 l12,-8 v16 z" fill="#51cd94"/>
<text x="240" y="180" fill="#51cd94" font-size="14" font-weight="700" text-anchor="middle">انتشار</text>`},
{cap:'٥) الأسموزية: مية بتعدّي ناحية التركيز الأعلى، والجزيئات الكبيرة مبتعديش.',
svg:`<path d="M300,100 q-40,40 -30,80" stroke="#4fc3f7" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M268,178 l-2,-14 l14,6 z" fill="#4fc3f7"/>
<text x="350" y="120" fill="#9adcf9" font-size="14" font-weight="700" text-anchor="middle">مية</text>
<circle cx="320" cy="200" r="14" fill="#c8a2c8"/><circle cx="360" cy="150" r="14" fill="#c8a2c8"/>
<text x="340" y="240" fill="#e3cbe3" font-size="13" font-weight="700" text-anchor="middle">جزيء كبير</text>`},
{cap:'٦) الخلاصة: الاتنين حركة من التركيز العالي للقليل — الأسموزية خاصة بالميّة.',
svg:`<line x1="40" y1="316" x2="440" y2="316" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
<text x="240" y="352" fill="#ffd23f" font-size="14" font-weight="800" text-anchor="middle" direction="rtl">من التركيز العالي ← للتركيز القليل</text>`}
]});
A.push({id:'plantparts',stage:'p',subj:'bio',name:'أجزاء النبات',mode:'add',steps:[
{cap:'١) الجذر: بيثبّت النبات في التربة وبيشرب منها المية والأملاح.',
svg:`<path d="M240,300 v-70 M240,300 l-26,26 M240,300 l26,26 M240,290 l-40,10 M240,290 l40,10"
stroke="#c98b4b" stroke-width="7" stroke-linecap="round" fill="none"/>`},
{cap:'٢) الساق: بتحمل الأوراق والزهرة، وبتنقل المية من الجذر لفوق.',
svg:`<path d="M240,232 V70" stroke="#4caf50" stroke-width="10" stroke-linecap="round"/>`},
{cap:'٣) الورقة: هنا بيحصل البناء الضوئي، وبتتنفس النبات.',
svg:`<path d="M240,150 q-70,-26 -96,16 q60,34 96,-16 Z" fill="#4caf50"/>
<path d="M240,196 q70,-26 96,16 q-60,34 -96,-16 Z" fill="#4caf50"/>`},
{cap:'٤) الزهرة: عضو التكاثر، وفيها أعضاء التذكير والتأنيث.',
svg:`<circle cx="240" cy="56" r="16" fill="#ffd23f"/>
<ellipse cx="240" cy="30" rx="16" ry="12" fill="#ff6b9d"/>
<ellipse cx="214" cy="46" rx="15" ry="11" fill="#ff8fb3" transform="rotate(-40 214 46)"/>
<ellipse cx="266" cy="46" rx="15" ry="11" fill="#ff8fb3" transform="rotate(40 266 46)"/>`},
{cap:'٥) الثمرة: ناتجة عن الإخصاب، وجواها البذور اللي منها يطلع نبات جديد.',
svg:`<circle cx="240" cy="112" r="16" fill="#ff6b35"/>
<circle cx="234" cy="108" r="3" fill="#cdba51"/><circle cx="246" cy="112" r="3" fill="#cdba51"/>`},
{cap:'٦) الخلاصة: جذر ← ساق ← ورقة ← زهرة ← ثمرة، وكل جزء له وظيفة.',
svg:`<line x1="30" y1="330" x2="450" y2="330" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
<text x="240" y="356" fill="#ffd23f" font-size="15" font-weight="800" text-anchor="middle" direction="rtl">جذر ← ساق ← ورقة ← زهرة ← ثمرة</text>`}
]});
A.push({id:'plantlife',stage:'p',subj:'bio',name:'دورة حياة النبات',mode:'frame',steps:[
{cap:'١) البذرة: بداية كل نبات، وجواها الجنين وغذاء مخزّن.',
svg:`<ellipse cx="240" cy="240" rx="34" ry="26" fill="#c98b4b"/>
<ellipse cx="240" cy="240" rx="20" ry="14" fill="#8a5a2b"/>
<path d="M120,286 h240" stroke="#6b4a2b" stroke-width="10" stroke-linecap="round"/>`},
{cap:'٢) الإنبات: البذرة بتمتص المية، والجذير بيطلع الأول.',
svg:`<path d="M120,286 h240" stroke="#6b4a2b" stroke-width="10" stroke-linecap="round"/>
<ellipse cx="240" cy="238" rx="32" ry="24" fill="#c98b4b"/>
<path d="M240,262 v34 M240,280 l-16,16 M240,280 l16,16" stroke="#e6d3b3" stroke-width="6" fill="none" stroke-linecap="round"/>`},
{cap:'٣) النبات الصغير: الساق بتمد لفوق والأوراق بتفتح.',
svg:`<path d="M120,286 h240" stroke="#6b4a2b" stroke-width="10" stroke-linecap="round"/>
<path d="M240,282 V170" stroke="#4caf50" stroke-width="8"/>
<path d="M240,214 q-42,-14 -58,10 q36,20 58,-10 Z" fill="#4caf50"/>
<path d="M240,240 q42,-14 58,10 q-36,20 -58,-10 Z" fill="#4caf50"/>`},
{cap:'٤) النبات المزهر: بيكبر وبيطلّع زهرة بعد ما ياخد ضوء ومية كفاية.',
svg:`<path d="M120,286 h240" stroke="#6b4a2b" stroke-width="10" stroke-linecap="round"/>
<path d="M240,282 V140" stroke="#4caf50" stroke-width="8"/>
<path d="M240,200 q-46,-16 -64,10 q40,22 64,-10 Z" fill="#4caf50"/>
<path d="M240,232 q46,-16 64,10 q-40,22 -64,-10 Z" fill="#4caf50"/>
<circle cx="240" cy="126" r="20" fill="#ffd23f"/>
<ellipse cx="240" cy="98" rx="16" ry="13" fill="#ff6b9d"/>
<ellipse cx="212" cy="118" rx="15" ry="12" fill="#ff8fb3" transform="rotate(-40 212 118)"/>
<ellipse cx="268" cy="118" rx="15" ry="12" fill="#ff8fb3" transform="rotate(40 268 118)"/>`},
{cap:'٥) الثمرة والبذور: الزهرة بتحوّل لثمرة، والدورة تبدأ من جديد.',
svg:`<path d="M120,286 h240" stroke="#6c4a2b" stroke-width="10" stroke-linecap="round"/>
<path d="M240,282 V150" stroke="#4caf50" stroke-width="8"/>
<circle cx="240" cy="132" r="26" fill="#ff6b35"/>
<circle cx="232" cy="126" r="3.5" fill="#cdba51"/><circle cx="248" cy="130" r="3.5" fill="#cdba51"/>
<circle cx="240" cy="140" r="3.5" fill="#cdba51"/>
<text x="240" y="326" fill="#ffd23f" font-size="16" font-weight="800" text-anchor="middle" direction="rtl">بذرة ← نبات ← زهرة ← ثمرة ← بذور</text>`}
]});
A.push({id:'foodchain',stage:'p',subj:'bio',name:'السلسلة الغذائية',mode:'add',steps:[
{cap:'١) الشمس: مصدر الطاقة الأول لكل سلسلة غذائية.',
svg:`<circle cx="60" cy="70" r="26" fill="#ffd23f"/>
<path d="M60,30 v-14 M60,110 v14 M20,70 h-14 M100,70 h14 M32,42 l-10,-10 M88,98 l10,10 M88,42 l10,-10 M32,98 l-10,10"
stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/>`},
{cap:'٢) المنتج: النبات بيصنع غذاءه بنفسه من ضوء الشمس.',
svg:`<path d="M150,150 v70" stroke="#4caf50" stroke-width="7"/>
<path d="M150,170 q-36,-14 -50,8 q30,20 50,-8 Z" fill="#4caf50"/>
<path d="M150,196 q36,-14 50,8 q-30,20 -50,-8 Z" fill="#4caf50"/>
<text x="150" y="256" fill="#51cd94" font-size="14" font-weight="800" text-anchor="middle">منتج</text>`},
{cap:'٣) المستهلك الأول: حيوان عاشب بياكل النبات.',
svg:`<ellipse cx="250" cy="176" rx="34" ry="22" fill="#e6b3c8"/>
<circle cx="284" cy="164" r="14" fill="#e6b3c8"/>
<path d="M286,152 q6,-12 14,-10" stroke="#e6b3c8" stroke-width="4" fill="none"/>
<path d="M236,198 v16 M262,198 v16" stroke="#e6b3c8" stroke-width="5" stroke-linecap="round"/>
<text x="250" y="256" fill="#51cd94" font-size="14" font-weight="800" text-anchor="middle">مستهلك أول</text>`},
{cap:'٤) المستهلك الثاني: حيوان لاحم بياكل الحيوان العاشب.',
svg:`<path d="M320,160 l46,0 l16,18 l-16,18 l-46,0 z" fill="#ff6b35"/>
<path d="M336,196 v16 M366,196 v16" stroke="#ff6b35" stroke-width="5" stroke-linecap="round"/>
<circle cx="372" cy="172" r="4" fill="#08222a"/>
<text x="356" y="256" fill="#ffb08a" font-size="14" font-weight="800" text-anchor="middle">مستهلك ثاني</text>`},
{cap:'٥) المحللات: البكتيريا والفطريات بتحلل البقايا وترجّع العناصر للتربة.',
svg:`<circle cx="240" cy="300" r="7" fill="#51cd94"/><circle cx="268" cy="308" r="6" fill="#51cd94"/>
<circle cx="212" cy="308" r="6" fill="#51cd94"/><circle cx="254" cy="322" r="5" fill="#51cd94"/>
<text x="240" y="348" fill="#51cd94" font-size="14" font-weight="800" text-anchor="middle">محللات</text>
<path d="M116,150 q40,20 70,6 M196,190 q30,10 44,0 M300,180 q34,4 40,-2 M356,196 q-20,60 -70,84 M240,270 q0,14 0,20"
stroke="rgba(255,210,63,.6)" stroke-width="3" fill="none" stroke-dasharray="7 6"/>`}
]});
A.push({id:'matter',stage:'p',subj:'chem',name:'حالات المادة وتغيّراتها',mode:'add',steps:[
{cap:'١) الحالة الصلبة: جزيئات متراصة ومرتبة، وليها شكل وحجم ثابتين.',
svg:`<rect x="46" y="120" width="112" height="112" rx="10" fill="#12434d" stroke="#51cd94" stroke-width="3"/>
<g fill="#ffd23f">${[0,1,2].map(i=>[0,1,2].map(j=>`<circle cx="${74+i*28}" cy="${148+j*28}" r="8"/>`).join('')).join('')}</g>
<text x="102" y="258" fill="#51cd94" font-size="15" font-weight="800" text-anchor="middle">صلبة</text>`},
{cap:'٢) الحالة السائلة: الجزيئات متقاربة بس بتتحرك، فبتاخد شكل الإناء.',
svg:`<path d="M186,140 h96 v92 h-96 z" fill="#123a52" stroke="#4fc3f7" stroke-width="3"/>
<path d="M186,164 q24,-10 48,0 q24,10 48,0 v68 h-96 z" fill="#1d6fa5" opacity=".7"/>
<g fill="#ffd23f">${[[210,196],[240,186],[266,200],[224,222],[254,230]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="8"/>`).join('')}</g>
<text x="234" y="258" fill="#51cd94" font-size="15" font-weight="800" text-anchor="middle">سائلة</text>`},
{cap:'٣) الحالة الغازية: الجزيئات بعيدة وسريعة، وبتملا أي مكان.',
svg:`<rect x="318" y="120" width="118" height="112" rx="10" fill="#0f3b45" stroke="#51cd94" stroke-width="3" stroke-dasharray="6 5"/>
<g fill="#ffd23f">${[[340,146],[398,140],[420,180],[352,196],[386,214],[330,220]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="8"/>`).join('')}</g>
<text x="377" y="258" fill="#51cd94" font-size="15" font-weight="800" text-anchor="middle">غازية</text>`},
{cap:'٤) الانصهار: الصلب بيتحول لسائل لما يسخن (تلج ← مية).',
svg:`<path d="M158,190 h28" stroke="#ff6b35" stroke-width="4"/><path d="M186,190 l-12,-8 v16 z" fill="#ff6b35"/>
<text x="172" y="104" fill="#ffb08a" font-size="13" font-weight="800" text-anchor="middle">انصهار</text>`},
{cap:'٥) التبخّر: السائل بيتحول لغاز بالحرارة (مية ← بخار).',
svg:`<path d="M282,190 h34" stroke="#ff6b35" stroke-width="4"/><path d="M316,190 l-12,-8 v16 z" fill="#ff6b35"/>
<text x="300" y="104" fill="#ffb08a" font-size="13" font-weight="800" text-anchor="middle">تبخّر</text>`},
{cap:'٦) التكاثف والتجمّد: الغاز بيرجع سائل بالتبريد، والسائل بيتجمد صلب.',
svg:`<path d="M300,236 q-60,34 -180,0" stroke="#4fc3f7" stroke-width="3" fill="none" stroke-dasharray="8 6"/>
<path d="M120,236 l14,-6 v12 z" fill="#4fc3f7"/>
<text x="240" y="300" fill="#4fc3f7" font-size="14" font-weight="800" text-anchor="middle" direction="rtl">تكاثف ← تبريد — وتجمّد</text>
<text x="240" y="332" fill="#ffd23f" font-size="15" font-weight="800" text-anchor="middle" direction="rtl">صلب ⇄ سائل ⇄ غاز</text>`}
]});
A.push({id:'photoresp',stage:'m',subj:'bio',name:'البناء الضوئي والتنفس',mode:'add',steps:[
{cap:'١) البناء الضوئي: بيحصل في البلاستيدات الخضراء، وبيحتاج ضوء ومية وثاني أكسيد كربون.',
svg:`<circle cx="70" cy="66" r="24" fill="#ffd23f"/>
<path d="M100,66 h22 M96,88 l18,12 M96,44 l18,-12" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/>
<ellipse cx="240" cy="120" rx="46" ry="30" fill="#4caf50" transform="rotate(-18 240 120)"/>
<ellipse cx="240" cy="120" rx="14" ry="8" fill="#08222a" opacity=".35" transform="rotate(-18 240 120)"/>
${L(240,176,'بلاستيدة خضراء','#51cd94',13)}`},
{cap:'٢) المدخلات: ثاني أكسيد كربون من الهوا + مية من الجذر.',
svg:`${AR(96,196,158,150,'#51cd94')}${L(74,208,'CO₂','#51cd94')}
${AR(240,286,240,196,'#4fc3f7')}${L(240,312,'H₂O','#4fc3f7')}
<path d="M240,150 q-26,-8 -34,10 q22,14 34,-10 Z" fill="#4caf50"/>`},
{cap:'٣) المخرجات: جلوكوز (غذاء) + أكسجين بيطلع للهوا.',
svg:`${AR(300,140,368,110,'#ff6b35')}${L(392,104,'جلوكوز','#ff6b35',13)}
${AR(292,110,368,64,'#ffd23f')}${L(392,54,'O₂','#ffd23f',13)}
${BOX(56,236,150,58,'rgba(255,210,63,.35)','rgba(255,210,63,.10)')}
${L(131,262,'البناء الضوئي','#ffd23f',13)}${L(131,282,'يبني + يخزّن','#dff6ef',11)}`},
{cap:'٤) التنفس الخلوي: في الميتوكوندريا، بيستهلك الجلوكوز والأكسجين عشان يطلع طاقة.',
svg:`${BOX(250,220,190,110,'rgba(155,231,196,.4)','rgba(155,231,196,.10)')}
<ellipse cx="345" cy="266" rx="52" ry="26" fill="#ff6b35"/>
<path d="M300,266 q14,-12 26,0 q14,12 26,0 q14,-12 26,0" stroke="#7a2a10" stroke-width="2.6" fill="none" opacity=".8"/>
${L(345,318,'ميتوكوندريا','#ffb08a',12)}`},
{cap:'٥) المدخلات والمخرجات في التنفس: عكس البناء الضوئي تقريبًا.',
svg:`${AR(150,240,286,250,'#ff6b35')}${L(120,236,'جلوكوز','#ff6b35',12)}
${AR(150,262,286,266,'#ffd23f')}${L(120,278,'O₂','#ffd23f',12)}
${AR(345,222,345,170,'#51cd94')}${L(345,156,'CO₂','#51cd94',12)}
${AR(370,222,392,176,'#4fc3f7')}${L(400,162,'H₂O','#4fc3f7',12)}
${L(240,120,'طاقة ATP','#ffd23f',15)}`},
{cap:'٦) المقارنة: البناء الضوئي بيخزّن الطاقة، والتنفس بيحرّرها — والاتنين بيكمّلوا بعض.',
svg:`<line x1="30" y1="300" x2="450" y2="300" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
${L(240,330,'بناء ضوئي: يخزّن الطاقة  •  تنفس: يحرّر الطاقة','#ffd23f',15)}`}
]});
A.push({id:'circulation',stage:'m',subj:'bio',name:'الجهاز الدوري',mode:'add',steps:[
{cap:'١) القلب: مضخة مزدوجة بتدفع الدم في دايرتين: الرئوية والجسمية.',
svg:`<path d="M240,236 C196,206 168,184 168,156 C168,134 186,122 204,122 C220,122 232,132 240,146 C248,132 260,122 276,122 C294,122 312,134 312,156 C312,184 284,206 240,236 Z"
fill="#c62828" stroke="#ff6b35" stroke-width="3"/>`},
{cap:'٢) الرئتان: الدم بيمر عليهم ياخد أكسجين ويتخلص من ثاني أكسيد الكربون.',
svg:`<ellipse cx="176" cy="70" rx="30" ry="38" fill="#e6b3c8" opacity=".9"/>
<ellipse cx="304" cy="70" rx="30" ry="38" fill="#e6b3c8" opacity=".9"/>
${AR(240,120,196,100,'#4fc3f7',4)}${AR(240,120,284,100,'#ff3b30',4)}`},
{cap:'٣) الشرايين (أحمر): بتنقل الدم المؤكسج من القلب للجسم.',
svg:`<path d="M200,236 q-70,40 -80,96" stroke="#ff3b30" stroke-width="9" fill="none" stroke-linecap="round"/>
<path d="M290,236 q70,40 80,96" stroke="#ff3b30" stroke-width="9" fill="none" stroke-linecap="round"/>
${L(100,222,'شرايين','#ff8f88',13)}`},
{cap:'٤) الأوردة (أزرق): بترجّع الدم غير المؤكسج من الجسم للقلب.',
svg:`<path d="M150,300 q-6,-56 40,-70" stroke="#4fc3f7" stroke-width="8" fill="none" stroke-linecap="round"/>
<path d="M330,300 q6,-56 -40,-70" stroke="#4fc3f7" stroke-width="8" fill="none" stroke-linecap="round"/>
${L(378,222,'أوردة','#9adcf9',13)}`},
{cap:'٥) الشعيرات الدموية: أرفع الأوعية، وهنا بيحصل تبادل الغازات والغذاء مع الخلايا.',
svg:`<path d="M120,286 q30,10 60,0 q30,-10 60,0 q30,10 60,0" stroke="#51cd94" stroke-width="3" fill="none"/>
<circle cx="150" cy="290" r="9" fill="#51cd94" opacity=".6"/><circle cx="240" cy="286" r="9" fill="#51cd94" opacity=".6"/>
<circle cx="330" cy="290" r="9" fill="#51cd94" opacity=".6"/>
${L(240,330,'شعيرات دموية','#51cd94',13)}`},
{cap:'٦) الخلاصة: قلب ← رئتان ← قلب ← جسم ← قلب، والدورة بتتكرر طول العمر.',
svg:`<line x1="30" y1="300" x2="450" y2="300" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
${L(240,332,'الدورة الرئوية + الدورة الجسمية','#ffd23f',15)}`}
]});
A.push({id:'nervous',stage:'m',subj:'bio',name:'الجهاز العصبي',mode:'add',steps:[
{cap:'١) المخ: مركز التفكير والتحكم، وبيستقبل الإحساس ويصدر الأوامر.',
svg:`<path d="M170,110 q-40,-10 -46,26 q-6,34 30,40 q-6,30 32,34 q34,4 44,-20 q30,8 42,-18 q12,-28 -16,-42 q6,-34 -30,-40 q-30,-6 -56,20 Z"
fill="#e6b3c8" stroke="#ff8fb3" stroke-width="3"/>
<path d="M186,120 q24,10 14,34 M214,116 q22,14 10,40 M240,124 q20,12 8,34" stroke="#b8748f" stroke-width="2.4" fill="none"/>`},
{cap:'٢) النخاع الشوكي: كابل الأعصاب اللي بيمشي جوه العمود الفقري.',
svg:`<path d="M240,206 V300" stroke="#ffd23f" stroke-width="14" stroke-linecap="round"/>
<path d="M240,206 V300" stroke="#0d3540" stroke-width="6" stroke-dasharray="8 8"/>
${L(300,258,'النخاع الشوكي','#ffd23f',13)}`},
{cap:'٣) الأعصاب: فروع بتوصل النخاع بكل أجزاء الجسم.',
svg:`<path d="M240,230 L150,270 M240,250 L160,300 M240,230 L330,270 M240,250 L320,300 M240,220 L120,220 M240,220 L360,220"
stroke="#51cd94" stroke-width="3" stroke-linecap="round"/>`},
{cap:'٤) الخلية العصبية (النيورون): بتستقبل الإشارة بالتفرعات وبتنقلها بالمحور.',
svg:`${BOX(60,120,360,120,'rgba(155,231,196,.35)','rgba(155,231,196,.07)')}
<circle cx="140" cy="180" r="24" fill="#ffd23f"/>
<path d="M116,164 L96,148 M116,196 L96,212 M140,156 v-20 M140,204 v20" stroke="#51cd94" stroke-width="3"/>
<path d="M164,180 H360" stroke="#ff6b35" stroke-width="6" stroke-linecap="round"/>
<path d="M360,180 l-14,-10 v20 z" fill="#ff6b35"/>
${L(140,222,'جسم الخلية','#ffd23f',11)}${L(266,214,'محور','#ffb08a',11)}${L(96,236,'تفرعات','#51cd94',11)}`},
{cap:'٥) السيال العصبي: إشارة كهربائية بتمشي في اتجاه واحد وبسرعة عالية.',
svg:`${AR(120,150,300,150,'#ffd23f',4)}${AR(120,120,300,120,'#ffd23f',4)}
${L(240,96,'اتجاه السيال','#ffd23f',13)}
<circle cx="150" cy="150" r="5" fill="#fff"/><circle cx="210" cy="150" r="5" fill="#fff"/><circle cx="270" cy="150" r="5" fill="#fff"/>`},
{cap:'٦) الخلاصة: مستقبل ← نيورون ← نخاع شوكي ← مخ ← أمر للعضلة.',
svg:`<line x1="30" y1="300" x2="450" y2="300" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
${L(240,332,'إحساس ← نخاع ← مخ ← حركة','#ffd23f',15)}`}
]});
A.push({id:'mattertypes',stage:'m',subj:'chem',name:'العنصر والمركب والمخلوط',mode:'add',steps:[
{cap:'١) العنصر: مادة من نوع واحد من الذرات (زي الحديد أو الأكسجين).',
svg:`${BOX(40,80,180,120,'rgba(255,210,63,.4)','rgba(255,210,63,.07)')}
${[0,1,2].map(i=>[0,1].map(j=>`<circle cx="${88+i*42}" cy="${118+j*44}" r="14" fill="#ffd23f"/>`).join('')).join('')}
${L(130,222,'عنصر: ذرات متشابهة','#ffd23f',13)}`},
{cap:'٢) المركب: ذرات مختلفة متحدة بنسبة ثابتة (زي H₂O).',
svg:`${BOX(260,80,180,120,'rgba(79,195,247,.4)','rgba(79,195,247,.07)')}
<circle cx="322" cy="140" r="16" fill="#4fc3f7"/><circle cx="362" cy="120" r="10" fill="#ff6b35"/>
<circle cx="362" cy="160" r="10" fill="#ff6b35"/>
<path d="M338,134 l16,-10 M338,146 l16,10" stroke="#cfe8f5" stroke-width="3"/>
${L(350,222,'مركب: H₂O','#9adcf9',13)}`},
{cap:'٣) المخلوط: مواد مختلفة متجمعة مع بعض من غير اتحاد كيميائي.',
svg:`${BOX(150,80,180,120,'rgba(155,231,196,.4)','rgba(155,231,196,.07)')}
<circle cx="196" cy="116" r="13" fill="#ffd23f"/><circle cx="248" cy="150" r="13" fill="#4caf50"/>
<circle cx="290" cy="112" r="13" fill="#ff6b35"/><circle cx="222" cy="172" r="13" fill="#4fc3f7"/>
${L(240,222,'مخلوط: مكوّنات مختلفة','#51cd94',13)}`},
{cap:'٤) الفرق: المركب ليه خواص جديدة، والمخلوط كل مكوّن فيه بيحتفظ بخواصه.',
svg:`${BOX(50,110,170,110,'rgba(255,210,63,.4)','rgba(255,210,63,.07)')}
${L(135,150,'مركب','#ffd23f',15)}${L(135,180,'خواص جديدة','#dff6ef',12)}${L(135,202,'نسبة ثابتة','#dff6ef',12)}
${BOX(260,110,170,110,'rgba(155,231,196,.4)','rgba(155,231,196,.07)')}
${L(345,150,'مخلوط','#51cd94',15)}${L(345,180,'خواص محفوظة','#dff6ef',12)}${L(345,202,'نسبة متغيرة','#dff6ef',12)}`},
{cap:'٥) طرق الفصل: الترشيح والتبخير والتقطير بيفصلوا المخلوط من غير تفاعل.',
svg:`<path d="M120,120 h70 v50 l-35,26 l-35,-26 z" fill="none" stroke="#4fc3f7" stroke-width="4"/>
<path d="M124,146 h62" stroke="#4fc3f7" stroke-width="3"/>
${L(155,232,'ترشيح','#9adcf9',13)}
<path d="M300,116 h70 v70 h-70 z" fill="none" stroke="#ff6b35" stroke-width="4"/>
<path d="M300,150 h70" stroke="#ff6b35" stroke-width="3" stroke-dasharray="6 5"/>
${L(335,232,'تبخير','#ffb08a',13)}`},
{cap:'٦) الخلاصة: عنصر (نوع ذرة واحد) — مركب (اتحاد كيميائي) — مخلوط (تجمّع بدون اتحاد).',
svg:`<line x1="30" y1="300" x2="450" y2="300" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
${L(240,332,'عنصر ← مركب ← مخلوط','#ffd23f',15)}`}
]});
A.push({id:'chemreaction',stage:'m',subj:'chem',name:'التفاعل الكيميائي',mode:'add',steps:[
{cap:'١) المتفاعلات: المواد اللي بنبدأ بيها (٢H₂ + O₂).',
svg:`${L(150,60,'٢H₂','#4fc3f7',17)}
<circle cx="120" cy="106" r="16" fill="#4fc3f7"/><circle cx="152" cy="106" r="16" fill="#4fc3f7"/>
<circle cx="120" cy="150" r="16" fill="#4fc3f7"/><circle cx="152" cy="150" r="16" fill="#4fc3f7"/>
${L(330,60,'O₂','#ff6b35',17)}
<circle cx="312" cy="120" r="18" fill="#ff6b35"/><circle cx="352" cy="120" r="18" fill="#ff6b35"/>`},
{cap:'٢) كسر الروابط: الطاقة بتكسر الروابط في المتفاعلات الأول.',
svg:`<path d="M136,106 h0" stroke="#fff" stroke-width="0"/>
<circle cx="120" cy="106" r="16" fill="#4fc3f7" opacity=".55"/><circle cx="152" cy="106" r="16" fill="#4fc3f7" opacity=".55"/>
<path d="M136,106 l-6,-14 M136,106 l6,-14" stroke="#ffd23f" stroke-width="3"/>
<circle cx="312" cy="120" r="18" fill="#ff6b35" opacity=".55"/><circle cx="352" cy="120" r="18" fill="#ff6b35" opacity=".55"/>
<path d="M332,120 l-4,-14 M332,120 l4,-14" stroke="#ffd23f" stroke-width="3"/>
${L(240,220,'كسر روابط','#ffd23f',14)}`},
{cap:'٣) تكوين روابط جديدة: الذرات بتعيد ترتيب نفسها لتكوين الناتج.',
svg:`<circle cx="240" cy="120" r="20" fill="#ff6b35"/>
<circle cx="196" cy="120" r="13" fill="#4fc3f7"/><circle cx="284" cy="120" r="13" fill="#4fc3f7"/>
<path d="M213,120 h13 M254,120 h16" stroke="#cfe8f5" stroke-width="4"/>
${L(240,180,'روابط جديدة','#51cd94',14)}`},
{cap:'٤) الناتج: ٢H₂O — المية. عدد الذرات قبل وبعد التفاعل ثابت (قانون حفظ المادة).',
svg:`${L(240,70,'٢H₂O','#51cd94',17)}
<circle cx="200" cy="130" r="16" fill="#ff6b35"/><circle cx="170" cy="160" r="11" fill="#4fc3f7"/><circle cx="230" cy="160" r="11" fill="#4fc3f7"/>
<circle cx="300" cy="130" r="16" fill="#ff6b35"/><circle cx="270" cy="160" r="11" fill="#4fc3f7"/><circle cx="330" cy="160" r="11" fill="#4fc3f7"/>
${L(240,220,'عدد الذرات ثابت','#ffd23f',14)}`},
{cap:'٥) نوع التفاعل: طارد للحرارة (بيطلع حرارة) أو ماص (بيمتص حرارة).',
svg:`${BOX(50,100,170,100,'rgba(255,107,53,.5)','rgba(255,107,53,.08)')}
${L(135,140,'طارد','#ffb08a',16)}${L(135,170,'بيطلع حرارة','#dff6ef',12)}
${BOX(260,100,170,100,'rgba(79,195,247,.5)','rgba(79,195,247,.08)')}
${L(345,140,'ماص','#9adcf9',16)}${L(345,170,'بيمتص حرارة','#dff6ef',12)}`},
{cap:'٦) الخلاصة: متفاعلات ← كسر روابط ← تكوين روابط ← نواتج، والمادة محفوظة.',
svg:`<line x1="30" y1="300" x2="450" y2="300" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
${L(240,332,'٢H₂ + O₂ ← ٢H₂O','#ffd23f',15)}`}
]});
A.push({id:'forcemotion',stage:'m',subj:'phys',name:'القوة والحركة',mode:'add',steps:[
{cap:'١) الجسم الساكن: بيفضل ساكن لحد ما تؤثر عليه قوة.',
svg:`<path d="M60,250 h360" stroke="#51cd94" stroke-width="4"/>
<rect x="190" y="196" width="100" height="54" rx="8" fill="#ff6b35"/>`},
{cap:'٢) القوة: مؤثرة في اتجاه، وبتتقاس بالنيوتن (N).',
svg:`${AR(186,222,86,222,'#ffd23f',5)}${L(136,206,'قوة','#ffd23f',14)}
<rect x="190" y="196" width="100" height="54" rx="8" fill="#ff6b35"/>`},
{cap:'٣) الاحتكاك: قوة معاكسة للحركة، بتبطّأ الجسم.',
svg:`${AR(294,222,384,222,'#4fc3f7',4)}${L(340,206,'احتكاك','#9adcf9',13)}
<rect x="190" y="196" width="100" height="54" rx="8" fill="#ff6b35"/>
<path d="M196,250 q10,8 20,0 q10,8 20,0 q10,8 20,0 q10,8 20,0" stroke="#4fc3f7" stroke-width="3" fill="none"/>`},
{cap:'٤) القوة المحصلة: لو القوة أكبر من الاحتكاك، الجسم بيتحرك ويتسارع.',
svg:`${AR(186,222,66,222,'#ffd23f',6)}${AR(300,222,400,222,'#4fc3f7',3)}
<rect x="190" y="196" width="100" height="54" rx="8" fill="#ff6b35"/>
${L(240,180,'القوة المحصلة','#ffd23f',13)}
${AR(340,120,410,120,'#51cd94',4)}${L(310,104,'حركة','#51cd94',13)}`},
{cap:'٥) القانون التاني: القوة = الكتلة × العجلة (F = m × a).',
svg:`${BOX(90,110,300,90,'rgba(255,210,63,.4)','rgba(255,210,63,.07)')}
${L(240,166,'F = m × a','#ffd23f',24)}
${L(240,236,'قوة أكبر أو كتلة أقل = عجلة أكبر','#dff6ef',13)}`},
{cap:'٦) لو القوى متوازنة، الجسم إما ساكن أو بيمشي بسرعة ثابتة.',
svg:`${AR(186,222,96,222,'#ffd23f',5)}${AR(294,222,384,222,'#4fc3f7',5)}
<rect x="190" y="196" width="100" height="54" rx="8" fill="#ff6b35"/>
${L(240,150,'قوى متوازنة','#51cd94',15)}
<line x1="30" y1="300" x2="450" y2="300" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
${L(240,332,'قوة ← كتلة × عجلة','#ffd23f',14)}`}
]});
A.push({id:'light',stage:'m',subj:'phys',name:'الضوء والانعكاس والانكسار',mode:'add',steps:[
{cap:'١) الشعاع الضوئي: بيمشي في خط مستقيم، وبيتوضّح بالسهم.',
svg:`${AR(60,90,300,180,'#ffd23f',5)}${L(140,72,'شعاع ساقط','#ffd23f',13)}`},
{cap:'٢) المرآة: سطح لامع، والعمود المقام عليه بيتقسم الزاوية لنصين.',
svg:`<path d="M100,250 h280" stroke="#51cd94" stroke-width="7"/>
<path d="M240,250 V120" stroke="#cfe8f5" stroke-width="2" stroke-dasharray="7 6"/>
${L(280,140,'العمود المقام','#cfe8f5',12)}
${L(240,282,'مرآة','#51cd94',14)}`},
{cap:'٣) الانعكاس: زاوية السقوط = زاوية الانعكاس.',
svg:`<path d="M100,250 h280" stroke="#51cd94" stroke-width="7"/>
<path d="M240,250 V120" stroke="#cfe8f5" stroke-width="2" stroke-dasharray="7 6"/>
${AR(240,240,140,140,'#ffd23f',4)}${AR(240,240,340,140,'#ffd23f',4)}
${L(150,128,'سقوط','#ffd23f',12)}${L(330,128,'انعكاس','#ffd23f',12)}`},
{cap:'٤) الانكسار: لما الضوء يعدّي من الهوا للمية، سرعته بتتغير ومساره بيتكسر.',
svg:`<rect x="60" y="200" width="360" height="90" fill="rgba(79,195,247,.22)"/>
<path d="M60,200 h360" stroke="#4fc3f7" stroke-width="3"/>
${AR(240,120,240,200,'#ffd23f',4)}
${AR(240,200,300,286,'#ffd23f',4)}
<path d="M240,200 L214,286" stroke="#ffd23f" stroke-width="3" stroke-dasharray="6 5" opacity=".6"/>
${L(330,182,'انكسار','#9adcf9',13)}`},
{cap:'٥) العدسة: بتجمّع الضوء في نقطة اسمها البؤرة.',
svg:`<ellipse cx="240" cy="170" rx="26" ry="72" fill="rgba(155,231,196,.25)" stroke="#51cd94" stroke-width="3"/>
${AR(90,120,224,150,'#ffd23f',4)}${AR(90,220,224,190,'#ffd23f',4)}
${AR(256,150,360,170,'#ffd23f',4)}${AR(256,190,360,170,'#ffd23f',4)}
${L(372,170,'بؤرة','#ffd23f',13)}`},
{cap:'٦) الخلاصة: انعكاس (مرآة) — انكسار (عدسة/ماء) — والضوء خط مستقيم في وسط واحد.',
svg:`<line x1="30" y1="300" x2="450" y2="300" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
${L(240,332,'زاوية السقوط = زاوية الانعكاس','#ffd23f',14)}`}
]});
A.push({id:'solar',stage:'p',subj:'earth',name:'المجموعة الشمسية',mode:'add',steps:[
{cap:'١) الشمس: نجم متوسط الحجم، وهو مركز المجموعة وبيشد الكواكب بالجذب.',
svg:`<circle cx="240" cy="170" r="34" fill="#ffd23f"/>
<circle cx="240" cy="170" r="46" fill="none" stroke="#ffd23f" stroke-width="2" opacity=".45"/>
${L(240,242,'الشمس','#ffd23f',14)}`},
{cap:'٢) المدارات: كل كوكب بيلف حوالين الشمس في مدار ثابت.',
svg:`<ellipse cx="240" cy="170" rx="86" ry="70" fill="none" stroke="rgba(155,231,196,.35)" stroke-width="2"/>
<ellipse cx="240" cy="170" rx="130" ry="106" fill="none" stroke="rgba(155,231,196,.30)" stroke-width="2"/>
<ellipse cx="240" cy="170" rx="176" ry="142" fill="none" stroke="rgba(155,231,196,.25)" stroke-width="2"/>
<ellipse cx="240" cy="170" rx="216" ry="172" fill="none" stroke="rgba(155,231,196,.20)" stroke-width="2"/>`},
{cap:'٣) الكواكب الداخلية: عطارد، الزهرة، الأرض، المريخ — صخرية وصغيرة.',
svg:`<circle cx="326" cy="170" r="8" fill="#c9b8a8"/><circle cx="286" cy="118" r="11" fill="#e6b3c8"/>
<circle cx="240" cy="64" r="12" fill="#4fc3f7"/><circle cx="176" cy="106" r="9" fill="#ff6b35"/>
${L(240,36,'الأرض','#9adcf9',12)}${L(150,88,'المريخ','#ffb08a',11)}
${L(316,196,'عطارد','#d8cfc7',11)}${L(292,100,'الزهرة','#f0c8d8',11)}`},
{cap:'٤) الكواكب الخارجية: المشتري، زحل، أورانوس، نبتون — غازية وأكبر بكتير.',
svg:`<circle cx="112" cy="192" r="19" fill="#e0b07a"/><ellipse cx="66" cy="248" rx="17" ry="13" fill="#e0d0a0"/>
<ellipse cx="66" cy="248" rx="28" ry="5" fill="none" stroke="#ffd23f" stroke-width="2.5"/>
<circle cx="176" cy="286" r="12" fill="#9adcf9"/><circle cx="292" cy="288" r="11" fill="#4f7fd6"/>
${L(112,228,'المشتري','#e0b07a',11)}${L(66,278,'زحل','#e0d0a0',11)}
${L(176,312,'أورانوس','#9adcf9',11)}${L(292,314,'نبتون','#9aa8ff',11)}`},
{cap:'٥) الترتيب من الشمس للخارج: عطارد ← الزهرة ← الأرض ← المريخ ← المشتري ← زحل ← أورانوس ← نبتون.',
svg:`<line x1="30" y1="332" x2="450" y2="332" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
${L(240,356,'٨ كواكب بتلف حوالين الشمس','#ffd23f',13)}`}
]});
A.push({id:'circuit',stage:'p',subj:'phys',name:'الدائرة الكهربائية',mode:'add',steps:[
{cap:'١) البطارية: مصدر الطاقة، وليها قطب موجب (+) وقطب سالب (−).',
svg:`<rect x="170" y="150" width="140" height="70" rx="8" fill="#12434d" stroke="#51cd94" stroke-width="3"/>
<rect x="170" y="150" width="18" height="70" fill="#4fc3f7"/>
${L(160,140,'−','#4fc3f7',20)}${L(320,140,'+','#ff6b35',20)}`},
{cap:'٢) الأسلاك: بتنقل الكهرباء من البطارية لباقي الأجزاء.',
svg:`<rect x="170" y="150" width="140" height="70" rx="8" fill="#12434d" stroke="#51cd94" stroke-width="3"/>
<path d="M310,185 H390 V80 H90 V185 H170" stroke="#ffd23f" stroke-width="5" fill="none" stroke-linecap="round"/>`},
{cap:'٣) المصباح: بيتوهج لما التيار يعدّي فيه.',
svg:`<path d="M310,185 H390 V80 H90 V185 H170" stroke="#ffd23f" stroke-width="5" fill="none" stroke-linecap="round"/>
<circle cx="240" cy="80" r="26" fill="#ffd23f" opacity=".9"/>
<path d="M228,80 h24 M240,68 v24" stroke="#7a5a00" stroke-width="3"/>`},
{cap:'٤) المفتاح: بيوصل أو بيقطع الدائرة. لو مفتوح، المصباح بيطفي.',
svg:`<path d="M310,185 H390 V80 H90 V185 H170" stroke="#ffd23f" stroke-width="5" fill="none" stroke-linecap="round"/>
<circle cx="240" cy="80" r="26" fill="#ffd23f" opacity=".35"/>
<circle cx="330" cy="80" r="6" fill="#51cd94"/><circle cx="370" cy="80" r="6" fill="#51cd94"/>
<path d="M330,80 L364,58" stroke="#51cd94" stroke-width="5" stroke-linecap="round"/>
${L(350,116,'مفتاح مفتوح','#51cd94',11)}`},
{cap:'٥) الدائرة المغلقة: التيار بيلف كامل، والمصباح بينوّر.',
svg:`<path d="M310,185 H390 V80 H90 V185 H170" stroke="#ffd23f" stroke-width="5" fill="none" stroke-linecap="round"/>
<circle cx="240" cy="80" r="26" fill="#ffd23f"/>
<circle cx="240" cy="80" r="40" fill="#ffd23f" opacity=".22"/>
<path d="M330,80 H370" stroke="#51cd94" stroke-width="5" stroke-linecap="round"/>
${AR(60,230,140,230,'#ffd23f',4)}${L(240,240,'اتجاه التيار','#ffd23f',13)}`}
]});
A.push({id:'magnet',stage:'p',subj:'phys',name:'المغناطيس وأقطابه',mode:'add',steps:[
{cap:'١) المغناطيس: بيشد الحديد، وليه قطبين: شمال (N) وجنوب (S).',
svg:`<rect x="140" y="130" width="200" height="60" rx="10" fill="#4f7fd6"/>
<rect x="140" y="130" width="100" height="60" rx="10" fill="#c62828"/>
${L(190,170,'N','#fff',22)}${L(290,170,'S','#fff',22)}`},
{cap:'٢) المجال المغناطيسي: خطوط وهمية بتخرج من N وتدخل في S.',
svg:`<rect x="140" y="130" width="100" height="60" rx="10" fill="#c62828"/>
<rect x="240" y="130" width="100" height="60" rx="10" fill="#4f7fd6"/>
${L(190,170,'N','#fff',20)}${L(290,170,'S','#fff',20)}
<path d="M190,128 q-90,-70 20,-96 q120,-24 130,58" fill="none" stroke="#51cd94" stroke-width="2.6"/>
<path d="M190,192 q-90,70 20,96 q120,24 130,-58" fill="none" stroke="#51cd94" stroke-width="2.6"/>`},
{cap:'٣) الأقطاب المتشابهة بتتنافر (N مع N، أو S مع S).',
svg:`<rect x="60" y="140" width="90" height="54" rx="8" fill="#c62828"/>
<rect x="330" y="140" width="90" height="54" rx="8" fill="#c62828"/>
${L(105,176,'N','#fff',20)}${L(375,176,'N','#fff',20)}
${AR(160,167,120,167,'#ff6b35',4)}${AR(320,167,360,167,'#ff6b35',4)}
${L(240,110,'تنافر','#ffb08a',15)}`},
{cap:'٤) الأقطاب المختلفة بتتجاذب (N مع S).',
svg:`<rect x="60" y="140" width="90" height="54" rx="8" fill="#c62828"/>
<rect x="330" y="140" width="90" height="54" rx="8" fill="#4f7fd6"/>
${L(105,176,'N','#fff',20)}${L(375,176,'S','#fff',20)}
${AR(150,167,210,167,'#51cd94',4)}${AR(330,167,270,167,'#51cd94',4)}
${L(240,110,'تجاذب','#51cd94',15)}`},
{cap:'٥) لو قطعنا المغناطيس نصين، كل نص بيبقى له قطبين جداد — مفيش قطب منفرد.',
svg:`<rect x="80" y="120" width="100" height="56" rx="8" fill="#c62828"/><rect x="180" y="120" width="100" height="56" rx="8" fill="#4f7fd6"/>
${L(130,156,'N','#fff',18)}${L(230,156,'S','#fff',18)}
<rect x="300" y="120" width="100" height="56" rx="8" fill="#c62828"/><rect x="400" y="120" width="60" height="56" rx="8" fill="#4f7fd6"/>
${L(350,156,'N','#fff',18)}${L(430,156,'S','#fff',18)}
<line x1="290" y1="100" x2="290" y2="210" stroke="#ffd23f" stroke-width="2" stroke-dasharray="6 5"/>`}
]});
A.push({id:'digestive',stage:'p',subj:'bio',name:'الجهاز الهضمي',mode:'add',steps:[
{cap:'١) الفم: الهضم بيبدأ هنا — المضغ + اللعاب بيحوّل الطعام لكتلة طرية.',
svg:`<path d="M180,96 C180,66 300,66 300,96 L312,352 L168,352 Z" fill="#123a52" stroke="rgba(155,231,196,.4)" stroke-width="2"/>
<circle cx="240" cy="52" r="30" fill="#e6b3c8" stroke="#ff8fb3" stroke-width="2.5"/>
<path d="M222,58 q18,12 36,0" stroke="#7a3b52" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M232,74 v18" stroke="#e6b3c8" stroke-width="10"/>`},
{cap:'٢) المريء: أنبوبة عضلية بتنقل الطعام للمعدة بالحركة الدودية.',
svg:`<path d="M232,86 q-4,40 4,68" stroke="#ffd23f" stroke-width="14" fill="none" stroke-linecap="round"/>
<path d="M232,96 q-3,30 3,50" stroke="#0d3540" stroke-width="4" stroke-dasharray="6 7" fill="none"/>`},
{cap:'٣) المعدة: كيس على شكل حرف J، بيفرم الطعام بالحمض والإنزيمات.',
svg:`<path d="M236,152 q-44,10 -40,50 q4,42 52,40 q44,-2 40,-38 q-4,-32 -30,-40 q-10,-2 -12,-14 Z"
fill="#e6b3c8" stroke="#ff8fb3" stroke-width="2.5"/>
<path d="M212,190 q20,10 40,0 M212,208 q20,10 40,0" stroke="#b8748f" stroke-width="2" fill="none"/>
${L(92,192,'معدة','#ff8fb3',15)}<path d="M126,188 h64" stroke="rgba(255,210,63,.75)" stroke-width="1.5"/>`},
{cap:'٤) الكبد والبنكرياس: بيصبّوا عصارات هاضمة في الأمعاء الدقيقة.',
svg:`<path d="M262,156 q46,-8 66,16 q-12,26 -50,22 q-22,-4 -16,-38 Z" fill="#8d6e63" stroke="#c9b8a8" stroke-width="2"/>
<path d="M262,200 q26,-6 34,10 q-16,12 -34,4 Z" fill="#ffd23f" opacity=".85"/>
${L(404,166,'كبد','#c9b8a8',15)}<path d="M378,162 h-50" stroke="rgba(255,210,63,.75)" stroke-width="1.5"/>
${L(404,214,'بنكرياس','#ffd23f',15)}<path d="M374,210 h-78" stroke="rgba(255,210,63,.75)" stroke-width="1.5"/>`},
{cap:'٥) الأمعاء الدقيقة: أطول جزء (٦-٧ متر)، وهنا بيتم امتصاص الغذاء للدم.',
svg:`<path d="M212,232 q22,-8 22,10 q0,18 -22,18 q-22,0 -22,18 q0,18 24,18 q26,0 26,18 q0,16 -24,16 q-24,0 -24,-16 q0,-14 24,-16 q26,-2 26,-18 q0,-16 -26,-18 q-24,-2 -24,-18 q0,-14 24,-14"
stroke="#51cd94" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
${L(92,272,'أمعاء دقيقة','#51cd94',15)}<path d="M150,268 h42" stroke="rgba(255,210,63,.75)" stroke-width="1.5"/>`},
{cap:'٦) الأمعاء الغليظة: إطار حوالين الدقيقة، بتمتص المية والأملاح.',
svg:`<path d="M300,300 V236 q0,-14 -16,-14 H196 q-16,0 -16,14 V300" stroke="#e0b07a" stroke-width="16" fill="none"
stroke-linecap="round" stroke-linejoin="round"/>
${L(400,300,'أمعاء غليظة','#e0b07a',15)}<path d="M366,296 h-56" stroke="rgba(255,210,63,.75)" stroke-width="1.5"/>`},
{cap:'٧) المستقيم: آخر محطة، وبعدها الفضلات بتخرج من الجسم.',
svg:`<path d="M240,300 v40" stroke="#c98b4b" stroke-width="16" stroke-linecap="round"/>
${L(390,332,'مستقيم','#c98b4b',15)}<path d="M356,328 h-108" stroke="rgba(255,210,63,.75)" stroke-width="1.5"/>`},
{cap:'٨) الخلاصة: فم ← مريء ← معدة ← أمعاء دقيقة ← أمعاء غليظة ← مستقيم.',
svg:`<line x1="24" y1="340" x2="456" y2="340" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>
${L(240,358,'فم ← مريء ← معدة ← أمعاء ← مستقيم','#ffd23f',13)}`}
]});
A.push({id:'respiratory',stage:'p',subj:'bio',name:'الجهاز التنفسي',mode:'add',steps:[
{cap:'١) الأنف: بيدخل الهوا، وبيتنضف وبيتدفّى وبيترطب قبل ما يوصل للرئتين.',
svg:`<circle cx="240" cy="46" r="30" fill="#e6b3c8" stroke="#ff8fb3" stroke-width="2.5"/>
<path d="M226,44 q8,10 14,0" stroke="#b8748f" stroke-width="3" fill="none"/>
${L(368,44,'أنف','#f0c8d8',16)}<path d="M300,46 h-30" stroke="rgba(255,210,63,.7)" stroke-width="1.4"/>`},
{cap:'٢) القصبة الهوائية: أنبوبة بحلقات غضروفية بتحافظ على فتحها دايمًا.',
svg:`<path d="M240,78 V176" stroke="#e6b3c8" stroke-width="22" stroke-linecap="round"/>
<path d="M228,92 h24 M228,112 h24 M228,132 h24 M228,152 h24" stroke="#b8748f" stroke-width="3.5"/>
${L(392,120,'قصبة هوائية','#f0c8d8',16)}<path d="M330,122 h-62" stroke="rgba(255,210,63,.7)" stroke-width="1.4"/>`},
{cap:'٣) الشعبتان: القصبة بتتفرع لاتنين، واحدة لكل رئة.',
svg:`<path d="M240,176 q-44,16 -62,48 M240,176 q44,16 62,48" stroke="#e6b3c8" stroke-width="13" fill="none" stroke-linecap="round"/>
${L(404,222,'شعبتان','#f0c8d8',16)}<path d="M348,220 h-46" stroke="rgba(255,210,63,.7)" stroke-width="1.4"/>`},
{cap:'٤) الرئتان: عضو إسفنجي بيتوسّع مع الشهيق وبيضيق مع الزفير.',
svg:`<path d="M196,196 q-64,10 -66,74 q-2,64 60,64 q44,0 44,-46 V212 q0,-22 -38,-16 Z" fill="#e6b3c8" opacity=".92" stroke="#ff8fb3" stroke-width="2.5"/>
<path d="M284,196 q64,10 66,74 q2,64 -60,64 q-44,0 -44,-46 V212 q0,-22 38,-16 Z" fill="#e6b3c8" opacity=".92" stroke="#ff8fb3" stroke-width="2.5"/>
${L(74,246,'رئة يمنى','#f0c8d8',16)}<path d="M124,250 h-0" stroke="rgba(255,210,63,.7)" stroke-width="1.4"/>
${L(412,246,'رئة يسرى','#f0c8d8',16)}`},
{cap:'٥) الحويصلات الهوائية: أكياس صغيرة، وبينها وبين الشعيرات بيحصل تبادل الغازات.',
svg:`<circle cx="204" cy="286" r="16" fill="rgba(255,210,63,.22)" stroke="#ffd23f" stroke-width="2"/>
<circle cx="236" cy="302" r="16" fill="rgba(255,210,63,.22)" stroke="#ffd23f" stroke-width="2"/>
<circle cx="196" cy="316" r="13" fill="rgba(255,210,63,.22)" stroke="#ffd23f" stroke-width="2"/>
<path d="M120,300 q40,10 62,-6" stroke="#4fc3f7" stroke-width="3" fill="none"/>
${L(84,318,'O₂ داخل','#9adcf9',14)}
${L(396,318,'حويصلات','#ffd23f',16)}<path d="M310,316 h-60" stroke="rgba(255,210,63,.7)" stroke-width="1.4"/>`},
{cap:'٦) الخلاصة: شهيق O₂ يدخل للدم — زفير CO₂ يخرج من الجسم.',
svg:`<line x1="24" y1="340" x2="456" y2="340" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>
${L(240,358,'أنف ← قصبة ← شعبتان ← رئتان ← حويصلات','#ffd23f',13)}`}
]});
A.push({id:'rockcycle',stage:'p',subj:'earth',name:'دورة الصخر',mode:'add',steps:[
{cap:'١) الماجما: صخر منصهر في باطن الأرض، حرارته عالية جدًا.',
svg:`<path d="M60,240 q60,-40 120,0 q60,40 120,0 q60,-40 120,0 V320 H60 Z" fill="#ff6b35" opacity=".85"/>
<path d="M60,262 q60,-30 120,0 q60,30 120,0 q60,-30 120,0" stroke="#ffd23f" stroke-width="3" fill="none"/>
${L(240,300,'ماجما','#ffd23f',15)}`},
{cap:'٢) الصخر الناري: الماجما بتبرد وتتصلب (زي الجرانيت والبازلت).',
svg:`<path d="M150,140 l60,-30 l70,24 l-8,64 l-66,20 l-58,-30 z" fill="#8d6e63" stroke="#c9b8a8" stroke-width="3"/>
<path d="M180,150 l30,-14 l34,12" stroke="#c9b8a8" stroke-width="2" fill="none"/>
${L(220,236,'صخر ناري','#e0d0a0',14)}`},
{cap:'٣) التعرية: الريح والمية بيفتتوا الصخر لفتات صغير.',
svg:`<path d="M150,140 l60,-30 l70,24 l-8,64 l-66,20 l-58,-30 z" fill="#8d6e63" stroke="#c9b8a8" stroke-width="3"/>
${AR(120,120,196,150,'#51cd94',3)}${AR(340,120,264,150,'#51cd94',3)}
<circle cx="120" cy="280" r="7" fill="#c9b8a8"/><circle cx="160" cy="300" r="6" fill="#c9b8a8"/>
<circle cx="300" cy="292" r="7" fill="#c9b8a8"/><circle cx="350" cy="276" r="6" fill="#c9b8a8"/>
${L(240,330,'فتات ورواسب','#e0d0a0',13)}`},
{cap:'٤) الصخر الرسوبي: الرواسب بتتراكم وتتضغط وتتلاصق (زي الحجر الجيري).',
svg:`<path d="M90,240 h300 v50 h-300 z" fill="#a1887f"/>
<path d="M90,240 h300 M90,258 h300 M90,276 h300" stroke="#d7ccc8" stroke-width="2.5"/>
${L(240,222,'صخر رسوبي (طبقات)','#e0d0a0',14)}`},
{cap:'٥) الصخر المتحول: حرارة وضغط شديدين بيغيّروا تركيب الصخر (زي الرخام).',
svg:`<path d="M120,150 h240 v90 h-240 z" fill="#9575cd" stroke="#d1c4e9" stroke-width="3"/>
<path d="M120,180 q60,-24 120,0 q60,24 120,0" stroke="#d1c4e9" stroke-width="3" fill="none"/>
${L(240,132,'صخر متحول','#d1c4e9',14)}
${AR(240,270,240,300,'#ff6b35',4)}${L(300,292,'انصهار','#ffb08a',12)}`},
{cap:'٦) الخلاصة: ماجما ← ناري ← تعرية ← رسوبي ← متحول ← ماجما تاني.',
svg:`<line x1="30" y1="316" x2="450" y2="316" stroke="rgba(255,255,255,.12)" stroke-width="1.5"/>
${L(240,344,'الدورة بتلف ملايين السنين','#ffd23f',14)}`}
]});
A.push({id:'mitosismeiosis',stage:'s',subj:'bio',name:'الميتوزي والمنصف (مقارنة)',mode:'add',steps:[
{cap:'١) الميتوزي: خلية واحدة (٢ن) بتقسم لخليتين متطابقتين (٢ن) — للنمو وتجديد الخلايا.',
svg:`${L(140,34,'ميتوزي','#51cd94',16)}
<circle cx="140" cy="90" r="40" fill="#12434d" stroke="#51cd94" stroke-width="3"/>
<path d="M124,80 l14,14 M138,80 l-14,14" stroke="#ff6b35" stroke-width="4"/>
${AR(140,136,140,176,'#51cd94',4)}
<circle cx="96" cy="228" r="34" fill="#12434d" stroke="#51cd94" stroke-width="3"/>
<circle cx="184" cy="228" r="34" fill="#12434d" stroke="#51cd94" stroke-width="3"/>
<path d="M86,222 l12,12 M98,222 l-12,12" stroke="#ff6b35" stroke-width="3.5"/>
<path d="M174,222 l12,12 M186,222 l-12,12" stroke="#ff6b35" stroke-width="3.5"/>
${L(140,292,'٢ن ← ٢ن + ٢ن','#dff6ef',13)}`},
{cap:'٢) المنصف: خلية واحدة (٢ن) بتقسم لأربع خلايا (ن) — لتكوين الأمشاج.',
svg:`${L(340,34,'منصف','#ffd23f',16)}
<circle cx="340" cy="90" r="40" fill="#12434d" stroke="#ffd23f" stroke-width="3"/>
<path d="M326,78 l14,14 M340,78 l-14,14" stroke="#ff6b35" stroke-width="3.5"/>
<path d="M340,78 l14,14 M354,78 l-14,14" stroke="#4fc3f7" stroke-width="3.5"/>
${AR(340,136,340,170,'#ffd23f',4)}
<circle cx="292" cy="212" r="26" fill="#12434d" stroke="#ffd23f" stroke-width="2.5"/>
<circle cx="352" cy="212" r="26" fill="#12434d" stroke="#ffd23f" stroke-width="2.5"/>
<circle cx="292" cy="272" r="26" fill="#12434d" stroke="#ffd23f" stroke-width="2.5"/>
<circle cx="352" cy="272" r="26" fill="#12434d" stroke="#ffd23f" stroke-width="2.5"/>
<path d="M284,208 l10,10 M294,208 l-10,10" stroke="#ff6b35" stroke-width="3"/>
<path d="M344,208 l10,10 M354,208 l-10,10" stroke="#4fc3f7" stroke-width="3"/>
<path d="M284,268 l10,10 M294,268 l-10,10" stroke="#ff6b35" stroke-width="3"/>
<path d="M344,268 l10,10 M354,268 l-10,10" stroke="#4fc3f7" stroke-width="3"/>
${L(322,318,'٢ن ← ٤ × ن','#dff6ef',13)}`},
{cap:'٣) العبور الوراثي: في المنصف بتتبادل أجزاء الكروموسومات، فبيطلع تنوع.',
svg:`<path d="M180,120 l60,60 M240,120 l-60,60" stroke="#ff6b35" stroke-width="7" stroke-linecap="round"/>
<path d="M240,120 l60,60 M300,120 l-60,60" stroke="#4fc3f7" stroke-width="7" stroke-linecap="round"/>
<circle cx="270" cy="150" r="16" fill="none" stroke="#ffd23f" stroke-width="3"/>
${L(240,236,'تبادل أجزاء','#ffd23f',15)}
${L(240,268,'تنوع في الأمشاج','#dff6ef',13)}`},
{cap:'٤) الفرق في الدور: الميتوزي دوره واحد، والمنصف دوره اثنان (منصف أول وتاني).',
svg:`${BOX(40,80,190,150,'rgba(155,231,196,.4)','rgba(155,231,196,.07)')}
${L(135,116,'ميتوزي','#51cd94',15)}${L(135,150,'دور واحد','#dff6ef',13)}${L(135,180,'خليتان متطابقتان','#dff6ef',12)}
${BOX(250,80,190,150,'rgba(255,210,63,.4)','rgba(255,210,63,.07)')}
${L(345,116,'منصف','#ffd23f',15)}${L(345,150,'دوران','#dff6ef',13)}${L(345,180,'٤ خلايا مختلفة','#dff6ef',12)}`},
{cap:'٥) الخلاصة: الميتوزي للنمو (٢ن)، والمنصف للتكاثر (ن).',
svg:`<line x1="24" y1="300" x2="456" y2="300" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>
${L(240,330,'ميتوزي: نمو • منصف: أمشاج','#ffd23f',15)}`}
]});
A.push({id:'protein',stage:'s',subj:'bio',name:'تخليق البروتين',mode:'add',steps:[
{cap:'١) في النواة: الـDNA شايل الجين، وهو التعليمات اللي بتتنسخ.',
svg:`<circle cx="118" cy="124" r="70" fill="rgba(155,231,196,.06)" stroke="#51cd94" stroke-width="3" stroke-dasharray="9 7"/>
<path d="M92,88 q26,24 0,48 q-26,24 0,48" stroke="#ff6b35" stroke-width="5" fill="none" stroke-linecap="round"/>
<path d="M140,88 q-26,24 0,48 q26,24 0,48" stroke="#4fc3f7" stroke-width="5" fill="none" stroke-linecap="round"/>
<line x1="100" y1="104" x2="132" y2="104" stroke="#dff6ef" stroke-width="2.5"/>
<line x1="96" y1="128" x2="136" y2="128" stroke="#dff6ef" stroke-width="2.5"/>
<line x1="100" y1="152" x2="132" y2="152" stroke="#dff6ef" stroke-width="2.5"/>
${L(118,74,'DNA','#ffd23f',15)}
${L(118,216,'نواة','#51cd94',17)}`},
{cap:'٢) النسخ: الـDNA بيتفتح، وبيتبني عليه شريط mRNA مكمّل له.',
svg:`<path d="M166,92 q24,26 0,52 q-24,26 0,52" stroke="#ffd23f" stroke-width="5" fill="none" stroke-linecap="round"/>
${L(256,84,'mRNA','#ffd23f',16)}
${AR(220,90,178,98,'#ffd23f',2.5)}`},
{cap:'٣) الخروج: الـmRNA بيطلع من النواة ناحية الريبوسوم في السيتوبلازم.',
svg:`${AR(198,182,288,194,'#ffd23f',6)}
${L(252,224,'خروج من النواة','#51cd94',13)}`},
{cap:'٤) الترجمة: الريبوسوم بيقرا الكودونات، وكل tRNA بيجيب حمض أميني.',
svg:`<ellipse cx="358" cy="178" rx="58" ry="26" fill="rgba(155,231,196,.16)" stroke="#51cd94" stroke-width="3"/>
<ellipse cx="358" cy="208" rx="44" ry="15" fill="rgba(155,231,196,.10)" stroke="#51cd94" stroke-width="2.5"/>
${L(358,128,'ريبوسوم','#51cd94',17)}
<path d="M280,286 l-16,0 l8,-18 z" fill="#4fc3f7"/>
<circle cx="280" cy="252" r="13" fill="#ff6b35"/>
${L(366,252,'حمض أميني','#ffb08a',13)}${AR(332,248,296,250,'#ffb08a',2)}
${L(206,296,'tRNA','#4fc3f7',15)}${AR(238,292,262,288,'#4fc3f7',2)}`},
{cap:'٥) السلسلة: الأحماض الأمينية بتترابط وتكوّن سلسلة البروتين.',
svg:`<path d="M120,320 h240" stroke="#ffd23f" stroke-width="4" stroke-linecap="round"/>
<circle cx="120" cy="320" r="14" fill="#ff6b35"/><circle cx="168" cy="320" r="14" fill="#4fc3f7"/>
<circle cx="216" cy="320" r="14" fill="#51cd94"/><circle cx="264" cy="320" r="14" fill="#ffd23f"/>
<circle cx="312" cy="320" r="14" fill="#ff6b35"/><circle cx="360" cy="320" r="14" fill="#4fc3f7"/>
${L(240,350,'سلسلة البروتين','#ffd23f',16)}`}
]});
A.push({id:'mendel',stage:'s',subj:'bio',name:'قوانين مندل والوراثة',mode:'add',steps:[
{cap:'١) الآباء: نبات طويل نقي (TT) × نبات قصير نقي (tt).',
svg:`${BOX(44,38,152,76,'#51cd94','rgba(155,231,196,.12)')}
${L(120,76,'TT','#51cd94',28)}${L(120,102,'طويل','#dff6ef',14)}
${L(240,86,'×','#ffd23f',30)}
${BOX(284,38,152,76,'#ff6b35','rgba(255,107,53,.10)')}
${L(360,76,'tt','#ffb08a',28)}${L(360,102,'قصير','#dff6ef',14)}`},
{cap:'٢) الجيل الأول F1: كله طويل (Tt) — السائد هو اللي بيظهر.',
svg:`${BOX(140,128,200,48,'#51cd94','rgba(155,231,196,.14)')}
${L(240,160,'F1 : Tt طويل','#51cd94',18)}`},
{cap:'٣) مربع بانيت: أمشاج الأب (T و t) فوق، وأمشاج الأم (T و t) على الجنب.',
svg:`<rect x="120" y="196" width="220" height="150" fill="rgba(155,231,196,.05)" stroke="#51cd94" stroke-width="3"/>
<line x1="230" y1="196" x2="230" y2="346" stroke="#51cd94" stroke-width="3"/>
<line x1="120" y1="271" x2="340" y2="271" stroke="#51cd94" stroke-width="3"/>
${L(175,190,'T','#ffd23f',22)}${L(285,190,'t','#ffd23f',22)}
${L(100,242,'T','#ffd23f',22)}${L(100,317,'t','#ffd23f',22)}
${L(175,248,'TT','#51cd94',26)}${L(285,248,'Tt','#ffd23f',26)}
${L(175,323,'Tt','#ffd23f',26)}${L(285,323,'tt','#ffb08a',26)}`},
{cap:'٤) النتيجة: ٣ طويل : ١ قصير في الجيل الثاني.',
svg:`${L(175,270,'طويل','#dff6ef',13)}${L(285,270,'طويل','#dff6ef',13)}${L(175,345,'طويل','#dff6ef',13)}${L(285,345,'قصير','#ffb08a',13)}
${L(408,222,'٣ طويل','#51cd94',15)}${L(408,250,'١ قصير','#ffb08a',15)}`},
{cap:'٥) النسبة ٣ : ١ — السائد بيظهر في كل اللي معاه T، والمتنحي في tt بس.',
svg:`<rect x="356" y="300" width="26" height="26" rx="5" fill="#51cd94"/>
<rect x="388" y="300" width="26" height="26" rx="5" fill="#51cd94"/>
<rect x="420" y="300" width="26" height="26" rx="5" fill="#51cd94"/>
<rect x="452" y="300" width="26" height="26" rx="5" fill="#ff6b35"/>
${L(416,346,'٣ : ١','#ffd23f',16)}`}
]});
A.push({id:'immune',stage:'s',subj:'bio',name:'الجهاز المناعي',mode:'add',steps:[
{cap:'١) الممرض: بكتيريا أو فيروس بيدخل الجسم ويحاول يهاجمه.',
svg:`<circle cx="240" cy="170" r="34" fill="#c62828" stroke="#ff6b35" stroke-width="3"/>
<path d="M240,132 v-14 M240,208 v14 M202,170 h-14 M278,170 h14 M214,144 l-10,-10 M266,196 l10,10 M266,144 l10,-10 M214,196 l-10,10"
stroke="#ff6b35" stroke-width="3" stroke-linecap="round"/>
${L(240,250,'ممرض','#ff8f88',14)}`},
{cap:'٢) خط الدفاع الأول: الجلد والأغشية المخاطية بتمنع الدخول.',
svg:`<path d="M80,110 h320 v40 h-320 z" fill="rgba(155,231,196,.18)" stroke="#51cd94" stroke-width="3"/>
${L(240,92,'جلد وأغشية','#51cd94',13)}
<circle cx="240" cy="230" r="30" fill="#c62828" opacity=".5" stroke="#ff6b35" stroke-width="2"/>
${L(240,290,'محاولة دخول','#ff8f88',12)}`},
{cap:'٣) البلعمة: خلية مناعية (بلعم) بتبلع الممرض وبتتكسر جواه.',
svg:`<circle cx="240" cy="180" r="66" fill="rgba(155,231,196,.18)" stroke="#51cd94" stroke-width="3"/>
<circle cx="226" cy="172" r="20" fill="#c62828" opacity=".85"/>
<path d="M210,150 q40,-14 62,18" stroke="#51cd94" stroke-width="4" fill="none"/>
${L(240,282,'خلية بلعمية','#51cd94',13)}`},
{cap:'٤) الأجسام المضادة: بروتينات بتتعرف على الممرض وبتلزق فيه.',
svg:`<circle cx="180" cy="170" r="30" fill="#c62828" stroke="#ff6b35" stroke-width="2"/>
<path d="M210,150 l40,-24 M210,190 l40,24" stroke="#ffd23f" stroke-width="5" stroke-linecap="round"/>
<path d="M250,126 l-4,14 l14,-4 z" fill="#ffd23f"/><path d="M250,214 l-4,-14 l14,4 z" fill="#ffd23f"/>
${L(300,140,'أجسام مضادة','#ffd23f',13)}`},
{cap:'٥) خلايا الذاكرة: بتفضل في الجسم، ولو نفس الممرض رجع بترد بسرعة.',
svg:`<circle cx="140" cy="150" r="26" fill="rgba(255,210,63,.2)" stroke="#ffd23f" stroke-width="2.5"/>
<circle cx="240" cy="150" r="26" fill="rgba(255,210,63,.2)" stroke="#ffd23f" stroke-width="2.5"/>
<circle cx="340" cy="150" r="26" fill="rgba(255,210,63,.2)" stroke="#ffd23f" stroke-width="2.5"/>
${L(240,206,'خلايا ذاكرة','#ffd23f',14)}
${AR(240,240,240,290,'#51cd94',4)}${L(240,312,'استجابة أسرع في المرة الجاية','#dff6ef',12)}`},
{cap:'٦) التطعيم: بيدرّب الجهاز المناعي من غير ما تمرض.',
svg:`<line x1="24" y1="300" x2="456" y2="300" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>
${L(240,330,'دفاع أول ← بلعمة ← أجسام مضادة ← ذاكرة','#ffd23f',13)}`}
]});
A.push({id:'hormones',stage:'s',subj:'bio',name:'الهرمونات والغدد',mode:'add',steps:[
{cap:'١) الغدة النخامية: المايسترو — بتتحكم في معظم الغدد التانية.',
svg:`<circle cx="240" cy="60" r="24" fill="#ffd23f"/>
<path d="M240,84 v26" stroke="#ffd23f" stroke-width="4"/>
${L(240,128,'غدة نخامية','#ffd23f',13)}`},
{cap:'٢) الغدة الدرقية: بتنظّم معدل التمثيل الغذائي بالثيروكسين.',
svg:`<path d="M216,160 q-26,-6 -22,26 q4,28 34,22 q8,-2 8,-24 q0,-20 -20,-24 Z" fill="#51cd94"/>
<path d="M264,160 q26,-6 22,26 q-4,28 -34,22 q-8,-2 -8,-24 q0,-20 20,-24 Z" fill="#51cd94"/>
<path d="M240,84 v50" stroke="#51cd94" stroke-width="3" stroke-dasharray="6 5"/>
${L(340,182,'غدة درقية','#51cd94',13)}`},
{cap:'٣) البنكرياس: بينظّم السكر بإنسولين (بيقلله) وجلوكاجون (بيزوده).',
svg:`<path d="M170,232 q60,-14 120,6 q-8,26 -60,22 q-56,-4 -60,-28 Z" fill="#ffd23f" opacity=".85"/>
${L(240,296,'بنكرياس','#ffd23f',13)}`},
{cap:'٤) الإنسولين: لما السكر يعلى، البنكرياس بيفرزه فتدخل الجلوكوز للخلايا.',
svg:`${AR(240,236,240,196,'#51cd94',4)}
${BOX(120,90,240,70,'rgba(155,231,196,.4)','rgba(155,231,196,.07)')}
${L(240,124,'سكر عالي ← إنسولين','#51cd94',14)}
${L(240,152,'الجلوكوز يدخل الخلايا','#dff6ef',12)}`},
{cap:'٥) الجلوكاجون: لما السكر يقل، بيفرزه البنكرياس فالكبد بيطلّع جلوكوز.',
svg:`${AR(240,236,240,196,'#ff6b35',4)}
${BOX(120,90,240,70,'rgba(255,107,53,.4)','rgba(255,107,53,.07)')}
${L(240,124,'سكر قليل ← جلوكاجون','#ffb08a',14)}
${L(240,152,'الكبد يطلّع جلوكوز','#dff6ef',12)}`},
{cap:'٦) الخلاصة: الهرمونات رسائل كيميائية بتنظّم الجسم بالاتزان الداخلي.',
svg:`<line x1="24" y1="300" x2="456" y2="300" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>
${L(240,330,'إنسولين ↕ جلوكاجون = سكر متوازن','#ffd23f',14)}`}
]});
A.push({id:'cellresp',stage:'s',subj:'bio',name:'التنفس الخلوي',mode:'add',steps:[
{cap:'١) المدخلات: جلوكوز + أكسجين، وبيحصل في السيتوبلازم والميتوكوندريا.',
svg:`<circle cx="90" cy="90" r="26" fill="#ff6b35"/>${L(90,140,'جلوكوز','#ff6b35',12)}
<circle cx="90" cy="196" r="22" fill="#ffd23f"/>${L(90,240,'O₂','#ffd23f',12)}
<ellipse cx="330" cy="170" rx="90" ry="56" fill="rgba(255,107,53,.16)" stroke="#ff6b35" stroke-width="3"/>
<path d="M262,170 q22,-16 44,0 q22,16 44,0 q22,-16 44,0" stroke="#ff8f88" stroke-width="3" fill="none"/>
${L(330,252,'ميتوكوندريا','#ffb08a',13)}`},
{cap:'٢) المرحلة الأولى (تحلل الجلوكوز): في السيتوبلازم، بتطلع طاقة قليلة.',
svg:`<rect x="40" y="70" width="240" height="110" rx="12" fill="rgba(155,231,196,.10)" stroke="#51cd94" stroke-width="2"/>
${L(160,110,'تحلل الجلوكوز','#51cd94',14)}
<circle cx="120" cy="150" r="14" fill="#ff6b35"/><circle cx="160" cy="150" r="14" fill="#ff6b35"/>
${AR(200,150,244,150,'#ffd23f',3)}${L(222,132,'٢ ATP','#ffd23f',11)}`},
{cap:'٣) دورة كريبس: في الميتوكوندريا، وبتطلع NADH وFADH₂ وفيه CO₂.',
svg:`<ellipse cx="240" cy="170" rx="96" ry="60" fill="rgba(255,107,53,.12)" stroke="#ff6b35" stroke-width="3"/>
<circle cx="240" cy="170" r="40" fill="none" stroke="#ffd23f" stroke-width="3" stroke-dasharray="8 6"/>
${L(240,176,'كريبس','#ffd23f',13)}
${AR(300,140,368,110,'#51cd94',3)}${L(392,102,'CO₂','#51cd94',12)}`},
{cap:'٤) سلسلة نقل الإلكترونات: أكبر كمية ATP بتتطلع هنا، والمية بتتكوّن.',
svg:`<path d="M100,150 h60 v-40 h60 v40 h60 v-40 h60" stroke="#ffd23f" stroke-width="6" fill="none" stroke-linejoin="round"/>
${L(240,206,'سلسلة نقل الإلكترونات','#ffd23f',13)}
${AR(300,230,368,258,'#4fc3f7',3)}${L(392,272,'H₂O','#4fc3f7',12)}`},
{cap:'٥) الحصيلة: حوالي ٣٦ ATP من جزيء جلوكوز واحد.',
svg:`${BOX(120,110,240,100,'rgba(255,210,63,.4)','rgba(255,210,63,.08)')}
${L(240,158,'≈ ٣٦ ATP','#ffd23f',26)}
${L(240,190,'طاقة للخلية','#dff6ef',13)}`},
{cap:'٦) الخلاصة: التنفس الهوائي بيحتاج أكسجين، وبيطلع طاقة + CO₂ + مية.',
svg:`<line x1="24" y1="300" x2="456" y2="300" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>
${L(240,330,'جلوكوز + O₂ ← ATP + CO₂ + H₂O','#ffd23f',13)}`}
]});
A.push({id:'equilibrium',stage:'s',subj:'chem',name:'التفاعلات الكيميائية والاتزان',mode:'add',steps:[
{cap:'١) التفاعل العكسي: N₂ + ٣H₂ ⇌ ٢NH₃ — بيمشي في الاتجاهين.',
svg:`${L(240,80,'N₂ + ٣H₂ ⇌ ٢NH₃','#ffd23f',18)}
${AR(140,130,220,130,'#51cd94',4)}${L(180,112,'اتجاه أمامي','#51cd94',11)}
${AR(340,130,260,130,'#4fc3f7',4)}${L(300,112,'اتجاه عكسي','#9adcf9',11)}`},
{cap:'٢) الاتزان: سرعة التفاعل الأمامي = سرعة العكسي، والتركيزات بتثبت.',
svg:`<path d="M80,200 h320" stroke="rgba(255,255,255,.2)" stroke-width="2"/>
<path d="M120,196 q40,-26 80,0 q40,26 80,0 q40,-26 80,0" stroke="#ffd23f" stroke-width="4" fill="none"/>
<path d="M120,214 q40,26 80,0 q40,-26 80,0 q40,26 80,0" stroke="#51cd94" stroke-width="4" fill="none" opacity=".7"/>
${L(240,270,'اتزان ديناميكي','#ffd23f',14)}`},
{cap:'٣) لو زوّدنا المتفاعلات، الاتزان بيتحرك ناحية النواتج (مبدأ لوشاتلييه).',
svg:`${AR(240,220,240,150,'#ff6b35',4)}${L(240,132,'زيادة متفاعلات','#ffb08a',13)}
<rect x="150" y="236" width="180" height="46" rx="10" fill="rgba(255,107,53,.16)" stroke="#ff6b35" stroke-width="2"/>
${L(240,266,'الاتزان يمين','#dff6ef',12)}`},
{cap:'٤) الحرارة والضغط بيأثروا: رفع الحرارة بيسرّع التفاعل الماص.',
svg:`${BOX(40,110,190,110,'rgba(255,107,53,.4)','rgba(255,107,53,.07)')}
${L(135,152,'حرارة ↑','#ffb08a',15)}${L(135,186,'تفاعل ماص','#dff6ef',12)}
${BOX(250,110,190,110,'rgba(79,195,247,.4)','rgba(79,195,247,.07)')}
${L(345,152,'ضغط ↑','#9adcf9',15)}${L(345,186,'ناحية الغاز الأقل','#dff6ef',11)}`},
{cap:'٥) العامل الحفاز: بيسرّع الوصول للاتزان من غير ما يتغير.',
svg:`${L(240,100,'بدون حفاز','#dff6ef',12)}
<path d="M60,220 q60,-120 120,0 q60,120 120,0" stroke="#51cd94" stroke-width="4" fill="none"/>
${L(240,120,'مع حفاز','#ffd23f',12)}
<path d="M60,200 q60,-60 120,0 q60,60 120,0" stroke="#ffd23f" stroke-width="4" fill="none"/>
${L(240,270,'طاقة تنشيط أقل','#ffd23f',13)}`}
]});
A.push({id:'ph',stage:'s',subj:'chem',name:'الأحماض والقواعد وpH',mode:'add',steps:[
{cap:'١) مقياس pH: من ٠ (حمض قوي) لـ ١٤ (قاعدة قوية)، و٧ متعادل.',
svg:`${[[0,'#ff3b30'],[1,'#ff6b35'],[2,'#ffb703'],[3,'#ffd23f'],[4,'#a4cd51'],[5,'#51cd94'],[6,'#4fc3f7'],[7,'#4f7fd6']].map(([i,c])=>`<rect x="${40+i*50}" y="56" width="50" height="38" fill="${c}"/>`).join('')}
${L(40,118,'٠','#ff8f88',15)}${L(240,118,'٧','#dff6ef',15)}${L(436,118,'١٤','#9adcf9',15)}
${L(240,38,'مقياس pH','#ffd23f',16)}`},
{cap:'٢) الأحماض: بتدي أيون H⁺، وبتلوّن عباد الشمس أحمر (زي HCl).',
svg:`<circle cx="110" cy="186" r="38" fill="rgba(255,107,53,.18)" stroke="#ff6b35" stroke-width="3"/>
<circle cx="99" cy="179" r="10" fill="#ff6b35"/><circle cx="122" cy="194" r="8" fill="#ffd23f"/>
${L(110,146,'HCl','#ff6b35',17)}
${L(110,252,'حمض','#ffb08a',16)}${L(110,276,'pH أقل من ٧','#dff6ef',12)}`},
{cap:'٣) القواعد: بتدي أيون OH⁻، وبتلوّن عباد الشمس أزرق (زي NaOH).',
svg:`<circle cx="370" cy="186" r="38" fill="rgba(79,195,247,.18)" stroke="#4fc3f7" stroke-width="3"/>
<circle cx="360" cy="180" r="9" fill="#4fc3f7"/><circle cx="382" cy="192" r="10" fill="#51cd94"/>
${L(370,146,'NaOH','#4fc3f7',17)}
${L(370,252,'قاعدة','#9adcf9',16)}${L(370,276,'pH أكبر من ٧','#dff6ef',12)}`},
{cap:'٤) التعادل: حمض + قاعدة ← ملح + مية، وpH بيرجع قريب من ٧.',
svg:`${L(240,186,'HCl + NaOH','#ffd23f',15)}
${L(240,214,'← NaCl + H₂O','#51cd94',15)}
${AR(152,200,328,200,'#51cd94',3)}
${BOX(170,252,140,38,'rgba(155,231,196,.5)','rgba(155,231,196,.10)')}
${L(240,278,'pH ≈ ٧','#51cd94',17)}`},
{cap:'٥) الكاشف (عباد الشمس) بيدل على النوع من لونه.',
svg:`<rect x="96" y="308" width="64" height="34" rx="5" fill="#d64545" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>
<rect x="320" y="308" width="64" height="34" rx="5" fill="#4f7fd6" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>
${L(128,300,'في الحمض','#ffb08a',13)}${L(352,300,'في القاعدة','#9adcf9',13)}
${L(240,322,'عباد الشمس','#ffd23f',13)}`}
]});
A.push({id:'organic',stage:'s',subj:'chem',name:'الكيمياء العضوية (هيدروكربونات)',mode:'add',steps:[
{cap:'١) الميثان CH₄: أبسط هيدروكربون — ذرة كربون و٤ هيدروجين.',
svg:`<circle cx="240" cy="170" r="24" fill="#0d3540" stroke="#51cd94" stroke-width="4"/>
${L(240,178,'C','#51cd94',18)}
<circle cx="240" cy="110" r="15" fill="#ffd23f"/>${L(240,116,'H','#08222a',12)}
<circle cx="240" cy="230" r="15" fill="#ffd23f"/>${L(240,236,'H','#08222a',12)}
<circle cx="180" cy="170" r="15" fill="#ffd23f"/>${L(180,176,'H','#08222a',12)}
<circle cx="300" cy="170" r="15" fill="#ffd23f"/>${L(300,176,'H','#08222a',12)}
<path d="M240,146 v18 M240,194 v18 M204,170 h18 M258,170 h18" stroke="#51cd94" stroke-width="4"/>`},
{cap:'٢) الإيثان C₂H₆: سلسلة من ذرتين كربون — أول السلسلة (ألكانات).',
svg:`<circle cx="190" cy="170" r="22" fill="#0d3540" stroke="#51cd94" stroke-width="4"/>
<circle cx="290" cy="170" r="22" fill="#0d3540" stroke="#51cd94" stroke-width="4"/>
${L(190,178,'C','#51cd94',16)}${L(290,178,'C','#51cd94',16)}
<path d="M212,170 h56" stroke="#51cd94" stroke-width="5"/>
<circle cx="150" cy="170" r="14" fill="#ffd23f"/><circle cx="330" cy="170" r="14" fill="#ffd23f"/>
<circle cx="190" cy="118" r="14" fill="#ffd23f"/><circle cx="190" cy="222" r="14" fill="#ffd23f"/>
<circle cx="290" cy="118" r="14" fill="#ffd23f"/><circle cx="290" cy="222" r="14" fill="#ffd23f"/>
${L(240,268,'C₂H₆','#ffd23f',15)}`},
{cap:'٣) الألكانات: CnH₂ₙ₊₂ — ميثان، إيثان، بروبان، بيوتان…',
svg:`${BOX(60,90,360,70,'rgba(155,231,196,.3)','rgba(155,231,196,.06)')}
${L(240,132,'C n H 2n+2','#51cd94',20)}
${L(240,196,'ميثان • إيثان • بروبان • بيوتان','#dff6ef',13)}
${L(240,232,'كل ما السلسلة تطول، الغليان يعلى','#ffd23f',12)}`},
{cap:'٤) الألكينات: فيها رابطة مزدوجة C=C (زي الإيثيلين).',
svg:`<circle cx="190" cy="170" r="22" fill="#0d3540" stroke="#ff6b35" stroke-width="4"/>
<circle cx="290" cy="170" r="22" fill="#0d3540" stroke="#ff6b35" stroke-width="4"/>
${L(190,178,'C','#ff8f88',16)}${L(290,178,'C','#ff8f88',16)}
<path d="M212,162 h56 M212,178 h56" stroke="#ff6b35" stroke-width="5"/>
<circle cx="150" cy="170" r="14" fill="#ffd23f"/><circle cx="330" cy="170" r="14" fill="#ffd23f"/>
<circle cx="190" cy="118" r="14" fill="#ffd23f"/><circle cx="190" cy="222" r="14" fill="#ffd23f"/>
<circle cx="290" cy="118" r="14" fill="#ffd23f"/><circle cx="290" cy="222" r="14" fill="#ffd23f"/>
${L(240,272,'رابطة مزدوجة','#ffb08a',13)}`},
{cap:'٥) الخلاصة: هيدروكربون = كربون + هيدروجين، والفرق في نوع الرابطة.',
svg:`<line x1="24" y1="300" x2="456" y2="300" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>
${L(240,330,'ألكان (مفردة) • ألكين (مزدوجة)','#ffd23f',14)}`}
]});
A.push({id:'motion',stage:'s',subj:'phys',name:'الحركة في خط مستقيم',mode:'add',steps:[
{cap:'١) الإزاحة والسرعة: السرعة = المسافة ÷ الزمن.',
svg:`<path d="M60,250 h360" stroke="#51cd94" stroke-width="3"/>
<circle cx="80" cy="250" r="10" fill="#ffd23f"/><circle cx="400" cy="250" r="10" fill="#ff6b35"/>
${AR(80,220,400,220,'#ffd23f',3)}${L(240,204,'المسافة','#ffd23f',13)}
${L(240,300,'v = d / t','#51cd94',17)}`},
{cap:'٢) السرعة المتوسطة واللحظية: العداد بيقيس اللحظية، والمتوسطة على الرحلة.',
svg:`${BOX(50,100,180,110,'rgba(255,210,63,.4)','rgba(255,210,63,.07)')}
${L(140,142,'متوسطة','#ffd23f',15)}${L(140,176,'المسافة الكلية ÷ الزمن','#dff6ef',10)}
${BOX(250,100,180,110,'rgba(255,107,53,.4)','rgba(255,107,53,.07)')}
${L(340,142,'لحظية','#ffb08a',15)}${L(340,176,'في لحظة معينة','#dff6ef',11)}`},
{cap:'٣) العجلة: تغيّر السرعة في وحدة الزمن (a = Δv / t).',
svg:`${AR(70,240,180,240,'#51cd94',4)}${AR(200,240,360,240,'#ffd23f',6)}
${L(240,206,'a = Δv / t','#ffd23f',16)}
${L(120,282,'سرعة أقل','#51cd94',12)}${L(300,282,'سرعة أعلى','#ffd23f',12)}`},
{cap:'٤) منحنى السرعة-الزمن: الميل = العجلة، والمساحة = الإزاحة.',
svg:`<path d="M90,280 V70 M90,280 H410" stroke="#51cd94" stroke-width="2.5"/>
<path d="M90,250 L380,100" stroke="#ffd23f" stroke-width="4"/>
<path d="M90,250 L380,250 L380,100 Z" fill="rgba(255,210,63,.12)"/>
${L(60,60,'v','#51cd94',14)}${L(420,296,'t','#51cd94',14)}
${L(240,200,'الميل = العجلة','#ffd23f',13)}`},
{cap:'٥) معادلات الحركة: v = v₀ + at و d = v₀t + ½at².',
svg:`${BOX(60,90,360,80,'rgba(155,231,196,.3)','rgba(155,231,196,.06)')}
${L(240,126,'v = v₀ + a t','#51cd94',18)}
${L(240,156,'d = v₀ t + ½ a t²','#ffd23f',18)}
${L(240,222,'بتنطبق على العجلة الثابتة','#dff6ef',12)}`}
]});
A.push({id:'waves',stage:'s',subj:'phys',name:'الموجات والصوت',mode:'add',steps:[
{cap:'١) الموجة: انتقال طاقة من غير انتقال مادة.',
svg:`<path d="M40,180 q40,-70 80,0 q40,70 80,0 q40,-70 80,0 q40,70 80,0" stroke="#51cd94" stroke-width="4" fill="none"/>
${AR(60,240,380,240,'#ffd23f',3)}${L(240,272,'اتجاه انتشار الموجة','#ffd23f',13)}`},
{cap:'٢) الطول الموجي والتردد: λ المسافة بين قمتين، f عدد الموجات في الثانية.',
svg:`<path d="M60,180 q40,-70 80,0 q40,70 80,0 q40,-70 80,0" stroke="#51cd94" stroke-width="4" fill="none"/>
<path d="M140,110 v-16 M220,110 v-16" stroke="#ffd23f" stroke-width="3"/>
${AR(140,96,220,96,'#ffd23f',2)}${L(180,74,'λ','#ffd23f',16)}
${L(240,240,'f = 1 / T','#51cd94',16)}`},
{cap:'٣) السعة: أقصى إزاحة عن وضع الاتزان — بتحدد شدة الصوت مثلًا.',
svg:`<path d="M60,180 q40,-70 80,0 q40,70 80,0 q40,-70 80,0" stroke="rgba(155,231,196,.4)" stroke-width="3" fill="none"/>
<path d="M60,180 q40,-40 80,0 q40,40 80,0 q40,-40 80,0" stroke="#ffd23f" stroke-width="4" fill="none"/>
<path d="M240,110 v70" stroke="#ff6b35" stroke-width="2" stroke-dasharray="6 5"/>
${L(272,140,'السعة','#ffb08a',13)}`},
{cap:'٤) الصوت موجة طولية: ضغط وتخلخل في الهوا، وسرعته ≈ ٣٤٠ م/ث.',
svg:`<g stroke="#51cd94" stroke-width="3">${[0,1,2,3,4,5,6,7,8,9].map(i=>`<line x1="${80+i*36}" y1="130" x2="${80+i*36}" y2="230" opacity="${i%2?0.25:0.9}"/>`).join('')}</g>
${L(240,268,'ضغط وتخلخل','#51cd94',13)}
${L(240,300,'v ≈ ٣٤٠ م/ث في الهوا','#ffd23f',13)}`},
{cap:'٥) الخلاصة: الموجات بتنقل الطاقة، والصوت محتاج وسط مادي.',
svg:`<line x1="24" y1="316" x2="456" y2="316" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>
${L(240,344,'λ × f = سرعة الموجة','#ffd23f',15)}`}
]});
A.push({id:'static',stage:'s',subj:'phys',name:'الكهرباء الساكنة والتيار',mode:'add',steps:[
{cap:'١) الشحنات: متشابهة بتتنافر، ومختلفة بتتجاذب.',
svg:`<circle cx="140" cy="140" r="26" fill="#ff6b35"/>${L(140,148,'+','#fff',20)}
<circle cx="140" cy="240" r="26" fill="#ff6b35"/>${L(140,248,'+','#fff',20)}
${AR(176,140,216,140,'#ff8f88',3)}${AR(176,240,216,240,'#ff8f88',3)}
<circle cx="340" cy="140" r="26" fill="#4fc3f7"/>${L(340,148,'−','#fff',22)}
<circle cx="340" cy="240" r="26" fill="#4fc3f7"/>${L(340,248,'−','#fff',22)}
${L(280,140,'تنافر','#ff8f88',13)}${L(280,240,'تجاذب','#9adcf9',13)}`},
{cap:'٢) التيار الكهربائي: حركة شحنات في اتجاه واحد داخل موصل.',
svg:`<path d="M70,180 h340" stroke="#ffd23f" stroke-width="8" stroke-linecap="round"/>
<circle cx="140" cy="180" r="7" fill="#0d3540"/><circle cx="200" cy="180" r="7" fill="#0d3540"/>
<circle cx="260" cy="180" r="7" fill="#0d3540"/><circle cx="320" cy="180" r="7" fill="#0d3540"/>
${AR(120,140,300,140,'#51cd94',3)}${L(210,120,'اتجاه التيار','#51cd94',13)}`},
{cap:'٣) قانون أوم: V = I × R.',
svg:`${BOX(90,110,300,90,'rgba(255,210,63,.4)','rgba(255,210,63,.07)')}
${L(240,168,'V = I × R','#ffd23f',24)}
${L(240,232,'جهد = تيار × مقاومة','#dff6ef',13)}`},
{cap:'٤) التوالي والتوازي: التوالي مسار واحد، والتوازي مسارات متعددة.',
svg:`<path d="M60,150 h120 v60 h-120 z" fill="none" stroke="#51cd94" stroke-width="3"/>
${L(120,120,'توالي','#51cd94',14)}
<path d="M300,120 v40 h80 v-40 z" fill="none" stroke="#ffd23f" stroke-width="3"/>
<path d="M300,220 v40 h80 v-40 z" fill="none" stroke="#ffd23f" stroke-width="3"/>
${L(340,110,'توازي','#ffd23f',14)}`},
{cap:'٥) الخلاصة: شحنات ← تيار ← جهد ومقاومة.',
svg:`<line x1="24" y1="300" x2="456" y2="300" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>
${L(240,330,'التيار = شحنات في اتجاه','#ffd23f',14)}`}
]});
A.push({id:'atom',stage:'s',subj:'phys',name:'الذرة والفيزياء الحديثة',mode:'add',steps:[
{cap:'١) النواة: بروتونات موجبة ونيوترونات متعادلة في المركز.',
svg:`<circle cx="240" cy="170" r="42" fill="rgba(255,107,53,.25)" stroke="#ff6b35" stroke-width="3"/>
<circle cx="228" cy="160" r="13" fill="#ff6b35"/>${L(228,165,'+','#fff',12)}
<circle cx="252" cy="160" r="13" fill="#51cd94"/>
<circle cx="240" cy="186" r="13" fill="#ff6b35"/>${L(240,191,'+','#fff',12)}
${L(240,236,'نواة','#ffb08a',13)}`},
{cap:'٢) الإلكترونات: بتلف حوالين النواة في مستويات طاقة.',
svg:`<circle cx="240" cy="170" r="42" fill="rgba(255,107,53,.2)" stroke="#ff6b35" stroke-width="2.5"/>
<circle cx="240" cy="170" r="82" fill="none" stroke="#51cd94" stroke-width="2" stroke-dasharray="7 6"/>
<circle cx="240" cy="170" r="120" fill="none" stroke="rgba(155,231,196,.45)" stroke-width="2" stroke-dasharray="7 6"/>
<circle cx="322" cy="170" r="9" fill="#4fc3f7"/>${L(322,175,'−','#fff',11)}
<circle cx="120" cy="170" r="9" fill="#4fc3f7"/>${L(120,175,'−','#fff',11)}`},
{cap:'٣) العدد الذري: عدد البروتونات هو اللي بيحدد العنصر.',
svg:`${BOX(70,100,340,90,'rgba(155,231,196,.3)','rgba(155,231,196,.06)')}
${L(240,142,'العدد الذري = عدد البروتونات','#51cd94',15)}
${L(240,172,'وبيحدد مكان العنصر في الجدول','#dff6ef',12)}
${L(240,232,'مثال: الهيدروجين ١ — الكربون ٦','#ffd23f',13)}`},
{cap:'٤) النظائر: نفس العنصر بعدد نيوترونات مختلف.',
svg:`<circle cx="140" cy="160" r="34" fill="rgba(255,107,53,.2)" stroke="#ff6b35" stroke-width="2.5"/>
<circle cx="132" cy="154" r="10" fill="#ff6b35"/><circle cx="150" cy="154" r="10" fill="#51cd94"/>
<circle cx="140" cy="176" r="10" fill="#ff6b35"/>
${L(140,222,'C-12','#ffb08a',13)}
<circle cx="330" cy="160" r="34" fill="rgba(255,107,53,.2)" stroke="#ff6b35" stroke-width="2.5"/>
<circle cx="322" cy="150" r="10" fill="#ff6b35"/><circle cx="340" cy="150" r="10" fill="#51cd94"/>
<circle cx="330" cy="172" r="10" fill="#ff6b35"/><circle cx="318" cy="176" r="10" fill="#51cd94"/>
<circle cx="342" cy="176" r="10" fill="#51cd94"/>
${L(330,222,'C-14','#ffb08a',13)}`},
{cap:'٥) الخلاصة: البروتونات تحدد العنصر، والنيوترونات تحدد النظير.',
svg:`<line x1="24" y1="300" x2="456" y2="300" stroke="rgba(255,255,255,.14)" stroke-width="1.5"/>
${L(240,330,'بروتون + نيوترون + إلكترون','#ffd23f',14)}`}
]});
A.push({id:'plantrepro',stage:'m',subj:'bio',name:'التكاثر في النبات',mode:'add',steps:[
{cap:'١) الزهرة: التويج (البتلات) بيجذب الحشرات، والسبلات بتحمي البرعم.',
svg:`<ellipse cx="240" cy="176" rx="24" ry="46" fill="rgba(255,107,53,.35)" stroke="#ff6b35" stroke-width="2.5" transform="rotate(0 240 176)"/>
<ellipse cx="240" cy="176" rx="24" ry="46" fill="rgba(255,107,53,.35)" stroke="#ff6b35" stroke-width="2.5" transform="rotate(38 240 176)"/>
<ellipse cx="240" cy="176" rx="24" ry="46" fill="rgba(255,107,53,.35)" stroke="#ff6b35" stroke-width="2.5" transform="rotate(-38 240 176)"/>
<ellipse cx="240" cy="176" rx="24" ry="46" fill="rgba(255,107,53,.35)" stroke="#ff6b35" stroke-width="2.5" transform="rotate(74 240 176)"/>
<ellipse cx="240" cy="176" rx="24" ry="46" fill="rgba(255,107,53,.35)" stroke="#ff6b35" stroke-width="2.5" transform="rotate(-74 240 176)"/>
<ellipse cx="200" cy="228" rx="26" ry="11" fill="rgba(155,231,196,.45)" stroke="#51cd94" stroke-width="2" transform="rotate(-22 200 228)"/>
<ellipse cx="280" cy="228" rx="26" ry="11" fill="rgba(155,231,196,.45)" stroke="#51cd94" stroke-width="2" transform="rotate(22 280 228)"/>
${L(378,146,'تويج','#ffb08a',16)}${AR(342,152,292,166,'#ffb08a',2.5)}
${L(104,300,'سبلات','#51cd94',15)}${AR(142,294,190,236,'#51cd94',2.5)}`},
{cap:'٢) المدقة: الميسم بيستقبل اللقاح، والقلم بيوصله للمبيض اللي جواه البويضات.',
svg:`<path d="M240,236 v-118" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/>
<ellipse cx="240" cy="112" rx="15" ry="8" fill="#ff6b35"/>
<ellipse cx="240" cy="240" rx="30" ry="22" fill="rgba(155,231,196,.3)" stroke="#51cd94" stroke-width="3"/>
<circle cx="230" cy="242" r="5" fill="#ffd23f"/><circle cx="240" cy="246" r="5" fill="#ffd23f"/><circle cx="250" cy="242" r="5" fill="#ffd23f"/>
${L(104,108,'ميسم','#ffb08a',16)}${AR(142,112,222,112,'#ffb08a',2.5)}
${L(104,172,'قلم','#ffd23f',16)}${AR(136,176,234,164,'#ffd23f',2.5)}
${L(104,252,'مبيض','#51cd94',16)}${AR(142,252,208,244,'#51cd94',2.5)}
${L(376,252,'بويضات','#ffd23f',15)}${AR(336,250,256,246,'#ffd23f',2.5)}`},
{cap:'٣) السداة: الخيط شايل المتك، والمتك هو اللي بيعمل حبوب اللقاح.',
svg:`<path d="M240,232 q30,-60 62,-104" stroke="#51cd94" stroke-width="5" fill="none" stroke-linecap="round"/>
<ellipse cx="306" cy="122" rx="18" ry="11" fill="#ffd23f" transform="rotate(-28 306 122)"/>
<circle cx="296" cy="114" r="3.5" fill="#ff6b35"/><circle cx="306" cy="120" r="3.5" fill="#ff6b35"/><circle cx="316" cy="126" r="3.5" fill="#ff6b35"/>
${L(390,96,'متك','#ffd23f',16)}${AR(358,102,320,116,'#ffd23f',2.5)}
${L(398,212,'خيط','#51cd94',15)}${AR(370,208,306,184,'#51cd94',2.5)}`},
{cap:'٤) التلقيح: حبوب اللقاح بتنتقل من المتك للميسم (بالحشرات أو الهوا).',
svg:`<path d="M300,110 q-26,-40 -56,-2" stroke="#ff6b35" stroke-width="3" fill="none" stroke-dasharray="7 6"/>
<circle cx="272" cy="86" r="4" fill="#ffd23f"/><circle cx="256" cy="94" r="4" fill="#ffd23f"/><circle cx="248" cy="104" r="4" fill="#ffd23f"/>
${L(340,62,'تلقيح','#ff6b35',17)}`},
{cap:'٥) الإخصاب: أنبوبة اللقاح بتوصل للمبيض، والبويضة بتتحول بذرة والمبيض ثمرة.',
svg:`<path d="M240,120 v116" stroke="#ff6b35" stroke-width="3.5" fill="none" stroke-dasharray="8 6"/>
<circle cx="240" cy="246" r="8" fill="#4caf50" stroke="#51cd94" stroke-width="2"/>
${L(374,164,'أنبوبة اللقاح','#ff6b35',12)}${AR(334,160,250,146,'#ff6b35',2.5)}
${L(384,300,'بذرة','#51cd94',16)}${AR(344,296,250,250,'#51cd94',2.5)}
<path d="M240,262 v78" stroke="#4caf50" stroke-width="9" stroke-linecap="round"/>
<ellipse cx="196" cy="306" rx="30" ry="12" fill="rgba(76,175,80,.5)" stroke="#4caf50" stroke-width="2" transform="rotate(-22 196 306)"/>
${L(240,352,'زهرة ← تلقيح ← إخصاب ← بذرة','#ffd23f',13)}`}
]});
A.push({id:'excretory',stage:'m',subj:'bio',name:'الجهاز الإخراجي',mode:'add',steps:[
{cap:'١) الكليتان: بتنقّي الدم وتطلع الفضلات الزايدة في صورة بول.',
svg:`<path d="M176,78 C128,64 92,104 94,150 C96,198 132,222 164,208 C186,198 182,172 172,156 C162,140 168,124 174,108 C180,92 188,84 176,78 Z" fill="#c98b4b" stroke="#e8c79a" stroke-width="3"/>
<g transform="translate(480,0) scale(-1,1)"><path d="M176,78 C128,64 92,104 94,150 C96,198 132,222 164,208 C186,198 182,172 172,156 C162,140 168,124 174,108 C180,92 188,84 176,78 Z" fill="#c98b4b" stroke="#e8c79a" stroke-width="3"/></g>
${L(40,96,'كلية','#e8c79a',17)}${AR(66,102,98,118,'#e8c79a',2.5)}
${L(440,96,'كلية','#e8c79a',17)}${AR(414,102,382,118,'#e8c79a',2.5)}`},
{cap:'٢) الشريان الكلوي بيوصل دم مليان فضلات، والوريد بيرجّع الدم نضيف.',
svg:`<path d="M16,164 C48,164 68,168 88,172" stroke="#ff6b35" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M16,208 C48,208 68,200 88,194" stroke="#4fc3f7" stroke-width="7" fill="none" stroke-linecap="round"/>
${L(52,148,'شريان','#ff6b35',14)}
${L(52,230,'وريد','#4fc3f7',14)}`},
{cap:'٣) الحالبان: أنبوبة من كل كلية بتنقل البول ناحية المثانة.',
svg:`<path d="M182,208 C196,244 208,262 216,278" stroke="#51cd94" stroke-width="8" fill="none" stroke-linecap="round"/>
<path d="M298,208 C284,244 272,262 264,278" stroke="#51cd94" stroke-width="8" fill="none" stroke-linecap="round"/>
${L(240,254,'حالبان','#51cd94',16)}`},
{cap:'٤) المثانة بتخزن البول، والإحليل هو المخرج اللي البول بيطلع منه.',
svg:`<ellipse cx="240" cy="302" rx="52" ry="34" fill="rgba(255,210,63,.22)" stroke="#ffd23f" stroke-width="3"/>
<path d="M240,336 v20" stroke="#ffd23f" stroke-width="8" stroke-linecap="round"/>
${L(344,296,'مثانة','#ffd23f',17)}${AR(302,300,286,302,'#ffd23f',2.5)}
${L(344,344,'إحليل','#ffd23f',15)}${AR(316,340,250,348,'#ffd23f',2.5)}`}
]});
A.push({id:'electromagnet',stage:'m',subj:'phys',name:'الكهرباء والمغناطيسية',mode:'add',steps:[
{cap:'١) أي سلك بيمر فيه تيار كهربي بيتكوّن حواليه مجال مغناطيسي.',
svg:`<path d="M40,170 h400" stroke="#ffd23f" stroke-width="7" stroke-linecap="round"/>
${AR(400,170,438,170,'#ffd23f',4)}
${L(158,130,'سلك بتيار','#ffd23f',13)}`},
{cap:'٢) لو لفينا السلك في شكل ملف، المجال بيتجمّع ويبقى أقوى.',
svg:`<ellipse cx="150" cy="170" rx="13" ry="32" fill="none" stroke="#ffd23f" stroke-width="4.5"/>
<ellipse cx="190" cy="170" rx="13" ry="32" fill="none" stroke="#ffd23f" stroke-width="4.5"/>
<ellipse cx="230" cy="170" rx="13" ry="32" fill="none" stroke="#ffd23f" stroke-width="4.5"/>
<ellipse cx="270" cy="170" rx="13" ry="32" fill="none" stroke="#ffd23f" stroke-width="4.5"/>
<ellipse cx="310" cy="170" rx="13" ry="32" fill="none" stroke="#ffd23f" stroke-width="4.5"/>
<ellipse cx="350" cy="170" rx="13" ry="32" fill="none" stroke="#ffd23f" stroke-width="4.5"/>
${L(392,214,'ملف سلكي','#ffd23f',15)}${AR(360,210,336,196,'#ffd23f',2.5)}`},
{cap:'٣) لو حطينا مسمار حديد جوه الملف، المغناطيسية بتتقوّى جدًا.',
svg:`<rect x="104" y="158" width="266" height="24" rx="4" fill="#c9b8a8" stroke="#e6d8cb" stroke-width="2"/>
<path d="M370,158 l32,12 l-32,12 Z" fill="#c9b8a8" stroke="#e6d8cb" stroke-width="2"/>
${L(240,236,'مسمار حديد','#e6d8cb',16)}${AR(240,228,240,186,'#e6d8cb',2.5)}`},
{cap:'٤) النتيجة مغناطيس كهربائي: قطب شمالي وقطب جنوبي، ومجال حواليه.',
svg:`${L(74,146,'N','#ff6b35',26)}${L(432,146,'S','#4fc3f7',26)}
<path d="M96,150 q144,-74 320,0" stroke="#51cd94" stroke-width="3" fill="none"/>
<path d="M96,190 q144,74 320,0" stroke="#51cd94" stroke-width="3" fill="none"/>
${L(240,96,'مجال مغناطيسي','#51cd94',15)}`},
{cap:'٥) لو عكسنا اتجاه التيار، الأقطاب بتتبدل — ولو قطعناه المجال بيختفي.',
svg:`<rect x="150" y="286" width="96" height="34" rx="6" fill="rgba(255,210,63,.16)" stroke="#ffd23f" stroke-width="2.5"/>
<line x1="182" y1="286" x2="182" y2="320" stroke="#ffd23f" stroke-width="2.5"/>
${L(166,278,'−','#ffd23f',18)}${L(198,278,'+','#ffd23f',18)}
<path d="M258,303 h58" stroke="#ff6b35" stroke-width="4" stroke-linecap="round"/>
<path d="M312,296 l12,7 l-12,7 z" fill="#ff6b35"/>
${L(394,312,'اعكس التيار','#ff6b35',14)}
${L(240,348,'الأقطاب بتتبدل: N و S بيتغيروا مكان بعض','#dff6ef',13)}`}
]});
let cur=null, idx=0, timer=null;
const stage=$s('#animStage'), capEl=$s('#animCap'), bar=$s('#animBar');
function svgOf(a,i){
const body=(a.mode==='frame')?a.steps[i].svg:a.steps.slice(0,i+1).map(s=>s.svg).join('');
return `<svg viewBox="0 0 480 360" width="480" height="360" direction="ltr" style="width:100%;height:auto;display:block" xmlns="http://www.w3.org/2000/svg">
<rect width="480" height="360" fill="#0d3540" rx="14"/>
<g font-family="system-ui,'Segoe UI',Tahoma,Arial,sans-serif">${body}</g></svg>`;
}
function draw(){
if(!cur) return;
stage.innerHTML=svgOf(cur,idx);
capEl.textContent=cur.steps[idx].cap;
bar.style.width=((idx+1)/cur.steps.length*100)+'%';
const ar=n=>String(n).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[+d]);
$s('#animCount').textContent='الخطوة '+ar(idx+1)+' من '+ar(cur.steps.length);
$s('#animPrev').disabled=idx===0;
$s('#animNext').disabled=idx===cur.steps.length-1;
}
function stop(){ if(timer){clearInterval(timer);timer=null;} const p=$s('#animPlay'); if(p) p.textContent='▶ تشغيل'; }
function play(){
if(timer){stop();return;}
if(idx===cur.steps.length-1) idx=0;
draw();
$s('#animPlay').textContent='❚❚ إيقاف';
timer=setInterval(()=>{ if(idx>=cur.steps.length-1){stop();return;} idx++; draw(); },2400);
}
window.ANIMPICK=id=>pick(id);
function pick(id){
cur=A.find(x=>x.id===id)||A[0]; idx=0; stop(); draw();
$$s('#animList .ai').forEach(b=>b.classList.toggle('active',b.dataset.id===cur.id));
}
const SUBJ={bio:'أحياء',chem:'كيمياء',phys:'فيزياء',earth:'أرض وفضاء'};
const STAGE={p:'ابتدائي',m:'إعدادي',s:'ثانوي'};
let filtStage='all', filtQ='';
function thumb(a){
const body=(a.mode==='frame')?a.steps[a.steps.length-1].svg:a.steps.map(x=>x.svg).join('');
return '<svg viewBox="0 0 480 360" direction="ltr" xmlns="http://www.w3.org/2000/svg"><rect width="480" height="360" fill="#0d3540"/><g font-family="system-ui,Tahoma,Arial,sans-serif">'+body+'</g></svg>';
}
function recentGet(){ try{ return JSON.parse(localStorage.getItem('sb_anim_recent')||'[]'); }catch(e){ return []; } }
function recentAdd(id){ try{ const r=recentGet().filter(x=>x!==id); r.unshift(id); localStorage.setItem('sb_anim_recent',JSON.stringify(r.slice(0,3))); }catch(e){} }
function renderRecent(){
const box=$s('#animRecent'); if(!box) return;
const ids=recentGet().filter(id=>A.some(a=>a.id===id));
if(!ids.length){ box.innerHTML=''; return; }
box.innerHTML='<div class="recentrow"><span class="rlbl">آخر اللي استخدمتيه:</span></div>';
const row=box.querySelector('.recentrow');
ids.forEach(id=>{
const a=A.find(x=>x.id===id);
const b=document.createElement('button'); b.className='ai'; b.textContent=a.name;
b.onclick=()=>openPlayer(id);
row.appendChild(b);
});
}
function renderGrid(){
const g=$s('#animGrid'); if(!g) return;
const q=norm(filtQ);
const list=A.filter(a=>{
if(filtStage!=='all'&&a.stage!==filtStage) return false;
if(!q) return true;
return norm(a.name+' '+(a.syn||'')+' '+(a.keys||'')+' '+SUBJ[a.subj]+' '+STAGE[a.stage]).indexOf(q)>=0;
});
g.innerHTML='';
if(!list.length){ g.innerHTML='<div class="nores">مفيش رسمة بالاسم ده — جرّبي كلمة أبسط.</div>'; return; }
['bio','chem','phys','earth'].forEach(sb=>{
const items=list.filter(a=>a.subj===sb);
if(!items.length) return;
const hd=document.createElement('div'); hd.className='asub'; hd.textContent=SUBJ[sb];
g.appendChild(hd);
const grid=document.createElement('div'); grid.className='agrid'; grid.style.gridColumn='1 / -1';
items.forEach(a=>{
const card=document.createElement('button'); card.className='acard'; card.dataset.id=a.id;
card.innerHTML=thumb(a)+'<b>'+a.name+'</b>';
card.onclick=()=>openPlayer(a.id);
grid.appendChild(card);
});
g.appendChild(grid);
});
}
function openPlayer(id){
const br=$s('#animBrowser'), pl=$s('#animPlayer');
if(br) br.style.display='none';
if(pl) pl.style.display='block';
pick(id); recentAdd(id); renderRecent();
}
function closePlayer(){
if(typeof speakStop==='function') speakStop();
const br=$s('#animBrowser'), pl=$s('#animPlayer');
if(br) br.style.display='block';
if(pl) pl.style.display='none';
stop(); renderGrid(); renderRecent();
}
window.ANIMPICK=id=>openPlayer(id);
let VOICE_SPD=1, VOICE_ALL=false, VOICE_BUSY=false, VOICE_EL_AUD=null;
const EL_KEY_LS='hanady_el_key';
function elKeyGet(){ try{ return localStorage.getItem(EL_KEY_LS)||''; }catch(e){ return ''; } }
function elKeySet(v){ try{ localStorage.setItem(EL_KEY_LS,v); }catch(e){} }
function arVoices(){
try{ return (window.speechSynthesis?speechSynthesis.getVoices():[]).filter(v=>/^ar/i.test(v.lang||'')); }catch(e){ return []; }
}
/* sb-v82j: قايمة الأصوات بتيجي متأخرة في كروم — بنستنى حدث voiceschanged بدل ما نحكم بدري */
function voicesReady(){
return new Promise(function(res){
try{
if(!window.speechSynthesis){ res([]); return; }
const now=speechSynthesis.getVoices()||[];
if(now.length){ res(now); return; }
let done=false;
const fin=function(){ if(done) return; done=true; res((speechSynthesis.getVoices()||[])); };
try{ speechSynthesis.onvoiceschanged=fin; }catch(e){}
setTimeout(fin,1600);
}catch(e){ res([]); }
});
}
function pickArabic(list){
const all=list||[];
const ar=all.filter(function(v){ return /^ar/i.test(v.lang||'')||/arabic|عربي/i.test(v.name||''); });
if(!ar.length) return null;
return ar.find(function(v){ return /^ar[-_]?eg/i.test(v.lang||'')||/egypt/i.test(v.name||''); })
|| ar.find(function(v){ return /^ar[-_]?sa/i.test(v.lang||''); })
|| ar[0];
}
function arVoice(){ return pickArabic(arVoices()); }
const TTS_NET_LS='hanady_tts_online';
function ttsNetOn(){ try{ const v=localStorage.getItem(TTS_NET_LS); return v===null?true:(v==='1'); }catch(e){ return true; } }
function ttsNetSet(v){ try{ localStorage.setItem(TTS_NET_LS, v?'1':'0'); }catch(e){} }
function ttsMsg(txt){
try{ toast(txt); }catch(e){}
try{ const el=document.getElementById('elState'); if(el){ el.textContent=txt; el.style.color='#ffd23f'; } }catch(e){}
}
function ttsNoArabicMsg(){
ttsMsg('الصوت محتاج إنترنت أو صوت عربي على الجهاز — ويندوز: Settings ← Time & language ← Speech ← Add voices، اختاري عربي (مصر)، وبعدين جرّبي تاني.');
}
let VOICE_NET_AUD=null, VOICE_NET_STOP=false;
function ttsChunks(text){
const clean=String(text||'').replace(/\s+/g,' ').trim();
if(!clean) return [];
const out=[]; let cur='';
clean.split(/(?<=[.!?؟،:])\s+/).forEach(function(sent){
if((cur+' '+sent).trim().length<=170){ cur=(cur+' '+sent).trim(); return; }
if(cur) out.push(cur);
if(sent.length<=170){ cur=sent; return; }
let rest=sent;
while(rest.length>170){ let cut=rest.lastIndexOf(' ',170); if(cut<60) cut=170; out.push(rest.slice(0,cut)); rest=rest.slice(cut).trim(); }
cur=rest;
});
if(cur) out.push(cur);
return out;
}
function onlineSpeak(text, done){
const parts=ttsChunks(text);
if(!parts.length){ if(done) done(); return; }
VOICE_NET_STOP=false;
let i=0, failed=false;
function fail(){
if(failed) return; failed=true;
if(!navigator.onLine){ ttsMsg('الصوت محتاج إنترنت أو صوت عربي على الجهاز'); }
else { ttsMsg('الصوت محتاج إنترنت أو صوت عربي على الجهاز — صوت النت مش راضي يشتغل، نزّلي صوت عربي من Settings ← Time & language ← Speech ← Add voices.'); }
if(done) done();
}
function next(){
if(VOICE_NET_STOP||failed){ if(done) done(); return; }
if(i>=parts.length){ if(done) done(); return; }
const q=encodeURIComponent(parts[i++]);
const a=new Audio('https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=ar&q='+q);
VOICE_NET_AUD=a;
a.onended=next;
a.onerror=function(){ if(VOICE_NET_STOP){ if(done) done(); return; } fail(); };
const pr=a.play();
if(pr&&pr.catch) pr.catch(function(){ fail(); });
}
next();
}
function speakStop(){
VOICE_ALL=false;
try{ if(window.speechSynthesis) speechSynthesis.cancel(); }catch(e){}
if(VOICE_EL_AUD){ try{ VOICE_EL_AUD.pause(); }catch(e){} VOICE_EL_AUD=null; }
VOICE_NET_STOP=true;
if(VOICE_NET_AUD){ try{ VOICE_NET_AUD.pause(); }catch(e){} VOICE_NET_AUD=null; }
VOICE_BUSY=false;
const b=$s('#animSpeak'); if(b) b.classList.remove('on');
const a=$s('#animSpeakAll'); if(a) a.classList.remove('on');
}
function deviceSpeak(text, done){
let finished=false;
const fin=()=>{ if(finished) return; finished=true; setTimeout(()=>{ VOICE_BUSY=false; if(done) done(); },120); };
if(!('speechSynthesis' in window)){
if(ttsNetOn()&&navigator.onLine){ onlineSpeak(text, fin); return; }
ttsMsg('الصوت محتاج إنترنت أو صوت عربي على الجهاز — الجهاز ده مش بيدعم القراءة بالصوت، شغّلي «صوت من النت» من إعدادات الصوت.');
fin(); return;
}
voicesReady().then(function(list){
const v=pickArabic(list);
if(v){
try{
speechSynthesis.cancel();
const u=new SpeechSynthesisUtterance(String(text||'').replace(/\s+/g,' ').trim());
u.lang=v.lang; u.voice=v; u.rate=VOICE_SPD; u.pitch=1;
u.onend=fin; u.onerror=fin;
speechSynthesis.speak(u);
try{ const el=document.getElementById('elState'); if(el){ el.textContent='صوت الجهاز: '+v.name; el.style.color='#51cd94'; } }catch(e){}
setTimeout(fin, Math.max(4000, (String(text||'').length/9)*1000/VOICE_SPD + 4000));
}catch(e){ console.warn('device tts',e); if(ttsNetOn()&&navigator.onLine){ onlineSpeak(text, fin); } else { ttsMsg('الصوت محتاج إنترنت أو صوت عربي على الجهاز'); fin(); } }
return;
}
if(ttsNetOn()&&navigator.onLine){ onlineSpeak(text, fin); return; }
ttsNoArabicMsg();
fin();
}).catch(function(){ fin(); });
}
function elevenSpeak(text, done){
const key=elKeyGet();
if(!key){ deviceSpeak(text,done); return; }
const fin=()=>{ VOICE_BUSY=false; if(done) done(); };
fetch('https://api.elevenlabs.io/v1/text-to-speech/21m00Tcm4TlvDq8ikWAM?output_format=mp3_44100_128',{
method:'POST',
headers:{'xi-api-key':key,'Content-Type':'application/json'},
body:JSON.stringify({text:String(text||''),model_id:'eleven_multilingual_v2',voice_settings:{stability:0.5,similarity_boost:0.75}})
}).then(r=>{ if(!r.ok) throw new Error('el '+r.status); return r.blob(); })
.then(b=>{
const a=new Audio(URL.createObjectURL(b));
VOICE_EL_AUD=a;
a.onended=fin; a.onerror=()=>{ deviceSpeak(text,fin); };
a.play().catch(()=>{ deviceSpeak(text,fin); });
})
.catch(e=>{ console.warn('eleven',e); toast('مفتاح ElevenLabs مش شغال — هستخدم صوت الجهاز'); deviceSpeak(text,done); });
}
function speakNow(text, done){
VOICE_BUSY=true;
if(elKeyGet()) elevenSpeak(text,done); else deviceSpeak(text,done);
}
function speakStep(){
speakStop();
const b=$s('#animSpeak'); if(b) b.classList.add('on');
speakNow(capEl.textContent, ()=>{ const x=$s('#animSpeak'); if(x) x.classList.remove('on'); });
}
function speakAll(){
speakStop();
VOICE_ALL=true;
const a=$s('#animSpeakAll'); if(a) a.classList.add('on');
idx=0; draw();
const step=()=>{
if(!VOICE_ALL) return;
speakNow(cur.steps[idx].cap, ()=>{
if(!VOICE_ALL) return;
if(idx>=cur.steps.length-1){ speakStop(); return; }
idx++; draw();
setTimeout(step,260);
});
};
step();
}
const GX_MODELS=(typeof OCR_MODELS!=='undefined')?OCR_MODELS:['gemini-3.5-flash-lite','gemini-flash-lite-latest'];
let GX_PLAIN='';
function gxKey(){ try{ return (typeof getKey==='function')?getKey():''; }catch(e){ return ''; } }
async function gxAsk(prompt){
if(!(window.SB_GEN_READY&&SB_GEN_READY())) throw new Error('NOSYNC');
try{
const r=await SB_GEN({prompt:prompt,temp:0.65,max:900});
const txt=String(r.text||'').trim();
if(!txt) throw new Error('EMPTY');
return txt;
}catch(e){
const c=String((e&&e.code)||'');
if(c==='nosync') throw new Error('NOSYNC');
if(c==='net') throw new Error('NET');
if(c==='auth') throw new Error('AUTH');
if(c==='limit') throw new Error('LIMIT');
throw new Error(c==='def'?'FAIL':'FAIL');
}
}
function gxCtx(){
if(!cur){ try{ const ids=recentGet(); const id=(ids&&ids[0])||(A[0]&&A[0].id); if(id) pick(id); }catch(e){} }
if(!cur) return '';
const up=cur.steps.slice(0,idx+1).map((s,i)=>(i+1)+') '+s.cap).join('\n');
return 'الرسمة: '+cur.name+'\nالخطوة الحالية ('+(idx+1)+' من '+cur.steps.length+'): '+cur.steps[idx].cap+'\nكل الخطوات:\n'+up;
}
function gxReveal(){
try{
const btn=$s('#gxExplain'); if(!btn) return;
let el=btn.parentElement, guard=0;
while(el&&el!==document.body&&guard++<14){
const cs=getComputedStyle(el);
if(cs.display==='none'||cs.visibility==='hidden'){
if(el.classList&&el.classList.contains('modal')){ el.classList.add('open'); el.style.display='flex'; }
else if(el.classList&&el.classList.contains('pane')){
el.classList.add('active'); el.style.display='block';
const pid=el.id; const tab=document.querySelector('.tab[data-pane="'+pid+'"]'); if(tab){ document.querySelectorAll('.tab').forEach(function(t){ t.classList.remove('active'); }); tab.classList.add('active'); }
}
else { if(el.classList) el.classList.remove('hidden'); if(getComputedStyle(el).display==='none') el.style.display='block'; }
}
el=el.parentElement;
}
try{ btn.scrollIntoView({block:'center'}); }catch(e){}
}catch(e){}
}
function gxPanel(title){
const p=$s('#gxPanel'); if(!p) return null;
p.style.display='block';
$s('#gxTitle').textContent=title;
try{ p.scrollIntoView({block:'nearest'}); }catch(e){}
return $s('#gxBody');
}
function gxBusy(msg){ const b=$s('#gxBody'); if(b) b.textContent=msg; const st=$s('#gxState'); if(st) st.textContent=''; }
function gxErr(e){
const m=String(e&&e.message||'');
let msg='حصلت مشكلة، جرّبي تاني بعد شوية.';
if(m==='NOKEY'||m==='NOSYNC') msg='الذكاء الاصطناعي بيمشي على المزامنة — اربطي المزامنة الأول من إعدادات المزامنة، وبعدها ارجعي هنا.';
else if(m==='NET') msg='مش عارف أوصل بالإنترنت. اتأكدي من الاتصال وجرّبي تاني.';
else if(m==='MODEL'||m==='EMPTY'||m==='TIMEOUT') msg='خدمة الذكاء الاصطناعي اتغيّرت من عند جوجل. جرّبي تاني بعد شوية، ولو المشكلة كملت قولّيلي أحدّثها.';
else if(m==='AUTH') msg='مفتاح الذكاء الاصطناعي على السيرفر مش مطابق — محتاج يتظبط مرة واحدة.';
else if(m==='LIMIT') msg='وصلنا سقف طلبات اليوم — بيتصفّر الصبح.';
const b=$s('#gxBody'); if(b) b.textContent=msg;
console.warn('gemini',e);
}
async function gxExplain(){
gxReveal();
const b=gxPanel('شرح الخطوة'); if(!b) return;
gxBusy('بجهز الشرح...');
const prompt='أنت مدرّسة علوم مصرية بتشرحي لطلبة في الفصل. اشرحي الرسمة دي في ٤ نقاط قصيرة، كل نقطة في سطر: الفكرة، الأجزاء المهمة، حاجة غلط يشيع عنها، وسؤال سريع يخلّي الطلبة تفكر.\n'+
'اكتب بالعربي الفصيح المبسّط فقط. ممنوع أي كلمة بلغة تانية غير المصطلح العلمي الإنجليزي الضروري.\n'+
'النبرة نبرة مدرّسة: دافئة وبسيطة، من غير مناداة (ممنوع «يا حبيبتي» و«حبيبي» و«يا جماعة»)، ومن غير عامية زيادة، ومن غير مقدمات ومن غير ماركداون.\n\n'+gxCtx();
try{
const t=await gxAsk(prompt);
GX_PLAIN=t; b.textContent=t; const st=$s('#gxState'); if(st) st.textContent='من Gemini';
}catch(e){ GX_PLAIN=''; gxErr(e); }
}
async function gxQuiz(){
gxReveal();
const b=gxPanel('أسئلة على الرسمة'); if(!b) return;
gxBusy('بجهز الأسئلة...');
const prompt='اعمل ٥ أسئلة على الرسمة دي: ٤ اختيار من متعدد و١ مقالي. رجّع JSON فقط بدون أي كلام قبله أو بعده بهذا الشكل: {"mcq":[{"q":"نص السؤال","o":["أ","ب","ج","د"],"a":0}],"essay":{"q":"نص السؤال","a":"الإجابة النموذجية"}} — a رقم الاختيار الصح من صفر. الأسئلة بالعربي الفصيح المبسّط ومناسبة للمرحلة. ممنوع أي كلمة بلغة تانية غير المصطلح العلمي الإنجليزي الضروري، ومن غير مناداة («يا حبيبتي»/«حبيبي»/«يا جماعة»).\n\n'+gxCtx();
try{
let t=await gxAsk(prompt);
t=t.replace(/```json/gi,'').replace(/```/g,'').trim();
const s0=t.indexOf('{'), s1=t.lastIndexOf('}');
const obj=JSON.parse(t.slice(s0,s1+1));
const mcq=obj.mcq||[], essay=obj.essay||null;
let html='', plain='';
mcq.forEach((m,qi)=>{
plain+=(qi+1)+') '+m.q+'\n'+m.o.map((x,i)=>'   '+('أبجد'[i]||(i+1))+') '+x).join('\n')+'\n   الإجابة: '+('أبجد'[m.a]||'')+') '+m.o[m.a]+'\n\n';
html+='<div class="qq"><b>'+(qi+1)+') '+m.q+'</b><div class="op">'+m.o.map((x,i)=>('أبجد'[i]||(i+1))+') '+x).join('<br>')+'</div>'+
'<button class="rv" data-k="'+qi+'">اظهر الإجابة</button><div class="ans">الإجابة: '+('أبجد'[m.a]||'')+') '+m.o[m.a]+'</div></div>';
});
if(essay&&essay.q){
plain+=(mcq.length+1)+') '+essay.q+'\n   الإجابة النموذجية: '+essay.a;
html+='<div class="qq"><b>'+(mcq.length+1)+') '+essay.q+' (مقالي)</b><button class="rv" data-k="e">اظهر الإجابة النموذجية</button><div class="ans">'+essay.a+'</div></div>';
}
b.innerHTML=html;
b.querySelectorAll('.rv').forEach(btn=>{ btn.onclick=()=>{ const a=btn.nextElementSibling; if(a) a.classList.toggle('show'); }; });
GX_PLAIN=plain;
const st=$s('#gxState'); if(st) st.textContent='من Gemini';
}catch(e){
if(e&&e.name==='SyntaxError'){ const b2=$s('#gxBody'); if(b2) b2.textContent='الرد مش مفهوم، جرّبي تاني.'; }
else gxErr(e);
GX_PLAIN='';
}
}
function gxToBoard(){
if(!GX_PLAIN){ toast('مفيش حاجة تتحط على السبورة'); return; }
try{
const v=BOARD.state.view, W=BOARD.state.W, H=BOARD.state.H;
const x=(W/2-v.tx)/v.z-220, y=(H/2-v.ty)/v.z-120;
BOARD.addText(GX_PLAIN, x, y, 22, '#ffd23f');
toast('اتحطت على السبورة — حرّكيها بأداة التحريك');
}catch(e){ console.warn('board',e); toast('مقدرتش أحطها، جرّبي تاني'); }
}
function init(){
window.SB_AI={explain:gxExplain,quiz:gxQuiz};
if(!$s('#animGrid')) return;
$s('#animPrev').onclick=()=>{ if(idx>0){idx--; stop(); draw();} };
$s('#animNext').onclick=()=>{ if(idx<cur.steps.length-1){idx++; stop(); draw();} };
$s('#animPlay').onclick=play;
$s('#animReset').onclick=()=>{ idx=0; stop(); draw(); };
const spk=$s('#animSpeak'), spkAll=$s('#animSpeakAll'), spkStop=$s('#animSpeakStop');
if(spk) spk.onclick=speakStep;
if(spkAll) spkAll.onclick=()=>{ if(VOICE_ALL) speakStop(); else speakAll(); };
if(spkStop) spkStop.onclick=speakStop;
document.querySelectorAll('.spdb').forEach(b=>{
b.onclick=()=>{ VOICE_SPD=parseFloat(b.dataset.spd)||1;
document.querySelectorAll('.spdb').forEach(x=>x.classList.toggle('active',x===b)); };
});
try{ window.SB_TTS={say:speakNow,pick:pickArabic,voices:voicesReady,net:ttsNetOn,setNet:ttsNetSet,noArabic:ttsNoArabicMsg,chunks:ttsChunks,paint:function(){ try{ if(typeof paintVoice==='function') paintVoice(); }catch(e){} }}; }catch(e){}
const elIn=$s('#elKey'), elSt=$s('#elState');
if(elIn){ elIn.value=elKeyGet(); if(elSt) elSt.textContent=elKeyGet()?'مفتاح محفوظ':'صوت الجهاز'; }
const netCb=$s('#ttsNet'), netSt=$s('#ttsState');
function paintTts(){
try{
const on=ttsNetOn();
if(netCb) netCb.checked=on;
if(netSt) netSt.textContent=on?'لو مفيش صوت عربي على الجهاز هستعمل صوت من النت':'صوت النت مقفول — لازم صوت عربي على الجهاز';
}catch(e){}
}
paintTts();
if(netCb) netCb.onchange=function(){ ttsNetSet(!!netCb.checked); paintTts(); toast(netCb.checked?'هستعمل صوت عربي من النت لو الجهاز مفيهوش':'صوت النت اتقفل'); };
try{
if(window.speechSynthesis){
function paintVoice(){
try{
if(!elSt||elKeyGet()) return;
const v=pickArabic((speechSynthesis.getVoices&&speechSynthesis.getVoices())||[]);
if(v){ elSt.textContent='صوت الجهاز: '+v.name; elSt.style.color='#51cd94'; }
else { elSt.textContent=ttsNetOn()?'مفيش صوت عربي على الجهاز — هستعمل صوت من النت':'مفيش صوت عربي على الجهاز'; elSt.style.color='#ffd23f'; }
}catch(e){}
}
speechSynthesis.onvoiceschanged=function(){ paintVoice(); };
setTimeout(paintVoice,1200); setTimeout(paintVoice,2600);
}
voicesReady().then(function(list){
try{
const v=pickArabic(list);
if(elSt&&!elKeyGet()){
if(v){ elSt.textContent='صوت الجهاز: '+v.name; elSt.style.color='#51cd94'; }
else { elSt.textContent=ttsNetOn()?'مفيش صوت عربي على الجهاز — هستعمل صوت من النت':'مفيش صوت عربي على الجهاز'; elSt.style.color='#ffd23f'; }
}
}catch(e){}
});
}catch(e){}
const elSv=$s('#elSave');
if(elSv) elSv.onclick=()=>{
const v=(elIn&&elIn.value||'').trim();
elKeySet(v);
if(elSt) elSt.textContent=v?'مفتاح محفوظ':'اتمسح — صوت الجهاز';
toast(v?'اتحفظ. الصوت هيبقى من ElevenLabs':'اتمسح. رجعنا لصوت الجهاز');
};
const gxE=$s('#gxExplain'), gxQ=$s('#gxQuiz'), gxC=$s('#gxClose'), gxB=$s('#gxToBoard');
if(gxE) gxE.onclick=gxExplain;
if(gxQ) gxQ.onclick=gxQuiz;
if(gxC) gxC.onclick=()=>{ const p=$s('#gxPanel'); if(p) p.style.display='none'; };
if(gxB) gxB.onclick=gxToBoard;
$s('#animBack').onclick=closePlayer;
const as=$s('#animSearch');
if(as) as.addEventListener('input',()=>{ filtQ=as.value; renderGrid(); });
document.querySelectorAll('.stagetabs button').forEach(b=>{
b.onclick=()=>{
filtStage=b.dataset.st;
document.querySelectorAll('.stagetabs button').forEach(x=>x.classList.toggle('active',x===b));
renderGrid();
};
});
$s('#animToBoard').onclick=()=>{
const svg=svgOf(cur,idx);
const im=new Image();
const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
im.onload=()=>{
const c=document.createElement('canvas'); c.width=960; c.height=720;
const g=c.getContext('2d'); g.drawImage(im,0,0,960,720);
try{ addImage(c.toDataURL('image/png'),480,360); }catch(e){ console.warn('svg raster',e); toast('مقرتش أحطها على السبورة، جرّبي تاني'); }
};
im.onerror=()=>{ console.warn('svg load fail'); toast('مقرتش أحطها على السبورة، جرّبي تاني'); };
im.src=url;
};
try{ const __rb=document.getElementById('btnAnims'); if(__rb&&typeof A!=='undefined'&&A.length) __rb.title='مكتبة الرسومات المتحركة — '+A.length+' رسمة لكل المراحل'; }catch(e){}
const railBtn=document.getElementById('btnAnims');
if(railBtn) railBtn.onclick=()=>{
const dr=document.getElementById('drawer'); if(dr) dr.classList.remove('hidden');
const tab=[...document.querySelectorAll('.tab')].find(x=>x.dataset.pane==='paneAnim');
if(tab) tab.click();
closePlayer();
};
pick('plant'); renderGrid(); renderRecent();
const pl=$s('#animPlayer'); if(pl) pl.style.display='none';
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',init); else init();
})();
(function(){
const DB='sbStk', STORE='items', CAP=60, MAXBYTES=420000;
let db=null, items=[], pending=null;
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
function openDB(){
return new Promise(res=>{
if(!window.indexedDB) return res(null);
let r; try{ r=indexedDB.open(DB,1); }catch(e){ return res(null); }
r.onupgradeneeded=()=>{ const d=r.result; if(!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE,{keyPath:'id'}); };
r.onsuccess=()=>res(r.result); r.onerror=()=>res(null);
});
}
function lsAll(){ try{ return JSON.parse(localStorage.getItem('sb_stk_v1')||'[]'); }catch(e){ return []; } }
function lsSave(){ try{ localStorage.setItem('sb_stk_v1',JSON.stringify(items)); return true; }catch(e){ console.warn('stk ls full',e); return false; } }
async function loadAll(){
if(!db){ items=lsAll(); return items; }
items=await new Promise(res=>{ const q=db.transaction(STORE,'readonly').objectStore(STORE).getAll(); q.onsuccess=()=>res(q.result||[]); q.onerror=()=>res(lsAll()); });
return items;
}
async function put(it){
if(!items.some(x=>x.id===it.id) && items.length>=CAP) return 'full';
const i=items.findIndex(x=>x.id===it.id);
if(i>=0) items[i]=it; else items.push(it);
if(db){
const ok=await new Promise(res=>{ try{ const r=db.transaction(STORE,'readwrite').objectStore(STORE).put(it); r.onsuccess=()=>res(true); r.onerror=()=>res(false); }catch(e){ res(false); } });
if(!ok) return lsSave()?'ok':'quota';
} else if(!lsSave()) return 'quota';
return 'ok';
}
async function del(id){
items=items.filter(x=>x.id!==id);
if(db){ try{ db.transaction(STORE,'readwrite').objectStore(STORE).delete(id); }catch(e){} }
lsSave();
}
function note(msg,col){ const n=$('#stkNote'); if(n){ n.textContent=msg; n.style.color=col||''; } }
function shrink(img,maxPx){
let w=img.naturalWidth||img.width, h=img.naturalHeight||img.height;
const s=Math.min(1,maxPx/Math.max(w,h)); w=Math.round(w*s); h=Math.round(h*s);
const c=document.createElement('canvas'); c.width=w; c.height=h;
c.getContext('2d').drawImage(img,0,0,w,h);
return c.toDataURL('image/png');
}
function toData(src){
return new Promise(res=>{
const im=new Image();
im.onload=()=>{ let d=shrink(im,512); if(d.length>MAXBYTES) d=shrink(im,384); if(d.length>MAXBYTES) d=shrink(im,256); res(d); };
im.onerror=()=>res(null);
im.src=src;
});
}
function askName(def){
return new Promise(res=>{
const dlg=$('#stkDlg'), inp=$('#stkName');
if(!dlg||!inp) return res(def);
inp.value=def; dlg.classList.remove('hidden');
setTimeout(()=>{ try{ inp.focus(); inp.select(); }catch(e){} },80);
pending=res;
});
}
function closeDlg(val){ const dlg=$('#stkDlg'); if(dlg) dlg.classList.add('hidden'); const cb=pending; pending=null; if(cb) cb(val); }
async function saveImage(src,defName,opts){
opts=opts||{};
const data=opts.raw?src:await toData(src);
if(!data){ toast('الصورة دي مش مقروءة'); return false; }
const name=opts.skipAsk?String(defName||('ستيكر '+(items.length+1))).slice(0,40):await askName(defName||('ستيكر '+(items.length+1)));
if(name===null) return false;
const r=await put({id:'s'+Date.now().toString(36),name:String(name||'ستيكر').slice(0,40),data:data,ts:Date.now()});
if(r==='full'){ toast('ستيكراتي مليانة ('+CAP+' ستيكر) — امسحي واحدة الأول'); return false; }
if(r==='quota'){ toast('مكان التخزين مليان — امسحي كام ستيكر'); return false; }
toast('اتحفظت في ستيكراتي'); draw();
if(typeof opts.then==='function'){ try{ opts.then(items[items.length-1]); }catch(e){} }
return true;
}
function placeOnBoard(it){
const im=new Image();
im.onload=()=>{
IMG_CACHE[it.data]=im;
const maxW=Math.min(state.W*0.6,240);
let w=im.naturalWidth,h=im.naturalHeight;
if(w>maxW){ h=h*(maxW/w); w=maxW; }
pushFit({type:'image',src:it.data,x:(state.W/2-state.view.tx)/state.view.z-w/2,y:(state.H/2-state.view.ty)/state.view.z-h/2,w:w,h:h});
render(); pushHistory(); toast('اتحط: '+it.name);
if(window.SB_DRAWER&&SB_DRAWER.autoClose) SB_DRAWER.autoClose();
};
im.src=it.data;
}
function draw(){
const g=$('#stkGrid'); if(!g) return;
g.innerHTML='';
if(!items.length){ note('لسه مفيش ستيكرات. اضغطي «احفظيها في ستيكراتي» وأنتي مختارة صورة على السبورة، أو «أضيفي ستيكر من موبايلي».'); return; }
note('دوسة على الستيكر بتحطه على السبورة. عندك '+items.length+' من '+CAP+'.');
items.slice().sort((a,b)=>b.ts-a.ts).forEach(it=>{
const t=document.createElement('div'); t.className='stktile';
const im=document.createElement('img'); im.src=it.data; im.alt=it.name; im.title=it.name;
im.onclick=()=>placeOnBoard(it);
const row=document.createElement('div'); row.className='stkrow';
const nm=document.createElement('button'); nm.className='stkname'; nm.textContent=it.name;
nm.onclick=async()=>{ const n=await askName(it.name); if(n===null) return; it.name=String(n||it.name).slice(0,40); await put(it); draw(); };
const x=document.createElement('button'); x.className='stkx'; x.textContent='×'; x.title='مسح';
x.onclick=async()=>{ if(!confirm('تمسحي «'+it.name+'»؟')) return; await del(it.id); draw(); toast('اتمسحت'); };
row.appendChild(nm); row.appendChild(x);
t.appendChild(im); t.appendChild(row); g.appendChild(t);
});
}
function pickFile(){
const f=$('#stkFile'); if(!f) return;
f.value=''; f.click();
}
function wire(){
const add=$('#stkAdd'); if(add) add.onclick=pickFile;
const f=$('#stkFile');
if(f) f.onchange=e=>{
const file=e.target.files[0]; e.target.value='';
if(!file) return;
const fr=new FileReader();
fr.onload=()=>{ saveImage(fr.result, file.name.replace(/\.[a-z0-9]+$/i,'').slice(0,40)||''); };
fr.readAsDataURL(file);
};
const ok=$('#stkOk'), no=$('#stkCancel'), inp=$('#stkName');
if(ok) ok.onclick=()=>closeDlg(inp.value);
if(no) no.onclick=()=>closeDlg(null);
if(inp) inp.onkeydown=e=>{ if(e.key==='Enter'){ e.preventDefault(); closeDlg(inp.value); } if(e.key==='Escape') closeDlg(null); };
const sb=$('#btnSaveSticker');
if(sb) sb.onclick=()=>{
const o=state.selected;
if(!o||o.type!=='image'||!o.src){ toast('اختاري صورة على السبورة الأول'); return; }
saveImage(o.src,'ستيكر '+(items.length+1));
};
setInterval(()=>{
const sb2=$('#btnSaveSticker'); if(!sb2) return;
const o=state.selected;
const on=!!(o&&o.type==='image');
sb2.classList.toggle('hidden',!on);
},400);
}
openDB().then(async d=>{ db=d; await loadAll(); wire(); draw(); });
window.SB_STICKERS={save:saveImage,draw:draw,all:()=>items};
})();
(function(){
const FONT='Tahoma, "Segoe UI", "Noto Naskh Arabic", "Arial", sans-serif';
const INK='#12303a', PAPER='#fdf8ec';
const LW=7;
function rr(x,a,b,w,h,r){ x.beginPath(); if(x.roundRect) x.roundRect(a,b,w,h,r); else x.rect(a,b,w,h); }
function P(x,pts,close){ x.beginPath(); x.moveTo(pts[0][0],pts[0][1]); for(let i=1;i<pts.length;i++) x.lineTo(pts[i][0],pts[i][1]); if(close!==false) x.closePath(); }
function pen(x,fill,stroke){ x.lineJoin='round'; x.lineCap='round'; if(fill){ x.fillStyle=fill; x.fill(); } if(stroke!==false){ x.lineWidth=LW; x.strokeStyle=INK; x.stroke(); } }
function eyes(x,cx,cy,s,r){ x.fillStyle=INK; [-1,1].forEach(k=>{ x.beginPath(); x.arc(cx+k*s, cy, r, 0, 7); x.fill(); }); }
function smile(x,cx,cy,r){ x.beginPath(); x.arc(cx,cy,r,0.18*Math.PI,0.82*Math.PI); x.lineWidth=LW; x.strokeStyle=INK; x.lineCap='round'; x.stroke(); }
const CH={
face(x,cx,cy,s){
x.beginPath(); x.arc(cx,cy,s,0,7); pen(x,'#ffd23f');
eyes(x,cx,cy-s*0.18,s*0.34,s*0.10);
smile(x,cx,cy+s*0.02,s*0.5);
x.fillStyle='#ff9aa2';
[-1,1].forEach(k=>{ x.beginPath(); x.arc(cx+k*s*0.62, cy+s*0.3, s*0.14, 0, 7); x.fill(); });
},
cat(x,cx,cy,s){
const r=s*0.82;
P(x,[[cx-r*0.95,cy-r*0.45],[cx-r*0.85,cy-r*1.5],[cx-r*0.1,cy-r*0.95]]); pen(x,'#ffc78a');
P(x,[[cx+r*0.95,cy-r*0.45],[cx+r*0.85,cy-r*1.5],[cx+r*0.1,cy-r*0.95]]); pen(x,'#ffc78a');
x.beginPath(); x.arc(cx,cy,r,0,7); pen(x,'#ffc78a');
x.fillStyle=INK;
[-1,1].forEach(k=>{ x.beginPath(); x.ellipse(cx+k*r*0.36, cy-r*0.12, r*0.1, r*0.14, 0, 0, 7); x.fill(); });
P(x,[[cx-r*0.1,cy+r*0.18],[cx+r*0.1,cy+r*0.18],[cx,cy+r*0.32]]); pen(x,'#e8705f');
x.lineWidth=5; x.strokeStyle=INK;
[-1,1].forEach(k=>{ [0.1,0.34,0.58].forEach((o,i)=>{ x.beginPath(); x.moveTo(cx+k*r*0.55, cy+r*(0.05+o*0.28)); x.lineTo(cx+k*r*(1.15+i*0.03), cy+r*(o*0.5)); x.stroke(); }); });
},
cap(x,cx,cy,s){
const w=s*1.25;
P(x,[[cx-w,cy-s*0.1],[cx,cy-s*0.62],[cx+w,cy-s*0.1],[cx,cy+s*0.42]]); pen(x,'#12303a');
P(x,[[cx-w*0.62,cy+s*0.16],[cx+w*0.62,cy+s*0.16],[cx+w*0.62,cy+s*0.72],[cx-w*0.62,cy+s*0.72]]); pen(x,'#1f4d5c');
x.beginPath(); x.moveTo(cx+w*0.6,cy+s*0.06); x.lineTo(cx+w*0.92,cy+s*0.9); x.lineWidth=6; x.strokeStyle='#ffd23f'; x.stroke();
x.beginPath(); x.arc(cx+w*0.92,cy+s*0.95,s*0.13,0,7); pen(x,'#ffd23f');
},
heart(x,cx,cy,s){
x.beginPath();
x.moveTo(cx,cy+s*0.85);
x.bezierCurveTo(cx-s*1.5,cy-s*0.15, cx-s*0.75,cy-s*1.15, cx,cy-s*0.42);
x.bezierCurveTo(cx+s*0.75,cy-s*1.15, cx+s*1.5,cy-s*0.15, cx,cy+s*0.85);
x.closePath(); pen(x,'#ff5d73');
x.fillStyle='rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(cx-s*0.5,cy-s*0.4,s*0.22,s*0.14,-0.6,0,7); x.fill();
},
star(x,cx,cy,s){
const pts=[];
for(let i=0;i<10;i++){ const a=-Math.PI/2+i*Math.PI/5, r=(i%2?s*0.5:s*1.08); pts.push([cx+Math.cos(a)*r, cy+Math.sin(a)*r]); }
P(x,pts); pen(x,'#ffd23f');
x.fillStyle=INK; x.beginPath(); x.arc(cx-s*0.22,cy-s*0.12,s*0.07,0,7); x.fill();
x.beginPath(); x.arc(cx+s*0.22,cy-s*0.12,s*0.07,0,7); x.fill();
},
bulb(x,cx,cy,s){
x.strokeStyle=INK; x.lineWidth=6; x.lineCap='round';
[-1,1].forEach(k=>{ [0,1].forEach(i=>{ const a=k*(0.55+i*0.45); x.beginPath(); x.moveTo(cx+Math.cos(a-Math.PI/2)*s*1.05, cy-s*0.2+Math.sin(a-Math.PI/2)*s*1.05); x.lineTo(cx+Math.cos(a-Math.PI/2)*s*1.35, cy-s*0.2+Math.sin(a-Math.PI/2)*s*1.35); x.stroke(); }); });
x.beginPath(); x.arc(cx,cy-s*0.2,s*0.78,0,7); pen(x,'#ffe98a');
P(x,[[cx-s*0.3,cy+s*0.52],[cx+s*0.3,cy+s*0.52],[cx+s*0.3,cy+s*0.86],[cx-s*0.3,cy+s*0.86]]); pen(x,'#cfd8dc');
x.lineWidth=5; x.strokeStyle=INK; x.beginPath(); x.moveTo(cx-s*0.2,cy-s*0.05); x.lineTo(cx,cy-s*0.35); x.lineTo(cx+s*0.2,cy-s*0.05); x.stroke();
},
book(x,cx,cy,s){
P(x,[[cx-s*1.25,cy-s*0.75],[cx-s*0.05,cy-s*0.5],[cx-s*0.05,cy+s*0.85],[cx-s*1.25,cy+s*0.6]]); pen(x,'#ffffff');
P(x,[[cx+s*1.25,cy-s*0.75],[cx+s*0.05,cy-s*0.5],[cx+s*0.05,cy+s*0.85],[cx+s*1.25,cy+s*0.6]]); pen(x,'#ffffff');
x.lineWidth=5; x.strokeStyle='#7a93a0';
[-1,1].forEach(k=>{ [0.15,0.42,0.7].forEach(o=>{ x.beginPath(); x.moveTo(cx+k*s*0.25, cy-s*0.32+o*s*0.5); x.lineTo(cx+k*s*1.0, cy-s*0.45+o*s*0.5); x.stroke(); }); });
x.beginPath(); x.moveTo(cx-s*0.05,cy-s*0.5); x.lineTo(cx+s*0.05,cy-s*0.5); x.lineTo(cx+s*0.05,cy+s*0.85); x.lineTo(cx-s*0.05,cy+s*0.85); x.closePath(); pen(x,'#e8eef1',false);
},
pencil(x,cx,cy,s){
x.save(); x.translate(cx,cy); x.rotate(-0.55);
rr(x,-s*1.3,-s*0.3,s*2.1,s*0.6,s*0.1); pen(x,'#ffb347');
P(x,[[s*0.8,-s*0.3],[s*1.35,0],[s*0.8,s*0.3]]); pen(x,'#f4d8b0');
P(x,[[s*1.2,-s*0.09],[s*1.35,0],[s*1.2,s*0.09]]); pen(x,'#12303a',false);
rr(x,-s*1.55,-s*0.32,s*0.3,s*0.64,s*0.08); pen(x,'#f28b82');
x.restore();
},
flask(x,cx,cy,s){
P(x,[[cx-s*0.3,cy-s*1.1],[cx+s*0.3,cy-s*1.1],[cx+s*0.3,cy-s*0.45],[cx+s*1.0,cy+s*0.85],[cx-s*1.0,cy+s*0.85],[cx-s*0.3,cy-s*0.45]]); pen(x,'#e8f7ff');
x.save(); x.beginPath(); x.moveTo(cx-s*0.72,cy+s*0.4); x.lineTo(cx+s*0.72,cy+s*0.4); x.lineTo(cx+s*1.0,cy+s*0.85); x.lineTo(cx-s*1.0,cy+s*0.85); x.closePath(); x.fillStyle='#55c988'; x.fill(); x.restore();
x.beginPath(); x.arc(cx-s*0.28,cy+s*0.62,s*0.1,0,7); x.fillStyle='rgba(255,255,255,.85)'; x.fill();
x.beginPath(); x.arc(cx+s*0.22,cy+s*0.7,s*0.07,0,7); x.fill();
rr(x,cx-s*0.42,cy-s*1.28,s*0.84,s*0.22,s*0.08); pen(x,'#cfd8dc');
},
skull(x,cx,cy,s){
x.beginPath(); x.arc(cx,cy-s*0.15,s*0.92,Math.PI*0.95,Math.PI*2.05); x.lineTo(cx+s*0.55,cy+s*0.55); x.lineTo(cx-s*0.55,cy+s*0.55); x.closePath(); pen(x,'#f2f4f5');
x.fillStyle=INK;
[-1,1].forEach(k=>{ x.beginPath(); x.arc(cx+k*s*0.36, cy-s*0.12, s*0.24, 0, 7); x.fill(); });
P(x,[[cx-s*0.1,cy+s*0.2],[cx+s*0.1,cy+s*0.2],[cx,cy+s*0.38]]); pen(x,INK,false);
x.lineWidth=5; x.strokeStyle=INK;
[-0.3,0,0.3].forEach(o=>{ x.beginPath(); x.moveTo(cx+s*o,cy+s*0.55); x.lineTo(cx+s*o,cy+s*0.85); x.stroke(); });
x.beginPath(); x.moveTo(cx-s*0.45,cy+s*0.55); x.lineTo(cx+s*0.45,cy+s*0.55); x.stroke();
},
ghost(x,cx,cy,s){
x.beginPath();
x.moveTo(cx-s*0.9,cy+s*0.95);
x.lineTo(cx-s*0.9,cy-s*0.1);
x.arc(cx,cy-s*0.1,s*0.9,Math.PI,0);
x.lineTo(cx+s*0.9,cy+s*0.95);
x.quadraticCurveTo(cx+s*0.45,cy+s*0.55,cx,cy+s*0.95);
x.quadraticCurveTo(cx-s*0.45,cy+s*0.55,cx-s*0.9,cy+s*0.95);
x.closePath(); pen(x,'#eef6ff');
x.fillStyle=INK;
[-1,1].forEach(k=>{ x.beginPath(); x.ellipse(cx+k*s*0.33, cy-s*0.1, s*0.13, s*0.18, 0, 0, 7); x.fill(); });
x.beginPath(); x.ellipse(cx, cy+s*0.25, s*0.12, s*0.1, 0, 0, 7); x.fill();
x.fillStyle='#ff9aa2';
[-1,1].forEach(k=>{ x.beginPath(); x.arc(cx+k*s*0.58, cy+s*0.22, s*0.12, 0, 7); x.fill(); });
},
laptop(x,cx,cy,s){
rr(x,cx-s*1.15,cy-s*1.15,s*2.3,s*1.5,s*0.16); pen(x,'#12303a');
rr(x,cx-s*0.95,cy-s*0.95,s*1.9,s*1.1,s*0.1); pen(x,'#7ed6ff',false);
x.strokeStyle='rgba(18,48,58,.5)'; x.lineWidth=4;
[0.3,0.55,0.8].forEach(o=>{ x.beginPath(); x.moveTo(cx-s*0.6,cy-s*0.95+s*1.1*o); x.lineTo(cx+s*0.5,cy-s*0.95+s*1.1*o); x.stroke(); });
P(x,[[cx-s*1.5,cy+s*0.42],[cx+s*1.5,cy+s*0.42],[cx+s*1.25,cy+s*0.85],[cx-s*1.25,cy+s*0.85]]); pen(x,'#cfd8dc');
x.beginPath(); x.moveTo(cx-s*0.25,cy+s*0.63); x.lineTo(cx+s*0.25,cy+s*0.63); x.lineWidth=5; x.strokeStyle=INK; x.stroke();
},
clock(x,cx,cy,s){
x.beginPath(); x.arc(cx,cy,s,0,7); pen(x,'#ffffff');
x.strokeStyle=INK; x.lineWidth=5;
for(let i=0;i<12;i++){ const a=i*Math.PI/6; x.beginPath(); x.moveTo(cx+Math.cos(a)*s*0.78, cy+Math.sin(a)*s*0.78); x.lineTo(cx+Math.cos(a)*s*0.92, cy+Math.sin(a)*s*0.92); x.stroke(); }
x.lineWidth=8; x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx,cy-s*0.6); x.stroke();
x.lineWidth=6; x.beginPath(); x.moveTo(cx,cy); x.lineTo(cx+s*0.45,cy+s*0.2); x.stroke();
x.fillStyle='#ff6b35'; x.beginPath(); x.arc(cx,cy,s*0.1,0,7); x.fill();
},
coffee(x,cx,cy,s){
P(x,[[cx-s*0.8,cy-s*0.55],[cx+s*0.8,cy-s*0.55],[cx+s*0.6,cy+s*0.85],[cx-s*0.6,cy+s*0.85]]); pen(x,'#ffffff');
x.beginPath(); x.ellipse(cx,cy-s*0.55,s*0.8,s*0.22,0,0,7); pen(x,'#6b4226');
x.beginPath(); x.arc(cx+s*0.92,cy+s*0.05,s*0.34,-Math.PI*0.45,Math.PI*0.45); x.lineWidth=8; x.strokeStyle=INK; x.stroke();
x.strokeStyle='#9fb6c0'; x.lineWidth=6; x.lineCap='round';
[-0.3,0.3].forEach(k=>{ x.beginPath(); x.moveTo(cx+s*k,cy-s*0.85); x.bezierCurveTo(cx+s*(k+0.22),cy-s*1.1,cx+s*(k-0.22),cy-s*1.3,cx+s*k,cy-s*1.55); x.stroke(); });
x.beginPath(); x.moveTo(cx-s*1.05,cy+s*0.95); x.lineTo(cx+s*1.05,cy+s*0.95); x.lineWidth=7; x.strokeStyle=INK; x.stroke();
}
};
const SET=[
['face','يلا نبدأ الحصة'],
['face','فاهمة كل حاجة'],
['face','إجابة تفرّح'],
['cat','سؤال يجنن'],
['cat','مشغولة بالتفكير'],
['cat','ركزوا معايا'],
['cap','مبروك التخرج'],
['cap','آخر سنة'],
['heart','قلبي معاكم'],
['heart','برافو عليكم'],
['star','نجم الحصة'],
['star','شغل ممتاز'],
['bulb','فكرة جبارة'],
['bulb','النور اتّضح'],
['book','الكتاب صاحبك'],
['book','راجعي كل يوم'],
['pencil','اكتبي بخط حلو'],
['pencil','المذاكرة بتحلى'],
['flask','تجربة النهاردة'],
['flask','كيمياء يعني فن'],
['skull','المنهج طويل'],
['ghost','فاضل حتة صغيرة'],
['laptop','حصة أونلاين'],
['coffee','قهوة قبل الحصة']
];
const CW=420, CHH=470;
function wrapLines(x,t,maxW,size){
x.font='700 '+size+'px '+FONT;
const words=String(t).split(' '), out=[]; let cur='';
words.forEach(w=>{ const tt=cur?cur+' '+w:w; if(x.measureText(tt).width>maxW&&cur){ out.push(cur); cur=w; } else cur=tt; });
if(cur) out.push(cur);
return out;
}
function fitText(x,t,maxW){
for(let size=40;size>=22;size-=2){
const lines=wrapLines(x,t,maxW,size);
if(lines.length<=2 && lines.every(l=>x.measureText(l).width<=maxW)) return {lines:lines,size:size};
}
return {lines:wrapLines(x,t,maxW,22),size:22};
}
function cardCanvas(id,phrase){
const S=2;
const c=document.createElement('canvas'); c.width=CW*S; c.height=CHH*S;
const x=c.getContext('2d'); x.scale(S,S);
rr(x,10,10,CW-20,CHH-20,40); x.fillStyle=PAPER; x.fill(); x.lineWidth=9; x.strokeStyle=INK; x.stroke();
rr(x,26,26,CW-52,CHH-52,30); x.lineWidth=3; x.strokeStyle='rgba(18,48,58,.16)'; x.stroke();
x.save(); try{ x.translate(0,0); CH[id](x,CW/2,168,74); }catch(e){ console.warn('stk draw',id,e); } x.restore();
const maxW=CW-96;
const f=fitText(x,phrase,maxW);
x.fillStyle=INK; x.textAlign='center'; x.textBaseline='middle'; x.direction='rtl';
x.font='700 '+f.size+'px '+FONT;
const y0=f.lines.length>1?(CHH-118):(CHH-88);
f.lines.forEach((ln,i)=>x.fillText(ln,CW/2,y0+i*(f.size*1.35)));
x.direction='ltr';
return c.toDataURL('image/png');
}
const KEYS=[];
SET.forEach((it,i)=>{
const k='rs'+i;
KEYS.push([k,it[1]]);
if(!IMGS[k]){ const im=new Image(); im.onload=()=>{ try{ render(); }catch(e){} }; im.src=cardCanvas(it[0],it[1]); IMGS[k]=im; }
});
function place(i){
const it=SET[i]; if(!it) return;
const k='rs'+i;
const im=IMGS[k];
if(!im||!im.naturalWidth){ toast('الستيكر لسه بيتجهّز — دوسي تاني بعد لحظة'); return; }
if(window.SB_REACT&&SB_REACT.place) SB_REACT.place(k,190,235,it[1]);
}
function build(){
const box=document.getElementById('reactSchool');
if(!box||box.dataset.built) return;
box.dataset.built='1';
SET.forEach((it,i)=>{
const b=document.createElement('button');
b.className='reactcard'; b.title=it[1]; b.setAttribute('data-sch',String(i));
const im=document.createElement('img'); im.alt=it[1]; im.src=IMGS['rs'+i].src; b.appendChild(im);
b.onclick=()=>place(i);
box.appendChild(b);
});
}
build();
document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('[data-pane="paneReact"]')) setTimeout(build,30); });
setTimeout(build,700);
window.SB_SCHOOL={set:SET,keys:KEYS,place:place,card:cardCanvas};
})();
(function(){
/* سطر واحد لكل ميم: [الاسم، أقصى عرض على السبورة أو 0].
عشان تضيفي ميم جديد: حطّي الملف stickers/meme-NN.jpg وأضيفي سطر هنا. */
const MEMES=[
['قطة مش مصدقة',0],
['وينك',0],
['لا إسكوزمي بقي',0],
['اديني مستنية',0],
['يا مسهل',0],
['ياختي ياختي',0],
['حبيبي ورنّا',0],
['إحنا هناكل ضرب',0],
['أنا لا ماشتم ولا مانعتب',0],
['لا',0],
['أوووووه',0],
['أنا باتت أتروخش',0],
['شكلك فاهمة يا نصيحة',180],
['يا عيني ده اتظلم',0],
['تعديلي',180],
['سنتك طين',0],
['لا أفرد وشك كدا',0],
['يا لاهوي',0],
['مش فاهم',0],
['شكرًا على ثقتك',0],
['بامبايه زرقا',0],
['أقسم بالله هقود',0],
['الشبشب',0],
['شاطرة وقمرة',0],
['غرغروووطة',0],
['سعيد بزيارتكم',0],
['حسبي الله ونعم الوكيل',0],
['ما هذا الهدوء يا قوم',0],
['نرجو من السادة الأعضاء التفاعل',180],
['يا وجعة دماغي',0],
['انت جيت المعلومات ذي منين',0],
['هوا دا اللي أنت فالح فيه',0],
['كيف أضرب شخص عبر الإنترنت',0],
['هيك كتير',0],
['بكره تقدم يا جميل',0],
['اختفل واستريح منك',0],
['مش مرتاحلك',0],
['طفلة مبسوطة',0],
['اخليها دم للركب',0],
['مخنوق فينيش',0],
['دقيقة دقيقة',0],
['اللهم فكرني',0],
['فيه حاجة؟',0],
['أنا مني لله',0],
['كتكوت زعلان',0],
['شيكتك لواحد أحد',0]
];
function src(i){ return './stickers/meme-'+String(i+1).padStart(2,'0')+'.jpg'; }
function ph(b,label){
b.classList.add('off2');
b.innerHTML='';
const d=document.createElement('div');
d.className='memeph';
d.innerHTML='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 16l5-5 4 4 3-3 6 6"/></svg><span></span>';
d.querySelector('span').textContent=label||'الصورة مش موجودة';
b.appendChild(d);
}
function place(i,label,cap,im){
if(typeof addImage!=='function'){ toast('مش قادرة أحط الصورة دلوقتي'); return; }
let w=0,h=0;
if(cap&&im&&im.naturalWidth&&im.naturalWidth>cap){
w=cap; h=Math.round(im.naturalHeight*(cap/im.naturalWidth));
}
addImage(src(i),w,h);
try{ if(window.SB_DRAWER&&SB_DRAWER.autoClose) SB_DRAWER.autoClose(); }catch(e){}
toast('اتحط: '+(label||'ميم'));
}
function build(){
const box=document.getElementById('reactMemes');
if(!box||box.dataset.built) return;
box.dataset.built='1';
MEMES.forEach((m,i)=>{
const b=document.createElement('button');
b.className='reactcard'; b.title=m[0]; b.setAttribute('data-meme',String(i));
const im=document.createElement('img');
im.alt=m[0]; im.loading='lazy'; im.decoding='async';
im.onerror=()=>ph(b,m[0]);
im.src=src(i);
b.appendChild(im);
b.onclick=()=>{
if(!im.complete||!im.naturalWidth){ toast('الصورة دي لسه بتتحمّل — جرّبي تاني بعد لحظة'); return; }
place(i,m[0],m[1],im);
};
box.appendChild(b);
});
}
build();
document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('[data-pane="paneReact"]')) setTimeout(build,30); });
setTimeout(build,800);
window.SB_MEMES={list:MEMES,place:place,src:src};
})();
(function(){
const $=s=>document.querySelector(s);
function dataFor(file){
return new Promise(res=>{
const fr=new FileReader();
fr.onload=()=>{
const im=new Image();
im.onload=()=>{
try{
const MAXS=1400;
let w=im.naturalWidth, h=im.naturalHeight;
const sc=Math.min(1,MAXS/Math.max(w,h));
const cw=Math.max(1,Math.round(w*sc)), ch=Math.max(1,Math.round(h*sc));
const c=document.createElement('canvas'); c.width=cw; c.height=ch;
const x=c.getContext('2d'); x.drawImage(im,0,0,cw,ch);
const d=x.getImageData(0,0,cw,ch).data;
const br=d[0], bg=d[1], bb=d[2];
let minx=cw,miny=ch,maxx=0,maxy=0;
for(let y=0;y<ch;y+=2){
for(let xx=0;xx<cw;xx+=2){
const k=(y*cw+xx)*4;
if(Math.abs(d[k]-br)+Math.abs(d[k+1]-bg)+Math.abs(d[k+2]-bb)>36){
if(xx<minx)minx=xx; if(xx>maxx)maxx=xx; if(y<miny)miny=y; if(y>maxy)maxy=y;
}
}
}
let sx=0, sy=0, sw=cw, sh=ch;
if(maxx>minx+8 && maxy>miny+8){ sx=minx; sy=miny; sw=maxx-minx+1; sh=maxy-miny+1; }
const LONG=420;
const k2=Math.min(1,LONG/Math.max(sw,sh));
const ow=Math.max(1,Math.round(sw*k2)), oh=Math.max(1,Math.round(sh*k2));
const o=document.createElement('canvas'); o.width=ow; o.height=oh;
const oc=o.getContext('2d');
oc.fillStyle='#ffffff'; oc.fillRect(0,0,ow,oh);
oc.drawImage(c,sx,sy,sw,sh,0,0,ow,oh);
res(o.toDataURL('image/jpeg',0.82));
}catch(e){ console.warn('meme add',e); res(null); }
};
im.onerror=()=>res(null);
im.src=fr.result;
};
fr.onerror=()=>res(null);
fr.readAsDataURL(file);
});
}
function placeData(data,name){
const im=new Image();
im.onload=()=>{
IMG_CACHE[data]=im;
const maxW=Math.min(state.W*0.6,240);
let w=im.naturalWidth, h=im.naturalHeight;
if(w>maxW){ h=h*(maxW/w); w=maxW; }
pg().objects.push({type:'image',src:data,x:(state.W/2-state.view.tx)/state.view.z-w/2,y:(state.H/2-state.view.ty)/state.view.z-h/2,w:w,h:h});
render(); pushHistory(); toast('اتحط: '+name);
try{ if(window.SB_DRAWER&&SB_DRAWER.autoClose) SB_DRAWER.autoClose(); }catch(e){}
};
im.src=data;
}
function tileFor(it){
const b=document.createElement('button');
b.className='reactcard'; b.title=it.name;
const im=document.createElement('img'); im.alt=it.name; im.src=it.data;
b.appendChild(im);
b.onclick=()=>placeData(it.data,it.name);
return b;
}
function insertAfterPlus(it){
const box=$('#reactMemes'); if(!box) return;
const t=tileFor(it);
const plus=box.querySelector('.memead');
if(plus&&plus.nextSibling) box.insertBefore(t,plus.nextSibling); else box.appendChild(t);
try{ t.scrollIntoView({block:'center'}); }catch(e){}
t.classList.add('fresh');
setTimeout(()=>{ try{ t.classList.remove('fresh'); }catch(e){} },2600);
}
async function onFile(file){
if(!file){ return; }
toast('بجهّز الستيكر…');
const data=await dataFor(file);
if(!data){ toast('الصورة دي مش مقروءة — جرّبي صورة تانية'); return; }
const n=(window.SB_STICKERS&&SB_STICKERS.all)?SB_STICKERS.all().length+1:1;
if(!window.SB_STICKERS||!SB_STICKERS.save){ toast('مش قادرة أحفظ دلوقتي'); return; }
await SB_STICKERS.save(data,'ستيكر '+n,{raw:true,skipAsk:true,then:it=>{ insertAfterPlus(it); toast('اتضافت — دوسي عليها تحطيها على السبورة'); }});
}
function wire(){
const f=$('#stkFile');
if(f && !f.dataset.memeWired){
f.dataset.memeWired='1';
f.addEventListener('change',e=>{
const file=e.target.files&&e.target.files[0]; e.target.value='';
if(file) onFile(file);
});
}
}
function ensure(){
const box=$('#reactMemes'); if(!box) return;
if(box.querySelector('.memead')) return;
const b=document.createElement('button');
b.className='reactcard memead'; b.title='ضيفي ستيكر من موبايلي';
b.innerHTML='<div class="memeadbox"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><span>ضيفي ستيكر</span></div>';
b.onclick=()=>{
const f=$('#stkFile');
if(!f){ toast('مش لاقية أداة الإضافة'); return; }
f.value=''; f.click();
};
box.insertBefore(b,box.firstChild);
wire();
}
ensure();
document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('[data-pane="paneReact"]')) setTimeout(ensure,40); });
setTimeout(ensure,900); setTimeout(ensure,1800);
window.SB_MEMEADD={ensure:ensure,onFile:onFile};
})();
(function(){
const KEY='sb_quiz_v1';
const $=s=>document.querySelector(s);
const clone=o=>JSON.parse(JSON.stringify(o));
function defaults(){
try{ if(typeof QUIZ2!=='undefined'&&QUIZ2.length) return clone(QUIZ2).map(q=>({q:q.q,opts:q.opts.slice(0,4),a:q.a|0})); }catch(e){}
return [{q:'',opts:['','','',''],a:0}];
}
function clean(q){
q=q||{};
const opts=(q.opts||[]).slice(0,4).map(o=>String(o==null?'':o));
while(opts.length<4) opts.push('');
let a=Number(q.a); if(!(a>=0&&a<4)) a=0;
return {q:String(q.q||''),opts:opts,a:a};
}
function load(){
try{ const raw=localStorage.getItem(KEY); if(raw){ const a=JSON.parse(raw); if(Array.isArray(a)&&a.length) return a.map(clean); } }catch(e){}
return defaults();
}
let qs=load();
let undoStack=[];
function persist(){
try{ localStorage.setItem(KEY,JSON.stringify(qs)); }catch(e){ console.warn('quiz save',e); }
try{ if(typeof state==='object'&&state) state.quiz=qs; }catch(e){}
}
function snap(){
undoStack.push(clone(qs));
if(undoStack.length>30) undoStack.shift();
}
function undoLast(){
if(!undoStack.length){ toast('مفيش تعديل أرجعه'); return; }
qs=undoStack.pop(); persist(); drawList(); toast('رجعت لآخر نسخة');
}
function ready(){ return qs.filter(q=>String(q.q).trim()&&q.opts.some(o=>String(o).trim())); }
function pushHist(){
try{ if(typeof pushHistory==='function') pushHistory(); }catch(e){}
}
function play(){
const list=ready();
if(!list.length){ toast('مفيش أسئلة جاهزة — اكتبي سؤال واختياراته الأول'); openEditor(); return; }
if(typeof gCur==='undefined') return;
try{
gCur={id:'myquiz',level:'',title:'اختبار من عندي',desc:''};
gScore=0; gGen++; if(typeof stopGTimer==='function') stopGTimer();
$('#gList').style.display='none'; $('#gPlay').style.display='block';
$('#gScore').textContent='النقاط: 0';
$('#gBody').innerHTML='';
quizGame($('#gBody'), list.map(q=>({q:q.q,opts:q.opts.slice(),a:q.a})), true);
}catch(e){ console.warn('myquiz play',e); toast('مش قادرة أبدأ الاختبار دلوقتي'); }
}
function ensureModal(){
if($('#qzModal')) return;
const m=document.createElement('div');
m.className='modal'; m.id='qzModal';
m.innerHTML='<div class="card qzcard"><div class="chead"><b>أسئلة الاختبار</b>'+
'<button class="x" id="qzClose" aria-label="اقفلي">&#10005;</button></div>'+
'<div class="qzbar">'+
'<button class="btn" id="qzAdd">+ سؤال جديد</button>'+
'<button class="btn" id="qzBuilt">ابدأي من أسئلة جاهزة</button>'+
'<button class="btn" id="qzUndo">تراجع</button>'+
'</div>'+
'<div class="qzhint" id="qzHint"></div>'+
'<div class="qzlist" id="qzList"></div>'+
'<div class="qzfoot"><button class="btn go" id="qzPlay">العب الاختبار</button></div>'+
'</div>';
document.body.appendChild(m);
m.addEventListener('click',e=>{ if(e.target===m) closeEditor(); });
m.querySelector('#qzClose').onclick=closeEditor;
m.querySelector('#qzAdd').onclick=()=>{ snap(); qs.push({q:'',opts:['','','',''],a:0}); persist(); drawList(); focusLast(); };
m.querySelector('#qzBuilt').onclick=()=>{
snap();
qs=defaults();
persist(); drawList(); pushHist();
toast('نسخت الأسئلة الجاهزة — عدّلي عليها');
};
m.querySelector('#qzUndo').onclick=undoLast;
m.querySelector('#qzPlay').onclick=()=>{ closeEditor(); play(); };
}
function focusLast(){
const rows=$('#qzList')?$('#qzList').querySelectorAll('.qzq'):[];
const last=rows[rows.length-1];
if(last){ try{ last.querySelector('textarea').focus(); }catch(e){} }
}
function openEditor(){
ensureModal();
drawList();
$('#qzModal').classList.add('open');
}
function closeEditor(){
const m=$('#qzModal'); if(m) m.classList.remove('open');
persist(); pushHist();
}
function drawList(){
const box=$('#qzList'); if(!box) return;
const hint=$('#qzHint');
if(hint) hint.textContent=qs.length?('عندك '+qs.length+' سؤال. العلّامة على جنب الاختيار معناها إن ده الإجابة الصح.'):'مفيش أسئلة لسه. دوسي «+ سؤال جديد» أو «ابدأي من أسئلة جاهزة».';
box.innerHTML='';
qs.forEach((q,qi)=>{
const row=document.createElement('div'); row.className='qzq';
const head=document.createElement('div'); head.className='qzhead';
const num=document.createElement('span'); num.className='qznum'; num.textContent='سؤال '+(qi+1);
head.appendChild(num);
const mk=(label,fn,cls)=>{ const b=document.createElement('button'); b.className='qzmini '+(cls||''); b.textContent=label; b.onclick=fn; head.appendChild(b); return b; };
mk('▲',()=>{ if(qi===0) return; snap(); const t=qs[qi-1]; qs[qi-1]=qs[qi]; qs[qi]=t; persist(); drawList(); },'up');
mk('▼',()=>{ if(qi===qs.length-1) return; snap(); const t=qs[qi+1]; qs[qi+1]=qs[qi]; qs[qi]=t; persist(); drawList(); },'down');
mk('مسح',()=>{ snap(); qs.splice(qi,1); if(!qs.length) qs.push({q:'',opts:['','','',''],a:0}); persist(); drawList(); toast('اتمسح — «تراجع» بيرجّعه'); },'del');
row.appendChild(head);
const ql=document.createElement('div'); ql.className='qzlabel'; ql.textContent='السؤال';
row.appendChild(ql);
const ta=document.createElement('textarea'); ta.className='qzqtext'; ta.value=q.q; ta.rows=2;
ta.oninput=()=>{ q.q=ta.value; persist(); };
row.appendChild(ta);
const ol=document.createElement('div'); ol.className='qzlabel'; ol.textContent='الاختيارات — العلّامة على الصح';
row.appendChild(ol);
for(let i=0;i<4;i++){
const wrap=document.createElement('label'); wrap.className='qzopt'+(q.a===i?' sel':'');
const radio=document.createElement('input'); radio.type='radio'; radio.name='qzA'+qi; radio.checked=(q.a===i);
radio.onchange=()=>{ snap(); q.a=i; persist(); drawList(); };
const inp=document.createElement('input'); inp.type='text'; inp.value=q.opts[i]||'';
inp.oninput=()=>{ q.opts[i]=inp.value; persist(); };
wrap.appendChild(radio); wrap.appendChild(inp);
row.appendChild(wrap);
}
box.appendChild(row);
});
}
function injectCard(){
const list=$('#gList'); if(!list) return;
if(list.querySelector('.gcard.mine')) return;
const c=document.createElement('div');
c.className='gcard mine';
c.innerHTML='<b>اختبار من عندي</b><span>الأسئلة بتاعتك: تعدّليها، تضيفي، تمسحي — وبتتحفظ مع الدرس.</span>'+
'<div class="gminibtn"><button class="btn" data-qz="edit">تعديل الأسئلة</button></div>';
c.querySelector('[data-qz="edit"]').onclick=(ev)=>{ ev.stopPropagation(); openEditor(); };
c.onclick=()=>play();
list.insertBefore(c,list.firstChild);
}
function wrapShow(){
if(typeof window.showGamesList==='function'&&!window.showGamesList.__qzWrapped){
const orig=window.showGamesList;
const w=function(){ const r=orig.apply(this,arguments); try{ injectCard(); }catch(e){} return r; };
w.__qzWrapped=1; window.showGamesList=w;
}
}
wrapShow();
document.addEventListener('click',e=>{ if(e.target.closest&&(e.target.closest('#btnGames')||e.target.closest('[data-open-games]'))) setTimeout(()=>{ wrapShow(); injectCard(); },60); });
try{
if(typeof window.doc==='function'&&!window.doc.__qzWrapped){
const od=window.doc;
const nd=function(){ const d=od.apply(this,arguments); try{ if(d&&typeof d==='object') d.quiz=qs; }catch(e){} return d; };
nd.__qzWrapped=1; window.doc=nd;
}
if(typeof window.applyDoc==='function'&&!window.applyDoc.__qzWrapped){
const oa=window.applyDoc;
const na=function(d){ const r=oa.apply(this,arguments); try{
if(d&&Array.isArray(d.quiz)&&d.quiz.length){ qs=d.quiz.map(clean); persist(); if($('#qzModal')&&$('#qzModal').classList.contains('open')) drawList(); }
}catch(e){} return r; };
na.__qzWrapped=1; window.applyDoc=na;
try{ window.SB_QUIZ_RESTORE=function(list){ try{ qs=(list||[]).map(clean); persist(); if($('#qzModal')&&$('#qzModal').classList.contains('open')) drawList(); }catch(e){} }; }catch(e){}
}
}catch(e){ console.warn('quiz doc hook',e); }
window.SB_QUIZ={all:()=>qs,play:play,edit:openEditor,reset:()=>{ qs=defaults(); persist(); },save:persist};
})();
function expToBoard(it){
try{
const u=String(it.url||'');
if(!u){ toast('مفيش لينك'); return; }
const w=Math.min(720,state.W-60);
const yt=/youtube\.com\/embed\/([\w-]+)/.exec(u);
if(yt){
pg().media={id:uid('m'),kind:'web',x:30,y:30,w:w,h:Math.round(w*0.58),
src:'https://www.youtube.com/embed/'+yt[1]+'?rel=0&modestbranding=1'};
ensureMedia(); pushHistory(); toast('الفيديو اتحط على السبورة');
return;
}
if(/\.(mp4|webm|ogg|m4v)(\?|$)/i.test(u)){
pg().media={id:uid('m'),kind:'video',x:30,y:30,w:w,h:Math.round(w*0.58),src:u};
ensureMedia(); pushHistory(); toast('الفيديو اتحط على السبورة');
return;
}
pushFit({type:'link',url:u,label:it.name||'تجربة',x:0,y:0,w:Math.min(330,state.W-60),h:98});
render(); pushHistory(); toast('اتحطت على السبورة');
}catch(e){ console.warn('exp board',e); toast('مش قادر أحطها'); }
}
(function(){
const KEY='sb_exp_v1';
const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
function clean(e){
e=e||{};
return {id:String(e.id||('x'+Date.now().toString(36)+Math.random().toString(36).slice(2,6))),
name:String(e.name||'').slice(0,80), url:String(e.url||'').slice(0,600),
kind:(e.kind==='long'?'long':'exp'),
stage:(e.stage==='ابتدائي'||e.stage==='إعدادي'||e.stage==='ثانوي')?e.stage:'',
topic:String(e.topic||'').slice(0,50), dur:String(e.dur||'').slice(0,10)};
}
const SEEDED_KEY='sb_exp_seeded_v1';
const SEED=[{"s":"ابتدائي","t":"المادة وحالاتها","n":"تحوّلات حالات المادة","d":"2:01","u":"https://www.youtube.com/embed/qLE4k9uWP4k"},{"s":"ابتدائي","t":"التغيرات الكيميائية","n":"صدأ الحديد","d":"1:23","u":"https://www.youtube.com/embed/ad1nJCqeaEU"},{"s":"ابتدائي","t":"التغيرات الكيميائية","n":"تفاعل الخل مع بيكربونات الصوديوم","d":"1:53","u":"https://www.youtube.com/embed/AuwiKRMbj-s"},{"s":"ابتدائي","t":"النبات","n":"انتقال الماء في النبات (الكرفس)","d":"1:28","u":"https://www.youtube.com/embed/Yl4PO8oQcQM"},{"s":"ابتدائي","t":"النبات","n":"استجابة النبات للضوء","d":"1:05","u":"https://www.youtube.com/embed/LqFZq6lv2FE"},{"s":"ابتدائي","t":"الحرارة","n":"انتقال الحرارة بالتوصيل","d":"1:43","u":"https://www.youtube.com/embed/y9TJP-u129M"},{"s":"ابتدائي","t":"الحرارة","n":"التمدد الحراري","d":"1:53","u":"https://www.youtube.com/embed/D09mWGZ-REE"},{"s":"ابتدائي","t":"الكهرباء","n":"المواد الموصلة والمواد العازلة","d":"2:05","u":"https://www.youtube.com/embed/FJ8C1qC4zic"},{"s":"ابتدائي","t":"المغناطيس","n":"ماذا يجذب المغناطيس؟","d":"1:37","u":"https://www.youtube.com/embed/B5HlnWrsjiw"},{"s":"ابتدائي","t":"المغناطيس","n":"التجاذب والتنافر بين الأقطاب","d":"1:48","u":"https://www.youtube.com/embed/VSfiaRlPhU8"},{"s":"ابتدائي","t":"الضوء","n":"تكوّن الظل","d":"2:00","u":"https://www.youtube.com/embed/JvIsesS26gw"},{"s":"ابتدائي","t":"الضوء","n":"انكسار الضوء: خمس تجارب","d":"2:00","u":"https://www.youtube.com/embed/nH_z30jZc3A"},{"s":"ابتدائي","t":"الصوت","n":"اهتزاز المسطرة: مصدر الصوت","d":"0:41","u":"https://www.youtube.com/embed/j4B4iVNW0Ko"},{"s":"ابتدائي","t":"الماء والهواء","n":"الضغط الجوي","d":"1:00","u":"https://www.youtube.com/embed/8s2NeMM4fwk"},{"s":"إعدادي","t":"الخلية","n":"مشاهدة الخلايا تحت المجهر","d":"3:05","u":"https://www.youtube.com/embed/Rgxep1PP3M4"},{"s":"إعدادي","t":"الأنسجة","n":"زراعة الأنسجة النباتية","d":"2:32","u":"https://www.youtube.com/embed/RvpYKuT-yhQ"},{"s":"إعدادي","t":"التكاثر في النبات","n":"تراكيب التكاثر في النبات","d":"1:20","u":"https://www.youtube.com/embed/gs9YNZrp7TY"},{"s":"إعدادي","t":"الجهاز الهضمي","n":"هضم النشا باللعاب (الأميليز)","d":"1:16","u":"https://www.youtube.com/embed/Va1l9bPR1G4"},{"s":"إعدادي","t":"الجهاز التنفسي","n":"ماء الجير وهواء الزفير","d":"1:35","u":"https://www.youtube.com/embed/r3diXTRY8Mc"},{"s":"إعدادي","t":"الجهاز الدوري","n":"تشريح القلب","d":"3:44","u":"https://www.youtube.com/embed/4XK0e9Z-OxY"},{"s":"إعدادي","t":"الأسموزية والانتشار","n":"الأسموزية في درنة البطاطس","d":"2:36","u":"https://www.youtube.com/embed/xV5KgAsV7TE"},{"s":"إعدادي","t":"التفاعلات الكيميائية","n":"مؤشرات حدوث تفاعل كيميائي","d":"2:55","u":"https://www.youtube.com/embed/63fkHCc0uBo"},{"s":"إعدادي","t":"الأحماض والقواعد","n":"الأحماض والقواعد بكاشف الملفوف الأحمر","d":"3:48","u":"https://www.youtube.com/embed/QGoxnJ110iQ"},{"s":"إعدادي","t":"القوى والحركة","n":"الاحتكاك السكوني والاحتكاك الحركي","d":"1:27","u":"https://www.youtube.com/embed/Qd4dHf3RpGY"},{"s":"إعدادي","t":"الضغط","n":"قوة الضغط الجوي","d":"1:29","u":"https://www.youtube.com/embed/70ze24FQhvI"},{"s":"إعدادي","t":"العدسات","n":"تعيين قوة عدسة محدبة","d":"3:36","u":"https://www.youtube.com/embed/FRDpzQ1oVQ0"},{"s":"ثانوي","t":"الخلية والانقسام","n":"الانقسام المتساوي في قمة الجذر","d":"2:09","u":"https://www.youtube.com/embed/Fum1p4Nu0yc"},{"s":"ثانوي","t":"الوراثة","n":"استخلاص DNA من الفراولة","d":"2:08","u":"https://www.youtube.com/embed/hMVsVOyyhWQ"},{"s":"ثانوي","t":"الهرمونات","n":"عمل هرمون الأكسين في القمة النامية","d":"1:55","u":"https://www.youtube.com/embed/YNI3P_gDGLs"},{"s":"ثانوي","t":"المناعة","n":"الكشف عن فصائل الدم","d":"3:10","u":"https://www.youtube.com/embed/EueFC7yaM-Y"},{"s":"ثانوي","t":"الجهاز العصبي","n":"الانعكاس الشوكي","d":"1:45","u":"https://www.youtube.com/embed/aWVgPPT6G1c"},{"s":"ثانوي","t":"التمثيل الضوئي والتنفس الخلوي","n":"ربط البناء الضوئي بالتنفس الخلوي","d":"1:40","u":"https://www.youtube.com/embed/7ZHsiGV7CRc"},{"s":"ثانوي","t":"التفاعلات الكيميائية","n":"أثر مساحة السطح على معدل التفاعل","d":"1:26","u":"https://www.youtube.com/embed/tjdfta7_EgQ"},{"s":"ثانوي","t":"الاتزان الكيميائي","n":"مبدأ لوشاتيلييه في الاتزان","d":"3:20","u":"https://www.youtube.com/embed/tmoOAucSqY0"},{"s":"ثانوي","t":"الكشف عن الشقوق","n":"الكشف عن كاتيونات المجموعة الأولى","d":"2:28","u":"https://www.youtube.com/embed/hrtLs1WIgSM"},{"s":"ثانوي","t":"التحليل الكهربي","n":"التحليل الكهربائي","d":"3:06","u":"https://www.youtube.com/embed/AokWclkDJTo"},{"s":"ثانوي","t":"الحركة","n":"السقوط الحر","d":"1:26","u":"https://www.youtube.com/embed/ccAMgibqPLw"},{"s":"ثانوي","t":"الموجات","n":"التضاغط والتخلخل في الموجات","d":"1:41","u":"https://www.youtube.com/embed/8fLD6Dat9PU"},{"s":"ثانوي","t":"الكهرباء والمغناطيسية","n":"الحث الكهرومغناطيسي (تجربة فاراداي)","d":"1:34","u":"https://www.youtube.com/embed/QRW7yqsA3ug"},{"s":"ثانوي","t":"الضوء","n":"تحليل الضوء بالمنشور","d":"2:48","u":"https://www.youtube.com/embed/mtR-neTDjzU"}];
function load(){
try{ const raw=localStorage.getItem(KEY); if(raw){ const a=JSON.parse(raw); if(Array.isArray(a)) return a.map(clean); } }catch(e){}
try{
if(!localStorage.getItem(SEEDED_KEY)){
const seeded=SEED.map(x=>clean({name:x.n,url:x.u,kind:'exp',stage:x.s,topic:x.t,dur:x.d}));
localStorage.setItem(KEY,JSON.stringify(seeded));
localStorage.setItem(SEEDED_KEY,'1');
return seeded;
}
}catch(e){}
return [];
}
let items=load();
let lastDel=null;
function persist(){
try{ localStorage.setItem(KEY,JSON.stringify(items)); }catch(e){ console.warn('exp save',e); }
try{ if(typeof state==='object'&&state) state.exp=items; }catch(e){}
}
function hist(){ try{ if(typeof pushHistory==='function') pushHistory(); }catch(e){} }
function embedUrl(u){
const s=String(u||'').trim();
if(!s) return '';
let m=s.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
if(m) return 'https://www.youtube.com/embed/'+m[1]+'?rel=0'+originQ();
m=s.match(/drive\.google\.com\/file\/d\/([A-Za-z0-9_-]{6,})/);
if(m) return 'https://drive.google.com/file/d/'+m[1]+'/preview';
m=s.match(/vimeo\.com\/(\d{5,})/);
if(m) return 'https://player.vimeo.com/video/'+m[1];
if(/^https?:\/\//i.test(s)) return s;
return '';
}
function originQ(){
try{ const o=location.origin; if(/^https?:/.test(o)) return '&origin='+encodeURIComponent(o); }catch(e){}
return '';
}
function hostOf(u){ try{ return new URL(u).hostname.replace(/^www\./,''); }catch(e){ return ''; } }
function player(exp){
let m=$('#expPlayer');
if(!m){
m=document.createElement('div'); m.className='modal'; m.id='expPlayer';
m.innerHTML='<div class="card expcard"><div class="chead"><b id="expTitle"></b>'+
'<button class="x" id="expClose" aria-label="اقفلي">&#10005;</button></div>'+
'<div class="expframe"><iframe id="expFrame" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe></div>'+
'<div class="expnote" id="expNote"></div>'+
'<div class="expfoot"><a class="btn" id="expOpen" target="_blank" rel="noopener">افتحي في تاب جديد</a></div></div>';
document.body.appendChild(m);
m.addEventListener('click',e=>{ if(e.target===m) closePlayer(); });
m.querySelector('#expClose').onclick=closePlayer;
}
const src=embedUrl(exp.url);
m.querySelector('#expTitle').textContent=exp.name||'تجربة';
const fr=m.querySelector('#expFrame');
const note=m.querySelector('#expNote');
const open=m.querySelector('#expOpen');
if(src){
fr.style.display='block'; fr.src=src;
note.textContent='لو الفيديو مش ظاهر، دوسي «افتحي في تاب جديد».';
note.className='expnote';
open.href=exp.url||src; open.style.display='inline-flex';
}else{
fr.style.display='none'; fr.src='about:blank';
note.textContent='اللينك ده مش صالح للتشغيل جوه السبورة.';
note.className='expnote bad';
open.style.display=exp.url?'inline-flex':'none'; if(exp.url) open.href=exp.url;
}
m.classList.add('open');
}
function closePlayer(){
const m=$('#expPlayer'); if(!m) return;
m.classList.remove('open');
const fr=m.querySelector('#expFrame'); if(fr) fr.src='about:blank';
}
function editForm(exp,isNew){
let m=$('#expEdit');
if(!m){
m=document.createElement('div'); m.className='modal'; m.id='expEdit';
m.innerHTML='<div class="card expcard"><div class="chead"><b id="expEditTitle"></b>'+
'<button class="x" id="expEditClose" aria-label="اقفلي">&#10005;</button></div>'+
'<div class="expform">'+
'<div class="qzlabel">اسم التجربة</div>'+
'<input class="expinp" id="expName" type="text" autocomplete="off">'+
'<div class="qzlabel">لينك الفيديو</div>'+
'<input class="expinp" id="expUrl" type="url" inputmode="url" autocomplete="off" dir="ltr">'+
'<div class="qzlabel">نوع الفيديو</div>'+
'<div class="expkind" id="expKind"><button type="button" data-k="exp" class="on">تجربة قصيرة</button><button type="button" data-k="long">شرح طويل</button></div>'+
'<div class="qzlabel">المرحلة</div>'+
'<div class="expkind" id="expStage"><button type="button" data-s="" class="on">بدون</button><button type="button" data-s="ابتدائي">ابتدائي</button><button type="button" data-s="إعدادي">إعدادي</button><button type="button" data-s="ثانوي">ثانوي</button></div>'+
'<div class="qzlabel">اللينك ينفع يوتيوب أو درايف أو أي فيديو على النت.</div>'+
'</div>'+
'<div class="qzfoot"><button class="btn" id="expCancel">إلغاء</button><button class="btn go" id="expSave">حفظ</button></div></div>';
document.body.appendChild(m);
m.addEventListener('click',e=>{ if(e.target===m) m.classList.remove('open'); });
m.querySelector('#expEditClose').onclick=()=>m.classList.remove('open');
m.querySelector('#expCancel').onclick=()=>m.classList.remove('open');
}
m.querySelector('#expEditTitle').textContent=isNew?'تجربة جديدة':'تعديل التجربة';
const name=m.querySelector('#expName'), url=m.querySelector('#expUrl');
name.value=exp.name||''; url.value=exp.url||'';
let kind=exp.kind==='long'?'long':'exp';
const kb=m.querySelector('#expKind');
if(kb){
const paint=()=>{ [...kb.querySelectorAll('button')].forEach(b=>b.classList.toggle('on',b.dataset.k===kind)); };
[...kb.querySelectorAll('button')].forEach(b=>{ b.onclick=()=>{ kind=b.dataset.k; paint(); }; });
paint();
}
let stage=exp.stage||'';
const sb=m.querySelector('#expStage');
if(sb){
const paintS=()=>{ [...sb.querySelectorAll('button')].forEach(b=>b.classList.toggle('on',(b.dataset.s||'')===stage)); };
[...sb.querySelectorAll('button')].forEach(b=>{ b.onclick=()=>{ stage=b.dataset.s||''; paintS(); }; });
paintS();
}
const save=m.querySelector('#expSave');
save.onclick=()=>{
const n=name.value.trim(), u=url.value.trim();
if(!n){ toast('اكتبي اسم التجربة الأول'); try{ name.focus(); }catch(e){} return; }
if(u && !/^https?:\/\//i.test(u)){ toast('اللينك لازم يبدأ بـ http'); return; }
if(exp._new){ const it=clean({name:n,url:u,kind:kind,stage:stage}); items.push(it); }
else { exp.name=n; exp.url=u; exp.kind=kind; exp.stage=stage; }
persist(); hist(); m.classList.remove('open'); draw();
toast(isNew?'اتضافت التجربة':'اتحفظ التعديل');
};
m.classList.add('open');
setTimeout(()=>{ try{ name.focus(); }catch(e){} },80);
}
function draw(){
const box=$('#expGrid'); if(!box) return;
box.innerHTML='';
const add=document.createElement('button');
add.className='expcardbtn add'; add.id='expAddTile';
add.innerHTML='<div class="expaddbox"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><span>تجربة جديدة</span></div>';
add.onclick=()=>editForm({_new:true,name:'',url:''},true);
box.appendChild(add);
const STAGES=['ابتدائي','إعدادي','ثانوي',''];
STAGES.forEach(st=>{
const list=items.filter(it=>(it.stage||'')===st);
if(!list.length) return;
const h=document.createElement('div'); h.className='expstage';
h.textContent=(st||'تجاربك')+' ('+list.length+')';
box.appendChild(h);
list.forEach(it=>{
const c=document.createElement('div'); c.className='expitem';
const open=document.createElement('button'); open.className='expopen';
const host=hostOf(it.url);
open.innerHTML='<span class="expico"><svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></span>'+
'<span class="expname"></span><span class="expdur"></span><span class="exphost"></span>';
open.querySelector('.expname').textContent=it.name||'تجربة';
const durEl=open.querySelector('.expdur');
if(it.dur){ durEl.textContent='مدة الفيديو '+it.dur; } else { durEl.style.display='none'; }
if(it.kind==='long'){ const bd=document.createElement('span'); bd.className='expbadge'; bd.textContent='شرح طويل'; open.insertBefore(bd,open.querySelector('.expdur')); }
open.querySelector('.exphost').textContent=it.topic?it.topic:(it.url?(host||'لينك'):'مفيش لينك لسه');
if(!it.url) c.classList.add('nolink');
open.onclick=()=>{ if(!it.url){ toast('التجربة دي مفيش لها لينك — دوسي «تعديل»'); return; } player(it); };
c.appendChild(open);
const row=document.createElement('div'); row.className='exprow';
const bd=document.createElement('button'); bd.className='qzmini expboard'; bd.textContent='حطيها على السبورة';
bd.onclick=()=>{ if(!it.url){ toast('التجربة دي مفيش لها لينك'); return; } expToBoard(it); };
row.appendChild(bd);
const ed=document.createElement('button'); ed.className='qzmini'; ed.textContent='تعديل';
ed.onclick=()=>editForm(it,false);
const del=document.createElement('button'); del.className='qzmini del'; del.textContent='مسح';
del.onclick=()=>{
if(!confirm('تمسحي «'+(it.name||'التجربة')+'»؟')) return;
lastDel={it:it,i:items.indexOf(it)};
items=items.filter(x=>x!==it); persist(); hist(); draw();
toast('اتمسحت — من «تراجع» بترجع');
};
row.appendChild(ed); row.appendChild(del);
c.appendChild(row);
box.appendChild(c);
});
});
const note=$('#expNote2');
if(note) note.textContent=items.length?('عندك '+items.length+' تجربة جاهزة. دوسي على التجربة يفتح الفيديو.'):'لسه مفيش تجارب. دوسي «تجربة جديدة» وحطي اسم التجربة ولينك الفيديو.';
}
function undoDel(){
if(!lastDel){ toast('مفيش حاجة أرجّعها'); return; }
items.splice(lastDel.i,0,lastDel.it); lastDel=null; persist(); hist(); draw(); toast('رجعت التجربة');
}
function build(){
const tabs=document.querySelector('.tabs'), panes=document.querySelector('.panes');
if(!tabs||!panes) return;
if($('#paneExp')) return;
const t=document.createElement('button');
t.className='tab'; t.dataset.pane='paneExp'; t.textContent='التجارب المعملية';
t.onclick=()=>{ $$('.tab').forEach(x=>x.classList.remove('active')); t.classList.add('active');
$$('.pane').forEach(p=>p.classList.remove('active')); $('#paneExp').classList.add('active'); };
tabs.appendChild(t);
const p=document.createElement('div'); p.className='pane'; p.id='paneExp';
p.innerHTML='<h4>التجارب المعملية</h4><div class="expgrid" id="expGrid"></div>'+
'<div class="hint" id="expNote2"></div>'+
'<button class="btn" id="expUndo" style="margin-top:8px">تراجع عن المسح</button>';
panes.appendChild(p);
p.querySelector('#expUndo').onclick=undoDel;
draw();
}
build();
setTimeout(build,600); setTimeout(build,1600);
document.addEventListener('click',e=>{ if(e.target.closest&&e.target.closest('#btnDrawer')) setTimeout(build,60); });
try{
if(typeof window.doc==='function'&&!window.doc.__expWrapped){
const od=window.doc;
const nd=function(){ const d=od.apply(this,arguments); try{ if(d&&typeof d==='object') d.exp=items; }catch(e){} return d; };
nd.__expWrapped=1; window.doc=nd;
}
if(typeof window.applyDoc==='function'&&!window.applyDoc.__expWrapped){
const oa=window.applyDoc;
const na=function(d){ const r=oa.apply(this,arguments); try{
if(d&&Array.isArray(d.exp)){ items=d.exp.map(clean); persist(); draw(); }
}catch(e){} return r; };
na.__expWrapped=1; window.applyDoc=na;
}
}catch(e){ console.warn('exp doc hook',e); }
window.SB_EXP={all:()=>items,add:(n,u)=>{ const it=clean({name:n,url:u}); items.push(it); persist(); draw(); return it; },draw:draw,open:player};
})();
window.SB_LAZY_READY=true;

/* ===== footer: one "put it on the board" button in every tab ===== */
(function(){
const P=document.getElementById('paneFoot'), B=document.getElementById('paneToBoard');
if(!P||!B) return;
let lastReact=null;
document.addEventListener('click',function(ev){
const t=ev.target;
if(!t||!t.closest) return;
const st=t.closest('#stgrid .st'); if(st&&st.dataset.k) window.__lastSticker=st.dataset.k;
const rc=t.closest('.reactcard'); if(rc) lastReact=rc;
},true);
function pane(){ const t=document.querySelector('.tab.active'); return t?t.dataset.pane:''; }
function clickIf(id){ const e=document.getElementById(id); if(e){ e.click(); return true; } return false; }
function placeSticker(k){
if(!k||!window.BOARD||!BOARD.placeSticker) return false;
const cx=(state.W/2-state.view.tx)/state.view.z, cy=(state.H/2-state.view.ty)/state.view.z;
state.pendingSticker=null;
try{ document.querySelectorAll('#stgrid .st.on').forEach(function(x){ x.classList.remove('on'); }); }catch(e){}
try{ BOARD.placeSticker(k,cx,cy); pushHistory(); toast('اتحطت على السبورة'); return true; }catch(e){ console.warn('place',e&&e.message); return false; }
}
B.addEventListener('click',function(ev){
ev.preventDefault(); ev.stopPropagation();
const p=pane();
if(p==='paneStickers'){
if(placeSticker(state.pendingSticker||window.__lastSticker)) return;
toast('اختاري شكل من فوق الأول'); return;
}
if(p==='paneSymbols'){
if(state.lastSym){ insertSymbol(state.lastSym); toast(state.lastSym+' اتحط على السبورة'); return; }
toast('دوسي على الرمز اللي عايزاه الأول'); return;
}
if(p==='paneReact'){
if(lastReact){ lastReact.click(); return; }
toast('دوسي على الستيكر اللي عايزاه الأول'); return;
}
if(p==='paneEq'){
const b=document.querySelector('#paneEq [data-eq]');
if(b){ b.click(); return; }
toast('دوّري على معادلة الأول'); return;
}
if(p==='paneNotes'){ if(clickIf('btnAddNote')) return; toast('جرّبي تاني'); return; }
if(p==='paneAnim'){ if(clickIf('animToBoard')) return; toast('اختاري رسمة الأول'); return; }
if(p==='pane3d'){ if(clickIf('m3place')) return; toast('اختاري مجسم الأول'); return; }
if(p==='panePhet'){ toast('التجربة بتتحط لوحدها لما تفتحيها'); return; }
toast('افتحي تاب من فوق الأول');
});
})();

/* ===== student screen preview ===== */
(function(){
function build(){
let ov=document.getElementById('sbPeek');
if(ov) return ov;
ov=document.createElement('div'); ov.id='sbPeek';
ov.innerHTML='<div class="pk-top"><div><b>شاشة الطالب</b><span class="pk-lbl">كده هتشوفها الطالبة دلوقتي</span></div>'+
'<div class="pk-btns"><button type="button" id="pkRefresh" title="تحديث المعاينة" aria-label="تحديث">&#8635;</button>'+
'<button type="button" id="pkClose" title="إغلاق" aria-label="إغلاق">&#10005;</button></div></div>'+
'<div class="pk-body"><img id="pkImg" alt="شاشة الطالب"></div>';
document.body.appendChild(ov);
ov.addEventListener('click',function(ev){
const id=ev.target&&ev.target.id;
if(id==='pkClose'||ev.target===ov){ close(); return; }
if(id==='pkRefresh'){ draw(); }
});
return ov;
}
function draw(){
const img=document.getElementById('pkImg'); if(!img) return;
try{
const fn=(window.BOARD&&BOARD.studMirrorShot)?BOARD.studMirrorShot:null;
const s=fn?fn(1500,0.85):'';
if(s) img.src=s;
}catch(e){ console.warn('peek',e&&e.message); }
}
function open(){ const ov=build(); draw(); ov.classList.add('on'); }
function close(){ const ov=document.getElementById('sbPeek'); if(ov) ov.classList.remove('on'); }
document.addEventListener('keydown',function(ev){ if(ev.key==='Escape') close(); });
const tb=document.getElementById('btnPeek'); if(tb) tb.addEventListener('click',function(ev){ ev.preventDefault(); open(); });
window.SB_PEEK={open:open,close:close};
})();

/* ===== unified element bar: pin / hide / delete (+ table rows & cols) ===== */
(function(){
try{
if(typeof window.pg!=='function'||typeof window.render!=='function') return;
let bar=null;
function build(){
if(bar) return bar;
bar=document.createElement('div'); bar.id='elBar';
bar.style.cssText='position:fixed;z-index:9998;display:none;align-items:center;gap:5px;flex-wrap:wrap;background:#0d3540;border:1px solid rgba(155,231,196,.45);border-radius:11px;padding:5px;box-shadow:0 6px 18px rgba(0,0,0,.45);height:auto;max-width:min(94vw,430px);box-sizing:border-box';
document.body.appendChild(bar);
bar.addEventListener('click',function(ev){
const b=ev.target.closest('[data-k]'); if(!b) return;
ev.preventDefault(); ev.stopPropagation();
const o=state.selected; if(!o) return;
const k=b.getAttribute('data-k');
if(k==='pin'){ o.pin=(o.pin===false); toast(o.pin?'اتثبت في مكانه':'بقى يتحرك تاني'); }
else if(k==='hide'){ o.off=!o.off; toast(o.off?'اتخبى — دوسي تاني يظهر':'ظهر تاني'); }
else if(k==='del'){ const i=pg().objects.indexOf(o); if(i>=0) pg().objects.splice(i,1); state.selected=null; toast('اتشال — اضغطي تراجع يرجّعه'); }
else if(k==='answer'){ o.answer=!o.answer; toast(o.answer?'اتعلّم كإجابة — هيتخبى في ورقة الطلبة':'مش إجابة'); }
else if(k==='ratio'){ const ar=o._ar||(o.w&&o.h?o.w/o.h:1); if(o.w&&o.h){ o.h=Math.max(24,Math.round(o.w/ar)); } }
else if(k==='fwd'||k==='back'){ const arr=pg().objects; const i=arr.indexOf(o); if(i>=0){ const j=k==='fwd'?Math.min(arr.length-1,i+1):Math.max(0,i-1); if(j!==i){ arr.splice(i,1); arr.splice(j,0,o); } } }
else if(o.type==='table'){
if(k==='row+'&&o.rows.length<12){ o.rows.push(Math.round(o.rows[o.rows.length-1]||70)); o.cells.push(o.cols.map(function(){return '';})); }
if(k==='row-'&&o.rows.length>2){ o.rows.pop(); o.cells.pop(); }
if(k==='col+'&&o.cols.length<6){ o.cols.push(Math.round(o.cols[o.cols.length-1]||140)); o.cells.forEach(function(r){ r.push(''); }); }
if(k==='col-'&&o.cols.length>2){ o.cols.pop(); o.cells.forEach(function(r){ r.pop(); }); }
o.w=o.cols.reduce(function(a,c){return a+c;},0)+(o.gut||0); o.h=o.rows.reduce(function(a,c){return a+c;},0);
}
render(); try{ pushHistory(); }catch(e){}
});
return bar;
}
const B=[
['pin','تثبيت','<svg viewBox="0 0 24 24"><rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/></svg>'],
['hide','إخفاء','<svg viewBox="0 0 24 24"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg>'],
['del','شيل','<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/></svg>'],
['fwd','لقدّام','<svg viewBox="0 0 24 24"><path d="M12 19V5M6 11l6-6 6 6"/></svg>'],
['back','لورا','<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>'],
['ratio','رجّع النسبة','<svg viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="12" rx="2"/></svg>'],
['answer','إجابة','<svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6"/></svg>']
];
const T=[
['row+','+صف',''],['row-','−صف',''],['col+','+عمود',''],['col-','−عمود','']
];
function draw(){
const tb=document.getElementById('tblBar'); if(tb) tb.style.display='none';
const sa=document.getElementById('sact'); if(sa) sa.style.display='none';
const vc=document.getElementById('visChip'); if(vc) vc.style.display='none';
const o=state&&state.selected;
const p=(typeof pg==='function')?pg():null;
if(document.querySelector('.modal.open')){ if(bar) bar.style.display='none'; return; }
if(!o||!p||p.objects.indexOf(o)<0||(typeof objectVisible==='function'&&!objectVisible(o))){ if(bar) bar.style.display='none'; return; }
const b=build();
const st=document.getElementById('stage'); const cv=st&&st.querySelector('canvas');
if(!cv) return;
const cr=cv.getBoundingClientRect(), v=state.view;
const list=(o.type==='table'?B.concat(T):B);
const sig=list.map(function(x){return x[0]+(x[0]==='pin'?(o.pin===false?'0':'1'):(x[0]==='answer'?(o.answer?'1':'0'):''));}).join(',');
if(bar.dataset.sig!==sig){
bar.dataset.sig=sig;
bar.innerHTML=list.map(function(x){
const on=x[0]==='pin'?(o.pin===false?'':' on'):((x[0]==='hide'&&o.off)?' on':((x[0]==='answer'&&o.answer)?' on':''));
return '<button data-k="'+x[0]+'" class="eb'+on+'" title="'+x[1]+'" style="height:28px;min-width:34px;border:0;border-radius:8px;background:rgba(155,231,196,.12);color:#51cd94;font:800 11.5px system-ui,Tahoma;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:4px;padding:0 9px;white-space:nowrap'+(x[0]==='del'?';background:rgba(255,107,53,.18);color:#ff9d7a':'')+'">'+
(x[2]||'')+'<span>'+x[1]+'</span></button>';
}).join('');
}
bar.style.display='flex';
if(window.innerWidth<=640){ bar.querySelectorAll('button span').forEach(function(sp){ sp.style.display='none'; }); bar.querySelectorAll('button').forEach(function(bt){ bt.style.padding='0 6px'; bt.style.minWidth='34px'; }); bar.style.gap='4px'; }
const stg=document.getElementById('stage');
const sr=stg?stg.getBoundingClientRect():cr;
const H=32, minY=sr.top+8, maxY=sr.bottom-8-H;
const bb=(typeof bbox==='function')?bbox(o):{x:o.x,y:o.y,w:o.w||120,h:o.h||40};
const oy=(isFinite(bb.y)?bb.y:o.y), oh=(isFinite(bb.h)?bb.h:40);
let top=cr.top+v.ty+(oy+oh)*v.z+8;
if(!isFinite(top)||top>maxY) top=cr.top+v.ty+oy*v.z-H-8;
top=Math.max(minY,Math.min(maxY,top));
bar.style.top=Math.round(top)+'px';
const minX=sr.left+6, maxX=Math.max(minX,sr.right-6-bar.offsetWidth);
/* مكان ثابت تحت الشمال جوه مساحة السبورة — بعيد عن نص الدرس */
const bh=bar.offsetHeight||34;
bar.style.top=Math.round(sr.bottom-bh-(window.innerWidth<=900?96:72))+'px';
bar.style.left=Math.round(sr.left+10)+'px';
}
const oR=window.render;
window.render=function(){ const r=oR.apply(this,arguments); try{ draw(); }catch(e){} return r; };
document.addEventListener('click',function(){ setTimeout(function(){ try{ draw(); }catch(e){} },30); },true);
}catch(e){ console.warn('elBar',e); }
})();

/* ===== live 3D model on the board (model3d objects) ===== */
(function(){
try{
if(typeof window.render!=='function'||typeof window.pg!=='function') return;
const items=new Map();
let layer=null, THREE=null, active=null;
function getLayer(){
if(layer&&document.body.contains(layer)) return layer;
const st=document.getElementById('stage'); if(!st) return null;
layer=document.createElement('div'); layer.id='sb3dLayer';
layer.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:6;overflow:hidden';
st.appendChild(layer); return layer;
}
function loadThree(){
if(window.THREE&&window.THREE.GLTFLoader) return Promise.resolve(window.THREE);
return new Promise(function(res,rej){
const base=(document.querySelector('script[src*="lazy.js"]')||{}).src||'lazy.js';
const dir=base.replace(/[^/]*$/,'');
function s1(){
const a=document.createElement('script'); a.src=dir+'vendor/three.min.js';
a.onload=function(){
const b=document.createElement('script'); b.src=dir+'vendor/GLTFLoader.js';
b.onload=function(){ res(window.THREE); };
b.onerror=function(){ rej(new Error('GLTFLoader')); };
document.head.appendChild(b);
};
a.onerror=function(){ rej(new Error('three')); };
document.head.appendChild(a);
}
if(window.THREE){ const b=document.createElement('script'); b.src=dir+'vendor/GLTFLoader.js';
b.onload=function(){ res(window.THREE); }; b.onerror=function(){ rej(new Error('GLTFLoader')); };
document.head.appendChild(b); return; }
s1();
});
}
function makeItem(o){
const L=getLayer(); if(!L) return null;
const el=document.createElement('div');
el.style.cssText='position:absolute;pointer-events:auto;touch-action:none;border-radius:10px;overflow:hidden;background:transparent';
L.appendChild(el);
const it={o:o,el:el,rot:{el:0.30,az:0.65,dist:3.2},ready:false,raf:0};
items.set(o,it);
loadThree().then(function(T){
THREE=T;
const r=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
r.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
r.outputColorSpace=(T.SRGBColorSpace!==undefined?T.SRGBColorSpace:r.outputColorSpace);
r.toneMapping=(T.ACESFilmicToneMapping!==undefined?T.ACESFilmicToneMapping:r.toneMapping);
r.toneMappingExposure=1.1;
el.appendChild(r.domElement);
r.domElement.style.cssText='width:100%;height:100%;display:block';
const sc=new T.Scene();
const cam=new T.PerspectiveCamera(38,1,0.1,200);
sc.add(new T.HemisphereLight(0xffffff,0x8fb3b8,1.0));
const dl=new T.DirectionalLight(0xffffff,2.5); dl.position.set(3,6,4); sc.add(dl);
sc.add(new T.AmbientLight(0xffffff,0.6));
const gl=new T.GLTFLoader();
gl.load('models/'+o.id+'.glb',function(g){
const root=g.scene||g.scenes[0];
const box=new T.Box3().setFromObject(root);
const size=box.getSize(new T.Vector3()).length()||1;
const c=box.getCenter(new T.Vector3());
root.position.sub(c);
const k=2.2/size; root.scale.setScalar(k);
root.traverse(function(n){ if(n.isMesh&&n.material){ n.material.side=T.DoubleSide; if(n.material.type==='MeshBasicMaterial'){ n.material=new T.MeshStandardMaterial({map:n.material.map||null,color:n.material.color?n.material.color.getHex():0xffffff,roughness:.7,metalness:.05}); } } });
sc.add(root); it.root=root; it.cam=cam; it.renderer=r; it.scene=sc; it.ready=true;
try{ const b2=new T.Box3().setFromObject(root); const sz=b2.getSize(new T.Vector3());
const fv=(it.cam.fov||38)*Math.PI/180; const maxd=Math.max(sz.x,sz.y,0.6);
it.fitDist=(maxd/2)/Math.tan(fv/2)*1.02; it.rot.dist=it.fitDist; }catch(e){}
draw3(it);
draw3(it);
},undefined,function(){ el.innerHTML='<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#51cd94;font:800 11px system-ui,Tahoma;background:rgba(8,34,42,.5)">المجسم مش موجود</div>'; });
it.cam=cam; it.renderer=r; it.scene=sc;
}).catch(function(e){ el.innerHTML='<div style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;color:#ff9d7a;font:800 11px system-ui,Tahoma">مش قادر أحمّل العارض</div>'; console.warn('m3d',e&&e.message); });
el.addEventListener('pointerdown',function(ev){
ev.preventDefault(); ev.stopPropagation();
if(state.selected!==o){ state.selected=o; setActive(o); }
it.drag={x:ev.clientX,y:ev.clientY,el:it.rot.el,az:it.rot.az};
try{ el.setPointerCapture(ev.pointerId); }catch(e){}
});
el.addEventListener('pointermove',function(ev){
if(!it.drag) return;
ev.preventDefault();
it.rot.az=it.drag.az+(ev.clientX-it.drag.x)*0.012;
it.rot.el=Math.max(-1.35,Math.min(1.35,it.drag.el+(ev.clientY-it.drag.y)*0.010));
draw3(it);
});
el.addEventListener('pointerup',function(ev){ it.drag=null; try{ el.releasePointerCapture(ev.pointerId); }catch(e){} });
el.addEventListener('touchmove',function(ev){
if(ev.touches.length===2){
ev.preventDefault();
const dx=ev.touches[0].clientX-ev.touches[1].clientX, dy=ev.touches[0].clientY-ev.touches[1].clientY;
const d=Math.hypot(dx,dy);
if(!it.pin0) it.pin0=d;
it.rot.dist=Math.max(0.6,Math.min(12,(it.fitDist||3.2)*(it.pin0/d)));
draw3(it);
}
},{passive:false});
el.addEventListener('touchend',function(){ it.pin0=null; });
return it;
}
function draw3(it){
if(!it.ready||!it.renderer) return;
const el=it.el, w=el.clientWidth||1, h=el.clientHeight||1;
it.renderer.setSize(w,h,false);
it.cam.aspect=w/h; it.cam.updateProjectionMatrix();
const d=it.rot.dist;
it.cam.position.set(Math.sin(it.rot.az)*Math.cos(it.rot.el)*d, Math.sin(it.rot.el)*d, Math.cos(it.rot.az)*Math.cos(it.rot.el)*d);
it.cam.lookAt(0,0,0);
it.renderer.render(it.scene,it.cam);
}
function frameEl(){
let f=document.getElementById('m3dFrame');
if(f) return f;
f=document.createElement('div'); f.id='m3dFrame';
f.style.cssText='position:absolute;pointer-events:none;border:1.5px solid rgba(255,210,63,.85);border-radius:12px;display:none;z-index:7';
const badge=document.createElement('div');
badge.textContent='لفّي بإصبعك';
badge.style.cssText='position:absolute;top:-26px;left:0;background:rgba(8,34,42,.9);color:#ffd23f;border:1px solid rgba(255,210,63,.6);border-radius:8px;padding:3px 8px;font:800 10.5px system-ui,Tahoma;white-space:nowrap';
f.appendChild(badge);
const pin=document.createElement('button'); pin.type='button'; pin.textContent='ثبّت';
pin.style.cssText='position:absolute;top:-28px;right:0;pointer-events:auto;border:0;border-radius:8px;background:#ffd23f;color:#08222a;font:800 11px system-ui,Tahoma;padding:5px 10px';
pin.onclick=function(ev){ ev.stopPropagation(); const o=state.selected; if(!o) return; o.pin=true; pin.textContent='متثبّت'; toast('اتثبت في مكانه'); try{ pushHistory(); }catch(e){} };
f.appendChild(pin);
const st=document.getElementById('stage'); (st||document.body).appendChild(f);
return f;
}
function setActive(o){ active=o; sync(); }
function sync(){
const p=pg(); const L=getLayer(); if(!L) return;
const v=state.view;
items.forEach(function(it,o){
if(!p||p.objects.indexOf(o)<0||(typeof objectVisible==='function'&&!objectVisible(o))){ it.el.style.display='none'; return; }
it.el.style.display='block';
it.el.style.left=Math.round(v.tx+o.x*v.z)+'px';
it.el.style.top=Math.round(v.ty+o.y*v.z)+'px';
it.el.style.width=Math.round(o.w*v.z)+'px';
it.el.style.height=Math.round(o.h*v.z)+'px';
});
try{ const all=new Set(); ((state&&state.pages)||[pg()]).forEach(function(pp){ (pp&&pp.objects||[]).forEach(function(o){ all.add(o); }); });
items.forEach(function(it,o){ if(!all.has(o)){ try{ it.el.remove(); }catch(e){} items.delete(o); } }); }catch(e){}
const f=document.getElementById('m3dFrame');
if(f){
const a=active&&p&&p.objects.indexOf(active)>=0?active:null;
if(!a){ f.style.display='none'; }
else { f.style.display='block';
f.style.left=Math.round(v.tx+a.x*v.z-6)+'px';
f.style.top=Math.round(v.ty+a.y*v.z-6)+'px';
f.style.width=Math.round(a.w*v.z+12)+'px';
f.style.height=Math.round(a.h*v.z+12)+'px'; }
}
}
const oR=window.render;
window.render=function(){ const r=oR.apply(this,arguments); try{ sync(); }catch(e){} return r; };
const oDraw=window.drawObject;
window.drawObject=function(ctx,o){ if(o&&o.type==='model3d') return; return oDraw.apply(this,arguments); };
const oBox=window.bbox;
window.bbox=function(o){ if(o&&o.type==='model3d') return {x:o.x,y:o.y,w:o.w,h:o.h}; return oBox.apply(this,arguments); };
document.addEventListener('pointerdown',function(ev){
const t=ev.target; if(!t||!t.closest) return;
if(t.closest('#sb3dLayer')||t.closest('#m3dFrame')) return;
if(active){ active=null; sync(); }
},true);
function rebuild(){ try{ const pp=pg(); (pp.objects||[]).forEach(function(o){ if(o&&o.type==='model3d'&&!items.has(o)) makeItem(o); }); sync(); }catch(e){} }
try{ if(typeof window.applyDoc==='function'&&!window.applyDoc.__m3d){ const oa=window.applyDoc; const na=function(d){ const r=oa.apply(this,arguments); try{ rebuild(); }catch(e){} return r; }; na.__m3d=1; window.applyDoc=na; } }catch(e){}
window.SB_M3D_LIVE={rebuild:rebuild,paint:function(ctx,dpr,pg0){ try{ items.forEach(function(it,o){ if(!pg0||pg0.objects.indexOf(o)<0) return; if(typeof objectVisible==='function'&&!objectVisible(o)) return; const cv=it.el.querySelector('canvas'); if(!cv) return; draw3(it); ctx.drawImage(cv,o.x,o.y,o.w,o.h); }); }catch(e){ console.warn('m3d paint',e&&e.message); } },
place:function(id,name){
const cv=document.querySelector('#stage canvas'); if(!cv) return null;
const v=state.view; const vx=(-v.tx)/v.z, vy=(-v.ty)/v.z, vw=state.W/v.z, vh=state.H/v.z;
let w=Math.min(vw*0.7,420), h=Math.round(w*0.78);
if(h>vh*0.7){ h=Math.round(vh*0.7); w=Math.round(h/0.78); }
const o={type:'model3d',id:id,name:name||id,x:Math.round(vx+(vw-w)/2),y:Math.round(vy+vh*0.06),w:w,h:h,pin:true};
pg().objects.push(o); makeItem(o); state.selected=o; active=o;
render(); try{ pushHistory(); }catch(e){}
toast('المجسم اتحط — اسحبي عليه يلف');
return o;
},items:items};
}catch(e){ console.warn('m3d init',e&&e.message); }
})();

/* ===== header: "المزيد" menu for buttons that don't fit ===== */
(function(){
try{
const hdr=document.querySelector('header.top'); if(!hdr) return;
let btn=null, panel=null, moved=[];
function mkBtn(){
if(btn) return btn;
btn=document.createElement('button'); btn.className='hbtn'; btn.id='btnMore'; btn.title='باقي الأزرار';
btn.innerHTML='<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg><span>المزيد</span>';
btn.style.cssText='position:fixed;left:6px;top:6px;z-index:60;height:34px;min-width:46px;display:none;align-items:center;justify-content:center;gap:2px';
btn.onclick=function(ev){ ev.preventDefault(); ev.stopPropagation(); open(); };
hdr.appendChild(btn);
return btn;
}
function mkPanel(){
if(panel) return panel;
panel=document.createElement('div'); panel.id='morePanel';
panel.style.cssText='position:fixed;z-index:9997;display:none;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:8px;border-radius:12px;background:#0b2a33;border:1px solid rgba(155,231,196,.45);box-shadow:0 12px 30px rgba(0,0,0,.5);max-height:56vh;overflow:auto';
document.body.appendChild(panel);
document.addEventListener('pointerdown',function(ev){
if(!panel||panel.style.display==='none') return;
if(panel.contains(ev.target)||(btn&&btn.contains(ev.target))) return;
close();
},true);
return panel;
}
function overflowing(){
const r=hdr.getBoundingClientRect();
return [].slice.call(hdr.querySelectorAll('.hbtn')).filter(function(b){
if(b===btn) return false;
const q=b.getBoundingClientRect();
return q.width>0 && (q.right>r.right-2 || q.left<r.left-2);
});
}
function open(){
const list=overflowing();
const p=mkPanel();
if(!list.length){ close(); return; }
p.innerHTML='';
moved=[];
list.forEach(function(b){
moved.push([b,b.parentNode,b.nextSibling]);
p.appendChild(b);
b.style.width='100%'; b.style.justifyContent='flex-start'; b.style.height='38px'; b.style.borderRadius='9px';
var sp=b.querySelector('span'); if(sp){ sp.style.display='inline'; sp.style.fontSize='12px'; }
b.addEventListener('click',function(){ setTimeout(close,60); },{once:true});
});
p.style.display='grid';
const r=btn.getBoundingClientRect();
p.style.top=Math.round(r.bottom+6)+'px';
p.style.left=Math.round(Math.max(8,Math.min(r.left-8,window.innerWidth-260)))+'px';
p.style.width='248px';
}
function close(){
if(!panel||panel.style.display==='none') return;
panel.style.display='none';
moved.forEach(function(m){ const b=m[0], par=m[1], nx=m[2];
try{ b.style.width=''; b.style.justifyContent=''; b.style.height=''; b.style.borderRadius=''; var sp2=b.querySelector('span'); if(sp2) sp2.style.display=''; if(nx&&nx.parentNode===par) par.insertBefore(b,nx); else par.appendChild(b); }catch(e){}
});
moved=[];
}
function refresh(){
try{
mkBtn();
const r=hdr.getBoundingClientRect();
const over=overflowing().length;
btn.style.display=over>0?'flex':'none';
try{ hdr.style.paddingLeft=over>0?'56px':''; }catch(e){}
}catch(e){}
}
window.addEventListener('resize',function(){ close(); setTimeout(refresh,60); });
document.addEventListener('click',function(ev){ if(ev.target.closest&&ev.target.closest('.tab,[data-pane]')) setTimeout(refresh,120); },true);
setTimeout(refresh,900); setTimeout(refresh,2600);
window.SB_MORE={open:open,close:close,refresh:refresh};
}catch(e){ console.warn('more menu',e&&e.message); }
})();

/* ===== "صغّر العناصر لتناسب الصفحة" ===== */
(function(){
try{
if(typeof window.render!=='function'||typeof window.pg!=='function') return;
function scaleObj(o,k){
if(!o||!isFinite(k)||k<=0||k>=1) return;
if(o.type==='shape'){ o.x1*=k; o.y1*=k; o.x2*=k; o.y2*=k; return; }
if(o.type==='stroke'){ (o.points||[]).forEach(function(p){ p.x*=k; p.y*=k; }); if(typeof o.size==='number') o.size=Math.max(1,o.size*k); return; }
if(o.type==='table'){ o.x*=k; o.y*=k; o.cols=(o.cols||[]).map(function(c){ return c*k; }); o.rows=(o.rows||[]).map(function(r){ return r*k; }); o.fs=Math.max(9,(o.fs||14)*k); o.w=o.cols.reduce(function(a,b){return a+b;},0)+(o.gut||0); o.h=o.rows.reduce(function(a,b){return a+b;},0); return; }
if(typeof o.x==='number'&&typeof o.y==='number'){
o.x*=k; o.y*=k;
if(typeof o.w==='number') o.w*=k;
if(typeof o.h==='number') o.h*=k;
if(typeof o.size==='number') o.size=Math.max(10,o.size*k);
}
}
function overflow(){
const p=(typeof pg==='function')?pg():null; if(!p) return null;
const pr=pageRect(); let mx=0,my=0;
(p.objects||[]).forEach(function(o){ try{ const b=bbox(o); if(isFinite(b.x+b.w)) mx=Math.max(mx,b.x+b.w); if(isFinite(b.y+b.h)) my=Math.max(my,b.y+b.h); }catch(e){} });
if(mx>pr.w+2||my>pr.h+2) return {mx:mx,my:my,w:pr.w,h:pr.h};
return null;
}
let btn=null;
function paint(){
const o=overflow();
if(!btn){
btn=document.createElement('button'); btn.id='fitPageBtn';
btn.style.cssText='position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 66px);z-index:58;display:none;border:1px solid #ffd23f;background:#0d3540;color:#ffd23f;border-radius:11px;padding:8px 11px;font:800 11.5px system-ui,Tahoma;box-shadow:0 6px 16px rgba(0,0,0,.4);cursor:pointer';
btn.textContent='صغّر العناصر لتناسب الصفحة';
btn.onclick=function(ev){ ev.preventDefault(); ev.stopPropagation(); fit(); };
document.body.appendChild(btn);
}
btn.style.display=o?'block':'none';
}
function fit(){
const o=overflow(); if(!o){ toast('كله داخل الصفحة'); return; }
const k=Math.min(o.w/o.mx, o.h/o.my, 1)*0.98;
try{ (pg().objects||[]).forEach(function(ob){ scaleObj(ob,k); }); }catch(e){}
render(); try{ pushHistory(); }catch(e){}
toast('صغّرت العناصر بنسبة '+Math.round(k*100)+'% لتناسب الصفحة');
paint();
}
const oR=window.render;
window.render=function(){ const r=oR.apply(this,arguments); try{ paint(); }catch(e){} return r; };
window.SB_FITPAGE={fit:fit,overflow:overflow};
setTimeout(paint,1200);
}catch(e){ console.warn('fitpage',e&&e.message); }
})();

/* ===== صورة السبورة للطلاب (مسار احتياطي لما WebRTC يفشل) ===== */
(function(){
try{
if(typeof window.render!=='function'||typeof window.pg!=='function') return;
function shot(maxW){
maxW=maxW||1000;
const p=pg(); if(!p) return null;
const pr=pageRect();
const k=Math.min(1,maxW/pr.w);
const c=document.createElement('canvas');
c.width=Math.round(pr.w*k); c.height=Math.round(pr.h*k);
const g=c.getContext('2d');
g.setTransform(k,0,0,k,0,0);
try{ drawBackground(g,pr.w,pr.h,p.bg); }catch(e){}
try{ if(typeof drawBgImage==='function') drawBgImage(g,p); }catch(e){}
(p.objects||[]).forEach(function(o){ if(o.type==='curtain') return; if(typeof objectVisible==='function'&&!objectVisible(o)) return; try{ drawObject(g,o); }catch(e){} });
try{ if(window.SB_M3D_LIVE&&SB_M3D_LIVE.paint) SB_M3D_LIVE.paint(g,1,p); }catch(e){}
try{ if(typeof drawNotesTo==='function') drawNotesTo(g); }catch(e){}
return c.toDataURL('image/jpeg',0.72);
}
function send(){
const url=shot(1000);
if(!url){ toast('مش قادر آخد صورة'); return; }
try{
const b64=url.split(',')[1];
const bin=atob(b64); const arr=new Uint8Array(bin.length);
for(let i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
const file=new File([arr],'science-board-'+Date.now()+'.jpg',{type:'image/jpeg'});
if(navigator.canShare&&navigator.canShare({files:[file]})){
navigator.share({files:[file],title:'Hanady\'s Biology Board'}).then(function(){ toast('اتبعتت'); },function(){ toast('اتلغى الإرسال'); });
return;
}
}catch(e){}
const a=document.createElement('a'); a.href=url; a.download='science-board-'+Date.now()+'.jpg'; a.click();
toast('الصورة اتنزّلت — ابعتيها للطلاب في جروب الحصة');
}
window.SB_SHOT={shot:shot,send:send};
}catch(e){ console.warn('shot',e&&e.message); }
})();

/* ===== ورقة عمل PDF للطلبة (مع خيار إخفاء الإجابات) ===== */
(function(){
try{
if(typeof window.render!=='function'||typeof window.pg!=='function') return;
function pageShot(page,withAnswers){
const pr={w:(page&&page.pw)||state.W,h:(page&&page.ph)||state.H};
const maxW=1240, k=Math.min(1,maxW/pr.w);
const c=document.createElement('canvas');
c.width=Math.round(pr.w*k); c.height=Math.round(pr.h*k);
const g=c.getContext('2d');
g.setTransform(k,0,0,k,0,0);
try{ drawBackground(g,pr.w,pr.h,page.bg); }catch(e){}
try{ if(typeof drawBgImage==='function') drawBgImage(g,page); }catch(e){}
(page.objects||[]).forEach(function(o){
if(o.type==='curtain') return;
if(!withAnswers&&o.answer) return;
if(typeof objectVisible==='function'&&!objectVisible(o)) return;
try{ drawObject(g,o); }catch(e){}
});
return c.toDataURL('image/jpeg',0.8);
}
function build(withAnswers){
const pages=(state.pages&&state.pages.length)?state.pages:[pg()];
let imgs=[];
pages.forEach(function(p){ try{ imgs.push(pageShot(p,withAnswers)); }catch(e){} });
if(!imgs.length) return null;
const title=('ورقة عمل'+(withAnswers?' — نسخة المدرّسة':' — نسخة الطلبة'));
const html='<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>'+title+'</title>'+
'<style>@page{size:A4;margin:12mm}*{box-sizing:border-box}'+
'html,body{width:100%;max-width:100%;overflow-x:hidden}body{font-family:Tahoma,Arial,sans-serif;margin:0;padding:0;background:#fff;color:#111;direction:rtl}'+
'h1{font-size:16pt;margin:0 0 4mm}h2{font-size:12pt;font-weight:400;color:#444;margin:0 0 6mm}'+
'.p{page-break-after:always;text-align:center;width:100%;max-width:100%;overflow:hidden}.p:last-child{page-break-after:auto}'+
'img{display:block;width:auto;max-width:100%;height:auto;max-height:165mm;object-fit:contain;border:1px solid #ddd;border-radius:2mm;margin:0 auto}'+
'.f{margin-top:4mm;font-size:9pt;color:#666}'+
'.ws{margin-top:6mm;text-align:right}.wt{font-size:10pt;color:#555;margin-bottom:2mm}'+
'.ln{border-bottom:1px solid #bbb;height:9mm}</style></head><body>'+
'<h1>Hanady\'s Biology Board — أ. هنادي أحمد</h1><h2>'+title+'</h2>'+
imgs.map(function(u){ return '<div class="p"><img src="'+u+'">'+(withAnswers?'':'<div class="ws"><div class="wt">مساحة للكتابة</div>'+Array(7).join('<div class="ln"></div>')+'</div>')+'</div>'; }).join('')+
'</body></html>';
return html;
}
function go(withAnswers){
const html=build(withAnswers);
if(!html){ toast('مفيش صفحات أطبعها'); return false; }
const w=window.open('','_blank');
if(!w){
try{
const blob=new Blob([html],{type:'text/html'});
const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='worksheet-'+(withAnswers?'answers':'students')+'.html'; a.click();
toast('المتصفح منع نافذة الطباعة — نزّلت الورقة كملف افتحيه واطبعيه');
return true;
}catch(e){ toast('مش قادر أفتح الطباعة — اسمحي بالنوافذ'); return false; }
}
w.document.open(); w.document.write(html); w.document.close();
setTimeout(function(){ try{ w.focus(); w.print(); }catch(e){} },600);
toast('اختاري «حفظ كـPDF» من نافذة الطباعة');
return true;
}
window.SB_WORKSHEET={print:go,pageShot:pageShot,build:build};
}catch(e){ console.warn('worksheet',e&&e.message); }
})();

/* ===== أزرار ورقة العمل برّه صندوق استقبال الطلاب ===== */
(function(){
try{
function move(){
const box=document.getElementById('studBox');
const ws1=document.getElementById('wsStudents'), ws2=document.getElementById('wsAnswers'), sh=document.getElementById('studShot');
if(!box||!ws1||!ws2) return;
if(document.getElementById('wsRow')) return;
const row=document.createElement('div'); row.id='wsRow';
row.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 4px';
const t=document.createElement('div');
t.style.cssText='flex:1 0 100%;font:800 12px system-ui,Tahoma;color:#51cd94';
t.textContent='ورقة عمل للطلبة — PDF';
row.appendChild(t);
[ws1,ws2,sh].forEach(function(b){ if(b){ b.style.flex='1 1 46%'; row.appendChild(b); } });
box.parentNode.insertBefore(row,box);
}
setTimeout(move,1500); setTimeout(move,3500);
document.addEventListener('click',function(){ setTimeout(move,120); },true);
}catch(e){ console.warn('wsrow',e&&e.message); }
})();

/* ===== تاب المناهج — فهرس كتب العلوم المصرية ===== */
(function(){
try{
const GRADES=[
['الصف الرابع الابتدائي','رابع ابتدائي'],['الصف الخامس الابتدائي','خامس ابتدائي'],['الصف السادس الابتدائي','سادس ابتدائي'],
['الصف الأول الإعدادي','أول إعدادي'],['الصف الثاني الإعدادي','ثاني إعدادي'],['الصف الثالث الإعدادي','ثالث إعدادي'],
['الصف الأول الثانوي','أول ثانوي'],['الصف الثاني الثانوي','ثاني ثانوي'],['الصف الثالث الثانوي','ثالث ثانوي']];
const SHORT={}; GRADES.forEach(function(g){ SHORT[g[0]]=g[1]; });
let DATA=null, loading=false, failed=false, grade='', gradeLabel='', subject='', country='', term='all', itype='book';
function stageClass(s){ s=String(s||''); if(/ابتدائ|الحلقة الأولى/.test(s)) return 'p'; if(/إعدادي|اعدادي|المتوسطة|الحلقة الثانية/.test(s)) return 'm'; if(/ثانو|دبلوم/.test(s)) return 's'; return ''; }
const STAGE_ORD={'p':0,'m':1,'s':2,'':3};
const ORD2={'الأول':1,'الاول':1,'الثاني':2,'الثالث':3,'الرابع':4,'الخامس':5,'السادس':6,'السابع':7,'الثامن':8,'التاسع':9,'العاشر':10,'الحادي':11,'الثاني عشر':12};
const ORD2K=Object.keys(ORD2).sort(function(a,b){ return b.length-a.length; });
function gRank(g){ const t=String(g||''); for(let i=0;i<ORD2K.length;i++){ if(t.indexOf(ORD2K[i])>=0) return ORD2[ORD2K[i]]; } return 20; }
function gKey(g,stage){ return gRank(g)+'|'+(stageClass(g)||stageClass(stage)); }
function allBooks(){ return (DATA&&DATA.books)||[]; }
function countries(){ const m={}; allBooks().forEach(function(b){ const c=b.country||'مصر'; m[c]=(m[c]||0)+1; }); return Object.keys(m).sort(function(a,b){ return m[b]-m[a]; }); }
function booksOf(){ return country? allBooks().filter(function(b){ return (b.country||'مصر')===country; }) : allBooks(); }
let DRV=null, drvTried=false;
function loadDrive(){
if(drvTried) return Promise.resolve(DRV);
drvTried=true;
return fetch('drive-index.json',{cache:'no-cache'}).then(function(r){ return r.ok?r.json():Promise.reject(); })
.then(function(j){ DRV=j; return j; }).catch(function(){ DRV=null; return null; });
}
function drvCountry(){
const c=(DRV&&DRV.countries)||{};
return c[country]||null;
}
const PSEUDO={'غير محدد':1,'كل الصفوف':1,'كل الصفوف الدراسية':1};
function nrmG(x){
let t=String(x||'');
t=t.replace(/[\u064B-\u0652\u0670\u0640]/g,'');
t=t.replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه');
t=t.replace(/\bالصف\b/g,' ').replace(/الصف/g,' ');
t=t.split(/\s+/).map(function(w){ return w.replace(/^ال(?=.{2,})/,''); }).join(' ');
return t.replace(/\s+/g,' ').trim();
}
function drvGrade(){
const c=drvCountry(); if(!c||!c.grades) return null;
const raw=String(gradeLabel||'').trim();
if(!raw||PSEUDO[raw]) return null;
const want=nrmG(raw);
const keys=Object.keys(c.grades).filter(function(k){ return !PSEUDO[k]; });
for(let i=0;i<keys.length;i++){ if(nrmG(keys[i])===want) return c.grades[keys[i]]; }
return null;
}
function drvCounts(){
const g=drvGrade(); if(!g) return null;
const terms=g.terms||{};
const pick={ '1':['أول','اول'], '2':['تاني','ثاني'], '3':['ثالث'] };
let bag={}, label='';
if(term==='all'||term==='both'||term==='na'||!terms[ (pick[term]||[])[0] ]){
Object.keys(terms).forEach(function(k){ const v=terms[k]||{}; Object.keys(v).forEach(function(t){ bag[t]=(bag[t]||0)+(Number(v[t])||0); }); });
label='كل الفصول';
}else{
const k=(pick[term]||[]).find(function(x){ return terms[x]; });
bag=terms[k]||{}; label=(term==='1'?'أول':(term==='2'?'تاني':'تالت'));
}
const num=function(names){ let n=0; Object.keys(bag).forEach(function(t){ if(names.some(function(x){ return t.indexOf(x)>=0; })) n+=Number(bag[t])||0; }); return n; };
return {books:num(['كتاب','كتب']), exams:num(['اختبار','امتحان']), reviews:num(['مراجع']), label:label, total:(Number(g.total)||0)};
}
function termFilter(list){ if(!term||term==='all') return list; return list.filter(function(b){ return termOf(b)===term||termOf(b)==='both'; }); }
function typeFilter(list){ return list.filter(function(b){ return typeOf(b)===itype; }); }
function termOf(b){
const t=String((b&&b.term)||'').trim();
if(!t) return 'na';
if(/الأول\s*والثاني|الاول\s*والثاني|الفصلان/.test(t)) return 'both';
if(/الثالث/.test(t)) return '3';
if(/الأول|الاول/.test(t)) return '1';
if(/الثاني|الثانى/.test(t)) return '2';
return 'na';
}
function typeOf(b){
const t=String((b&&b.type)||'').trim();
if(!t) return 'book';
if(/اختبار|امتحان|exam/i.test(t)) return 'exam';
if(/مراجع|review/i.test(t)) return 'review';
return 'book';
}
function bookName(b){
if(!b) return '';
const t=String(b.title||'').trim();
if(t) return t;
const bt=String(b.book_type||'').trim();
const tm=String(b.term||'').trim();
if(bt||tm) return [bt||'كتاب',tm].filter(Boolean).join(' — ');
return String(b.subject||'كتاب');
}
function bookSub(b){
const co=(b&&b.country&&b.country!=='مصر')?b.country:'';
const bt=String((b&&b.book_type)||'').trim();
return [co,bt].filter(Boolean).join(' · ')||String((b&&b.subject)||'');
}
function driveCard(target, kindLabel){
const c=drvCountry(); const g=drvGrade();
const wrap=el('div');
wrap.style.cssText='border:1px solid rgba(255,210,63,.45);background:rgba(255,210,63,.07);border-radius:12px;padding:10px;margin-top:4px';
const ttl=el('div',null,'كتب العلوم — '+(gradeLabel||'')+(country?' · '+country:''));
ttl.style.cssText='font:900 12.5px system-ui,Tahoma;color:#ffd23f;line-height:1.5';
wrap.appendChild(ttl);
if(!g){
const n1=el('div',null,'مفيش على السبورة للصف ده');
n1.style.cssText='font:800 11.5px system-ui,Tahoma;color:#9fb7b8;margin-top:6px;line-height:1.6';
wrap.appendChild(n1);
target.appendChild(wrap); return;
}
const n2=el('div',null,'مش على السبورة — لكن موجود على درايف:');
n2.style.cssText='font:800 11.5px system-ui,Tahoma;color:#eaf7f4;margin-top:6px';
wrap.appendChild(n2);
const cnt=drvCounts()||{books:0,exams:0,reviews:0,label:''};
const line=el('div',null,cnt.books+' كتاب · '+cnt.exams+' اختبار · '+cnt.reviews+' مراجعة'+(cnt.label?(' · '+cnt.label):''));
line.style.cssText='font:900 12px system-ui,Tahoma;color:#51cd94;margin-top:4px';
wrap.appendChild(line);
if(c&&c.folder_url){
const btn=el('button',null,'افتحي فولدر '+(country||'')+' على درايف');
btn.style.cssText='width:100%;margin-top:8px;border:0;background:#ffd23f;color:#08222a;border-radius:9px;padding:10px;font:900 11.5px system-ui,Tahoma;cursor:pointer';
btn.onclick=function(ev){ ev.stopPropagation(); try{ window.open(c.folder_url,'_blank','noopener'); }catch(e){} };
wrap.appendChild(btn);
}
target.appendChild(wrap);
}
function gradesOf(){ const seen={}, out=[]; booksOf().forEach(function(b){
const k=gKey(b.grade,b.stage); if(seen[k]) return; seen[k]=1;
out.push({key:k,label:b.grade||''}); });
out.sort(function(a,b){ const ra=+String(a.key).split('|')[0], rb=+String(b.key).split('|')[0];
if(ra!==rb) return ra-rb;
const sa=STAGE_ORD[String(a.key).split('|')[1]]||0, sb=STAGE_ORD[String(b.key).split('|')[1]]||0;
if(sa!==sb) return sa-sb;
return String(a.label).localeCompare(String(b.label),'ar'); });
return out; }
function el(tag,cls,txt){ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; }
function build(){
const tabs=document.querySelector('.tabs'); const pane0=document.querySelector('.pane');
if(!tabs||!pane0||document.getElementById('paneCurr')) return;
const t=document.createElement('button'); t.className='tab'; t.dataset.pane='paneCurr'; t.textContent='المناهج';
t.onclick=function(){
const was=t.classList.contains('active');
document.querySelectorAll('.tab').forEach(function(x){ x.classList.remove('active'); });
document.querySelectorAll('.pane').forEach(function(x){ x.classList.remove('active'); });
if(was){ try{ closeDrawer(); }catch(e){} return; }
t.classList.add('active');
const pn=document.getElementById('paneCurr'); pn.classList.add('active');
ensure();
};
tabs.insertBefore(t, tabs.firstChild);
const p=document.createElement('div'); p.className='pane'; p.id='paneCurr';
p.style.cssText='padding:2px 2px 8px';
p.innerHTML='<h4 style="padding-right:66px;padding-left:8px;line-height:1.6">المناهج — كتب العلوم</h4><div id="currBody"><div class="hint">بفتح الفهرس…</div></div>';
pane0.parentNode.appendChild(p);
}
function ensure(){
try{ loadDrive(); }catch(e){}
if(DATA||loading) return;
loading=true;
const v=(window.SB_VER||'0');
fetch('curriculum-index.json?v='+v).then(function(r){ if(!r.ok) throw new Error('http'); return r.json(); })
.then(function(j){ DATA=j; loading=false; render(); })
.catch(function(e){ loading=false; failed=true; render(); console.warn('curriculum',e&&e.message); });
}
function pgHtml(p,pp){
if(p!=null&&pp!=null&&String(pp)!==String(p)) return '\u0635 '+p+' <span style="font-size:9px;opacity:.62">\u00b7 PDF '+pp+'</span>';
if(p==null&&pp==null) return '\u2014';
const n=(p!=null)?String(p):String(pp);
return '<span style="font-size:9px;opacity:.72">\u0635 </span>'+n;
}
function isExternalBook(u){
try{ const x=new URL(u,location.href);
if(x.origin!==location.origin) return true;
return !/\/books\//.test(x.pathname);
}catch(e){ return false; }
}
function probePdf(url,ms){
return new Promise(function(res){
let done=false;
let ac=null; try{ ac=new AbortController(); }catch(e){}
const fin=function(v){ if(done) return; done=true; try{ clearTimeout(tm); }catch(e){} res(v); };
const tm=setTimeout(function(){ try{ ac&&ac.abort(); }catch(e){} fin(false); },ms||2500);
let pr;
try{ pr=fetch(url,{method:'HEAD',mode:'cors',signal:ac?ac.signal:undefined}); }
catch(e){ fin(false); return; }
pr.then(function(r){ fin(!!r&&(r.ok||r.status===206)); }).catch(function(){ fin(false); });
});
}
function openExternalInViewer(book,it){
const target=(it&&it.page_pdf)?it.page_pdf:null;
const lbl=(book&&book.grade?book.grade+' — ':'')+(book&&book.subject?book.subject:'كتاب');
toast('بنجرّب نفتحه هنا — ثانيتين بس');
probePdf(book.url,2500).then(function(ok){
if(ok&&window.SB_PDF&&window.SB_PDF.open){ window.SB_PDF.open(book.url,lbl,target); }
else { toast('مش متاح جوه السبورة — افتحيه من التاب الجديد'); }
});
}
function legacyCopy(txt){
try{
const ta=document.createElement('textarea');
ta.value=txt; ta.setAttribute('readonly','');
ta.style.cssText='position:fixed;top:-1000px;left:-1000px;opacity:0';
document.body.appendChild(ta);
ta.select(); try{ ta.setSelectionRange(0,txt.length); }catch(e){}
const ok=document.execCommand('copy');
ta.remove();
return !!ok;
}catch(e){ return false; }
}
function copyLink(url,btn){
const done=function(ok){
if(!btn) return;
const old=btn.textContent;
btn.textContent=ok?'اتنسخ ✓':'مش قادر أنسخ';
btn.style.background=ok?'#51cd94':'#e5484d';
btn.style.color='#08222a';
setTimeout(function(){ try{ btn.textContent=old; btn.style.background=''; btn.style.color=''; }catch(e){} },2000);
if(!ok) toast('انسخي اللينك بإيدك: '+url);
};
try{
if(navigator.clipboard&&navigator.clipboard.writeText){
navigator.clipboard.writeText(url).then(function(){ done(true); },function(){ done(legacyCopy(url)); });
return;
}
}catch(e){}
done(legacyCopy(url));
}
function openBookAt(book,it){
const target=(it&&it.page_pdf)?it.page_pdf:null;
const lbl=(book&&book.grade?book.grade+' — ':'')+(book&&book.subject?book.subject:'كتاب');
const url=book&&book.url;
if(url && isExternalBook(url)){
let w=null;
try{ w=window.open(url,'_blank','noopener'); }catch(e){}
if(!w){ try{ const a=document.createElement('a'); a.href=url; a.target='_blank'; a.rel='noopener'; document.body.appendChild(a); a.click(); a.remove(); }catch(e2){} }
toast('الكتاب على موقع الوزارة — بيفتح في تاب جديد');
return;
}
try{ if(window.SB_PDF&&window.SB_PDF.open){ window.SB_PDF.open(url,lbl,target); return; } }catch(e){ console.warn('pdf open',e&&e.message); }
try{ window.open(url,'_blank','noopener'); }catch(e){ toast('مش قادر أفتح الكتاب'); return; }
if(target) toast('الكتاب اتفتح — روحي لصفحة '+target);
}
window.SB_OPENBOOK={external:isExternalBook,probe:probePdf,viewer:openExternalInViewer,copy:copyLink};
try{ window.SB_COPY=copyLink; }catch(e){}
function booksFor(){
return typeFilter(termFilter(booksOf().filter(function(b){ return gKey(b.grade,b.stage)===grade; }))).filter(function(b){ return b.status==='read_indexed' && (b.lessons||[]).length; });
}
function render(){
const body=document.getElementById('currBody'); if(!body) return;
if(failed){ body.innerHTML='<div class="hint" style="color:#ff9d7a">مش لاقي الفهرس — جرّبي تاني</div>'; return; }
if(!DATA){ body.innerHTML='<div class="hint">بفتح الفهرس…</div>'; return; }
body.innerHTML='';
if(!country){ country=countries()[0]||'مصر'; }
const cos=countries();
if(cos.length>1){
const crow=el('div'); crow.style.cssText='display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;-webkit-overflow-scrolling:touch';
cos.forEach(function(c){
const on=c===country;
const b=el('button',null,c);
b.style.cssText='flex:0 0 auto;border:1.5px solid rgba(155,231,196,.5);background:'+(on?'#51cd94':'rgba(255,255,255,.05)')+';color:'+(on?'#08222a':'#cfe0e2')+';border-radius:999px;padding:7px 14px;font:800 12px system-ui,Tahoma;cursor:pointer';
b.onclick=function(){ country=c; grade=''; subject=''; render(); };
crow.appendChild(b);
});
body.appendChild(crow);
}
const GR=gradesOf();
if(!grade||!GR.some(function(x){ return x.key===grade; })){ grade=GR.length?GR[0].key:''; }
gradeLabel=(GR.filter(function(x){ return x.key===grade; })[0]||{}).label||'';
const gwrap=el('div'); gwrap.style.cssText='display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;padding:2px 0 8px';
GR.map(function(o){ return [o.key, SHORT[o.label]||String(o.label).replace(/^الصف\s*/,'')]; }).forEach(function(g,gi){
const stage=gi<3?0:(gi<6?1:2);
const tint=['rgba(155,231,196,.55)','rgba(255,210,63,.55)','rgba(168,203,214,.55)'][stage];
const b=el('button',null,g[1]);
b.dataset.grade=g[0];
b.style.cssText='width:100%;text-align:center;border:1.5px solid '+tint+';background:'+(g[0]===grade?'#51cd94':'rgba(255,255,255,.05)')+';color:'+(g[0]===grade?'#08222a':'#cfe0e2')+';border-radius:999px;padding:7px 12px;font:'+(g[0]===grade?'900':'800')+' 12px system-ui,Tahoma;cursor:pointer'+(g[0]===grade?';box-shadow:0 0 0 2px rgba(155,231,196,.45)':'');
b.onclick=function(){ grade=g[0]; subject=''; render(); };

gwrap.appendChild(b);
});
body.appendChild(gwrap);
try{ var selc=gwrap.querySelector('[data-grade="'+grade+'"]'); if(selc){ setTimeout(function(){ try{ selc.scrollIntoView({inline:'center',block:'nearest'}); }catch(e){} },40); } }catch(e){}
/* --- مستوى الترم --- */
const allG=booksOf().filter(function(b){ return gKey(b.grade,b.stage)===grade; });
const hasNa=allG.some(function(b){ return termOf(b)==='na'; });
const trow=el('div'); trow.style.cssText='display:flex;gap:5px;flex-wrap:wrap;padding:0 0 8px';
[['1','أول'],['2','تاني'],['both','كل الترمين']].concat(hasNa?[['na','بلا ترم']]:[]).forEach(function(t){
const on=(term===t[0]);
const b2=el('button',null,t[1]);
b2.style.cssText='border:1.5px solid rgba(255,210,63,.45);background:'+(on?'#ffd23f':'rgba(255,255,255,.05)')+';color:'+(on?'#08222a':'#cfe0e2')+';border-radius:999px;padding:6px 12px;font:800 11px system-ui,Tahoma;cursor:pointer';
b2.onclick=function(){ term=t[0]; subject=''; render(); };
trow.appendChild(b2);
});
body.appendChild(trow);
/* --- بنود: كتب · اختبارات · مراجعات --- */
const base=termFilter(allG);
const counts={book:0,exam:0,review:0};
base.forEach(function(b){ counts[typeOf(b)]=(counts[typeOf(b)]||0)+1; });
const irow=el('div'); irow.style.cssText='display:flex;gap:6px;padding:0 0 8px';
[['book','كتب'],['exam','اختبارات'],['review','مراجعات']].forEach(function(t){
const n=counts[t[0]]||0;
const on=(itype===t[0]);
const b3=el('button');
b3.innerHTML='<span style="display:block;font:900 11.5px system-ui,Tahoma">'+t[1]+'</span>'+
'<span style="display:block;font:800 9.5px system-ui,Tahoma;margin-top:2px;opacity:.85">'+(n?n+' عنصر':'مفيش')+'</span>';
b3.disabled=(n===0);
b3.style.cssText='flex:1;border:1.5px solid '+(on?'#51cd94':'rgba(255,255,255,.18)')+';background:'+(n===0?'rgba(255,255,255,.03)':(on?'#51cd94':'rgba(255,255,255,.06)'))+';color:'+(n===0?'#6b858b':(on?'#08222a':'#eaf7f4'))+';border-radius:10px;padding:8px 6px;font:900 11px system-ui,Tahoma;cursor:'+(n===0?'default':'pointer');
if(n>0) b3.onclick=function(){ itype=t[0]; subject=''; render(); };
irow.appendChild(b3);
});
body.appendChild(irow);
if(!grade){ const h=el('div','hint','اختاري الصف الأول'); body.appendChild(h); return; }
if(itype!=='book' && !(counts[itype]>0)){ driveCard(body,itype); return; }
const bs=booksFor();
if(!bs.length){
const any=termFilter(booksOf().filter(function(b){ return gKey(b.grade,b.stage)===grade; })).filter(function(b){ return typeOf(b)===itype; });
if(!any.length){ driveCard(body,'book'); return; }
const __seen={};
any.forEach(function(b){ const k=bookName(b); __seen[k]=(__seen[k]||0)+1; });
const __ix={};
const cnt=el('div',null,any.length+' كتاب في الصف ده');
cnt.style.cssText='font:800 11px system-ui,Tahoma;color:#9be7c4;padding:0 2px 6px';
body.appendChild(cnt);
const l2=el('div'); l2.style.cssText='display:flex;flex-direction:column;gap:6px';
any.forEach(function(b){
const __k=bookName(b); __ix[__k]=(__ix[__k]||0)+1;
const dupCount=(__seen[__k]||1)>1?__ix[__k]:0;
const extb=isExternalBook(b.url||'');
const row=el('div'); row.style.cssText='border:1px solid rgba(155,231,196,.28);background:rgba(255,255,255,.04);border-radius:11px;padding:8px 10px';
const top2=el('div'); top2.style.cssText='display:flex;align-items:center;gap:8px';
const nmWrap=el('div'); nmWrap.style.cssText='flex:1;min-width:0';
const nm=el('div',null,bookName(b)+(dupCount>1?(' · جزء '+dupCount):''));
nm.style.cssText='font:800 12.5px system-ui,Tahoma;color:#eaf7f4;line-height:1.5';
const sb2=el('div',null,bookSub(b));
sb2.style.cssText='font:700 10.5px system-ui,Tahoma;color:#9be7c4;line-height:1.5;margin-top:2px';
nmWrap.appendChild(nm); nmWrap.appendChild(sb2);
top2.appendChild(nmWrap); row.appendChild(top2);
const acts2=el('div'); acts2.style.cssText='display:flex;gap:6px;margin-top:6px;flex-wrap:wrap';
const op=el('button',null,extb?'افتحي في تاب جديد':'افتحي الكتاب');
op.style.cssText='border:1px solid rgba(155,231,196,.5);background:#51cd94;color:#08222a;border-radius:8px;padding:6px 10px;font:800 11px system-ui,Tahoma;cursor:pointer';
op.onclick=function(ev){ ev.stopPropagation(); openBookAt(b,null); };
acts2.appendChild(op);
if(extb){
const cp=el('button',null,'نسخ اللينك');
cp.style.cssText='border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.06);color:#eaf7f4;border-radius:8px;padding:6px 10px;font:800 11px system-ui,Tahoma;cursor:pointer';
cp.onclick=function(ev){ ev.stopPropagation(); ev.preventDefault(); copyLink(b.url,cp); };
acts2.appendChild(cp);
const tr=el('button',null,'جرّبي العارض هنا');
tr.style.cssText='border:1px dashed rgba(255,255,255,.35);background:transparent;color:#cfe0e2;border-radius:8px;padding:6px 10px;font:800 11px system-ui,Tahoma;cursor:pointer';
tr.onclick=function(ev){ ev.stopPropagation(); openExternalInViewer(b,null); };
acts2.appendChild(tr);
}
row.appendChild(acts2);
l2.appendChild(row);
});
body.appendChild(l2);
try{
const dc=drvCounts();
if(dc){
const shown=any.length;
const extra=Math.max(0,(dc.books+dc.exams+dc.reviews)-shown);
if(extra>0){ const ex=el('div',null,'+'+extra+' عنصر كمان على درايف'); ex.style.cssText='font:800 10.5px system-ui,Tahoma;color:#9be7c4;padding:6px 2px 0'; body.appendChild(ex); }
}
}catch(e){}
return;
}
if(bs.length>1){
const sw=el('div'); sw.style.cssText='display:flex;gap:6px;flex-wrap:wrap;padding:0 0 8px';
bs.forEach(function(b){
const on=b.subject===subject;
const x=el('button',null,b.subject||'علوم');
x.style.cssText='border:1px solid rgba(255,210,63,.4);background:'+(on?'#ffd23f':'rgba(255,255,255,.05)')+';color:'+(on?'#08222a':'#cfe0e2')+';border-radius:9px;padding:6px 10px;font:800 11.5px system-ui,Tahoma;cursor:pointer';
x.onclick=function(){ subject=b.subject; render(); };
sw.appendChild(x);
});
body.appendChild(sw);
if(!subject){ subject=bs[0].subject; }
}
const book=bs.filter(function(b){ return !subject||b.subject===subject; })[0];
if(!book){ body.appendChild(el('div','hint','مفيش كتاب')); return; }
const ext=isExternalBook(book.url||'');
if(ext){
const nt=el('div',null,'الكتاب على موقع الوزارة — بيفتح في تاب جديد');
nt.style.cssText='font:800 11.5px system-ui,Tahoma;color:#ffd23f;background:rgba(255,210,63,.10);border:1px solid rgba(255,210,63,.35);border-radius:9px;padding:7px 9px;margin:0 0 8px;line-height:1.5';
body.appendChild(nt);
}
const list=el('div'); list.style.cssText='display:flex;flex-direction:column;gap:6px';
(book.lessons||[]).forEach(function(it){
const row=el('div'); row.style.cssText='border:1px solid rgba(155,231,196,.28);background:rgba(255,255,255,.04);border-radius:11px;padding:8px 10px';
const top=el('div'); top.style.cssText='display:flex;align-items:center;gap:8px';
const name=el('div',null,it.title||'—');
name.style.cssText='flex:1;font:800 12.5px system-ui,Tahoma;color:#eaf7f4;line-height:1.5';
const pg=el('div');
pg.innerHTML=pgHtml(it.page,it.page_pdf);
pg.style.cssText='font:800 11px system-ui,Tahoma;color:#51cd94;min-width:22px;text-align:center;white-space:nowrap';
top.appendChild(name); top.appendChild(pg);
row.appendChild(top);
const acts=el('div'); acts.style.cssText='display:flex;gap:6px;margin-top:6px;flex-wrap:wrap';
if(it.page_pdf){
const op=el('button',null,ext?'افتحي الكتاب في تاب جديد':'افتحي الصفحة');
op.style.cssText='border:1px solid rgba(155,231,196,.5);background:'+(ext?'#51cd94':'transparent')+';color:'+(ext?'#08222a':'#51cd94')+';border-radius:8px;padding:5px 9px;font:800 11px system-ui,Tahoma;cursor:pointer';
op.onclick=function(ev){ ev.stopPropagation(); openBookAt(book,it); };
acts.appendChild(op);
if(ext){
const cp=el('button',null,'نسخ اللينك');
cp.style.cssText='border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.06);color:#eaf7f4;border-radius:8px;padding:5px 9px;font:800 11px system-ui,Tahoma;cursor:pointer';
cp.onclick=function(ev){ ev.stopPropagation(); ev.preventDefault(); copyLink(book.url,cp); };
acts.appendChild(cp);
const tr=el('button',null,'جرّبي العارض هنا');
tr.style.cssText='border:1px dashed rgba(255,255,255,.35);background:transparent;color:#cfe0e2;border-radius:8px;padding:5px 9px;font:800 11px system-ui,Tahoma;cursor:pointer';
tr.onclick=function(ev){ ev.stopPropagation(); openExternalInViewer(book,it); };
acts.appendChild(tr);
}
}
const put=el('button',null,'حطي عنوان الدرس');
put.style.cssText='border:0;background:#51cd94;color:#08222a;border-radius:8px;padding:5px 9px;font:800 11px system-ui,Tahoma;cursor:pointer';
put.onclick=function(ev){
ev.stopPropagation();
const line=String(it.title||'').replace(/\s+/g,' ').trim();
const sub=(SHORT[gradeLabel]||gradeLabel||'')+(it.page!=null?' \u00b7 \u0635\u0641\u062d\u0629 '+it.page:'');
try{
const pr=pageRect();
const vw=(window.BOARD&&window.BOARD.state&&window.BOARD.state.view)||{z:1,tx:0,ty:0};
const vrw=(window.BOARD&&window.BOARD.state&&window.BOARD.state.W)||pr.w;
const availW=Math.max(150,Math.round(vrw-56));
let size=Math.max(20,Math.min(34,Math.round(pr.w*0.045)));
dctx.font='700 '+size+'px '+FONT;
let tw=dctx.measureText(line).width;
if(tw>availW){ size=Math.max(12,Math.floor(size*availW/tw)); dctx.font='700 '+size+'px '+FONT; tw=dctx.measureText(line).width; }
let ssize=Math.max(12,Math.round(size*0.62));
dctx.font='700 '+ssize+'px '+FONT;
const sw2=dctx.measureText(sub).width;
if(sw2>availW){ ssize=Math.max(10,Math.floor(ssize*availW/sw2)); }
const ox=Math.round(Math.max(0,(0-vw.tx)/vw.z)+Math.max(12,Math.min(pr.w*0.06,availW*0.05)));
const oy=Math.round(Math.max(0,(0-vw.ty)/vw.z)+Math.min(pr.h*0.05,64)+24);
const B=(window.BOARD&&window.BOARD.state)||null;
const P=B?B.pages[B.cur]:null;
const put=function(txt,px,py,sz,col){ const o={type:'text',text:txt,x:px,y:py,size:sz,color:col}; if(P) P.objects.push(o); return o; };
put(line,ox,oy,size,'#F2F6F5');
if(sub) put(sub,ox,Math.round(oy+size*1.55),ssize,'#51cd94');
if(window.BOARD&&window.BOARD.render) window.BOARD.render();
try{ pushHistory(); }catch(e2){}
try{ const sp=document.getElementById('splash'); if(sp&&sp.offsetParent!==null){ const sb=document.getElementById('spStart'); if(sb) sb.click(); } }catch(e3){}
try{ if(window.SB_DRAWER&&window.SB_DRAWER.close) window.SB_DRAWER.close(); }catch(e3){}
toast('العنوان اتحط على السبورة');
}catch(e){ console.warn('curr place',e&&e.message); toast('مش قادر أحطه'); }
};
acts.appendChild(put);
row.appendChild(acts);
const secs=(it.sections||[]);
if(secs.length){
const hd=el('button',null,'الأقسام ('+secs.length+')');
hd.style.cssText='margin-top:6px;border:0;background:transparent;color:#ffd23f;font:800 11px system-ui,Tahoma;cursor:pointer;padding:0';
const box=el('div'); box.style.cssText='display:none;margin-top:6px;border-top:1px dashed rgba(255,255,255,.15);padding-top:6px';
secs.forEach(function(s){
const sr=el('div'); sr.style.cssText='display:flex;gap:8px;align-items:center;padding:3px 0';
const sn=el('div',null,s.title||'—'); sn.style.cssText='flex:1;font:700 11.5px system-ui,Tahoma;color:#cfe0e2';
const sp=el('div'); sp.innerHTML=pgHtml(s.page,s.page_pdf);
sp.style.cssText='font:800 10.5px system-ui,Tahoma;color:#51cd94;white-space:nowrap';
sr.appendChild(sn); sr.appendChild(sp);
if(s.page_pdf){ const o2=el('button',null,'افتحي'); o2.style.cssText='border:1px solid rgba(155,231,196,.4);background:transparent;color:#51cd94;border-radius:7px;padding:3px 7px;font:800 10px system-ui,Tahoma;cursor:pointer';
o2.onclick=function(ev){ ev.stopPropagation(); openBookAt(book,s); }; sr.appendChild(o2); }
box.appendChild(sr);
});
hd.onclick=function(){ const on=box.style.display==='none'; box.style.display=on?'block':'none'; hd.textContent=(on?'▲ ':'▼ ')+'الأقسام ('+secs.length+')'; };
row.appendChild(hd); row.appendChild(box);
}
list.appendChild(row);
});
body.appendChild(list);
}
setTimeout(build,1400); setTimeout(build,3200);
window.SB_CURRICULUM={ensure:ensure,render:render,get data(){return DATA;}};
}catch(e){ console.warn('curriculum init',e&&e.message); }
})();

/* ===== وضع الشرح — صفحة الدرس على جنب + سبورة على الجنب التاني (v66) ===== */
(function(){
try{
const F2='system-ui,Tahoma,Arial,sans-serif';
const CK='sb_teach_split_v1';
let on=false, pane=null, grip=null, strip=null, idx=null, book=null, page=1, zoom=1;
let notesOpen=false, noteTab='pts', split=0.55, frameOK=null, frameTimer=null, renderTok=0;
function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function stageEl(){ return document.getElementById('stage'); }
function isPhone(){ return window.innerWidth<700; }
function loadSplit(){ try{ const v=parseFloat(localStorage.getItem(CK)); if(isFinite(v)&&v>=0.3&&v<=0.7) split=v; }catch(e){} }
function saveSplit(){ try{ localStorage.setItem(CK,String(Math.round(split*1000)/1000)); }catch(e){} }
function books(){ return ((idx&&idx.books)||[]).filter(function(b){ return b&&b.url&&(b.lessons||[]).length; }); }
function loadIdx(){
if(idx) return Promise.resolve(idx);
return fetch('curriculum-index.json',{cache:'no-cache'}).then(function(r){ return r.ok?r.json():Promise.reject(); })
.then(function(j){ idx=j; return j; }).catch(function(){ idx={books:[]}; return idx; });
}
function probe(url,ms){
return new Promise(function(res){
let done=false; let ac=null; try{ ac=new AbortController(); }catch(e){}
const fin=function(v){ if(done) return; done=true; try{ clearTimeout(tm); }catch(e){} res(v); };
const tm=setTimeout(function(){ try{ ac&&ac.abort(); }catch(e){} fin(false); },ms||2500);
try{ fetch(url,{method:'HEAD',mode:'same-origin',signal:ac?ac.signal:undefined})
.then(function(r){ fin(!!r&&(r.ok||r.status===206)); }).catch(function(){ fin(false); }); }
catch(e){ fin(false); }
});
}
function shell(){
const d=document.createElement('div'); d.id='teachPane';
d.style.cssText='display:flex;flex-direction:column;gap:6px;padding:6px;background:#08222a;border:1px solid rgba(155,231,196,.35);border-radius:14px;overflow:hidden;box-sizing:border-box;min-width:0';
d.innerHTML=
'<div style="display:flex;align-items:center;gap:6px">'+
'<b style="flex:1;font:900 12.5px '+F2+';color:#eaf7f4">وضع الشرح — الدرس قدامك</b>'+
'<button type="button" id="tExit" style="border:1.5px solid rgba(255,210,63,.8);background:#ffd23f;color:#08222a;border-radius:999px;padding:7px 12px;font:900 11.5px '+F2+';cursor:pointer">✕ خروج</button>'+
'</div>'+
'<select id="tBook" style="width:100%;background:#0d3540;color:#eaf7f4;border:1px solid rgba(155,231,196,.4);border-radius:9px;padding:8px;font:800 11.5px '+F2+'"></select>'+
'<div style="display:flex;gap:5px;align-items:center">'+
'<button type="button" id="tPrev" style="flex:1;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#eaf7f4;border-radius:8px;padding:7px;font:800 11px '+F2+';cursor:pointer">◀ السابقة</button>'+
'<span id="tPage" style="min-width:56px;text-align:center;font:900 11.5px '+F2+';color:#ffd23f">صفحة 1</span>'+
'<button type="button" id="tNext" style="flex:1;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#eaf7f4;border-radius:8px;padding:7px;font:800 11px '+F2+';cursor:pointer">التالية ▶</button>'+
'<button type="button" id="tZo" style="width:30px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#eaf7f4;border-radius:8px;padding:7px 0;font:900 13px '+F2+';cursor:pointer">−</button>'+
'<button type="button" id="tZi" style="width:30px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#eaf7f4;border-radius:8px;padding:7px 0;font:900 13px '+F2+';cursor:pointer">+</button>'+
'</div>'+
'<div id="tStage" style="flex:1 1 auto;min-height:110px;border-radius:10px;overflow:auto;background:#e9eef1;position:relative;-webkit-overflow-scrolling:touch">'+
'<canvas id="tCanvas" style="display:block;margin:0 auto;background:#fff"></canvas>'+
'<div id="tLoad" style="position:absolute;left:0;right:0;top:0;padding:7px;display:none;align-items:center;gap:8px;justify-content:center;background:rgba(8,34,42,.92);color:#ffd23f;font:900 11px '+F2+'">'+
'<span style="width:13px;height:13px;border:2.5px solid rgba(255,210,63,.3);border-top-color:#ffd23f;border-radius:50%;display:inline-block;animation:sbturn .8s linear infinite"></span>جاري تحميل الدرس…</div>'+
'<div id="tFail" style="display:none;position:absolute;left:8px;right:8px;bottom:8px;background:rgba(13,53,64,.97);border:1px solid rgba(255,210,63,.5);color:#eaf7f4;padding:10px;border-radius:10px;font:800 11.5px '+F2+';line-height:1.6;flex-direction:column;gap:8px;align-items:stretch">'+
'<div>الكتاب مش بيتحمّل — جرّبي زرار «ثبّتي الصفحة».</div>'+
'<button type="button" id="tNewTab" style="border:0;background:#51cd94;color:#08222a;border-radius:9px;padding:9px;font:900 11.5px '+F2+';cursor:pointer">افتحي في تاب جديد</button></div>'+
'</div>'+
'<div id="tActs" style="display:flex;gap:5px;flex:0 0 auto">'+
'<button type="button" id="tPin" style="flex:1;border:0;background:#51cd94;color:#08222a;border-radius:9px;padding:9px;font:900 11.5px '+F2+';cursor:pointer">ثبّتي الصفحة على السبورة</button>'+
'<button type="button" id="tLink" style="flex:1;border:1px solid rgba(255,210,63,.6);background:transparent;color:#ffd23f;border-radius:9px;padding:9px;font:900 11.5px '+F2+';cursor:pointer">ابعت اللينك للطلبة</button>'+
'</div>'+
'<div id="tNotes" style="flex:0 0 auto;max-height:34%;overflow:auto;border:1px solid rgba(155,231,196,.28);border-radius:10px;background:rgba(255,255,255,.04);padding:6px 8px">'+
'<div style="display:flex;gap:5px;align-items:center">'+
'<button type="button" id="tTabP" style="flex:1;border:0;border-radius:7px;padding:5px;font:900 10.5px '+F2+';cursor:pointer">نقاط الدرس</button>'+
'<button type="button" id="tTabT" style="flex:1;border:0;border-radius:7px;padding:5px;font:900 10.5px '+F2+';cursor:pointer">المصطلحات</button>'+
'<button type="button" id="tFold" style="width:28px;border:1px solid rgba(255,255,255,.25);background:rgba(255,255,255,.06);color:#eaf7f4;border-radius:7px;padding:4px;font:900 11px '+F2+';cursor:pointer">+</button>'+
'</div>'+
'<div id="tNotesBody" style="display:none;font:700 11px '+F2+';color:#cfe0e2;line-height:1.6;padding-top:4px"></div></div>';
return d;
}
function shellStrip(){
let s=document.getElementById('teachStrip');
if(s) return s;
s=document.createElement('button'); s.id='teachStrip'; s.type='button';
s.style.cssText='display:none;position:fixed;top:64px;left:8px;right:8px;z-index:70;align-items:center;gap:8px;justify-content:space-between;'+
'border:1.5px solid rgba(255,210,63,.75);background:rgba(8,34,42,.96);color:#ffd23f;border-radius:999px;padding:9px 14px;font:900 12px '+F2+';cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.4)';
s.onclick=function(){ toggleSheet(); };
document.body.appendChild(s);
return s;
}
function paintStrip(){
const s=shellStrip();
if(!on||!isPhone()){ s.style.display='none'; return; }
s.style.display='flex';
s.innerHTML='<span>الدرس — صفحة '+page+'</span><span style="font:900 12px '+F2+'">'+(sheetOpen?'إغلاق ✕':'افتحي ▾')+'</span>';
}
let sheetOpen=false;
function toggleSheet(v){
sheetOpen=(v===undefined)?!sheetOpen:!!v;
if(pane){ pane.style.transform=sheetOpen?'translateY(0)':'translateY(101%)'; }
paintStrip();
}
function applyLayout(){
const st=stageEl(); if(!st||!pane) return;
if(isPhone()){
pane.style.position='fixed'; pane.style.left='0'; pane.style.right='0'; pane.style.bottom='0';
pane.style.width='100%'; pane.style.maxWidth='100%'; pane.style.height='55vh'; pane.style.zIndex='85';
pane.style.borderRadius='16px 16px 0 0'; pane.style.transform=sheetOpen?'translateY(0)':'translateY(101%)';
pane.style.transition='transform .22s ease';
st.style.flex='1 1 auto'; st.style.maxWidth=''; st.style.width='';
if(grip) grip.style.display='none';
}else{
const par=st.parentNode;
const rail=document.getElementById('rail');
const drawer=document.getElementById('drawer');
const parW=par.clientWidth||window.innerWidth;
const railW=rail?Math.round(rail.getBoundingClientRect().width):0;
const drawerW=(drawer&&!drawer.classList.contains('hidden'))?Math.round(drawer.getBoundingClientRect().width):0;
const avail=Math.max(420,parW-railW-drawerW-24);
const paneW=Math.max(240,Math.min(Math.round(avail*split),avail-260));
pane.style.position='static'; pane.style.left=''; pane.style.right=''; pane.style.bottom='';
pane.style.width=paneW+'px'; pane.style.maxWidth=paneW+'px'; pane.style.height='100%'; pane.style.zIndex='';
pane.style.borderRadius='14px'; pane.style.transform=''; pane.style.transition='';
pane.style.flex='0 0 '+paneW+'px';
st.style.flex='1 1 0'; st.style.minWidth='120px'; st.style.maxWidth=''; st.style.width='';
if(grip) grip.style.display='block';
}
paintStrip();
setTimeout(function(){ try{ window.dispatchEvent(new Event('resize')); }catch(e){} },80);
}
function paintBooks(){
const sel=pane.querySelector('#tBook'); if(!sel) return;
const bs=books();
sel.innerHTML=bs.map(function(b,i){ return '<option value="'+i+'">'+esc((b.grade||'')+' — '+(b.subject||'')+(b.country&&b.country!=='مصر'?(' · '+b.country):''))+'</option>'; }).join('');
if(!bs.length) sel.innerHTML='<option>مفيش كتب متاحة</option>';
sel.onchange=function(){ book=bs[+sel.value]||null; page=1; frameOK=null; try{ if(book&&book.url) localStorage.setItem('sb_teach_lastbook',book.url); }catch(e){} paintFrame(); paintNotes(); };
book=bs[0]||null; page=1; frameOK=null;
paintFrame(); paintNotes();
}
function stageBox(){ const st=pane&&pane.querySelector('#tStage'); return st; }
function paintFrame(){
const cv=pane&&pane.querySelector('#tCanvas'); const fail=pane&&pane.querySelector('#tFail'); const ld=pane&&pane.querySelector('#tLoad');
const lbl=pane.querySelector('#tPage'); if(lbl) lbl.textContent='صفحة '+page;
paintStrip();
if(!cv||!book) return;
if(!(window.SB_PDF&&window.SB_PDF.getDoc&&window.SB_PDF.renderTo)){ if(fail) fail.style.display='flex'; return; }
if(fail) fail.style.display='none';
if(ld) ld.style.display='flex';
try{ clearTimeout(frameTimer); }catch(e){}
const myTok=++renderTok;
frameTimer=setTimeout(function(){ if(myTok!==renderTok) return; if(ld) ld.style.display='none'; if(fail) fail.style.display='flex'; },20000);
const box=stageBox();
const cssW=Math.max(120,Math.round(((box&&box.clientWidth)||240)*zoom)-8);
window.SB_PDF.getDoc(book.url).then(function(doc){
if(myTok!==renderTok) return null;
return window.SB_PDF.renderTo(cv,doc,page,cssW).then(function(res){
if(myTok!==renderTok) return;
try{ clearTimeout(frameTimer); }catch(e){}
if(ld) ld.style.display='none';
if(fail) fail.style.display='none';
frameOK=true;
try{ window.__teachPages=res.pages; }catch(e){}
const lbl2=pane.querySelector('#tPage'); if(lbl2) lbl2.textContent='صفحة '+page+' من '+res.pages;
});
}).catch(function(e){
if(myTok!==renderTok) return;
try{ clearTimeout(frameTimer); }catch(e){}
if(ld) ld.style.display='none'; if(fail) fail.style.display='flex';
frameOK=false;
});
}
function paintNotes(){
const body=pane&&pane.querySelector('#tNotesBody'); if(!body) return;
const b=book||books()[0]||null;
if(noteTab==='pts'){
const ls=((b&&b.lessons)||[]).map(function(it){ return it.title||''; }).filter(Boolean);
body.innerHTML=ls.length?ls.map(function(t,i){ return '<div style="padding:2px 0;border-top:'+(i?'1px solid rgba(255,255,255,.06)':'0')+'">'+(i+1)+'. '+esc(t)+'</div>'; }).join(''):'<div style="color:#8fb3b8">مفيش نقاط محفوظة للكتاب ده.</div>';
}else{
body.innerHTML='<div style="color:#8fb3b8">بتحمّل المصطلحات…</div>';
fetch('science-images.json',{cache:'no-cache'}).then(function(r){ return r.ok?r.json():Promise.reject(); }).then(function(j){
const imgs=(j.images||j.items||[]).filter(function(x){ return (x.labels_bi||[]).length; });
const seen={}, out=[];
imgs.forEach(function(x){ (x.labels_bi||[]).forEach(function(t){ const k=(t.ar||'')+'|'+(t.en||''); if(seen[k]) return; seen[k]=1; out.push(t); }); });
body.innerHTML=out.length?out.slice(0,60).map(function(t){ return '<div style="display:flex;flex-wrap:wrap;gap:2px 6px;padding:2px 0"><span style="flex:1;min-width:0">'+esc(t.ar||'')+'</span><span style="color:#9be7c4;direction:ltr;font-size:10px">'+esc(t.en||'')+'</span></div>'; }).join(''):'<div style="color:#8fb3b8">مفيش مصطلحات.</div>';
}).catch(function(){ body.innerHTML='<div style="color:#8fb3b8">مكتبة الصور مش متحمّلة.</div>'; });
}
const p=pane.querySelector('#tTabP'), t=pane.querySelector('#tTabT');
if(p&&t){ p.style.background=noteTab==='pts'?'#51cd94':'rgba(255,255,255,.06)'; p.style.color=noteTab==='pts'?'#08222a':'#cfe0e2';
t.style.background=noteTab==='tms'?'#51cd94':'rgba(255,255,255,.06)'; t.style.color=noteTab==='tms'?'#08222a':'#cfe0e2'; }
}
function wire(){
pane.querySelector('#tExit').onclick=function(){ if(isPhone()&&sheetOpen){ toggleSheet(false); return; } toggle(false); };
pane.querySelector('#tPrev').onclick=function(){ if(page>1){ page--; paintFrame(); } };
pane.querySelector('#tNext').onclick=function(){
const cv2=pane.querySelector('#tCanvas');
let max=0; try{ max=(window.__teachPages|0); }catch(e){}
if(max&&page>=max){ toast('دي آخر صفحة'); return; }
page++; paintFrame();
};
pane.querySelector('#tZi').onclick=function(){ zoom=Math.min(2,zoom+0.25); paintFrame(); };
pane.querySelector('#tZo').onclick=function(){ zoom=Math.max(0.75,zoom-0.25); paintFrame(); };
pane.querySelector('#tTabP').onclick=function(){ noteTab='pts'; paintNotes(); };
pane.querySelector('#tTabT').onclick=function(){ noteTab='tms'; paintNotes(); };
pane.querySelector('#tFold').onclick=function(){ const b=pane.querySelector('#tNotesBody'); if(!b) return;
notesOpen=!notesOpen; b.style.display=notesOpen?'block':'none'; pane.querySelector('#tFold').textContent=notesOpen?'−':'+'; };
pane.querySelector('#tNewTab').onclick=function(){ if(book) window.open(book.url,'_blank','noopener'); };
pane.querySelector('#tLink').onclick=function(){
const btn=this;
let u='';
try{
const base=location.href.split('#')[0].replace(/[^/]*$/,'');
const bu=(book&&book.url)?book.url:'';
u=base+'student.html?book='+encodeURIComponent(bu)+'&page='+encodeURIComponent(String(page||1));
}catch(e){ u=location.href; }
if(window.SB_COPY){ window.SB_COPY(u,btn); } else { toast('اللينك: '+u); }
};
pane.querySelector('#tPin').onclick=function(){
const btn=this;
if(!book){ toast('اختاري كتاب الأول'); return; }
if(!(window.SB_PDF&&window.SB_PDF.pageImage)){ toast('عارض الكتاب مش جاهز'); return; }
btn.textContent='بثبّت…';
window.SB_PDF.pageImage(book.url,page).then(function(res){
if(window.BOARD&&window.BOARD.addImage){ window.BOARD.addImage(res.data,res.w,res.h); toast('الصفحة اتحطت على السبورة — اكتبي عليها'); }
btn.textContent='ثبّتي الصفحة على السبورة';
}).catch(function(){ btn.textContent='ثبّتي الصفحة على السبورة'; toast('مش قادر أثبّت الصفحة — جرّبي من العارض'); });
};
if(grip){
let drag=false;
const move=function(e){
if(!drag) return;
const x=(e.touches?e.touches[0].clientX:e.clientX);
const st2=stageEl(); const par=st2?st2.parentNode:null; if(!par) return;
const rail=document.getElementById('rail'); const drawer=document.getElementById('drawer');
const parW=par.clientWidth||window.innerWidth;
const railW=rail?Math.round(rail.getBoundingClientRect().width):0;
const drawerW=(drawer&&!drawer.classList.contains('hidden'))?Math.round(drawer.getBoundingClientRect().width):0;
const avail=Math.max(320,parW-railW-drawerW-24);
const box=par.getBoundingClientRect();
const rightEdge=box.right-railW;
const ratio=(rightEdge-x)/avail;
split=Math.max(0.3,Math.min(0.7,ratio));
applyLayout();
};
const up=function(){ if(!drag) return; drag=false; saveSplit(); try{ window.dispatchEvent(new Event('resize')); }catch(e){} };
grip.addEventListener('pointerdown',function(e){ drag=true; try{ grip.setPointerCapture(e.pointerId); }catch(err){} e.preventDefault(); });
grip.addEventListener('pointermove',move);
grip.addEventListener('pointerup',up);
grip.addEventListener('pointercancel',up);
}
}
function build(){
const st=stageEl(); if(!st) return;
if(!pane){ pane=shell(); st.parentNode.insertBefore(pane, st); }
if(!grip){ grip=document.createElement('div'); grip.id='teachGrip';
grip.style.cssText='flex:0 0 10px;width:10px;align-self:stretch;cursor:col-resize;border-radius:8px;background:linear-gradient(90deg,rgba(155,231,196,.15),rgba(155,231,196,.45),rgba(155,231,196,.15));touch-action:none';
pane.parentNode.insertBefore(grip, pane.nextSibling);
}
if(!pane.dataset.wired){ wire(); pane.dataset.wired='1'; }
shellStrip();
}
function started(){ const sp=document.getElementById('splash'); return !sp || sp.classList.contains('hide'); }
function toggle(v){
const st=stageEl(); if(!st) return;
if(!on && !started()){ try{ toast('ابدأي الحصة الأول — بعدين وضع الشرح'); }catch(e){} return; }
on=(v===undefined)?!on:!!v;
if(on){
build(); pane.style.display='flex';
loadIdx().then(function(){ paintBooks(); });
sheetOpen=false;
applyLayout();
try{ toast(isPhone()?'وضع الشرح — افتحي شريط الدرس من فوق':'وضع الشرح — اسحبي الخط الفاصل لو عايزة'); }catch(e){}
}else{
if(pane) pane.style.display='none';
if(grip) grip.style.display='none';
st.style.flex=''; st.style.maxWidth=''; st.style.width='';
const s=document.getElementById('teachStrip'); if(s) s.style.display='none';
setTimeout(function(){ try{ window.dispatchEvent(new Event('resize')); }catch(e){} },80);
}
const b=document.getElementById('btnTeach');
if(b) b.classList.toggle('on',on);
}
let __prefetched=false;
function prefetch(){
if(__prefetched) return; __prefetched=true;
if(!(window.SB_PDF&&window.SB_PDF.getDoc)) return;
loadIdx().then(function(){
let url=''; try{ url=localStorage.getItem('sb_teach_lastbook')||''; }catch(e){}
if(!url){ const bs=books(); if(bs.length) url=bs[0].url; }
if(!url) return;
try{ window.SB_PDF.getDoc(url).catch(function(){}); }catch(e){}
});
}
function mount(){
const ref=document.getElementById('btnLessons');
if(!ref||document.getElementById('btnTeach')) return;
const b=document.createElement('button');
b.className='hbtn'; b.id='btnTeach';
b.title='وضع الشرح — صفحة الدرس معاك على السبورة';
b.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 5h9v14H4z"/><path d="M15 7l5 3-5 3z"/><path d="M3 21h18"/></svg><span>وضع الشرح</span>';
b.onclick=function(){ if(!started()){ try{ toast('ابدأي الحصة الأول — بعدين وضع الشرح'); }catch(e){} return; } toggle(); };
ref.parentNode.insertBefore(b, ref);
let __g=0;
const g=setInterval(function(){
if(!b.isConnected||__g++>300){ clearInterval(g); return; }
const ok=started();
if(ok===b.dataset.ok) return;
b.dataset.ok=ok?'1':'0';
b.disabled=!ok;
b.style.opacity=ok?'':'0.45';
b.style.pointerEvents=ok?'':'none';
b.title=ok?'وضع الشرح — صفحة الدرس معاك على السبورة':'وضع الشرح — يفتح بعد «ابدأ الحصة»';
if(ok){ clearInterval(g); setTimeout(prefetch,1200); }
},300);
}
let rzT=null;
window.addEventListener('resize',function(){ if(!on) return; applyLayout(); clearTimeout(rzT); rzT=setTimeout(function(){ if(on&&book&&frameOK) paintFrame(); },350); });
loadSplit();
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',mount); else mount();
setTimeout(mount,1200);
window.SB_TEACH={toggle:toggle,on:function(){ return on; },sheet:toggleSheet};
}catch(e){ console.warn('teach',e&&e.message); }
})();
