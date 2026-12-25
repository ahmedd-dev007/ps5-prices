'use strict';
// This page holds no key and no data. The private link is given once and stays on the phone.
const IMG = 'https://image.api.playstation.com/';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

// ---------- Connection ----------
function readLink(text) {
  const w = String(text).match(/#w=([a-zA-Z0-9.-]+\.workers\.dev)&k=([\w-]{40,80})/);
  if (w) return { w: w[1].toLowerCase(), k: w[2] };
  const m = String(text).match(/#s=([\w-]{20,120})&k=([\w-]{40,80})/);
  return m ? { s: m[1], k: m[2] } : null;
}
let link = readLink(location.hash) || store.get('link');
if (link) store.set('link', link);
async function call(fn, ...args) {
  // text/plain keeps this a simple request, which is the only kind Google Apps Script answers from another site
  let r;
  const ep = link.w ? `https://${link.w}/api` : `https://script.google.com/macros/s/${link.s}/exec`;
  try { r = await fetch(ep, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ k: link.k, fn, args }), credentials: 'omit' }); }
  catch { throw new Error('No connection. Check your internet and try again.'); }
  let j; try { j = await r.json(); } catch { throw new Error((link.w ? 'The server' : 'Google') + ' did not answer. Try again in a minute.'); }
  if (j.err) throw new Error(j.err);
  return j.ok;
}

// ---------- Your real data, kept on the phone so the app opens at once ----------
let LIB=[],WISH=[],PLUS={month:[],extra:[]},REGION=store.get('stores')||{},SCORE={},NEXT=[],FINS=new Set(),CUPS=store.get('cups')||{},ARTS=store.get('arts')||{},infos=store.get('infos2')||{},pk=store.get('pick'),pkBusy='',data=store.get('data')||{games:[]},libRaw=store.get('lib')||{on:false,list:[]},mine=store.get('mine')||{next:[],fin:[],sc:'',taps:[]},plusRaw=store.get('plus'),dls=store.get('dls')||{items:[]},ready=false;
const usd=u=>u?'$'+u.toFixed(2):'Free',hrs=n=>n<1?Math.round(n*60)+' min':(n%1?Math.floor(n)+'½':n)+(n===1?' hour':' hours');
const ago=d=>d<=0?'Today':d===1?'Yesterday':d<14?d+' days ago':d<60?Math.floor(d/7)+' weeks ago':d<730?Math.floor(d/30)+' months ago':Math.floor(d/365)+' years ago';
const hoursOf=g=>g.s<3600?Math.floor(g.s/60)+' min':Math.floor(g.s/3600)+' h',toFinish=h=>{const s=h&&(h[0]||h[1]||h[2]||h[3]);return s?'About '+hrs(s)+(h[0]||h[1]||h[2]?' to finish':' of play'):''};
const short=(t,max=170)=>{const s=(t||'').match(/[^.!?]+[.!?]+["”’']?/g)||[],o=[];for(const x of s){if(o.length&&(o.join('')+x).length>max)break;o.push(x)}return o.join('').trim()};
const artOf=id=>ARTS[id]||{},plusById=id=>PLUS.byId?.get(String(id));
const cdn=x=>x?IMG+x:'';
/** Everything the screens read, made from what the script last sent. */
function build(){
 const open=LIB[S.open]?.id,front=focus!=null?LIB[focus]?.id:null,wid=WISH[S.w]?.id,now=Date.now(),day0=new Date().setHours(0,0,0,0);
 SCORE={};(mine.sc||'').split(',').forEach(x=>{const[a,b]=x.split(':');if(b)SCORE[a]=+b});
 FINS=new Set(mine.fin);NEXT=mine.next.map(x=>({...x}));
 for(const t of mine.taps||[]){const k=NEXT.findIndex(x=>x.id===t.id);if(t.do==='add'&&k<0)NEXT.push({id:t.id,n:t.n,i:t.i,p:!!plusById(t.id)});if((t.do==='remove'||t.do==='start')&&k>=0)NEXT.splice(k,1);if(t.do==='front'&&k>0)NEXT.unshift(...NEXT.splice(k,1));if(t.do==='finish')FINS.add(t.id);if(t.do==='unfinish')FINS.delete(t.id)}
 const days=l=>Math.round((day0-new Date(l).setHours(0,0,0,0))/864e5),same=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
 LIB=(libRaw.list||[]).map(g=>{const a=artOf(g.id),w=cdn(g.w)||a.w;return{id:g.id,name:g.n.replace(/[™®©]/g,'').trim(),icon:cdn(g.i)+'?w=400',art:(w||cdn(g.i))+'?w=960',logo:a.l?a.l+'?w=560':null,s:g.s,l:g.l,ago:days(g.l),played:g.s/3600,got:g.t?g.t[0]:0,of:g.t?g.t[1]:0,e:g.e,d:g.d,fin:FINS.has(g.id)}});
 for(const g of data.games)if(g.bought&&!LIB.some(x=>x.id===String(g.id)||same(x.name)===same(g.name))){const a=artOf(g.id);LIB.push({id:String(g.id),name:g.name,icon:g.img+'?w=400',art:(g.wide||a.w||g.img)+'?w=960',logo:a.l?a.l+'?w=560':null,s:0,l:g.bought,ago:days(g.bought),played:0,got:0,of:0,fin:FINS.has(String(g.id)),fresh:false})}
 for(const g of store.get('begun')||[])if(!LIB.some(x=>x.id===g.id))LIB.push({...g,s:0,ago:days(g.l),played:0,got:0,of:0,fresh:true,fin:FINS.has(g.id)});
 LIB.sort((a,b)=>b.l-a.l);
 WISH=data.games.filter(g=>!g.bought).map(g=>{const a=artOf(g.id);return{id:String(g.id),name:g.name,icon:g.img+'?w=400',art:(g.wide||a.w||g.img)+'?w=960',logo:a.l?a.l+'?w=560':null,rows:g.data.rows,bell:g.alert,raw:g}});
 if(open)S.open=LIB.findIndex(x=>x.id===open);if(front)focus=Math.max(0,LIB.findIndex(x=>x.id===front));const w=WISH.findIndex(x=>x.id===wid);S.w=w>=0?w:Math.min(S.w,Math.max(0,WISH.length-1));
}
function buildPlus(){if(!plusRaw)return;const f=g=>({id:String(g[0]),name:g[1],img:cdn(g[2]),end:g[3]||0});PLUS={month:plusRaw.month.map(f),extra:plusRaw.extra.map(f)};PLUS.byId=new Map([...PLUS.month,...PLUS.extra].map(g=>[g.id,g]));groups={}}

const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const S={mode:'library',arrange:store.get('view')||0,open:-1,w:0,plusSort:store.get('plusSort')||'az',done:{}};
const isFin=g=>g.fin;
const SC=()=>SCORE;
const METAL={p:['Platinum','#d3e6f7'],g:['Gold','#ecc25c'],s:['Silver','#c6ccd4'],b:['Bronze','#cf8f60']};
const SORT=[['Recent',(a,b)=>LIB[b].l-LIB[a].l],['Most played',(a,b)=>LIB[b].played-LIB[a].played],['Trophies',(a,b)=>(LIB[b].got/LIB[b].of||0)-(LIB[a].got/LIB[a].of||0)]];
let sort=0,focus=null,top_=0;
const order=()=>LIB.map((_,i)=>i).sort(SORT[sort][1]);
const send=o=>{Object.assign(S,o);if('plusSort'in o)store.set('plusSort',S.plusSort);savePlace()};
const cup=(m,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 20 20" fill="${METAL[m][1]}" role="img" aria-label="${METAL[m][0]}"><path d="M5 1.500h10v1.700h3.200v2.300c0 2.600-1.600 4.300-4 4.600a5 5 0 0 1-3.200 2.300v2.800h2.800v2.300H6.200v-2.300H9v-2.800a5 5 0 0 1-3.200-2.300c-2.400-.3-4-2-4-4.600V3.200H5zM5 5H3.500v.7c0 1.300.6 2.200 1.700 2.600A9 9 0 0 1 5 6.500zm10 0v1.500c0 .6 0 1.200-.2 1.800 1.100-.4 1.700-1.300 1.700-2.600V5z"/></svg>`;
const ICON={wishlist:'<path d="M12 20.300S3.500 15.400 3.500 9.300A4.700 4.700 0 0 1 12 6.600a4.700 4.700 0 0 1 8.500 2.700c0 6.100-8.500 11-8.500 11z"/>',library:'<rect x="3.500" y="3.500" width="7" height="7" rx="2"/><rect x="13.500" y="3.500" width="7" height="7" rx="2"/><rect x="3.500" y="13.500" width="7" height="7" rx="2"/><rect x="13.500" y="13.500" width="7" height="7" rx="2"/>',plus:'<path d="M9 3.500h6V9h5.500v6H15v5.500H9V15H3.500V9H9z"/>'};
const TABS=[['wishlist','Wishlist'],['library','Library'],['plus','PS Plus']];
$('#tabs').innerHTML='<span class="blob"></span>'+TABS.map(t=>`<button data-m="${t[0]}"><svg width="24" height="24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">${ICON[t[0]]}</svg>${t[1]}</button>`).join('');
const FX={};
let curBg=null,bgWarming=false;
function bgNode(src,look=''){const box=$('#bg');let el=[...box.children].find(i=>i._s===src&&i._k===look);if(el)return el;const wSet=new Set(WISH.map(g=>g.art));if(box.children.length>=10){el=[...box.children].find(i=>i!==curBg&&!i.classList.contains('under')&&!wSet.has(i._s))||[...box.children].find(i=>i!==curBg&&!i.classList.contains('under'))}if(!el){el=document.createElement('img');el.alt='';box.appendChild(el)}el._s=src;el._k=look;el.classList.toggle('soft',look==='soft');el.classList.toggle('mist',look==='mist');el.decoding='async';el.src=src;return el}
function art(src,soft=false,instant=false){if(bgWarming)return;const box=$('#bg');const look=soft?'soft':S.mode==='library'&&S.arrange===0&&S.open<0?'mist':'';$('#shade').dataset.look=look;if(!src)return;if(curBg&&curBg._s===src&&curBg._k===look&&curBg.classList.contains('on'))return;const old=curBg,el=bgNode(src,look);curBg=el;el.style.objectPosition='64% 30%';for(const c of box.children){if(c===el)continue;if(c===old&&old._s&&old.classList.contains('on')){c.classList.remove('over','prep');c.classList.add('under','on')}else c.classList.remove('on','under','over','prep')}el.classList.remove('on','under','over');el.classList.add('prep');const go=()=>{if(curBg!==el)return;if(instant){el.classList.remove('prep','under');el.style.transition='none';el.classList.add('on','over');if(old&&old!==el)old.classList.remove('on','under','over');requestAnimationFrame(()=>{el.style.transition=''});return}void el.offsetWidth;el.classList.remove('prep');el.classList.add('on','over');clearTimeout(el._t);el._t=setTimeout(()=>{if(curBg===el&&old&&old!==el)old.classList.remove('on','under','over')},600)};if(el.complete&&el.naturalWidth>0)go();else(el.decode?el.decode():Promise.resolve()).then(go,go)}
function railGeom(r){const n=r.children.length;if(!n)return null;const cw=r.clientWidth;if(!cw)return null;if(r._g&&r._g.cw===cw&&r._g.n===n)return r._g;const c0=r.children[0],w=c0.offsetWidth,x0=c0.offsetLeft+w/2,step=n>1?(r.children[1].offsetLeft+r.children[1].offsetWidth/2-x0):w;return r._g={cw,n,w,x0,step}}
const mid=r=>{const g=railGeom(r);if(!g||!g.step)return 0;return Math.max(0,Math.min(g.n-1,Math.round((r.scrollLeft+g.cw/2-g.x0)/g.step)))};
const centre=(r,i,smooth)=>{const e=r.children[i];if(e)r.scrollTo({left:e.offsetLeft+e.offsetWidth/2-r.clientWidth/2,behavior:smooth?'smooth':'instant'})};
const line=g=>g.s<60?(g.fresh?'Just started':'Not played yet'):`${hoursOf(g)} played. Last played ${ago(g.ago).toLowerCase()}`;

/* ---- menus ---- */
const svg=(p,n=22)=>`<svg width="${n}" height="${n}" viewBox="0 0 22 22" fill="none" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${p}</svg>`;
const VIEWS=[['Carousel','<rect x="6" y="4.500" width="10" height="13" rx="2.500"/><path d="M3 7v8M19 7v8"/>'],['Shelves','<rect x="2.500" y="3.500" width="11" height="6" rx="2"/><path d="M17 3.500h2.500M17 9.500h2.500M17 12.500h2.500M17 18.500h2.500"/><rect x="2.500" y="12.500" width="11" height="6" rx="2"/>'],['Grid','<rect x="3" y="3" width="6.500" height="6.500" rx="2"/><rect x="12.500" y="3" width="6.500" height="6.500" rx="2"/><rect x="3" y="12.500" width="6.500" height="6.500" rx="2"/><rect x="12.500" y="12.500" width="6.500" height="6.500" rx="2"/>'],['Dock','<rect x="2.500" y="3.500" width="17" height="15" rx="3.500"/><path d="M6.500 14.500h.01M11 14.500h.01M15.500 14.500h.01" stroke-width="2.800"/>']];
const PSORT=[['az','A to Z'],['score','Top rated']],CHECK=`<svg class="ck" width="16" height="16" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.500 8.500l3.700 3.700 7.300-8"/></svg>`;
function menu(btn,rows,right){const m=$('#menu'),b=btn.getBoundingClientRect();m.innerHTML=rows;m.style.width=right?'208px':'272px';m.style.top=b.bottom+8+'px';m.style.left=right?'auto':b.left+'px';m.style.right=right?innerWidth-b.right+'px':'auto';m.style.transformOrigin=right?'calc(100% - 22px) -8px':'40px -8px';document.body.classList.add('menu');lenses()}
const unmenu=()=>document.body.classList.remove('menu');
/* ---- play next and the pick ---- */
const clean=s=>s.replace(/[™®©]/g,'').trim(),h1=n=>hrs(n);
const G=id=>{id=String(id);const q=NEXT.find(x=>x.id===id),g=plusById(id),p=pk&&pk.now.id===id?pk.now:null;if(!q&&!g&&!p)return null;const a=artOf(id),i=p?p.img:g?g.img:q.i;return{id,name:clean(p?.name||g?.name||q.n),icon:i?i+'?w=440':'',art:(p?.wide||a.w)?(p?.wide||a.w)+'?w=1200':i+'?w=800',logo:a.l?a.l+'?w=600':null,score:p?.score||SCORE[id],img:i,end:g?.end||0,plus:q?q.p:true,hours:infos[id]?.hours,brief:infos[id]?.text||''}};
const Q=()=>NEXT.map(x=>G(x.id)).filter(Boolean),lg=(g,c='logo')=>g.logo?`<img class="${c}" src="${g.logo}" alt="${esc(g.name)}">`:c==='l'?'':`<span class="${c} tl ${c==='logo'?'ttl':''}" style="display:block;${c==='logo'?'max-width:300px;max-height:none':''}">${esc(clean(g.name))}</span>`;
const MARK='<span class="mark" role="img" aria-label="PS Plus"><svg width="13" height="13" viewBox="0 0 13 13" fill="#ecc25c"><path d="M4.500.8h4v3.700h3.700v4H8.500v3.700h-4V8.500H.8v-4h3.700z"/></svg></span>';
const TICK='<svg width="15" height="15" fill="none" stroke="#0b0c10" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M2.500 8l3.500 3.500 6.500-7.500"/></svg>',DOWN='<svg width="11" height="7" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.500 1.500l4 4 4-4"/></svg>';
let PV=false,qsel=null;
const setQ=ids=>{NEXT=ids.map(i=>NEXT.find(x=>x.id==i)).filter(Boolean);keepMine();render(false,true)},inQ=id=>NEXT.some(x=>x.id==id),addQ=id=>{const g=G(id);if(!g||inQ(id))return;NEXT.push({id:String(id),n:g.name,i:g.img,p:!!plusById(id)});keepMine();tapped('add',id,g);need([id]);render(false,true);told('Added to Play next')};
const pick=()=>pk?G(pk.now.id):null;
const pickBits=p=>`${lg(p)}<p>${esc(short(p.brief)||'')}</p><p style="margin-top:8px"><b style="font-weight:600">${p.score} on Metacritic</b>${p.hours?`<span class="dim">. ${esc(toFinish(p.hours))}</span>`:''}</p><div class="two"><button class="glass pill press" data-pknext>${inQ(p.id)||pk.next?'In Play next':pkBusy==='next'?'Adding...':'Play next'}</button><button class="glass pill press" data-another>${pkBusy==='another'?'Choosing...':'Show another'}</button></div>`;
const pickCard=()=>{const p=pick();if(!p)return'';return `<div class="pick" id="pc" role="group" aria-label="PS Plus pick, ${esc(p.name)}"><img class="a" src="${p.art}" alt="" style="object-position:50% 30%"><div class="in">${pickBits(p)}</div></div>`};
function pickFull(){const p=pick();if(!p){PV=false;return}loadInfo(p.id);const i=infos[p.id],txt=short(p.brief||'');$('#detail').innerHTML=`<button id="back" class="glass pill" aria-label="Back"><svg width="12" height="20" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2L2 10l8 8"/></svg></button><div class="stage" style="font-size:17px;padding-bottom:40px"><div class="fullp">${lg(p)}${factsGrid(p,i)}<div class="psdesc-wrap${txt?' open':''}" data-fdesc="${p.id}" data-short="1"><div><p class="psdesc" style="margin-top:12px">${esc(txt)}</p></div></div><div class="two"><button class="glass pill press" data-pknext>${inQ(p.id)||pk.next?'In Play next':pkBusy==='next'?'Adding...':'Play next'}</button><button class="glass pill press" data-another>${pkBusy==='another'?'Choosing...':'Show another'}</button></div></div></div>`}
const nextRail=()=>{const q=Q();return `<section class="shelf" style="margin-top:22px"><h2>Play next</h2>${q.length?`<div class="rail pn">${q.map((g,i)=>i?`<button class="sq press" data-q="${g.id}"><span style="position:relative;display:block">${g.plus?MARK:''}<img class="c" src="${g.icon}" alt=""></span><span class="nm">${esc(g.name)}</span></button>`:`<button class="first press" data-q="${g.id}"><div>${g.plus?MARK:''}<img class="a" decoding="async" data-s="${g.art}" alt="">${lg(g,'l')}</div><span class="nm">${esc(g.name)}</span></button>`).join('')}</div>`:`<div class="glass none"><b style="font-weight:600">Nothing lined up yet</b><p class="dim">Tap Play next on any PS Plus game and it waits for you here.</p><button class="full press" data-m="plus">Browse PS Plus</button></div>`}</section>`};
const strip=()=>{const q=Q();return `<button id="strip" class="glass press ${S.arrange===3?'small':''}" ${q.length?'data-q=""':'data-m="plus"'}>${q.length?`<span class="fan">${q.slice(0,3).map((g,i)=>`<img src="${g.icon}" alt="" style="z-index:${3-i}">`).join('')}</span><span class="t"><small>Play next</small><b>${esc(q[0].name)}</b></span>${q.length>1?`<span class="dim">${q.length-1} more</span>`:''}`:`<span class="t" style="padding-left:8px"><small>Play next</small><b>Choose something from PS Plus</b></span>`}<svg width="8" height="14" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.500 1.500L7 7l-5.500 5.500"/></svg></button>`};
function qSheet(id){const q=Q();if(!q.length)return shut();const g=q.find(x=>x.id==id)||q[0],i=q.indexOf(g);qsel=g.id;const y=document.body.classList.contains('sheet')?$('#rows').scrollTop:0;
 sheet('Play next',`<div class="qhero">${g.plus?MARK:''}<img class="a" decoding="async" src="${g.art}" alt="">${lg(g,'l')}</div><div class="qname">${esc(g.name)}</div><p class="dim" style="font-size:15px">${[g.score?g.score+' on Metacritic':'',g.hours?toFinish(g.hours).toLowerCase():''].filter(Boolean).join(', ')||'Included in your PS Plus'}</p><div class="acts">${i?'<button data-qa="front">Move to front</button>':''}<button data-qa="start">Started</button><button data-qa="out">Remove</button></div>${q.length>1?`<div class="qg">${q.map(x=>`<button class="qc" data-qs="${x.id}" aria-pressed="${x===g}" aria-label="${esc(x.name)}">${x.plus?MARK:''}<img src="${x.icon}" alt=""></button>`).join('')}</div><p class="dim" style="font-size:14px;margin-top:14px;text-align:center">Hold a cover and drag it to change the order</p>`:''}`,'',true);$('#rows').scrollTop=y}
function qAct(a){const id=qsel,g=G(id),rest=NEXT.map(x=>x.id).filter(x=>x!=id);tapped(a==='front'?'front':a==='out'?'remove':'start',id,g);if(a==='front')setQ([id,...rest]);else{if(a==='start')begun(g);setQ(rest);told(a==='out'?'Removed. It won’t be suggested again':'Moved to the games you’re playing')}
 rest.length||a==='front'?qSheet(a==='front'?id:null):shut()}
function plusSheet(id,fromEl){const g=G(id),on=inQ(g.id),i=infos[g.id];const txt=i?.text||'';sheet('PS Plus',`<div class="pshead"><img class="pscov" src="${g.icon}" alt=""><div class="qname">${esc(g.name)}</div><p class="dim" style="font-size:14px;margin-top:2px">${g.end?'Free until '+new Date(g.end).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'Included in PS Plus'}</p></div>${factsGrid(g,i)}<div class="psdesc-wrap${txt?' open':''}" data-fdesc="${g.id}"><div><p class="psdesc">${esc(txt)}</p></div></div><button class="full press" data-add="${g.id}" data-sheet>${on?'In Play next':'Play next'}</button><button class="full press" data-dl="${g.id}">I’m downloading this</button>`,'',true,fromEl);plusOpen=g.id;setTimeout(()=>{if(plusOpen===g.id&&document.body.classList.contains('sheet')){need([g.id]);loadInfo(g.id)}},fromEl?240:0)}
let bt,plusOpen=null;
const unban=()=>{clearTimeout(bt);$('#ban').style.transform='';$('#ban').classList.remove('on')};
/* ---- one basket ---- */
let B={sel:new Set,reg:null,list:false};
const inR=(g,c)=>g.rows.find(r=>r.c===c);
function totals(){const gs=[...B.sel].map(i=>WISH[i]),all=[...new Set(gs.flatMap(g=>g.rows.map(r=>r.c)))].map(c=>{const p=gs.map(g=>inR(g,c));return{c,miss:p.filter(x=>!x).length,sum:p.reduce((a,x)=>a+(x?x.u:0),0)}});return all.sort((a,b)=>a.miss-b.miss||a.sum-b.sum)}
function basket(){const T=totals(),n=B.sel.size,best=T[0]&&!T[0].miss?T[0]:null,now=T.find(t=>t.c===B.reg)||best||T.find(t=>t.c==='fr-FR')||T[0],c=now?.c,y=$('#rows').scrollTop,was=$('#st').textContent;
 const rows=B.list?`${T.filter(t=>t.miss<n).map(t=>`<button class="row reg" style="width:100%" data-bc="${t.c}"><div><b>${REGION[t.c]}</b><small class="${t.miss?'warn':''}">${t.miss?t.miss+(t.miss===1?' game':' games')+' not sold there':t===best?'Cheapest for all of them':'$'+(t.sum-best.sum).toFixed(2)+' more'}</small></div><em class="${t.miss?'dim':''}" style="font-weight:600">${usd(t.sum)}</em></button>`).join('')}`
 :`<div class="bg2">${WISH.map((g,i)=>{const on=B.sel.has(i),p=c&&on&&inR(g,c);return `<button class="bi ${on&&!p?'gone':''}" data-b="${i}" aria-pressed="${on}"><img class="c lc" src="${g.icon}" alt=""><span class="tick">${TICK}</span><span class="nm two" style="font-size:15px">${esc(g.name)}</span><span class="sub ${on&&!p?'warn':''}">${on?p?`${esc(p.t)}${c==='en-US'?'':` (${usd(p.u)})`}`:'Not sold there':'Tap to add'}</span></button>`}).join('')}</div>`;
 const foot=!n?'<p class="dim" style="text-align:center;padding:8px 0">Choose the games you want to buy together</p>':B.list?'':`<div class="bk"><div class="fan2">${[...B.sel].slice(0,4).map((i,k)=>`<img class="lc ${inR(WISH[i],c)?'':'gone'}" src="${WISH[i].icon}" alt="" style="z-index:${k};transform:rotate(${(k-(Math.min(4,n)-1)/2)*7}deg)">`).join('')}</div><div><div class="n">${usd(now.sum)}</div><p class="${now.miss?'warn':'dim'}" style="font-size:15px;line-height:1.3">${now.miss?`Incomplete, ${now.miss===1?'1 game':now.miss+' games'} missing`:now===best?(n===1?'Lowest price for this game':'Lowest total for all '+n):`$${(now.sum-best.sum).toFixed(2)} more than ${(REGION[best.c]||best.c)}`}</p></div></div><button class="ctry press" data-blist>${REGION[c]}${DOWN}</button>`;
 sheet(B.list?'Choose a country':'Buy together',rows,foot,true);if(was===$('#st').textContent)$('#rows').scrollTop=y}

/* ---- library ---- */
function library(){const v=$('#tab-library'),o=order();if(!LIB.length&&!NEXT.length)return v.innerHTML=emptyLib();const pill=`<button id="vw" class="glass pill round" aria-haspopup="menu" aria-label="View: ${VIEWS[S.arrange][0]}">${svg(VIEWS[S.arrange][1])}</button>`+(S.arrange===1?'':`<button id="sort" class="glass pill" aria-label="Sort by">${SORT[sort][0]}</button>`),at=Math.max(0,o.indexOf(focus));
 if(S.arrange===0){v.innerHTML=`<div class="has"><h1 style="position:absolute;top:58px">Library</h1>${pill}${strip()}<div id="car" class="rail" data-snap>${o.map((i,idx)=>`<button data-c="${i}" aria-label="${esc(LIB[i].name)}"><img class="lc" decoding="async" ${Math.abs(idx-at)<=3?'fetchpriority="high" src':'data-s'}="${LIB[i].icon}" alt=""></button>`).join('')}</div><div id="cap"></div></div>`;
  const r=$('#car');centre(r,at);r.addEventListener('scroll',()=>{if(!r._raf)r._raf=requestAnimationFrame(()=>{r._raf=0;spin(r,o)})},{passive:true});spin(r,o)}
 if(S.arrange===1){const q={k:[],p:[],f:[]};LIB.map((_,i)=>i).sort(SORT[0][1]).forEach(i=>{const g=LIB[i];(!isFin(g)?q.k:g.got<g.of&&g.got/g.of>=.9?q.p:q.f).push(i)});
  const sq=(i,t)=>`<button class="sq press" data-o="${i}"><img class="c lc" decoding="async" data-s="${LIB[i].icon}" alt=""><span class="nm">${esc(LIB[i].name)}</span><span class="sub">${t}</span></button>`,row=(t,l,f)=>l.length?`<section class="shelf"><h2>${t}</h2><div class="rail">${l.map(f).join('')}</div></section>`:'';
  v.innerHTML=`${pill}<div class="page"><h1>Library</h1>${nextRail()}${row('Keep playing',q.k,i=>{const g=LIB[i];return `<button class="wide press" data-o="${i}"><div><img class="a" decoding="async" data-s="${g.art}" alt="">${lg(g,'l')}</div><span class="nm">${esc(g.name)}</span><span class="sub">${g.s<60?'Just started':hoursOf(g)+' played, '+ago(g.ago).toLowerCase()}</span></button>`})}${row('Close to platinum',q.p,i=>sq(i,LIB[i].of-LIB[i].got+(LIB[i].of-LIB[i].got===1?' trophy left':' trophies left')))}${row('Finished',q.f,i=>sq(i,hoursOf(LIB[i])))}</div>`;need(q.k.slice(0,12).map(i=>LIB[i].id));art(LIB[q.k[0]??0].art,true)}
 if(S.arrange===2){v.innerHTML=`${pill}<div class="page" id="gp"><h1>Library</h1>${nextRail()}<h2 style="margin-top:34px">Your games</h2><div class="grid" style="padding-top:16px">${o.map(i=>`<button class="cell" data-o="${i}"><img class="c lc" decoding="async" loading="lazy" src="${LIB[i].icon}" alt=""><span class="nm">${esc(LIB[i].name)}</span><span class="sub">${sort===2?(LIB[i].of?LIB[i].got+' of '+LIB[i].of+' trophies':'No trophies'):hoursOf(LIB[i])}</span></button>`).join('')}</div></div>`;art(LIB[o[0]].art,true)}
 if(S.arrange===3){v.innerHTML=`<h1 style="position:absolute;top:58px">Library</h1>${pill}${strip()}<button id="dockinfo"></button><div id="dockwrap" class="glass"></div><div id="dock" class="rail" data-snap>${o.map((i,idx)=>`<button data-c="${i}" aria-label="${esc(LIB[i].name)}"><img class="lc" decoding="async" ${Math.abs(idx-at)<=3?'fetchpriority="high" src':'data-s'}="${LIB[i].icon}" alt=""></button>`).join('')}</div>`;
  const r=$('#dock');centre(r,at);r.addEventListener('scroll',()=>{if(!r._raf)r._raf=requestAnimationFrame(()=>{r._raf=0;swell(r,o)})},{passive:true});swell(r,o)}}
let artT,bgT;
function pickd(i,f){if(i==null||!f)return;const first=f.dataset.i==null||f.dataset.i==='';if(focus===i&&f.dataset.i==i)return;focus=i;f.dataset.i=i;clearTimeout(bgT);clearTimeout(artT);if(first){art(LIB[i].art);savePlace();artT=setTimeout(()=>need([LIB[i].id]),250)}else{bgT=setTimeout(()=>{if(focus===i&&S.mode==='library'&&S.open<0){art(LIB[i].art);savePlace()}},120);artT=setTimeout(()=>need([LIB[i].id]),260)}return true}
function spin(r,o){const g=railGeom(r);if(!g)return;const c=r.scrollLeft+g.cw/2,w=g.w||1,m0=Math.max(0,Math.min(g.n-1,Math.round((c-g.x0)/(g.step||1))));const ch=r.children,lo=Math.max(0,m0-4),hi=Math.min(g.n-1,m0+4),pLo=r._pLo??0,pHi=r._pHi??(g.n-1);for(let n=pLo;n<=pHi;n++){if(n<lo||n>hi){const e=ch[n];if(e&&e._z!==0){e._z=0;e.style.visibility='hidden'}}}for(let n=lo;n<=hi;n++){const e=ch[n];if(e._z!==1){e._z=1;e.style.visibility='';const im=e.firstChild;if(im&&!im.src&&im.dataset.s)im.src=im.dataset.s}const d=(g.x0+n*g.step-c)/w,k=Math.max(-1,Math.min(1,d));e.style.transform=`perspective(900px) translate3d(${(-k*w*.1).toFixed(1)}px,0,0) rotateY(${(-k*38).toFixed(1)}deg) scale(${(1-Math.abs(k)*.17).toFixed(3)})`;e.style.zIndex=10-Math.round(Math.abs(d)*3);e.style.opacity=(1-Math.abs(k)*.38).toFixed(3)}r._pLo=lo;r._pHi=hi;const i=o[m0],f=$('#cap');if(pickd(i,f))f.innerHTML=`<b>${esc(LIB[i].name)}</b><p class="dim">${line(LIB[i])}</p>`}
function swell(r,o){const g=railGeom(r);if(!g)return;const c=r.scrollLeft+g.cw/2,m0=Math.max(0,Math.min(g.n-1,Math.round((c-g.x0)/(g.step||1))));const ch=r.children,lo=Math.max(0,m0-6),hi=Math.min(g.n-1,m0+6),pLo=r._pLo??0,pHi=r._pHi??(g.n-1);for(let n=pLo;n<=pHi;n++){if(n<lo||n>hi){const e=ch[n];if(e&&e._z){e._z=0;e.style.transform='';e.style.zIndex=''}}}for(let n=lo;n<=hi;n++){const e=ch[n],d=g.x0+n*g.step-c;const im=e.firstChild;if(im&&!im.src&&im.dataset.s&&Math.abs(d)<520)im.src=im.dataset.s;const a=Math.min(1,Math.abs(d)/150),k=Math.cos(a*Math.PI/2)**2,push=Math.sign(d)*Math.sin(a*Math.PI/2)*34;e._z=1;e.style.transform=`translate3d(${push.toFixed(1)}px,0,0) scale(${(1+.78*k).toFixed(3)})`;e.style.zIndex=Math.round(k*10)}r._pLo=lo;r._pHi=hi;const i=o[m0],f=$('#dockinfo'),g0=LIB[i];if(pickd(i,f))f.innerHTML=`${lg(g0)}<p>${line(g0)}</p>`}
/* ---- one game ---- */
const BACK=`<button id="back" class="glass pill" aria-label="Back"><svg width="12" height="20" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M10 2L2 10l8 8"/></svg></button>`;
function detail(){if(S.open>=0&&LIB[S.open])libSheet(S.open)}
/* ---- sheet with cover-expanding FLIP transition ---- */
let sheetOrigin=null,sheetCloseT=0;
function sheet(t,rows,foot='',tall=false,fromEl=null){
 clearTimeout(sheetCloseT);
 const sh=$('#sheet'),rw=$('#rows'),wasOpen=document.body.classList.contains('sheet');
 sh.classList.remove('morph-open','morph-close');
 document.body.classList.toggle('tall',tall);$('#foot').innerHTML=foot;$('#st').textContent=t;rw.innerHTML=rows;rw.scrollTop=0;
 const srcEl=fromEl?(fromEl.querySelector?.('img')||fromEl):null;
 const rect=srcEl&&!wasOpen?srcEl.getBoundingClientRect():null;
 if(rect&&rect.width>20&&rect.height>20){
  sheetOrigin=rect;
  sh.style.transition='none';sh.style.transform='none';sh.style.opacity='0';
  document.body.classList.add('sheet');
  const dst=sh.getBoundingClientRect();
  const dx=((rect.left+rect.width/2)-(dst.left+dst.width/2))*0.34,dy=((rect.top+rect.height/2)-(dst.top+dst.height/2))*0.34;
  rw.classList.remove('card-in','card-out');rw.classList.add('card-fade');
  sh.style.transform=`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(0.84)`;
  sh.style.opacity='0';
  requestAnimationFrame(()=>{
   sh.style.transition='';sh.classList.add('morph-open');
   sh.style.transform='translate3d(0,0,0) scale(1)';sh.style.opacity='1';
   rw.classList.remove('card-fade');rw.classList.add('card-in');
  });
  sheetCloseT=setTimeout(()=>{sh.classList.remove('morph-open');sh.style.transform='';sh.style.opacity='';rw.classList.remove('card-in')},410);
 }else{
  if(!wasOpen)sheetOrigin=null;
  sh.style.transition='';sh.style.transform='';sh.style.opacity='';rw.classList.remove('card-fade','card-in','card-out');
  document.body.classList.add('sheet');
 }
 lenses();
}
function shut(dragged=false){
 clearTimeout(sheetCloseT);
 const sh=$('#sheet'),rw=$('#rows'),wasSheet=document.body.classList.contains('sheet');
 if(wasSheet&&S.open>=0){send({open:-1})}
 const rect=!dragged&&wasSheet?sheetOrigin:null;
 sheetOrigin=null;
 if(rect){
  const dst=sh.getBoundingClientRect();
  const dx=((rect.left+rect.width/2)-(dst.left+dst.width/2))*0.28,dy=((rect.top+rect.height/2)-(dst.top+dst.height/2))*0.28;
  sh.classList.remove('morph-open');
  sh.style.transform='translate3d(0,0,0) scale(1)';sh.style.opacity='1';
  requestAnimationFrame(()=>{
   sh.classList.add('morph-close');
   rw.classList.remove('card-in','card-fade');rw.classList.add('card-out');
   sh.style.transform=`translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0) scale(0.88)`;
   sh.style.opacity='0';
   document.body.classList.remove('sheet');
  });
  sheetCloseT=setTimeout(()=>{document.body.classList.remove('tall');sh.classList.remove('morph-close');sh.style.transform='';sh.style.opacity='';rw.classList.remove('card-fade','card-in','card-out')},320);
 }else if(wasSheet){
  sh.classList.remove('morph-open','morph-close');sh.style.transform='';sh.style.opacity='';rw.classList.remove('card-fade','card-in','card-out');
  document.body.classList.remove('sheet');
  sheetCloseT=setTimeout(()=>{if(!document.body.classList.contains('sheet'))document.body.classList.remove('tall')},460);
 }else{
  sh.classList.remove('morph-open','morph-close');sh.style.transform='';sh.style.opacity='';rw.classList.remove('card-fade','card-in','card-out');
  document.body.classList.remove('sheet','tall');
 }
}
const allT=()=>{const g=LIB[S.open];if(!g)return;const T=trophies(g);sheet('Trophies',`<button class="glass pill press tback-btn" id="tback">← Back to ${esc(g.name)}</button>`+[...T.filter(t=>!t.ok),...T.filter(t=>t.ok)].map(t=>`<div class="row ${t.ok?'':'no'}">${cup(t.m,24)}<div><b>${esc(t.n)}</b><small>${esc(t.d)}</small></div><em class="${t.ok?'good':'dim'}" style="font-size:14px">${t.ok?'Earned':t.r+'%'}</em></div>`).join(''),'',true)};
const allR=()=>sheet('Other regions',WISH[S.w].rows.filter(r=>r.c!=='fr-FR').map(r=>`<div class="row reg"><div><b>${REGION[r.c]||r.c}</b><small>${esc(r.t)}${r.o?`, <span class="good">${r.o}% off</span>`:''}</small></div><em style="font-weight:600">${usd(r.u)}</em></div>`).join(''));
/* ---- wishlist ---- */
function wish(){const v=$('#tab-wishlist'),dots='<svg width="20" height="6" fill="#fff" aria-hidden="true"><circle cx="3" cy="3" r="2.200"/><circle cx="10" cy="3" r="2.200"/><circle cx="17" cy="3" r="2.200"/></svg>',more=`<button id="more" class="glass pill round" aria-label="More">${dots}</button>`,g=WISH[S.w];
 v._w=S.w;
 if(!g)return v.innerHTML=`<h1 style="position:absolute;top:58px">Wishlist</h1>${more}<div class="stage"><h2 style="padding:0;font-size:30px">Your wishlist is empty</h2><p class="dim" style="margin:10px 0 18px;font-size:17px">Add a game to see its price in every region.</p><button class="full press" data-addgame>Add a game</button></div>`;
 art(g.art);need(WISH.map(x=>x.id));
 v.innerHTML=`<h1 style="position:absolute;top:58px">Wishlist</h1>${WISH.length>1?'<button id="together" class="glass pill">Buy together</button>':''}${more}<div class="stage" id="ws"><div class="wi">${wishInfo(g)}</div>
 <div id="pick" class="glass rail" role="listbox" aria-label="Wishlist games"><i class="pblob" aria-hidden="true"></i>${WISH.map((x,i)=>`<button role="option" data-w="${i}" aria-selected="${i===S.w}" aria-label="${esc(x.name)}"><img src="${x.icon}" alt=""></button>`).join('')}<button class="add" data-addgame aria-label="Add a game">+</button></div></div>`;initPickScrub();nearWish()}
function wishInfo(g){const f=g.rows.find(r=>r.c==='fr-FR');return `${lg(g)}<div class="price">${f?esc(f.t):'Not sold'}</div><p style="font-size:17px;margin-top:10px">${f?.o?`<span class="good">${f.o}% off</span> in France${f.e?' until '+new Date(f.e).toLocaleDateString('en-GB',{day:'numeric',month:'long'}):''}`:f?'In France, no discount yet':'Not sold in France'}</p>
 <div class="btns"><button class="glass pill press" id="bell" aria-pressed="${!!g.bell}">${g.bell?'Alert on':'Alert me'}</button><button class="glass pill press" id="reg">Other regions</button><button class="glass pill press" id="got">I bought it</button></div>`}

/* ---- PS Plus ---- */
let groups={};const bare=s=>s.replace(/[™®©]/g,'').replace(/[’']/g,"'").trim();
const top_first=l=>[...l].sort((a,b)=>(SC()[b.id]||0)-(SC()[a.id]||0));
function sorted(){const rated=S.plusSort==='score';if(groups[S.plusSort])return groups[S.plusSort];const by={};PLUS.extra.forEach(g=>{const w=bare(g.name).split(/[\s:]+/);if(/^(the|a|an)$/i.test(w[0])||w.length<2)return;const k=w.slice(0,2).join(' ').toLowerCase();(by[k]||(by[k]=[])).push(g)});
 const big=Object.values(by).filter(l=>l.length>=4).sort((a,b)=>b.length-a.length),used=new Set(big.flat()),az={};
 PLUS.extra.forEach(g=>{if(used.has(g))return;const c=bare(g.name)[0].toUpperCase().normalize('NFD')[0],k=/[A-Z]/.test(c)?c:'0 to 9';(az[k]||(az[k]=[])).push(g)});
 const title=l=>{const n=bare(l[0].name).split(/[\s:]+/).slice(0,2).join(' ');return n===n.toUpperCase()?n.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()):n};
 if(rated){const avg=l=>{const n=l.map(g=>SC()[g.id]).filter(Boolean);return n.length?n.reduce((a,b)=>a+b,0)/n.length:0},left=top_first(PLUS.extra.filter(g=>!used.has(g))),band=(a,b)=>left.filter(g=>{const n=SC()[g.id];return n&&n>=a&&n<b});
  return groups.score={big:big.sort((a,b)=>avg(b)-avg(a)).map(l=>[title(l),top_first(l)]),rest:[['Outstanding',band(90,101),'90 and up'],['Great',band(80,90),'80 to 89'],['Good',band(70,80),'70 to 79'],['Mixed',band(1,70),'Below 70'],['No score yet',left.filter(g=>!SC()[g.id])]].filter(x=>x[1].length)}}
 const rest=[];let run=null;Object.keys(az).sort().forEach(k=>{if(k==='0 to 9')return rest.push([k,az[k]]);if(run&&run[1].length<6){run[0]=run[0][0]+' to '+k;run[1]=[...run[1],...az[k]]}else rest.push(run=[k,az[k]])});
 const z=rest.at(-1);if(z[1].length<6&&rest.length>1){rest.pop();const p=rest.at(-1);p[0]=p[0][0]+' to '+z[0].at(-1);p[1]=[...p[1],...z[1]]}
 return groups.az={big:big.map(l=>[title(l),l]),rest}}
const pc=(g,c,eager)=>`<button class="${c} press" data-p="${g.id}"><img class="c" decoding="async" ${c==='cell'||eager?'src':'data-s'}="${g.img}?w=300" alt=""><span class="nm two">${esc(bare(g.name))}</span>${S.plusSort==='score'&&SC()[g.id]?`<span class="sub" aria-label="Metascore ${SC()[g.id]}">${SC()[g.id]}</span>`:''}</button>`;
function plus(){if(!PLUS.extra.length)return $('#tab-plus').innerHTML='<div class="page"><h1>PS Plus</h1><p class="dim" style="padding:20px var(--pad)">Loading PS Plus in Ukraine...</p></div>';art((pick()||{}).art||PLUS.month[0]?.img+'?w=600',true);
 const rail=([t,l,n],i)=>`<section class="shelf"${i?'':' style="margin-top:20px"'}><h2>${esc(t)}</h2>${n?`<p class="dim" style="padding:2px var(--pad) 0;font-size:15px">${n}</p>`:''}<div class="rail">${l.map((g,j)=>pc(g,'sq',i<2&&j<5)).join('')}</div></section>`,G2=sorted();
 $('#tab-plus').innerHTML=`<div class="page"><h1>PS Plus</h1><div id="pw">${pickCard()}</div><label class="glass find" style="margin-top:22px"><svg width="18" height="18" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" aria-hidden="true"><circle cx="7.500" cy="7.500" r="5.500"/><path d="M12 12l4.500 4.500"/></svg><input id="q" type="search" placeholder="Find a game" aria-label="Find a game" autocomplete="off"></label><div id="res" hidden></div><div id="browse"><section class="shelf"><h2>Free this month</h2><div id="month" class="rail" data-snap>${PLUS.month.map(g=>`<button data-p="${g.id}"><img src="${g.img}?w=600" alt=""><span class="nm">${esc(bare(g.name))}</span></button>`).join('')}</div></section><section class="shelf" style="margin-top:40px"><div style="display:flex;align-items:center;justify-content:space-between;padding-right:var(--pad)"><h2 style="font-size:26px;font-weight:700">PS Plus Extra</h2><button id="ps" class="glass pill" aria-haspopup="menu">${PSORT.find(p=>p[0]===S.plusSort)[1]}${DOWN}</button></div><p class="dim" style="padding:2px var(--pad) 0;font-size:15px">${PLUS.extra.length} games in Ukraine${S.plusSort==='score'?'. Metascores via Deku Deals':''}</p></section>${G2.rest.map(rail).join('')}<section class="shelf" style="margin-top:46px"><h2 style="font-size:26px;font-weight:700">Game series</h2><p class="dim" style="padding:2px var(--pad) 0;font-size:15px">Whole franchises in PS Plus Extra</p></section>${G2.big.map(rail).join('')}</div></div>`;
 $('#q').oninput=e=>{const q=e.target.value.trim().toLowerCase(),l=q?[...PLUS.month,...PLUS.extra].filter(g=>bare(g.name).toLowerCase().includes(q)):[];if(S.plusSort==='score')l.sort((a,b)=>(SC()[b.id]||0)-(SC()[a.id]||0));$('#res').hidden=!q;$('#browse').hidden=$('#pw').hidden=!!q;if(q)$('#tab-plus .page').scrollTop=0;$('#res').innerHTML=l.length?`<div class="grid">${l.slice(0,60).map(g=>pc(g,'cell')).join('')}</div>`:'<p class="dim" style="padding:28px var(--pad);font-size:17px">No PS Plus game with that name.</p>'}}

let drawn={library:'',wishlist:'',plus:''},lastv={library:'',wishlist:'',plus:''},lastPick='',restoredScroll={};
const tabEl=(m=S.mode)=>$('#tab-'+m);
function tabKey(m){
 if(m==='library')return ['library',S.arrange,sort,NEXT.map(x=>x.id).join(),LIB.map(g=>g.id+':'+(g.fin?1:0)+':'+Math.floor(g.s/60)+':'+g.got+':'+(g.logo?1:0)).join('|')].join(';');
 if(m==='wishlist')return ['wishlist',WISH.map(g=>g.id+':'+(g.bell?1:0)+':'+(g.rows[0]?.t||'')+':'+(g.logo?1:0)).join('|')].join(';');
 return ['plus',S.plusSort,PLUS.extra.length,Object.keys(SCORE).length].join(';');
}
function render(force,keep){unmenu();if(S.mode!=='plus')PV=false;const deep=PV,v=S.mode+(S.mode==='library'?S.arrange:S.plusSort),key=tabKey(S.mode);
 const cameFrom=document.querySelector('#view .tab.active')?.id.slice(4),moved=cameFrom&&cameFrom!==S.mode;if(moved)lighten(cameFrom);
 for(const m of['wishlist','library','plus']){const p=$('#tab-'+m),on=m===S.mode;p.classList.toggle('active',on);p.classList.toggle('before',TABS.findIndex(t=>t[0]===m)<TABS.findIndex(t=>t[0]===S.mode));p.inert=!on;p.setAttribute('aria-hidden',on?'false':'true')}
 const pane=tabEl();
 if(force===true||force===S.mode||key!==drawn[S.mode]){
  const oldPage=pane.querySelector('.page'),y=v===lastv[S.mode]&&oldPage?oldPage.scrollTop:0;
  drawn[S.mode]=key;lastv[S.mode]=v;if(!keep)shut();({library,wishlist:wish,plus})[S.mode]();
  const pg=pane.querySelector('.page');if(pg){if(y)pg.scrollTop=y;else if(!restoredScroll[S.mode]&&savedScroll?.[S.mode]){pg.scrollTop=savedScroll[S.mode];restoredScroll[S.mode]=true}}
  if(S.mode==='plus')lastPick=pickKey();
  pane.querySelectorAll('.rail').forEach(r=>{if(r.id!=='car'&&r.id!=='dock')fill(r)});
 }else if(S.mode==='plus'){const pkK=pickKey();if(pkK!==lastPick){lastPick=pkK;const pw=$('#tab-plus #pw');if(pw)pw.innerHTML=pickCard()}}
 else if(S.mode==='wishlist'&&$('#tab-wishlist')._w!==S.w&&WISH[S.w]){const g=WISH[S.w];$('#tab-wishlist .wi').innerHTML=wishInfo(g);$('#tab-wishlist')._w=S.w;document.querySelectorAll('#pick [data-w]').forEach(b=>b.setAttribute('aria-selected',+b.dataset.w===S.w));placePickBlob(S.w)}
 {const g=pane.querySelector('.page');if(g)atTop(g)}if(moved){lighten(S.mode);unlighten(S.mode)}
 document.body.classList.toggle('deep',deep);
 if(PV){pickFull();$('#detail').dataset.g=-1;const p=pick();if(p){if(!SEEN.has(p.art)&&p.icon)art(p.icon,true,true);art(p.art,false)}}
 else{$('#detail').dataset.g=-1;$('#detail').dataset.k='';if(S.mode==='wishlist'&&WISH[S.w])art(WISH[S.w].art,false);else if(S.mode==='plus')art((pick()||{}).art||PLUS.month[0]?.img+'?w=600',true);else if(S.mode==='library'&&LIB.length){if(S.arrange===0||S.arrange===3)focus!=null&&LIB[focus]&&art(LIB[focus].art,false);else art(LIB[order()[0]].art,true)}if(S.mode==='library'&&S.open>=0&&LIB[S.open]&&!document.body.classList.contains('sheet'))libSheet(S.open)}
 $$('#tabs button').forEach((b,i)=>{const on=b.dataset.m===S.mode;on?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current');if(on&&!$('#tabs').classList.contains('scrub'))$('#tabs .blob').style.transform=`translateX(${i*100}%)`});lenses()}
function warmTab(m){
 if(m===S.mode)return;
 const key=tabKey(m);if(key===drawn[m])return;
 const pane=tabEl(m),v=m+(m==='library'?S.arrange:S.plusSort);
 const oldPage=pane.querySelector('.page'),y=v===lastv[m]&&oldPage?oldPage.scrollTop:0;
 bgWarming=true;
 try{
  drawn[m]=key;lastv[m]=v;({library,wishlist:wish,plus})[m]();
  const pg=pane.querySelector('.page');if(pg){if(y)pg.scrollTop=y;else if(!restoredScroll[m]&&savedScroll?.[m]){pg.scrollTop=savedScroll[m];restoredScroll[m]=true}}
  if(m==='plus'){lastPick=pickKey();if(pk)loadInfo(pk.now.id)}
  pane.querySelectorAll('.rail').forEach(r=>{if(r.id!=='car'&&r.id!=='dock'&&r.id!=='pick')fill(r)});
 }finally{bgWarming=false}
}
let warmT=0;
function warmOtherTabs(delay=650){
 clearTimeout(warmT);
 warmT=setTimeout(()=>{
  const others=['wishlist','library','plus'].filter(m=>m!==S.mode);
  const run=i=>{
   if(i>=others.length){
    if(PLUS.month?.length)PLUS.month.slice(0,3).forEach((g,k)=>setTimeout(()=>loadInfo(g.id),1200+k*700));
    return;
   }
   warmTab(others[i]);
   setTimeout(()=>run(i+1),550);
  };
  run(0);
 },delay);
}
const openG=(i,el)=>{if(i==null||!LIB[i])return;focus=i;send({open:i});libSheet(i,el)},back=()=>{if(PV){PV=false;savePlace();render()}else shut()};
/* ---- touch, mouse and trackpad ---- */
let P=null,moved=false;
document.addEventListener('pointerdown',e=>{moved=false;if(e.button||e.target.closest('#tabs,#pick'))return;const t=e.target;P={at:e.timeStamp,x:e.clientX,y:e.clientY,t,mouse:e.pointerType==='mouse',id:e.pointerId,v:0,lx:e.clientX,ly:e.clientY,lt:e.timeStamp,rail:t.closest('.rail'),page:t.closest('.page,#rows'),grab:t.closest('#grab')&&!t.closest('#shut')};P.sl=P.rail?.scrollLeft;P.st=P.page?.scrollTop;
 const qc=t.closest('.qc');if(qc&&NEXT.length>1)P.hold=setTimeout(()=>{if(P&&!moved){P.held='q';moved=true;P.qc=qc;P.ox=qc.offsetLeft;P.oy=qc.offsetTop;qc.classList.add('lift');qc.style.transform='scale(1.1)'}},300);
 if(t.closest('#ban'))P.ban=true;
 const c=t.closest('#gp .cell');if(c)P.hold=setTimeout(()=>{if(P&&!moved){P.held=true;moved=true;$('#gp').classList.add('holding');swellGrid(P.x,P.y)}},300)});
document.addEventListener('pointermove',e=>{if(!P||e.pointerId!==P.id)return;const dx=e.clientX-P.x,dy=e.clientY-P.y;if(P.held==='q')return dragQ(e);if(P.held)return swellGrid(e.clientX,e.clientY);
 if(!P.ax){if(Math.hypot(dx,dy)<7)return;P.ax=Math.abs(dx)>Math.abs(dy)?'x':'y';moved=true;clearTimeout(P.hold)}
 if(P.ban){if(dy<0){$('#ban').style.transform=`translateY(${dy}px)`}return}
 if(P.grab){$('#sheet').style.transition='none';$('#sheet').style.transform=`translateY(${Math.max(0,dy)}px)`;return}
 if(!P.mouse)return;const dt=Math.max(1,e.timeStamp-P.lt);
 if(P.ax==='x'&&P.rail){P.rail.classList.add('drag');P.rail.scrollLeft=P.sl-dx;P.v=.6*P.v+.4*(P.lx-e.clientX)/dt}else if(P.ax==='y'&&P.page){P.page.classList.add('drag');P.page.scrollTop=P.st-dy;P.v=.6*P.v+.4*(P.ly-e.clientY)/dt}
 P.lx=e.clientX;P.ly=e.clientY;P.lt=e.timeStamp});
function up(e){if(!P)return;clearTimeout(P.hold);const p=P,dx=e.clientX-p.x,dy=e.clientY-p.y;P=null;
 if(p.held==='q'){p.qc.classList.remove('lift');p.qc.style.transform='';const ids=$$('.qc').map(x=>x.dataset.qs);const was=NEXT.map(x=>x.id);if(ids.join()!==was.join()){setQ(ids);sendOrder(was,ids)}qSheet(p.qc.dataset.qs);return}
 if(p.ban&&p.ax){dy<-18?unban():$('#ban').style.transform='';return}
 if(p.held){$('#gp')?.classList.remove('holding');$$('#gp .cell').forEach(c=>{c.style.zIndex='';c.children[0].style.transform=''});return}
 if(p.grab){$('#sheet').style.transition='';dy>90?shut(true):$('#sheet').style.transform='';return}
 if(p.mouse&&p.ax==='x'&&p.rail){const r=p.rail,lim=r.id==='car'?r.children[0].offsetWidth*.45:r.id==='dock'?190:480,to=r.scrollLeft+Math.max(-lim,Math.min(lim,p.v*190));if('snap'in r.dataset&&r.id!=='month'){const c=to+r.clientWidth/2;let b=0,m=1e9;[...r.children].forEach((x,i)=>{const d=Math.abs(x.offsetLeft+x.offsetWidth/2-c);if(d<m){m=d;b=i}});centre(r,b,true)}else r.scrollTo({left:to,behavior:'smooth'});let done=0;const free=()=>{if(!done++)r.classList.remove('drag')};r.addEventListener('scrollend',free,{once:true});setTimeout(free,600);return}
 if(p.mouse&&p.ax==='y'&&p.page){p.page.classList.remove('drag');p.page.scrollBy({top:p.v*190,behavior:'smooth'});return}
 if(p.ax==='x'&&!p.rail&&Math.abs(dx)>50){if(S.mode==='wishlist'&&p.t.closest('#ws,#view')&&!p.t.closest('#sheet')){const n=S.w+(dx<0?1:-1);if(n>=0&&n<WISH.length){swapWish(n)}}else if((PV||S.mode==='library'&&S.open>=0)&&dx>70&&!p.t.closest('#sheet'))back();else if(S.mode==='library'&&S.arrange===3&&S.open<0){const r=$('#dock'),n=mid(r)+(dx<0?1:-1);centre(r,n,true)}}}
document.addEventListener('pointerup',up);document.addEventListener('pointercancel',e=>{if(P&&!P.held)up({clientX:P.x,clientY:P.y})});
document.addEventListener('touchmove',e=>{if(P?.held||P?.grab||P?.ban)e.preventDefault()},{passive:false});document.addEventListener('contextmenu',e=>{if(e.target.closest('.cell'))e.preventDefault()});
document.addEventListener('dragstart',e=>e.preventDefault());
function dragQ(e){const el=P.qc,box=el.parentNode,b=box.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let near=null,m=1e9;[...box.children].forEach(c=>{const d=Math.hypot(c.offsetLeft-box.offsetLeft+c.offsetWidth/2-x,c.offsetTop-box.offsetTop+c.offsetHeight/2-y);if(d<m){m=d;near=c}});
 if(near!==el){const k=[...box.children];k.indexOf(near)>k.indexOf(el)?near.after(el):near.before(el)}
 el.style.transform=`translate(${x-(el.offsetLeft-box.offsetLeft+el.offsetWidth/2)}px,${y-(el.offsetTop-box.offsetTop+el.offsetHeight/2)}px) scale(1.1)`}
function swellGrid(x,y){$$('#gp .cell').forEach(c=>{const im=c.children[0],b=c.getBoundingClientRect(),cx=b.left+b.width/2,cy=b.top+b.width/2,d=Math.hypot(cx-x,cy-y),k=Math.cos(Math.min(1,d/210)*Math.PI/2)**2,left=cx<innerWidth/2;im.style.transformOrigin=(left?'12%':'88%')+' 50%';im.style.transform=`scale(${.92+.4*k})`;c.style.zIndex=Math.round(k*20)})}
let wl=0;addEventListener('wheel',e=>{if(Math.abs(e.deltaX)<18||Math.abs(e.deltaX)<Math.abs(e.deltaY)||S.mode!=='wishlist'||e.timeStamp-wl<650||document.body.classList.contains('sheet'))return;wl=e.timeStamp;const n=S.w+(e.deltaX>0?1:-1);if(n>=0&&n<WISH.length){swapWish(n)}},{passive:true});
document.addEventListener('click',e=>{if(moved){moved=false;e.preventDefault();return}const q=s=>e.target.closest(s);let b;
 if(extra(e,q))return;if(b=q('[data-add]')){addQ(b.dataset.add);if(b.hasAttribute('data-sheet'))b.textContent='In Play next'}
 else if(q('[data-another]'))pickDo('another');else if(q('[data-pknext]'))pickDo('next');
 else if(q('#pc')){PV=true;savePlace();render()}
 else if(b=q('[data-q]'))qSheet(b.dataset.q);
 else if(b=q('[data-qs]'))qSheet(b.dataset.qs);
 else if(b=q('[data-qa]'))qAct(b.dataset.qa);
 else if(b=q('[data-p]'))plusSheet(b.dataset.p,b);
 else if(q('#together')){B={sel:new Set([S.w]),reg:null,list:false};basket()}
 else if(b=q('[data-b]')){const i=+b.dataset.b;B.sel.has(i)?B.sel.delete(i):B.sel.add(i);basket()}
 else if(q('[data-blist]')){B.list=true;basket()}
 else if(b=q('[data-bc]')){B.reg=b.dataset.bc===totals()[0].c?null:b.dataset.bc;B.list=false;basket()}
 else if(b=q('[data-v]')){const a=+b.dataset.v;unmenu();store.set('view',a);send({arrange:a});render()}
 else if(b=q('[data-ps]')){send({plusSort:b.dataset.ps});render()}
 else if(q('#mscrim'))unmenu();
 else if(b=q('#vw'))menu(b,VIEWS.map((v,i)=>`<button role="menuitemradio" aria-checked="${i===S.arrange}" data-v="${i}">${svg(v[1])}${v[0]}${CHECK}</button>`).join(''),true);
 else if(b=q('#ps'))menu(b,PSORT.map(p=>`<button role="menuitemradio" aria-checked="${p[0]===S.plusSort}" data-ps="${p[0]}">${p[1]}${CHECK}</button>`).join(''),true);
 else if(b=q('[data-m]')){send({mode:b.dataset.m,open:-1});render()}
 else if(q('#sort')){sort=(sort+1)%3;focus=null;savePlace();render()}
 else if(b=q('[data-o]'))openG(+b.dataset.o,b);
 else if(b=q('[data-c]')){const r=b.parentNode,i=[...r.children].indexOf(b);i===mid(r)?openG(+b.dataset.c,b):centre(r,i,true)}
 else if(q('#dockinfo'))openG(focus,$('#dock')?.children[mid($('#dock'))]||q('#dockinfo'));else if(q('#back'))back();else if(q('#all'))allT();else if(q('#tback'))libSheet(S.open);else if(q('#fin'))finish(LIB[S.open]);else if(q('#shut')||q('#scrim'))shut();
 else if(b=q('#pick [data-w]')){swapWish(+b.dataset.w)}
 else if(q('#reg'))allR();});
addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.contains('menu')?unmenu():document.body.classList.contains('sheet')?shut():(PV||S.open>=0)&&back()});
/* ---- pictures: kept, fetched ahead of your finger, and shown at once when cached ---- */
const SEEN=new Set(),wake=i=>{if(i&&!i.getAttribute('src')&&i.dataset.s){i._t0=performance.now();i.src=i.dataset.s}};
// Pre-populate SEEN from the Service Worker cache so covers appear immediately after iOS closes & reopens the app.
if('caches'in window)caches.open('pics').then(b=>b.keys()).then(ks=>{ks.forEach(r=>SEEN.add(r.url));document.querySelectorAll('#view img').forEach(i=>{const u=i.getAttribute('src')||i.dataset.s;if(u&&SEEN.has(u)){wake(i);if(i.complete&&i.naturalWidth>0)i.classList.add('in','now')}})}).catch(()=>{});
document.addEventListener('load',e=>{const i=e.target;if(i.tagName==='IMG'){SEEN.add(i.src);if(i._t0&&performance.now()-i._t0<120)i.classList.add('now');i.classList.add('in')}},true);
/** Covers from one screen behind to two screens ahead. Cached geometry & high-water mark so horizontal swipes do zero layout thrashing. */
function fill(r){
 if(!r||!r.children.length)return;
 const cw=r.clientWidth;if(!cw)return;
 const sl=r.scrollLeft,a=sl-cw,b=sl+cw*3;
 if(r._fA!=null&&a>=r._fA&&b<=r._fB)return;
 r._fA=r._fA==null?a:Math.min(r._fA,a);
 r._fB=r._fB==null?b:Math.max(r._fB,b);
 const ch=r.children;
 for(let i=0;i<ch.length;i++){
  const c=ch[i];
  const x=c._x>0||i===0?(c._x??(c._x=c.offsetLeft)):(c._x=c.offsetLeft);
  if(x>b)break;
  if(x>a&&!c._woke){c._woke=1;c.querySelectorAll('img[data-s]').forEach(wake)}
 }
}
document.addEventListener('scroll',e=>{const r=e.target;if(r.classList?.contains('rail')&&r.id!=='car'&&r.id!=='dock'&&r.id!=='pick')fill(r)},{capture:true,passive:true});
function watchPage(p){if(!p||p._io)return;const io=new IntersectionObserver(E=>E.forEach(e=>{if(e.isIntersecting){fill(e.target);io.unobserve(e.target)}}),{root:p,rootMargin:'1400px 0px'});p._io=io;p.querySelectorAll('.rail').forEach(r=>io.observe(r))}
new MutationObserver(L=>{for(const m of L)for(const n of m.addedNodes){if(n.nodeType!==1)continue;const im=n.tagName==='IMG'?[n]:n.querySelectorAll('img');for(const i of im){const u=i.getAttribute('src')||i.dataset.s;if(SEEN.has(u)){wake(i);i.classList.add('in','now')}else if(i.getAttribute('src')){i._t0=performance.now();if(i.complete&&i.naturalWidth>0){SEEN.add(i.src);i.classList.add('in','now')}}}
 const p=n.classList.contains('page')?n:n.querySelector('.page');if(p)watchPage(p)}}).observe(document.body,{childList:true,subtree:true});
const readyPic=u=>!u||SEEN.has(u)?Promise.resolve():new Promise(ok=>{const i=new Image();i.onload=()=>{(i.decode?i.decode():Promise.resolve()).catch(()=>{}).then(()=>{SEEN.add(u);ok()})};i.onerror=ok;i.src=u}),pause=ms=>new Promise(r=>setTimeout(r,ms));
/** Keep every Wishlist game's backdrop <img> mounted & decoded in #bg so even the very first swipe (and after returning from PS Plus) is 0ms instant. */
const nearWish=()=>{for(const g of WISH.slice(0,8)){if(g?.art){const el=bgNode(g.art);el.decode?.().then(()=>SEEN.add(g.art),()=>{})}if(g?.logo)readyPic(g.logo)}};
/** Artwork, logo and words change together; the old artwork stays solid underneath while the new one fades in. */
let swapN=0;async function swapWish(n){const g=WISH[n];if(!g||n===S.w)return;S.w=n;const me=++swapN;savePlace();
 document.querySelectorAll('#pick [data-w]').forEach(b=>b.setAttribute('aria-selected',+b.dataset.w===n));
 const pb=$('#pick');if(pb&&!pb.classList.contains('scrub'))placePickBlob(n);
 const b=document.querySelector(`#pick [data-w="${n}"]`);if(pb&&!pb.classList.contains('scrub'))b?.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});
 const bgEl=g.art?bgNode(g.art):null;
 const bgReady=bgEl&&bgEl.complete&&bgEl.naturalWidth>0;
 const box=$('#tab-wishlist .wi');box?.classList.add('out');
 if(bgReady){art(g.art);await Promise.all([pause(135),Promise.race([readyPic(g.logo),pause(200)])])}
 else{await Promise.all([pause(135),Promise.race([Promise.all([bgEl?.decode?.().catch(()=>{}),readyPic(g.logo)]),pause(320)])]);if(me===swapN&&S.mode==='wishlist')art(g.art)}
 if(me!==swapN||S.mode!=='wishlist'||!$('#tab-wishlist .wi'))return;
 $('#tab-wishlist .wi').innerHTML=wishInfo(g);$('#tab-wishlist')._w=n;
 requestAnimationFrame(()=>requestAnimationFrame(()=>$('#tab-wishlist .wi')?.classList.remove('out')));nearWish()}
/** Background cover caching: runs gently after the app settles so it never slows visible covers on launch. */
let keptOnce=false;
function keepCovers(force){const c=navigator.serviceWorker?.controller;if(!c||navigator.connection?.saveData||(keptOnce&&!force))return;
 const urls=[...WISH.flatMap(g=>[g.art,g.logo,g.icon]),...LIB.map(g=>g.icon),...PLUS.month.map(g=>g.img+'?w=600'),...PLUS.extra.map(g=>g.img+'?w=300')].filter(Boolean);
 if(urls.length){keptOnce=true;c.postMessage({pics:urls})}}
setTimeout(()=>keepCovers(false),10000);

/* ---- Liquid Glass interactive thumb-scrubbing on bottom tab bar ---- */
(function initTabScrub(){
 const bar=$('#tabs');if(!bar)return;
 let st=null,lastClickSuppress=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function applyScrub(x){
  const r=st.rect,inner=r.width-8,slot=inner/3,raw=(x-r.left-4-slot/2)/slot;
  const clamped=clamp(raw,0,2),over=raw<0?raw*0.28:raw>2?(raw-2)*0.28:0;
  const dx=(x-st.lx),vel=clamp(dx/28,-1,1);st.lx=x;
  const blob=bar.querySelector('.blob');
  if(blob){
   const stretchX=1.08+Math.min(0.12,Math.abs(vel)*0.12),stretchY=1.12-Math.min(0.06,Math.abs(vel)*0.06);
   blob.style.transform=`translateX(${(clamped+over)*100}%) scale(${stretchX},${stretchY})`;
  }
  const shift=(clamped-1)*6+over*22;
  bar.style.transform=`translateX(${shift.toFixed(1)}px) scale(1.035)`;
  const idx=clamp(Math.round(clamped),0,2);
  bar.querySelectorAll('button').forEach((btn,i)=>btn.classList.toggle('hot',i===idx));
  if(idx!==st.idx){
   st.idx=idx;
   const mode=TABS[idx][0];
   if(S.mode!==mode){send({mode,open:-1});render()}
  }
 }
 bar.addEventListener('pointerdown',e=>{
  if(e.button)return;
  const rect=bar.getBoundingClientRect(),cur=TABS.findIndex(t=>t[0]===S.mode);
  st={id:e.pointerId,x0:e.clientX,lx:e.clientX,rect,idx:cur<0?1:cur,drag:false,btn:e.target.closest('button[data-m]')};
 });
 bar.addEventListener('pointermove',e=>{
  if(!st||e.pointerId!==st.id)return;
  if(!st.drag&&Math.abs(e.clientX-st.x0)>6){
   st.drag=true;bar.classList.add('scrub');document.body.classList.add('scrub-tabs');
   try{bar.setPointerCapture(e.pointerId)}catch{}
  }
  if(st.drag){e.preventDefault();applyScrub(e.clientX)}
 });
 function end(e){
  if(!st||e.pointerId!==st.id)return;
  const wasDrag=st.drag,idx=st.idx,tapBtn=st.btn;st=null;
  bar.classList.remove('scrub');document.body.classList.remove('scrub-tabs');
  bar.style.transform='';
  bar.querySelectorAll('button').forEach(b=>b.classList.remove('hot'));
  const blob=bar.querySelector('.blob');
  if(wasDrag){
   lastClickSuppress=Date.now();
   if(blob)blob.style.transform=`translateX(${idx*100}%)`;
   const mode=TABS[idx][0];
   if(S.mode!==mode){send({mode,open:-1});render()}
  }else if(e.type==='pointerup'){
   const btn=e.target.closest?.('button[data-m]')||tapBtn;
   const mode=btn?.dataset?.m;
   if(mode){
    lastClickSuppress=Date.now();
    if(S.mode!==mode||S.open>=0||PV){PV=false;send({mode,open:-1});render()}
   }
  }
 }
 bar.addEventListener('pointerup',end);
 bar.addEventListener('pointercancel',end);
 bar.addEventListener('click',e=>{if(Date.now()-lastClickSuppress<350){e.stopPropagation();e.preventDefault()}},true);
})();

/* ---- Liquid Glass interactive thumb-scrubbing on Wishlist games bar (#pick) ---- */
function placePickBlob(idx,instant){
 const bar=$('#pick');if(!bar)return;
 const blob=bar.querySelector('.pblob'),btn=bar.querySelector(`button[data-w="${idx}"]`);
 if(!blob||!btn)return;
 const x=btn.offsetLeft-10;
 if(instant){blob.style.transition='none';blob.style.transform=`translateX(${x}px)`;requestAnimationFrame(()=>{blob.style.transition=''})}
 else blob.style.transform=`translateX(${x}px)`;
}
function initPickScrub(){
 const bar=$('#pick');if(!bar)return;
 placePickBlob(S.w,true);
 if(bar._scrubBound)return;
 bar._scrubBound=true;
 let st=null,lastClickSuppress=0;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 function applyScrub(x){
  const btns=[...bar.querySelectorAll('button[data-w]')];
  if(!btns.length)return;
  const maxIdx=btns.length-1,base=btns[0].offsetLeft-10;
  const step=btns.length>1?(btns[1].offsetLeft-btns[0].offsetLeft):68;
  const firstCenter=btns[0].offsetLeft+btns[0].offsetWidth/2;
  const localX=x-st.rect.left+bar.scrollLeft;
  const raw=maxIdx>0?(localX-firstCenter)/step:0;
  const clamped=clamp(raw,0,maxIdx),over=raw<0?raw*0.28:raw>maxIdx?(raw-maxIdx)*0.28:0;
  const dx=x-st.lx,vel=clamp(dx/24,-1,1);st.lx=x;
  const blob=bar.querySelector('.pblob');
  if(blob){
   const stretchX=1.1+Math.min(0.14,Math.abs(vel)*0.14),stretchY=1.12-Math.min(0.07,Math.abs(vel)*0.07);
   blob.style.transform=`translateX(${(base+(clamped+over)*step).toFixed(1)}px) scale(${stretchX.toFixed(3)},${stretchY.toFixed(3)})`;
  }
  const midIdx=maxIdx/2,lean=maxIdx>0?((clamped-midIdx)/Math.max(0.5,midIdx))*6:0;
  bar.style.transform=`translateX(${(lean+over*20).toFixed(1)}px) scale(1.045)`;
  const idx=clamp(Math.round(clamped),0,maxIdx);
  btns.forEach((b,i)=>b.classList.toggle('hot',i===idx));
  if(bar.scrollWidth>bar.clientWidth){
   const edge=x-st.rect.left;
   if(edge<44)bar.scrollLeft-=10;else if(edge>st.rect.width-44)bar.scrollLeft+=10;
  }
  if(idx!==st.idx){st.idx=idx;swapWish(idx)}
 }
 bar.addEventListener('pointerdown',e=>{
  if(e.button||e.target.closest('[data-addgame]'))return;
  const rect=bar.getBoundingClientRect();
  st={id:e.pointerId,x0:e.clientX,lx:e.clientX,rect,idx:S.w,drag:false,btn:e.target.closest('button[data-w]')};
 });
 bar.addEventListener('pointermove',e=>{
  if(!st||e.pointerId!==st.id)return;
  if(!st.drag&&Math.abs(e.clientX-st.x0)>6){
   st.drag=true;bar.classList.add('scrub');
   try{bar.setPointerCapture(e.pointerId)}catch{}
  }
  if(st.drag){e.preventDefault();applyScrub(e.clientX)}
 });
 function end(e){
  if(!st||e.pointerId!==st.id)return;
  const wasDrag=st.drag,idx=st.idx,tapBtn=st.btn;st=null;
  bar.classList.remove('scrub');
  bar.style.transform='';
  bar.querySelectorAll('button').forEach(b=>b.classList.remove('hot'));
  if(wasDrag){
   lastClickSuppress=Date.now();
   placePickBlob(idx);
   if(S.w!==idx)swapWish(idx);
  }else if(e.type==='pointerup'){
   const btn=e.target.closest?.('button[data-w]')||tapBtn;
   if(btn&&btn.dataset.w!=null){
    lastClickSuppress=Date.now();
    const n=+btn.dataset.w;
    if(S.w!==n)swapWish(n);else placePickBlob(n);
   }
  }
 }
 bar.addEventListener('pointerup',end);
 bar.addEventListener('pointercancel',end);
 bar.addEventListener('click',e=>{if(Date.now()-lastClickSuppress<350){e.stopPropagation();e.preventDefault()}},true);
}

/* ---- changing tabs moves only what is on the screen ---- */
let lightN=0;
/** Rows outside the screen are left out. Covers keep their pictures; nothing is unloaded. */
function lighten(m){const p=$('#tab-'+m),pg=p?.querySelector('.page');if(!pg)return;const h=innerHeight,L=[...pg.querySelectorAll('.shelf,.cell')].map(e=>[e,e.getBoundingClientRect()]);
 for(const[e,r]of L)e.classList.toggle('away',r.height>0&&(r.bottom<-40||r.top>h+40))}
/** Back again, a few rows at a time, the nearest first. */
function unlighten(m,now){const p=$('#tab-'+m);if(!p)return;const L=[...p.querySelectorAll('.away')],me=++lightN;if(now)return L.forEach(e=>e.classList.remove('away'));if(!L.length)return;
 const h=innerHeight,near=e=>{const r=e.getBoundingClientRect();return Math.min(Math.abs(r.top-h),Math.abs(r.bottom))},Q=L.map(e=>[near(e),e]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
 const step=()=>{if(me!==lightN||S.mode!==m)return;Q.splice(0,3).forEach(e=>e.classList.remove('away'));if(Q.length)setTimeout(step,16)};setTimeout(step,440)}
for(const t of['pointerdown','wheel'])document.addEventListener(t,e=>{if(e.target.closest?.('#view .tab.active'))unlighten(S.mode,true)},{capture:true,passive:true});
const atTop=p=>p.classList.toggle('top',p.scrollTop<3);
document.addEventListener('scroll',e=>{const p=e.target;if(p.classList?.contains('page')){atTop(p);if(p.closest('.tab.active')?.querySelector('.away'))unlighten(S.mode,true)}},{capture:true,passive:true});

/* ---- real data ---- */
window.lenses=()=>{};
function told(t){$('#told')?.remove();const d=document.createElement('div');d.id='told';d.className='glass';d.setAttribute('role','status');d.textContent=t;document.body.append(d);clearTimeout(told.t);told.t=setTimeout(()=>d.remove(),3400)}
const FIN=g=>`<button class="glass pill press" id="fin" style="width:100%;justify-content:center;margin-top:12px;height:48px">${isFin(g)?'Move back to Keep playing':'Mark as finished'}</button>`;
const emptyLib=()=>`<div class="stage"><h2 style="padding:0;font-size:30px">Your games appear here</h2><p class="dim" style="margin:10px 0 18px;font-size:17px">${link?'Connect play time to bring in every game you have played.':'Connect your tracker first.'}</p><button class="full press" data-play>${link?'Connect play time':'Connect'}</button></div>`;
const keepMine=()=>{mine.next=NEXT.map(x=>({...x}));store.set('mine',mine)};
/** Sent to the Mac through the script. When there is no internet it waits on the phone. */
let outbox=store.get('outbox')||[],posting=false;
async function post(){if(posting||!link)return;posting=true;while(outbox.length){try{await call('tap',outbox[0])}catch(e){if(!/Bad request/.test(e.message))break}outbox.shift();store.set('outbox',outbox)}posting=false}
function tapped(what,id,g){const t={do:what,id:String(id),n:g?.name||'',i:g?.img||''};outbox.push(t);store.set('outbox',outbox);mine.taps=[...(mine.taps||[]),{...t,t:Date.now()}];store.set('mine',mine);post()}
const sendOrder=(was,ids)=>{const g=i=>G(i);[...ids].reverse().forEach(i=>tapped('front',i,g(i)))};
function begun(g){const L=(store.get('begun')||[]).filter(x=>x.id!==g.id);L.unshift({id:g.id,name:g.name,icon:g.icon,art:g.art,logo:g.logo,l:Date.now()});store.set('begun',L.slice(0,20));build()}
function factVals(g,i){const loading=!i,score=g.score?`${g.score} / 100`:'No score',h=i?.hours,s=h&&(h[0]||h[1]||h[2]||h[3]),time=s?hrs(s):loading?null:'—',size=i?.gb?`${i.gb>=10?Math.round(i.gb):i.gb.toFixed(1)} GB${i.on?' · '+i.on:''}`:loading?null:'—',type=i?.type?i.type:loading?null:'—';return{score,time,size,type}}
function factsGrid(g,i){const v=factVals(g,i),cell=(k,val,key,w)=>`<div class="fcell"><small>${k}</small><b${key?` data-fg="${key}"`:''}>${val!=null?esc(val):`<span class="skel" style="width:${w}%"></span>`}</b></div>`;return `<div class="fgrid" data-fid="${g.id}">${cell('Metacritic',v.score,'',60)}${cell('Time to finish',v.time,'time',64)}${cell('Size',v.size,'size',56)}${cell('Type',v.type,'type',78)}</div>`}
function patchInfo(id){const g=G(id),i=infos[id];if(!g||!i)return;const v=factVals(g,i);document.querySelectorAll(`.fgrid[data-fid="${id}"]`).forEach(grid=>{for(const k of['time','size','type']){const b=grid.querySelector(`[data-fg="${k}"]`);if(!b)continue;const next=v[k]||'—';if(b.textContent!==next||b.querySelector('.skel')){b.innerHTML=`<span class="reveal">${esc(next)}</span>`}}});document.querySelectorAll(`.psdesc-wrap[data-fdesc="${id}"]`).forEach(wrap=>{const p=wrap.querySelector('.psdesc'),txt=wrap.dataset.short?short(i.text||''):(i.text||'');if(p&&txt){p.textContent=txt;requestAnimationFrame(()=>wrap.classList.add('open'))}})}
function tpExtraHtml(g){const T=trophies(g),n=T.find(t=>!t.ok&&t.m!=='p');if(!T.length&&g.got!==g.of)return'';return `<div class="next">${n?`${cup(n.m,28)}<div><b>Next: ${esc(n.n)}</b><small>${esc(n.d)}. ${n.r}% of players have it</small></div>`:`${cup('p',28)}<div><b>Platinum earned</b><small>You have every trophy in this game</small></div>`}</div>${T.length?'<button class="full press" id="all">All trophies</button>':''}`}
function patchCups(g){const wrap=$(`#tp-extra[data-cid="${g.id}"]`);if(!wrap)return;const html=tpExtraHtml(g);if(!html)return;const inner=wrap.firstElementChild;if(inner){inner.innerHTML=html;requestAnimationFrame(()=>wrap.classList.add('open'))}}
function libSheet(idx,fromEl){const g=LIB[idx];if(!g)return;const head=`<div class="pshead"><img class="pscov lc" src="${g.icon}" alt="${esc(g.name)}"><div class="qname">${esc(g.name)}</div><p class="dim" style="font-size:14.5px;margin-top:3px">${g.s<60?line(g):`${hoursOf(g)} played · Last played ${ago(g.ago).toLowerCase()}`}</p></div>`;let tp='';if(g.of){const ex=tpExtraHtml(g);tp=`<div class="glass tp"><div class="n">${g.got}<small class="dim"> of ${g.of} trophies</small></div><div class="prog"><i style="width:${g.got/g.of*100}%"></i></div><div class="grades">${Object.keys(METAL).map(m=>`<span>${cup(m)}${g.e['pgsb'.indexOf(m)]}<small class="dim" style="font-size:14px;font-weight:500;margin-left:-3px">of ${g.d['pgsb'.indexOf(m)]}</small></span>`).join('')}</div><div class="tp-extra-wrap${ex?' open':''}" id="tp-extra" data-cid="${g.id}"><div>${ex}</div></div></div>`}sheet('Library',`${head}${tp}${FIN(g)}`,'',true,fromEl);setTimeout(()=>{if(LIB[S.open]?.id===g.id&&document.body.classList.contains('sheet')){need([g.id]);if(g.of)loadCups(g)}},fromEl?240:0)}
const pickKey=()=>{const p=pick();return p?[p.id,p.score,p.art,p.logo,p.brief,p.hours?.join(),inQ(p.id)||pk?.next?1:0,pkBusy].join('|'):''};
const detailKey=g=>[g.id,Math.floor(g.s/60),g.got,g.of,g.fin?1:0,(CUPS[g.id]?.t||[]).length].join('|');
let savedScroll=null,placeT=0;
function savePlace(){if(!ready)return;clearTimeout(placeT);placeT=setTimeout(()=>{store.set('place',{mode:S.mode,openId:S.open>=0?LIB[S.open]?.id||null:null,focusId:focus!=null?LIB[focus]?.id||null:null,wishId:WISH[S.w]?.id||null,sort,pv:PV,scroll:{library:$('#tab-library .page')?.scrollTop||savedScroll?.library||0,plus:$('#tab-plus .page')?.scrollTop||savedScroll?.plus||0}})},120)}
function savePlaceNow(){if(!ready)return;clearTimeout(placeT);store.set('place',{mode:S.mode,openId:S.open>=0?LIB[S.open]?.id||null:null,focusId:focus!=null?LIB[focus]?.id||null:null,wishId:WISH[S.w]?.id||null,sort,pv:PV,scroll:{library:$('#tab-library .page')?.scrollTop||savedScroll?.library||0,plus:$('#tab-plus .page')?.scrollTop||savedScroll?.plus||0}})}
function finish(g){if(!g)return;const on=!g.fin;g.fin=on;on?FINS.add(g.id):FINS.delete(g.id);mine.fin=[...FINS];tapped(on?'finish':'unfinish',g.id,null);drawn.library='';const fb=$('#fin');if(fb)fb.textContent=on?'Move back to Keep playing':'Mark as finished';told(on?'Moved to Finished':'Back in Keep playing')}
let redraw=0,dirtyTabs=new Set();
function soon(what){if(what)(Array.isArray(what)?what:[what]).forEach(w=>dirtyTabs.add(w));else{dirtyTabs.add('library');dirtyTabs.add('wishlist');dirtyTabs.add('plus')}
 clearTimeout(redraw);redraw=setTimeout(()=>{if(P||document.body.classList.contains('sheet')||document.body.classList.contains('menu')||document.activeElement?.tagName==='INPUT')return soon([...dirtyTabs]);
 const d=[...dirtyTabs];dirtyTabs.clear();if(!d.length)return;
 for(const t of d)if(t==='library'||t==='wishlist'||t==='plus')drawn[t]='';
 if(S.open>=0&&LIB[S.open]&&d.includes('library')&&document.body.classList.contains('sheet')&&$('#st').textContent==='Library'){patchCups(LIB[S.open])}
 if(d.includes(S.mode))render(S.mode,true);
 else if(d.includes('pick')&&S.mode==='plus'){again()}
 if(d.some(t=>t!==S.mode&&['wishlist','library','plus'].includes(t)))warmOtherTabs(400);
 },220)}
const wanted=new Set();let asking=false;
/** Wide artwork and logos, six at a time, once for each game. */
async function need(ids){for(const i of ids)if(/^\d+$/.test(i)&&!ARTS[i])wanted.add(String(i));if(asking||!link||!wanted.size)return;asking=true;
 while(wanted.size){const b=[...wanted].slice(0,6);b.forEach(i=>wanted.delete(i));try{const r=JSON.parse(await call('art',b));let changed=false;b.forEach(i=>{const nxt=r[i]||{w:'',l:''};if(JSON.stringify(ARTS[i])!==JSON.stringify(nxt)){ARTS[i]=nxt;changed=true}});if(changed){store.set('arts',ARTS);build();const hit=[];if(b.some(i=>WISH.some(g=>g.id===i)))hit.push('wishlist');if(b.some(i=>LIB.some(g=>g.id===i)))hit.push('library');if(pk&&b.includes(String(pk.now.id)))hit.push('pick');if(hit.length)soon(hit)}}catch{break}}asking=false}
const infoAsked=new Set();async function loadInfo(id){id=String(id);if(infoAsked.has(id)||infos[id]?.at>Date.now()-2592e6||!link)return;infoAsked.add(id);try{const r=JSON.parse(await call('info',id));infos[id]={at:Date.now(),type:r.type,text:r.text,gb:r.gb,on:r.on,hours:r.hours};if(!r.again)store.set('infos2',infos);patchInfo(id);if(pk?.now.id===id&&!PV)soon('pick')}catch{infoAsked.delete(id)}}
/* trophies of one game, asked for when you open it */
let titles=null;const nameKey=s=>s.toLowerCase().replace(/\btroph(y|ies)( set)?\b/g,'').replace(/[™®©]/g,'').normalize('NFD').replace(/[^a-z0-9]/g,'');
const trophies=g=>(CUPS[g.id]?.t||[]).map(t=>({m:t.k[0],n:t.n,d:t.x,r:t.r,ok:!!t.e,at:t.e})).sort((a,b)=>b.r-a.r);
async function loadCups(g){if(!link||CUPS[g.id]?.got===g.got||loadCups.on===g.id)return;loadCups.on=g.id;try{titles=titles||JSON.parse(await call('cups')).games;const L=titles.filter(t=>nameKey(t.n)===nameKey(g.name)),t=L.find(t=>t.e===g.got)||L[0];if(t){const c=JSON.parse(await call('cups',{list:[{c:t.c,v:t.v}]})).cups[0];if(c.t){CUPS[g.id]={got:g.got,t:c.t.map(({k,n,x,r,e})=>({k,n,x,r,e}))};const k=Object.keys(CUPS);if(k.length>12)delete CUPS[k[0]];store.set('cups',CUPS);if(LIB[S.open]?.id===g.id)patchCups(g)}}}catch{}loadCups.on=null}
/* the pick */
async function pickDo(what){if(pkBusy||!pk)return;pkBusy=what;again();try{pk=JSON.parse(await call('pickDo',{do:what,id:pk.now.id}));store.set('pick',pk);if(what==='next'){const g=G(pk.now.id);if(!inQ(g.id)){NEXT.push({id:g.id,n:g.name,i:g.img,p:true});keepMine()}told('Added to Play next')}}catch(e){told(e.message);if(/changed/.test(e.message))load()}pkBusy='';again();if(pk)loadInfo(pk.now.id)}
const again=()=>{if(PV)pickFull();const p=$('#tab-plus #pw');if(p){p.innerHTML=pickCard();lastPick=pickKey()}if(PV&&pick())art(pick().art)};
/* sheets */
const form=(t,p,h,b,go,type='text')=>{sheet(t,`<p class="dim" style="font-size:16px;line-height:1.4">${p}</p><input class="field" id="fi" type="${type}" placeholder="${h}" autocomplete="off" aria-label="${h}"><p id="fe" style="color:#ffb4b4;margin-top:10px"></p><button class="full press" id="fg">${b}</button>`);const i=$('#fi'),run=async()=>{const m=$('#fe'),k=$('#fg');k.disabled=true;m.textContent='';try{await go(i.value)}catch(e){m.textContent=e.message}k.disabled=false};$('#fg').onclick=e=>{e.stopPropagation();run()};i.onkeydown=e=>{if(e.key==='Enter')run()};setTimeout(()=>i.focus(),350)};
const connect=()=>form('Connect your tracker','Paste the private link you were given. It is saved only on this phone.','Your private link','Connect',async v=>{const l=readLink(v);if(!l)throw Error('That link is not complete. Copy all of it and try again.');link=l;store.set('link',l);shut();load();pushCheck()},'password');
async function addOne(q,pick){if(link?.w){const p1=JSON.parse(await call('add',q,pick,{split:true}));if(p1._part===1)return JSON.parse(await call('add',q,pick,{part:1,state:p1.state}));return p1}return JSON.parse(await call('add',q,pick))}
const addGame=()=>form('Add a game','One game, or several with commas.','gow, elden ring, fc 26','Add',async v=>{for(const q of v.split(/[,\n]/).map(s=>s.trim()).filter(Boolean)){$('#fe').textContent='Checking every region for '+q+'...';const g=await addOne(q,null);data.games=[g,...data.games.filter(x=>x.id!==g.id)]}store.set('data',data);S.w=0;build();shut();render(true)});
const playSheet=()=>form('Connect play time','Use your spare PlayStation account, never your main one. In a browser where the spare account is signed in, open ca.account.sony.com/api/v1/ssocookie, copy the code after npsso and paste it here. The code itself is not saved.','Paste the code','Connect',async v=>{if(!/[A-Za-z0-9]{64}/.test(v))throw Error('That is not the whole code. It is 64 letters and numbers.');await call('play',{code:v});shut();told('Connected');load()},'password');
const gb=b=>b/1073741824>=10?Math.round(b/1073741824)+' GB':(b/1073741824).toFixed(1)+' GB';
function moreSheet(){const g=WISH[S.w],row=(a,t,s)=>`<button class="row" style="width:100%" data-do="${a}"><div><b>${t}</b>${s?`<small>${s}</small>`:''}</div></button>`,bad={signin:'The spare account has to be connected again.',privacy:'The spare account can no longer see your games.'}[libRaw.err];
 sheet('More',(g?row('low','Prices and store',lowOf(g)||'Open this game in the PlayStation Store')+row('other','Not this game?','Choose the right one')+row('remove','Remove '+esc(g.name),''):'')+(dls.items||[]).map(d=>`<button class="row" style="width:100%" data-dlx="${d.id}"><div><b>${esc(d.name)}</b><small>${d.st==='done'?'Download finished':d.gb?`${Math.min(99,Math.floor(d.got/(d.gb*10737418.24)))}% of ${d.gb} GB`:d.st==='wait'?'Waiting for your Mac':gb(d.got||0)}</small></div><em class="dim">Remove</em></button>`).join('')+row('push',canPush?(Notification.permission==='granted'&&pushKnown?'Notifications are on':'Turn on notifications'):'Notifications',canPush?(Notification.permission==='denied'?'They are off in Settings > Notifications > PsDen':'Price drops, downloads and PS Plus picks'):'Add this app to your Home Screen first')+row('test','Send a test alert','')+row('play',libRaw.on&&!bad?'Play time is connected':'Connect play time',bad||(libRaw.on?'Through the spare account':''))+row('mac','Copy link for your Mac','It is a key, so paste it only in PsDen on your Mac'))}
function lowOf(g){const l=g.raw.low,m=g.rows.find(r=>r.c==='fr-FR');if(!l||!m||!m.u)return'';const n=+m.t.replace(/[^\d,]/g,'').replace(',','.'),was=m.o?n/(1-m.o/100):n;return l.p>=was*.98?'':n<=l.p+.01?'Lowest price ever in France right now':`Lowest ever in France: €${l.p.toFixed(2).replace('.',',')}`}
async function otherGame(g){sheet('Which game did you mean?','<p class="dim">Looking...</p>');try{const o=JSON.parse(await call('search',g.raw.q));$('#rows').innerHTML=o.map((m,i)=>`<button class="row" style="width:100%" data-om="${i}"><div><b>${esc(m.name)}</b>${m.ps5?'':'<small>PS4</small>'}</div></button>`).join('')||'<p class="dim">No other matches.</p>';$('#rows').querySelectorAll('[data-om]').forEach(b=>b.onclick=async e=>{e.stopPropagation();shut();told('Checking every region...');try{const n=await addOne(g.raw.q,o[+b.dataset.om]);if(String(n.id)!==g.id)call('remove',g.id).catch(()=>{});data.games=[n,...data.games.filter(x=>String(x.id)!==g.id&&x.id!==n.id)];store.set('data',data);S.w=0;build();render(true)}catch(x){told(x.message)}})}catch(e){$('#rows').innerHTML=`<p class="dim">${esc(e.message)}</p>`}}
const dlCall=async a=>{dls=JSON.parse(await call('dl',a||{}));store.set('dls',dls)};
/** Taps the design did not have. */
function extra(e,q){let b;const g=WISH[S.w];
 if(q('#more')){moreSheet();return 1}if(q('[data-addgame]')){link?addGame():connect();return 1}if(q('[data-play]')){link?playSheet():connect();return 1}
 if(q('#bell')){g.raw.alert=!g.raw.alert;store.set('data',data);build();render(true);call('alert',g.id,g.raw.alert).catch(x=>{g.raw.alert=!g.raw.alert;build();render(true);told(x.message)});if(g.raw.alert&&canPush&&Notification.permission==='default')pushOn();return 1}
 if(q('#got')){g.raw.bought=Date.now();store.set('data',data);build();drawn.library='';render(true);told('Moved to your Library');call('bought',g.id,true).catch(x=>told(x.message));dlCall({add:[{id:g.id,name:g.name.slice(0,200),img:g.raw.img,gb:0}]}).catch(()=>{});return 1}
 if(b=q('[data-dl]')){const x=G(b.dataset.dl);shut();dlCall({add:[{id:x.id,name:x.name.slice(0,200),img:x.img,gb:infos[x.id]?.gb||0}]}).then(()=>told('Your Mac follows the download')).catch(x=>told(x.message));return 1}
 if(b=q('[data-dlx]')){dlCall({drop:[b.dataset.dlx]}).then(moreSheet).catch(x=>told(x.message));return 1}
 if(b=q('[data-do]')){const a=b.dataset.do;if(a==='low'){const r=g.rows[0];window.open(`https://store.playstation.com/${r.c.toLowerCase()}/concept/${encodeURIComponent(g.id)}`,'_blank','noopener')}else if(a==='other')otherGame(g);else if(a==='remove'){shut();data.games=data.games.filter(x=>String(x.id)!==g.id);store.set('data',data);build();render(true);call('remove',g.id).catch(x=>told(x.message))}else if(a==='push')pushOn();else if(a==='test')call('test').then(()=>told('Test alert sent')).catch(x=>told(x.message));else if(a==='play')playSheet();else if(a==='mac')navigator.clipboard.writeText(location.origin+location.pathname+(link.w?`#w=${link.w}&k=${link.k}`:`#s=${link.s}&k=${link.k}`)).then(()=>told('Copied. Paste it in PsDen on your Mac'),()=>told('It could not be copied'));return 1}
 return 0}
/* ---- notifications ---- */
if('serviceWorker'in navigator){const born=Date.now();navigator.serviceWorker.addEventListener('message',e=>{const d=e.data||{};if(d.g)goTo(String(d.g));else if(d.fresh&&Date.now()-born<20000&&!document.body.classList.contains('sheet')&&Date.now()-(store.get('reloaded')||0)>60000){store.set('reloaded',Date.now());location.reload()}})}
const canPush='serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;let pushKey=store.get('pushKey')||'',pushKnown=!!store.get('pushKnown');
const worker='serviceWorker'in navigator?navigator.serviceWorker.register('sw.js').then(()=>navigator.serviceWorker.ready):null;worker?.catch(()=>{});
async function subscribe(){if(!pushKey){pushKey=JSON.parse(await call('push','')).key;store.set('pushKey',pushKey)}const w=await worker;let s=await w.pushManager.getSubscription();const have=s&&s.options.applicationServerKey?btoa(String.fromCharCode(...new Uint8Array(s.options.applicationServerKey))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''):pushKey;if(s&&have!==pushKey){await s.unsubscribe();s=null}s=s||await w.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:pushKey});await call('pushOn',s.toJSON());pushKnown=true;store.set('pushKnown',true)}
async function pushOn(){if(!canPush)return told('Tap Share, then Add to Home Screen, and open the app from there');try{if(await Notification.requestPermission()==='granted'){await subscribe();told('Notifications are on')}else told('Turn them on in Settings > Notifications > PsDen')}catch(e){told(e.message)}}
async function pushCheck(){try{const s=canPush&&Notification.permission==='granted'?await(await worker).pushManager.getSubscription():null,r=JSON.parse(await call('push',s?s.endpoint:''));if(r.key!==pushKey){pushKey=r.key;store.set('pushKey',pushKey)}pushKnown=r.on;store.set('pushKnown',r.on);if(r.missed.length)told(r.missed.at(-1));if(canPush&&Notification.permission==='granted'&&!r.on)await subscribe()}catch{}}
let wantPick=false;function goTo(id){shut();if(id==='pick'){if(!pk)wantPick=true;PV=true;send({mode:'plus',open:-1});render();return}const w=WISH.findIndex(x=>x.id===id),l=LIB.findIndex(x=>x.id===id);PV=false;if(w>=0)send({mode:'wishlist',w,open:-1});else if(l>=0)send({mode:'library',open:l});render()}
/* ---- start ---- */
let loading=false,loadedAt=0;
async function load(){if(!link)return connect();if(loading)return;loading=true;await post();
 const applyList=d=>{const gCh=JSON.stringify(d.games)!==JSON.stringify(data.games),sCh=JSON.stringify(d.stores)!==JSON.stringify(REGION);if(!gCh&&!sCh)return[];const bOld=JSON.stringify((data.games||[]).filter(x=>x.bought)),bNew=JSON.stringify((d.games||[]).filter(x=>x.bought));data={games:d.games,at:Date.now()};store.set('data',data);REGION=d.stores;store.set('stores',REGION);return bOld!==bNew?['wishlist','library']:['wishlist']};
 const applyLib=d=>{if(JSON.stringify(d)===JSON.stringify(libRaw))return[];libRaw=d;store.set('lib',d);return['library']};
 const applyMine=d=>{if(JSON.stringify(d)===JSON.stringify(mine))return[];const scCh=d.sc!==mine.sc;mine=d;store.set('mine',d);return scCh?['library','plus','pick']:['library']};
 const applyPick=d=>{if(JSON.stringify(d)===JSON.stringify(pk))return[];pk=d;store.set('pick',d);if(d)loadInfo(d.now.id);if(d&&wantPick){wantPick=false;goTo('pick')}return['pick']};
 const applyPlus=d=>{if(!d||JSON.stringify(d)===JSON.stringify(plusRaw))return[];plusRaw=d;store.set('plus',d);buildPlus();return['plus']};
 if(link.w){
   try{
     const s=JSON.parse(await call('sync',{plusAt:plusRaw?.at||0}));
     if(s.dls){dls=s.dls;store.set('dls',dls)}
     const hit=[...applyList(s.list),...applyLib(s.lib),...applyMine(s.mine),...applyPick(s.pickNow),...(s.plus?applyPlus(s.plus):[])];
     if(hit.length){build();soon(hit)}
   }catch(e){told(e.message)}
   loading=false;loadedAt=Date.now();nearWish();warmOtherTabs(500);return;
 }
 const get=(fn,f)=>call(fn).then(r=>{const hit=f(JSON.parse(r));if(hit&&hit.length){build();soon(hit)}});
 const r=await Promise.allSettled([get('list',applyList),get('lib',applyLib),get('mine',applyMine),get('pickNow',applyPick),!plusRaw||Date.now()-plusRaw.at>43200000?get('plus',applyPlus):0,dlCall()]);
 loading=false;loadedAt=Date.now();nearWish();warmOtherTabs(500);const bad=r.find(x=>x.status==='rejected');if(bad&&r[0].status==='rejected')told(bad.reason.message)}
document.addEventListener('visibilitychange',()=>{if(document.hidden){savePlaceNow();return}if(link){post();if(Date.now()-loadedAt>120000)load()}});
addEventListener('pagehide',savePlaceNow);
addEventListener('online',()=>post());
let W0=innerWidth;addEventListener('resize',()=>{if(innerWidth!==W0){W0=innerWidth;drawn={library:'',wishlist:'',plus:''};render(true)}});
buildPlus();build();
{const pl=store.get('place');if(pl){if(['wishlist','library','plus'].includes(pl.mode))S.mode=pl.mode;if(pl.sort===0||pl.sort===1||pl.sort===2)sort=pl.sort;if(pl.focusId){const fi=LIB.findIndex(x=>x.id===pl.focusId);if(fi>=0)focus=fi}if(pl.openId&&S.mode==='library'){const oi=LIB.findIndex(x=>x.id===pl.openId);if(oi>=0)S.open=oi}if(pl.wishId){const wi=WISH.findIndex(x=>x.id===pl.wishId);if(wi>=0)S.w=wi}if(pl.pv&&S.mode==='plus'&&pk)PV=true;savedScroll=pl.scroll||null}}
ready=true;render(true);nearWish();warmOtherTabs(700);
{const g=new URLSearchParams(location.search).get('g');if(g){history.replaceState(null,'',location.pathname+location.hash);goTo(g)}}
load();if(link)pushCheck();
