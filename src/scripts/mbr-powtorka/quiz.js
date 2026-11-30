// Silnik strony /metody-badan-rynku/powtorka.html: quiz, dymki słowniczka, przełączanie quiz/artykuł.
// Dane: pytania.js (window.QB) i slowniczek.js (window.GLOSS), wstawiane przed tym plikiem.

{
const TOPICS=["Etapy procesu podejmowania decyzji","Marketingowy system informacyjny","Informacje z badań ciągłych i okresowych","Fazy (3) i etapy (9) procesu badania","Rodzaje błędów doboru próby","Operat losowania","Nielosowe metody doboru próby","Internetowy dobór próby","Cechy ilościowe i jakościowe konsumenta","Skale pomiarowe","Pytania otwarte","Pytania zamknięte","Skalowanie zrównoważone i niezrównoważone","Proste i złożone skale postaw","Wiarygodność źródeł wtórnych","Ankiety wg udziału ankietera","Panele konsumenckie","Bezpośrednie metody ankietowe","Wywiady osobiste wg miejsca","Indywidualny wywiad pogłębiony","Pomiar fizjologiczny","Rodzaje obserwacji","Eksperyment naturalny i sztuczny","Nieetyczne działania w badaniach"];
const QB=window.QB;
const hash=s=>{let h=5381;for(const c of s)h=(h*33+c.charCodeAt(0))>>>0;return h.toString(36)};
QB.forEach(q=>q.id=hash(q.q));
const L="ABCDEF";
// --- słowniczek: podkreślenie pojęć i dymek z definicją ---
const GL=(window.GLOSS||[]).map(([p,n,d,ts])=>({re:new RegExp('(?<!\\p{L})(?:'+p.replace(/ /g,'\\s+').replace(/~/g,'\\p{L}*')+')(?!\\p{L})','giu'),n,d,ts}));
function gl(text,t,shared,force){
  if((!prefs.gloss&&!force)||!GL.length)return esc(text);
  const T=Array.isArray(t)?t:[t];
  const hits=[];
  GL.forEach((g,gi)=>{if(g.ts&&!g.ts.some(x=>T.includes(x)))return;g.re.lastIndex=0;let m;while((m=g.re.exec(text))){if(!m[0].length){g.re.lastIndex++;continue}hits.push({s:m.index,e:m.index+m[0].length,gi})}});
  hits.sort((a,b)=>a.s-b.s||(b.e-b.s)-(a.e-a.s));
  let out='',pos=0;const used=shared||new Set();
  for(const h of hits){if(h.s<pos)continue;const k=GL[h.gi].n;if(used.has(k))continue;used.add(k);out+=esc(text.slice(pos,h.s))+`<span class="term" data-g="${h.gi}">${esc(text.slice(h.s,h.e))}</span>`;pos=h.e}
  return out+esc(text.slice(pos));
}
const tip=document.createElement('div');tip.className='tip';tip.hidden=true;tip.setAttribute('role','tooltip');(document.querySelector('.pw')||document.body).appendChild(tip);
const canHover=window.matchMedia&&matchMedia('(hover: hover)').matches;
if(canHover)tip.classList.add('nohit');
let tipFor=null;
function showTip(el){const g=GL[+el.dataset.g];if(!g)return;tip.innerHTML='<b></b><span></span>';tip.firstChild.textContent=g.n;tip.lastChild.textContent=g.d;tip.hidden=false;
  const r=el.getBoundingClientRect(),w=Math.min(330,window.innerWidth-24);tip.style.width=w+'px';
  tip.style.left=Math.min(Math.max(12,r.left),window.innerWidth-w-12)+'px';
  const th=tip.offsetHeight;let top=r.bottom+8;if(top+th>window.innerHeight-8)top=r.top-th-8;tip.style.top=Math.max(8,top)+'px';tipFor=el}
function hideTip(){tip.hidden=true;tipFor=null}
document.addEventListener('mouseover',e=>{if(!canHover)return;const t=e.target.closest&&e.target.closest('.term');if(t){if(t!==tipFor)showTip(t)}else if(tipFor)hideTip()});
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('.term');
  if(t&&!canHover){e.preventDefault();e.stopPropagation();if(tipFor===t)hideTip();else showTip(t);return}
  if(!t&&tipFor&&!(e.target.closest&&e.target.closest('.tip')))hideTip()},true);
window.addEventListener('scroll',hideTip,{passive:true});
window.addEventListener('resize',hideTip);

const why=t=>{const r=t.replace(/^(Poprawne|Błędne)[.,:]?\s*/,'');return r?r[0].toUpperCase()+r.slice(1):''};
const app=document.getElementById('app');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='mbr-quiz-v1';
let stats={},prefs={mode:'nauka',fmt:'egz',n:20,topics:[],onlyWrong:false,onlyMulti:false,gloss:true};
try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');stats=s.stats||{};if(s.prefs)prefs=Object.assign(prefs,s.prefs)}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({stats,prefs}))}catch(e){}};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const topicPct=t=>{let a=0,c=0;QB.forEach(q=>{if(q.t===t&&stats[q.id]){a++;if(stats[q.id].last)c++}});return a?Math.round(100*c/a):null};
const countT=t=>QB.filter(q=>q.t===t).length;
let S=null; // stan testu
const isMulti=q=>!!q.m||(S&&S.fmt==='egz');
const qtext=t=>t.replace(/\s*\(zaznacz wszystkie poprawne\)\s*$/,'');

function pool(){
  let p=QB.filter(q=>!prefs.topics.length||prefs.topics.includes(q.t));
  if(prefs.onlyWrong)p=p.filter(q=>stats[q.id]&&stats[q.id].last===false);
  if(prefs.onlyMulti)p=p.filter(q=>q.ok.length>1);
  return p;
}

function start(){
  hideTip();
  const sel=prefs.topics;
  app.innerHTML=`
  <div class="artcard"><div><b>Nie znasz jeszcze pojęć? Zacznij od artykułu</b><span>„Anatomia pytania”: wszystkie 24 zagadnienia w jednej historii, ok. 24 minuty czytania, z definicjami po najechaniu.</span></div><button type="button" data-go="artykul">Czytaj artykuł</button></div>
  <h1>Quiz z metod badań rynku</h1>
  <p class="lede">${QB.length} pytań do 24 zagadnień na egzamin z MBR 2026. Każda odpowiedź, także zła, ma wyjaśnienie, dlaczego jest dobra albo zła.</p>
  <div class="sheet">
    <div class="lab">Tryb</div>
    <div class="seg" id="mode">
      <button class="pill" data-v="nauka" aria-pressed="${prefs.mode==='nauka'}"><b>Nauka</b><small>wyjaśnienie zaraz po odpowiedzi</small></button>
      <button class="pill" data-v="egzamin" aria-pressed="${prefs.mode==='egzamin'}"><b>Egzamin</b><small>wynik i wyjaśnienia na końcu</small></button>
    </div>
    <div class="lab">Format pytań</div>
    <div class="seg" id="fmt">
      <button class="pill" data-v="egz" aria-pressed="${prefs.fmt==='egz'}"><b>Jak na egzaminie</b><small>kwadraty, 1–3 poprawne, ujemne punkty za złe</small></button>
      <button class="pill" data-v="podp" aria-pressed="${prefs.fmt==='podp'}"><b>Z podpowiedzią</b><small>widać, czy poprawna jest jedna, czy kilka; punkt za komplet</small></button>
    </div>
    <div class="lab">Liczba pytań</div>
    <div class="row num" id="num">${[10,20,30,0].map(n=>`<button class="pill" data-v="${n}" aria-pressed="${prefs.n===n}">${n||'Wszystkie'}</button>`).join('')}</div>
    <div class="lab">Zakres <span class="small">(nic nie zaznaczone = wszystkie zagadnienia)</span></div>
    <div class="row" style="margin-bottom:8px">
      <button class="ghost" id="all">Wszystkie</button>
      <button class="ghost" id="weak">Słabe (poniżej 60%)</button>
    </div>
    <div class="topics" id="tps">${TOPICS.map((n,i)=>{const t=i+1,p=topicPct(t);return `<button class="tp" data-t="${t}" aria-pressed="${sel.includes(t)}"><span class="n">${t}</span><span>${esc(n)}</span><span class="pc">${p===null?countT(t)+' pyt.':p+'%'}</span><span class="bar"><i style="width:${p||0}%"></i></span></button>`}).join('')}</div>
    <label class="chk"><input type="checkbox" id="om" ${prefs.onlyMulti?'checked':''}> Tylko pytania z kilkoma poprawnymi odpowiedziami (${QB.filter(q=>q.ok.length>1).length})</label>
    <label class="chk"><input type="checkbox" id="ow" ${prefs.onlyWrong?'checked':''}> Tylko pytania, na które ostatnio odpowiedziałem źle</label>
    <label class="chk"><input type="checkbox" id="gs" ${prefs.gloss?'checked':''}> Wyjaśnienia pojęć: <span class="term" style="cursor:default">podkreślone</span> słowa pokazują definicję po najechaniu (na telefonie po stuknięciu)</label>
    <div class="row startbar">
      <span class="small" id="cnt"></span>
      <button class="go" id="go">Zaczynam</button>
    </div>
  </div>
  <div class="sheet plain">
    <h2>Słowniczek pojęć</h2>
    <p class="small">Wszystkie wyjaśnienia z quizu w jednym miejscu, po ludzku.</p>
    <input id="gq" type="search" placeholder="Szukaj, np. operat, kafeteria, CLT" autocomplete="off">
    <div class="gl-list" id="gll"></div>
  </div>
  <div class="sheet plain">
    <h2>Jak czytać pytania</h2>
    <p><b>Jak na egzaminie:</b> każde pytanie ma kwadraty i od 1 do 3 poprawnych odpowiedzi. Punktacja ujemna: jeśli pytanie ma k poprawnych, każda zaznaczona dobra daje +1/k, a każda zaznaczona zła −1/k. Za pytanie dostajesz od −1 do +1 pkt, puste to 0. Przykład: 3 poprawne, zaznaczasz 2 dobre i 1 złą = +1/3 pkt. Zgadywanie się nie opłaca.</p>
    <p><b>Z podpowiedzią:</b> <span class="tag">Jedna odpowiedź</span> kółka, <span class="tag m">Kilka odpowiedzi</span> kwadraty.</p>
    <p><span class="tag w">Sprawdź z wykładem</span> treść nie jest potwierdzona w tekście Kaczmarczyka, tylko w innej literaturze albo w logice tematu.</p>
    <p class="small hidek">Klawiatura: <kbd>1</kbd>–<kbd>6</kbd> wybór, <kbd>Enter</kbd> sprawdź / dalej.</p>
  </div>`;
  const upd=()=>{const n=pool().length;document.getElementById('cnt').textContent=n?`W puli: ${n} pyt.`:'Brak pytań w puli';document.getElementById('go').disabled=!n};
  app.querySelectorAll('#mode .pill').forEach(b=>b.onclick=()=>{prefs.mode=b.dataset.v;save();start()});
  app.querySelectorAll('#fmt .pill').forEach(b=>b.onclick=()=>{prefs.fmt=b.dataset.v;save();start()});
  document.getElementById('om').onchange=e=>{prefs.onlyMulti=e.target.checked;save();upd()};
  document.getElementById('gs').onchange=e=>{prefs.gloss=e.target.checked;save()};
  const seen=new Set(),glAll=GL.filter(g=>!seen.has(g.n)&&seen.add(g.n)).sort((a,b)=>a.n.localeCompare(b.n,'pl'));
  const drawGl=()=>{const q=(document.getElementById('gq').value||'').toLowerCase().trim();const f=glAll.filter(g=>!q||g.n.toLowerCase().includes(q)||g.d.toLowerCase().includes(q));
    document.getElementById('gll').innerHTML=f.length?f.map(g=>`<div><b>${esc(g.n)}</b>${esc(g.d)}</div>`).join(''):'<div>Brak takiego pojęcia.</div>'};
  document.getElementById('gq').oninput=drawGl;drawGl();
  app.querySelectorAll('#num .pill').forEach(b=>b.onclick=()=>{prefs.n=+b.dataset.v;save();start()});
  app.querySelectorAll('.tp').forEach(b=>b.onclick=()=>{const t=+b.dataset.t;prefs.topics=prefs.topics.includes(t)?prefs.topics.filter(x=>x!==t):prefs.topics.concat(t);b.setAttribute('aria-pressed',prefs.topics.includes(t));save();upd()});
  document.getElementById('all').onclick=()=>{prefs.topics=[];save();start()};
  document.getElementById('weak').onclick=()=>{prefs.topics=TOPICS.map((_,i)=>i+1).filter(t=>{const p=topicPct(t);return p===null||p<60});save();start()};
  document.getElementById('ow').onchange=e=>{prefs.onlyWrong=e.target.checked;save();upd()};
  document.getElementById('go').onclick=begin;
  upd();
}

function begin(){
  let p=shuffle(pool());
  if(prefs.n)p=p.slice(0,prefs.n);
  S={mode:prefs.mode,fmt:prefs.fmt,i:0,items:p.map(q=>{const order=shuffle(q.o.map((_,k)=>k));return{q,order,sel:[],done:false}})};
  window.scrollTo(0,0);quiz();
}
const isRight=it=>{const ok=it.q.ok;return it.sel.length===ok.length&&it.sel.every(k=>ok.includes(k))};
// format egzaminacyjny: +1/k za dobrą, −1/k za złą (k = liczba poprawnych), za pytanie od −1 do +1, puste 0
const neg=()=>S&&S.fmt==='egz';
const pts=it=>{if(!neg())return isRight(it)?1:0;if(!it.sel.length)return 0;const k=it.q.ok.length,h=it.sel.filter(x=>it.q.ok.includes(x)).length,b=it.sel.length-h;return Math.max(-1,(h-b)/k)};
const fp=x=>{const r=Math.round(x*100)/100;return (r>0?'+':r<0?'−':'')+String(Math.abs(r)).replace('.',',')};
const fn=x=>{const r=Math.round(x*100)/100;return (r<0?'−':'')+String(Math.abs(r)).replace('.',',')};

function quiz(){
  hideTip();
  const it=S.items[S.i],q=it.q,multi=isMulti(q),show=it.done&&S.mode==='nauka',N=S.items.length;
  const dots=S.items.map((x,k)=>{let c='dot';if(S.mode==='nauka'&&x.done){const v=pts(x);c+=v>=1?' y':v>0?' p':' x'}else if(x.sel.length)c+=' a';if(k===S.i)c+=' cur';return `<button class="${c}" data-k="${k}" aria-label="Pytanie ${k+1}">${k+1}</button>`}).join('');
  const opts=it.order.map((k,pos)=>{const o=q.o[k],s=it.sel.includes(k),good=q.ok.includes(k);let c='opt';let extra='';
    if(show){if(good)c+=' good';else if(s)c+=' wrong';
      const st=good?(s?'✓ Twój wybór, dobrze.':(multi?'✓ Poprawna, nie zaznaczyłeś.':'✓ Poprawna.')):(s?'✗ Twój wybór, źle.':'✗');
      extra=`<span class="why"><span class="st">${st}</span>${gl(why(o[1]),q.t)}</span>`}
    else if(s)c+=' sel';
    return `<button class="${c}" data-k="${k}" ${show?'aria-disabled="true"':''}><span class="bub">${L[pos]}</span><span>${gl(o[0],q.t)}${extra}</span></button>`}).join('');
  const right=isRight(it);
  let foot;
  if(S.mode==='nauka'){
    foot=show?`<button class="ghost" id="prev" ${S.i?'':'disabled'}>Wstecz</button><button class="go" id="next">${S.i<N-1?'Dalej':'Zobacz wynik'}</button>`
      :`<button class="ghost" id="prev" ${S.i?'':'disabled'}>Wstecz</button><button class="go" id="check" ${it.sel.length?'':'disabled'}>Sprawdź</button>`;
  }else{
    foot=`<button class="ghost" id="prev" ${S.i?'':'disabled'}>Wstecz</button><button class="go" id="next">${S.i<N-1?'Dalej':'Zakończ i sprawdź'}</button>`;
  }
  app.innerHTML=`
  <div class="top"><span class="small">Pytanie ${S.i+1} z ${N} · tryb ${S.mode}</span><button class="ghost" id="quit">Przerwij</button></div>
  <div class="dots">${dots}</div>
  <div class="sheet">
    <div class="meta"><span class="tag">Zag. ${q.t} · ${esc(TOPICS[q.t-1])}</span>${S.fmt==='egz'?'<span class="tag m">Zaznacz wszystkie poprawne</span>':`<span class="tag ${multi?'m':''}">${multi?'Kilka odpowiedzi':'Jedna odpowiedź'}</span>`}${q.n?'<span class="tag w">Sprawdź z wykładem</span>':''}</div>
    <p class="q">${gl(qtext(q.q),q.t)}</p>
    <div class="opts ${multi?'multi':''}">${opts}</div>
    ${show?`<div class="verdict ${vcls(it)}">${verdict(it,multi)}</div>`:''}
    <div class="foot">${foot}</div>
  </div>`;
  app.querySelectorAll('.opt').forEach(b=>b.onclick=()=>pick(+b.dataset.k));
  app.querySelectorAll('.dot').forEach(b=>b.onclick=()=>{S.i=+b.dataset.k;quiz()});
  const g=id=>document.getElementById(id);
  if(g('prev'))g('prev').onclick=()=>{S.i--;quiz()};
  if(g('next'))g('next').onclick=next;
  if(g('check'))g('check').onclick=check;
  g('quit').onclick=()=>{if(S.items.some(x=>x.done||x.sel.length))results();else start()};
}
function verdict(it,multi){
  const v=verdict0(it,multi);return neg()?`${fp(pts(it))} pkt. ${v}`:v;
}
function vcls(it){const v=pts(it);return v>=1?'y':v>0?'p':'x'}
function verdict0(it,multi){
  const q=it.q,okL=it.order.map((k,p)=>q.ok.includes(k)?L[p]:'').join(', ').replace(/(, )+/g,', ').replace(/^, |, $/g,'');
  if(isRight(it))return q.ok.length>1?`Dobrze, cały komplet (${q.ok.length} poprawne).`:'Dobrze.';
  if(!multi)return 'Źle. Poprawna: '+okL;
  const hit=it.sel.filter(k=>q.ok.includes(k)).length,bad=it.sel.length-hit;
  return `${neg()?'':'Bez punktu. '}Trafione ${hit} z ${q.ok.length} poprawnych${bad?`, zaznaczone błędne: ${bad}`:''}. Poprawne: ${okL}.`;
}
function pick(k){
  const it=S.items[S.i];if(it.done&&S.mode==='nauka')return;
  if(isMulti(it.q))it.sel=it.sel.includes(k)?it.sel.filter(x=>x!==k):it.sel.concat(k);else it.sel=[k];
  if(S.mode==='nauka'&&!isMulti(it.q)){check();return}
  quiz();
}
function record(it){const r=isRight(it),s=stats[it.q.id]||{a:0,c:0};s.a++;if(r)s.c++;s.last=r;stats[it.q.id]=s}
function check(){const it=S.items[S.i];if(!it.sel.length)return;it.done=true;record(it);save();quiz()}
function next(){
  if(S.mode==='egzamin'){if(S.i<S.items.length-1){S.i++;quiz()}else{S.items.forEach(it=>{if(!it.done){it.done=true;if(it.sel.length)record(it)}});save();results()}return}
  if(S.i<S.items.length-1){S.i++;quiz();window.scrollTo(0,0)}else results();
}

function results(){
  hideTip();
  const items=S.items.filter(it=>S.mode==='egzamin'||it.done);
  const N=items.length,full=items.filter(isRight).length,ok=items.reduce((a,it)=>a+pts(it),0),pct=N?Math.round(100*ok/N):0;
  const byT={};items.forEach(it=>{const t=it.q.t;byT[t]=byT[t]||[0,0];byT[t][1]++;byT[t][0]+=pts(it)});
  const rows=Object.keys(byT).map(Number).sort((a,b)=>byT[a][0]/byT[a][1]-byT[b][0]/byT[b][1]).map(t=>{const [c,n]=byT[t],p=Math.max(0,Math.round(100*c/n));return `<div class="res-t"><span>${t}. ${esc(TOPICS[t-1])}<button type="button" class="lnk" data-ch="${CH[t]}">teoria</button></span><span class="v">${fn(c)}/${n}</span><span class="b"><i style="width:${p}%;background:${p>=50?'var(--q-ok)':'var(--q-bad)'}"></i></span></div>`}).join('');
  const wrong=items.filter(it=>!isRight(it));
  const card=it=>{const q=it.q,mu=isMulti(q);return `<div class="sheet plain rev"><div class="meta"><span class="tag">Zag. ${q.t}</span>${q.ok.length>1?`<span class="tag m">${q.ok.length} poprawne</span>`:''}${q.n?'<span class="tag w">Sprawdź z wykładem</span>':''}${it.sel.length?'':'<span class="tag w">Bez odpowiedzi</span>'}</div><p class="q">${gl(qtext(q.q),q.t)}</p><div class="opts ${mu?'multi':''}">${it.order.map((k,p)=>{const g=q.ok.includes(k),s=it.sel.includes(k);return `<div class="opt ${g?'good':s?'wrong':''}"><span class="bub">${L[p]}</span><span>${gl(q.o[k][0],q.t)}<span class="why"><span class="st">${g?(s?'✓ Twój wybór, dobrze.':(mu&&it.sel.length?'✓ Poprawna, nie zaznaczyłeś.':'✓ Poprawna.')):(s?'✗ Twój wybór, źle.':'✗')}</span>${gl(why(q.o[k][1]),q.t)}</span></span></div>`}).join('')}</div>${it.sel.length&&!isRight(it)?`<div class="verdict ${vcls(it)}">${verdict(it,mu)}</div>`:''}</div>`};
  app.innerHTML=`
  <h1>Wynik</h1>
  <div class="sheet">
    <div class="score">${fn(ok)}<small> / ${N} pkt · ${pct<0?'−'+(-pct):pct}%</small></div>
    ${neg()?`<p class="small" style="margin-top:8px">Pełny komplet w ${full} z ${N} pytań. Punktacja z ujemnymi punktami za złe odpowiedzi.</p>`:''}
    <p class="small" style="margin-top:8px">${pct>=50?'Powyżej progu 50% z części I.':'Poniżej progu 50% z części I.'} Zagadnienia od najsłabszego:</p>
    ${rows}
    <div class="foot">
      <button class="ghost" id="home">Ustawienia</button>
      ${wrong.length?`<button class="go" id="again">Powtórz błędne (${wrong.length})</button>`:`<button class="go" id="newt">Nowy test</button>`}
    </div>
  </div>
  <h2 style="margin-top:22px">${wrong.length?'Błędne odpowiedzi z wyjaśnieniami':'Wszystko dobrze'}</h2>
  ${wrong.map(card).join('')}
  ${items.length>wrong.length?`<details class="rev"><summary>Pokaż też poprawne (${items.length-wrong.length})</summary>${items.filter(isRight).map(card).join('')}</details>`:''}`;
  document.getElementById('home').onclick=start;
  const a=document.getElementById('again');if(a)a.onclick=()=>{S={mode:S.mode,fmt:S.fmt,i:0,items:shuffle(wrong).map(it=>({q:it.q,order:shuffle(it.q.o.map((_,k)=>k)),sel:[],done:false}))};window.scrollTo(0,0);quiz()};
  const nt=document.getElementById('newt');if(nt)nt.onclick=begin;
  window.scrollTo(0,0);
}

document.addEventListener('keydown',e=>{
  if(!S||!app.querySelector('.q')||!document.getElementById('quit'))return;
  if(e.target.tagName==='INPUT')return;
  const it=S.items[S.i];const k=e.key.toUpperCase();
  let pos='123456'.indexOf(k);if(pos<0)pos=L.indexOf(k);
  if(pos>=0&&pos<it.order.length&&k.length===1){pick(it.order[pos]);return}
  if(e.key==='Enter'){e.preventDefault();const c=document.getElementById('check'),n=document.getElementById('next');if(c&&!c.disabled)c.click();else if(n)n.click()}
  else if(e.key==='ArrowRight'&&S.i<S.items.length-1){S.i++;quiz()}
  else if(e.key==='ArrowLeft'&&S.i>0){S.i--;quiz()}
});
start();
// --- widoki: quiz / artykuł ---
const CH={};[[1,'r1'],[2,'r1'],[3,'r1'],[4,'r2'],[5,'r3'],[6,'r3'],[7,'r3'],[8,'r3'],[9,'r4'],[10,'r4'],[13,'r4'],[11,'r5'],[12,'r5'],[14,'r5'],[15,'r6'],[16,'r6'],[17,'r6'],[18,'r6'],[19,'r6'],[20,'r6'],[21,'r7'],[22,'r7'],[23,'r7'],[24,'r8']].forEach(([t,c])=>CH[t]=c);
const artEl=document.getElementById('art'),posY={quiz:0,artykul:0};let view='quiz';
function setView(v,anchor){
  if(v!==view){posY[view]=window.scrollY}
  hideTip();view=v;
  app.hidden=v!=='quiz';artEl.hidden=v!=='artykul';
  document.body.classList.toggle('art-mode',v==='artykul');
  document.querySelectorAll('.topnav .tab').forEach(b=>b.toggleAttribute('aria-current',b.dataset.go===v));
  document.querySelectorAll('.topnav .tab[aria-current]').forEach(b=>b.setAttribute('aria-current','page'));
  const h=v==='artykul'?'#artykul':'#quiz';if(location.hash!==h){try{history.replaceState(null,'',h)}catch(e){location.hash=h}}
  if(anchor){const el=document.getElementById(anchor);if(el){el.scrollIntoView({block:'start'});return}}
  window.scrollTo(0,posY[v]||0);
}
document.addEventListener('click',e=>{
  const g=e.target.closest&&e.target.closest('[data-go]');if(g){e.preventDefault();setView(g.dataset.go);return}
  const c=e.target.closest&&e.target.closest('[data-ch]');if(c){e.preventDefault();setView('artykul',c.dataset.ch);return}
  const a=e.target.closest&&e.target.closest('#art a[href^="#"]');if(a){e.preventDefault();const el=document.getElementById(a.getAttribute('href').slice(1));if(el)el.scrollIntoView({behavior:'smooth',block:'start'})}
});
window.addEventListener('hashchange',()=>{if(location.hash==='#artykul')setView('artykul');else if(location.hash==='#quiz')setView('quiz')});
// skrypt artykułu (spis treści, zakładka)
(function(){
  // spis treści z czasem rozdziałów (ok. 200 słów na minutę)
  var hs=[].slice.call(document.querySelectorAll('#art h2[id]')).filter(function(h){return h.id!=='zrodla'});
  var ol=document.querySelector('#art #toc ol'),total=0;
  hs.forEach(function(h,i){
    var n=h.nextElementSibling,w=0;
    while(n&&!(n.tagName==='H2')){w+=(n.textContent||'').trim().split(/\s+/).length;n=n.nextElementSibling;}
    var m=Math.max(1,Math.round(w/200));total+=m;
    var li=document.createElement('li');var a=document.createElement('a');a.href='#'+h.id;
    a.textContent=h.lastChild.textContent;li.appendChild(a);
    var t=document.createElement('span');t.className='t';t.textContent=' · ok. '+m+' min';li.appendChild(t);ol.appendChild(li);
  });
  document.getElementById('rt').textContent=total;
  // zakładka czytelnika
  var KEY='anatomia-pytania-mark',go=document.getElementById('goMark'),fab=document.getElementById('markFab');
  function get(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}}
  function show(){var m=get();go.hidden=!m;}
  fab.addEventListener('click',function(){
    var y=window.scrollY+80,els=document.querySelectorAll('#art .wrap > *'),best=null;
    for(var i=0;i<els.length;i++){if(els[i].getBoundingClientRect().top+window.scrollY<=y)best=i;}
    try{localStorage.setItem(KEY,JSON.stringify({i:best,y:window.scrollY}))}catch(e){}
    var old=document.querySelector('.marker-flag');if(old)old.remove();
    if(best!==null){var f=document.createElement('span');f.className='marker-flag';f.textContent='Zakładka';els[best].after(f);}
    fab.textContent='Zapisano ✓';setTimeout(function(){fab.textContent='Zakładka tutaj'},1500);show();
  });
  go.addEventListener('click',function(){var m=get();if(!m)return;var els=document.querySelectorAll('#art .wrap > *');var el=els[m.i];
    if(el){el.scrollIntoView({behavior:'smooth',block:'start'})}else{window.scrollTo(0,m.y)}});
  show();
})();
// dymki w artykule: pierwsze wystąpienie pojęcia w każdym podrozdziale
(function(){
  const all=Array.from({length:24},(_,i)=>i+1);let T=all,used=new Set();
  const SKIP='H1,H2,H3,SVG,BUTTON,A,SCRIPT,STYLE,TH,SUMMARY';
  const skipCls=['ct','num','bt','pt','lab','val','caption','zag'];
  const ann=root=>{
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{
      if(!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;
      for(let p=n.parentElement;p&&p!==root.parentElement;p=p.parentElement){if(SKIP.split(',').includes(p.tagName.toUpperCase())||skipCls.some(c=>p.classList&&p.classList.contains(c)))return NodeFilter.FILTER_REJECT}
      return NodeFilter.FILTER_ACCEPT}});
    const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
    nodes.forEach(n=>{const h=gl(n.nodeValue,T,used,true);if(h.indexOf('class="term"')<0)return;const tpl=document.createElement('template');tpl.innerHTML=h;n.replaceWith(tpl.content)});
  };
  for(const el of document.querySelectorAll('#art .wrap > *')){
    if(el.matches('h2,h3')){if(el.dataset.t){T=el.dataset.t.split(',').map(Number)}if(el.tagName==='H2'||el.dataset.t)used=new Set();continue}
    if(el.matches('header,nav,ul.sources,footer,figure,hr,.cta-quiz')||el.id==='zrodla')continue;
    ann(el);
  }
})();
setView(location.hash==='#artykul'?'artykul':'quiz');
}
