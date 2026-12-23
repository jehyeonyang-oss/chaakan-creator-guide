'use strict';
const $=id=>document.getElementById(id), all=looks, byID=new Map(all.map(r=>[r.id,r]));
const root=location.href.split('#')[0], modal=$('modal'), grid=$('grid'), q=$('q');
const group=r=>r.name.split(' ')[0];
const priority='아이브 트와이스 키키 리센느 베스티 엔믹스 하츠투하츠 아이들 QWER 블랙핑크 르세라핌 있지 레드벨벳 이즈나'.split(' ');
const groups=[...new Set([...priority,...all.map(group)])].filter(g=>all.some(r=>group(r)===g));
const en={아이브:'ive',트와이스:'twice',키키:'kiiikiii',리센느:'rescene',베스티:'bestie',엔믹스:'nmixx',하츠투하츠:'hearts2hearts h2h',아이들:'idle',QWER:'큐더블유이알',블랙핑크:'blackpink',르세라핌:'lesserafim',있지:'itzy',레드벨벳:'redvelvet',이즈나:'izna',키스오브라이프:'kissoflife',미야오:'meovv',올데이프로젝트:'alldayproject'};
const lead='117-5 71-12 75-6 49-9 113-3 114-24 106-7 107-7 95-12 29-6 79-12 52-15 97-10 114-20 112-10'.split(' ');
const ordered=[...lead.map(k=>byID.get(k)).filter(Boolean),...all.filter(x=>!lead.includes(x.id))];
const icon=$('saved').querySelector('svg').outerHTML;
const file=k=>'photos/'+k+'.webp', clean=s=>s.toLowerCase().replace(/\s/g,''), fmt=s=>s.replaceAll('-','.');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let artist='', expanded=false, only=false, shared=null, visible=[], index=0, timer, chosen=new Set();
try{chosen=new Set(JSON.parse(localStorage.chaakanLooks||'[]').filter(k=>byID.has(k)))}catch{}
function notify(msg){
 const box=$('note');(modal.open?modal:document.body).append(box);box.textContent=msg;
 clearTimeout(timer);timer=setTimeout(()=>box.textContent='',2400);
}
async function copy(hash,message){
 const url=root+(hash?'#'+hash:'');
 try{await navigator.clipboard.writeText(url);notify(message)}catch{prompt('링크를 복사해 주세요.',url)}
}
function chips(){
 const line=innerWidth<=720?5:9;
 const arr=expanded?groups:groups.filter((g,i)=>i<line||g===artist);
 $('groups').innerHTML=['',...arr].map(g=>'<button data-g="'+g+'" aria-pressed="'+(!only&&!shared&&g===artist)+'">'+(g||'전체')+'</button>').join('')+'<button id="expand" aria-expanded="'+expanded+'">'+(expanded?'접기 −':'더보기 ＋')+'</button>';
}
function badge(){
 $('count').textContent=chosen.size;
 $('saved').setAttribute('aria-pressed',only);
 $('shareText').textContent=only?'담은 컷 공유':'링크 복사';
 $('share').disabled=visible.length===0;
}
function save(id){
 if(chosen.has(id))chosen.delete(id);else chosen.add(id);
 try{localStorage.chaakanLooks=JSON.stringify([...chosen])}catch{}
 badge();
 const b=grid.querySelector('[data-save="'+id+'"]');if(b)b.setAttribute('aria-pressed',chosen.has(id));
 if(modal.open){$('fav').setAttribute('aria-pressed',chosen.has(id));$('fav').innerHTML=icon+(chosen.has(id)?'담음':'담기')}
 else if(only)render();
}
function card(r,i){
 const name=esc(r.name),shoe=esc(r.shoe);
 return '<article><button class="open" data-i="'+i+'"><span class="frame"><img loading="'+(i<10?'eager':'lazy')+'" src="'+file(r.img)+'" alt="'+name+' 착용 사진"></span><span class="cap"><span><strong>'+name+'</strong><em>'+shoe+'</em></span>'+(r.pair?'<img loading="lazy" src="'+file(r.pair)+'" alt="">':'')+'</span><span class="meta">'+fmt(r.date)+' · '+esc(r.event)+'</span></button><button class="save" aria-label="'+name+' '+shoe+' 담기" aria-pressed="'+chosen.has(r.id)+'" data-save="'+r.id+'">'+icon+'</button></article>'
}
function render(){
 chips();
 const terms=q.value.toLowerCase().trim().split(/\s+/);
 const source=shared?shared.map(k=>byID.get(k)):($('sort').value?all:ordered);
 visible=source.filter(r=>(!only||chosen.has(r.id))&&(!artist||group(r)===artist)&&r.date.startsWith($('year').value)&&terms.every(t=>clean([r.name,r.shoe,r.event,r.date,en[group(r)]].join(' ')).includes(t)));
 if($('sort').value==='name')visible.sort((a,b)=>a.name.localeCompare(b.name,'ko'));
 if($('sort').value==='new')visible.sort((a,b)=>b.date.localeCompare(a.date));
 const prefix=only?'담은 컷':shared?'선택한 컷':artist||'착용';
 $('total').innerHTML=prefix+' <b>'+visible.length+'</b>건'+(!only&&!shared&&!artist&&!q.value&&!$('year').value?' <span class="compact">· 사진 '+new Set(visible.map(x=>x.img)).size+'장</span>':'');
 $('reset').hidden=!(artist||only||shared||q.value||$('year').value||$('sort').value);
 $('empty').hidden=!!visible.length;$('empty').querySelector('p').textContent=only&&!chosen.size?'사진 오른쪽 위의 책갈피를 눌러 담아 보세요.':'조건에 맞는 착용컷이 없어요.';
 grid.innerHTML=visible.map(card).join('');badge();
}
function clear(){
 artist='';shared=null;only=false;q.value='';$('year').value='';$('sort').value='';
 history.replaceState(null,'',root);
}
$('groups').onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='expand'){expanded=!expanded;chips();return}
 const g=b.dataset.g;clear();artist=g;render();
};
$('reset').onclick=$('clear').onclick=()=>{clear();render()};
$('saved').onclick=()=>{const state=!only;clear();only=state;render()};
q.oninput=$('year').onchange=$('sort').onchange=render;
$('share').onclick=()=>{
 if(!visible.length)return;
 let params=new URLSearchParams();
 if(location.hash==='#focus=5'&&shared&&!q.value&&!$('year').value&&!$('sort').value)params.set('focus','5');
 else if(only||shared)params.set('picks',visible.map(r=>r.id).join('.'));
 else{
  if(artist)params.set('group',artist);
  if(q.value)params.set('q',q.value);
  for(const k of ['year','sort'])if($(k).value)params.set(k,$(k).value);
 }
 copy(params.toString(),visible.length+'건을 볼 수 있는 링크를 복사했어요.');
};
grid.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.save)save(b.dataset.save);else show(+b.dataset.i)};
function show(i){
 if(!visible[i])return;
 index=i;const r=visible[i],name=esc(r.name),shoe=esc(r.shoe);
 document.body.append($('note'));$('note').textContent='';
 modal.innerHTML='<div class="detail"><a href="'+file(r.img)+'" target="_blank" rel="noopener" aria-label="사진 크게 보기"><img class="hero" alt="'+name+' 착용컷" src="'+file(r.img)+'"></a><div class="info"><div class="top"><span>'+(i+1)+' / '+visible.length+'</span><button class="icon" id="close" aria-label="닫기"><svg viewBox="0 0 24 24"><path d="M5 5L19 19M19 5L5 19"/></svg></button></div><div><h2 id="artist">'+name+'</h2><p>'+fmt(r.date)+' · '+esc(r.event)+'</p></div><div class="product">'+(r.pair?'<img src="'+file(r.pair)+'" alt="">':'')+shoe+'</div><div class="actions"><button class="btn" id="fav" aria-pressed="'+chosen.has(r.id)+'">'+icon+(chosen.has(r.id)?'담음':'담기')+'</button><button class="btn" id="permalink">링크 복사</button><a class="btn black" download="'+r.date+'_'+name+'_'+shoe+'.webp" href="'+file(r.img)+'">사진 저장</a></div><div class="more"><button class="btn" id="prev" '+(!i?'disabled':'')+'>‹ 이전</button><button class="btn" id="next" '+(i===visible.length-1?'disabled':'')+'>다음 ›</button></div></div></div>';
 $('close').onclick=()=>modal.close();$('fav').onclick=()=>save(r.id);
 $('permalink').onclick=()=>copy('look='+r.id,'이 착용컷의 링크를 복사했어요.');
 $('prev').onclick=()=>show(i-1);$('next').onclick=()=>show(i+1);
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;$('close').focus({preventScroll:true});
}
modal.onclick=e=>{if(e.target===modal)modal.close()};
modal.onclose=()=>{document.body.append($('note'));$('note').textContent='';if(only)render();if(location.hash.startsWith('#look='))history.replaceState(null,'',root)};
document.onkeydown=e=>{if(modal.open){if(e.key==='ArrowRight')show(index+1);if(e.key==='ArrowLeft')show(index-1)}};
function start(){
 const params=new URLSearchParams(location.hash.slice(1));
 artist=groups.includes(params.get('group'))?params.get('group'):'';
 q.value=params.get('q')||'';only=false;
 for(const k of ['year','sort'])$(k).value=params.get(k)||'';
 const picks=[...new Set((params.get('picks')||'').split('.').filter(k=>byID.has(k)))];
 shared=params.get('focus')==='5'?ordered.filter(r=>groups.slice(0,5).includes(group(r))).map(r=>r.id):picks.length?picks:null;render();
 const i=visible.findIndex(r=>r.id===params.get('look'));if(i>=0)show(i);
}
window.onhashchange=start;start();