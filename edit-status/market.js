(() => {
'use strict';
const root=document.getElementById('tab-market');
if(!root)return;
const $=id=>root.querySelector('#mt-'+id), $$=s=>[...root.querySelectorAll(s)];
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Math.round(n).toLocaleString('ko-KR'), won=n=>num(n)+'원', man=n=>Math.abs(n)<10000?won(n):(n/10000).toLocaleString('ko-KR',{maximumFractionDigits:1})+'만';
const sum=a=>a.reduce((v,n)=>v+n,0), pct=(a,b)=>a>0?(b/a-1)*100:null, diff=x=>x==null?'—':(x>0?'+':'')+x.toFixed(1)+'%', cls=x=>x>0?'pos':x<0?'neg':'';
const day=86400000, date=(d,i=0)=>new Date(Date.parse(d)+day*i).toISOString().slice(0,10), fmt=d=>d.slice(5).replace('-','/'), offset=i=>i===14?'게시일':'D'+(i>14?'+':'')+(i-14);
let ds,posts,filtered,sel,group='전체',keyword='착한구두',scope='전체',sort='recent',query='',onlyDone=false,busy=false,ready=false;
const option=(v,t=v)=>'<option value="'+esc(v)+'">'+esc(t)+'</option>';
const getSeries=(p,k)=>p.values.map((v,i)=>v==null?null:ds.search[k]?.[p.start+i]??null);
const avg=a=>a.length&&a.every(x=>x!=null)?sum(a)/a.length:null;
const ymd=(p,i)=>fmt(date(p.date,i-14));
function init(body){
 ds=body;
 posts=ds.posts.map((p,id)=>{
  const values=p.daily.map(v=>v===null?null:sum(v)),n=values.slice(14).filter(v=>v!=null).length;
  const start=(Date.parse(p.date)-Date.parse(ds.start))/day-14,pre=sum(values.slice(0,14)),post=sum(values.slice(14,14+n));
  return {...p,values,start,id,n,pre,post,change:n===14?pct(pre,post):null,product:p.products.join(' · ')};
 });
 const complete=posts.filter(p=>p.n===14).length;
 root.innerHTML=`
 <div class="mt-head"><div><h2>3자채널 경향</h2><p>게시 전 14일과 게시일부터 14일간의 상품군 매출을 비교합니다.</p></div><div class="mt-date">씨그로 7채널 · ${ds.asof.replaceAll('-','.')} 마감 · 전체 ${posts.length}건 중 ${complete}건 비교 완료</div></div>
 <div class="mt-filters"><div id="mt-groups" aria-label="상품 구분">${['전체','일반','방한화','혼합'].map(k=>`<button data-group="${k}">${k} <b>${posts.filter(p=>k==='전체'||p.group===k).length}</b></button>`).join('')}</div>
 <div class="mt-tools"><select id="mt-team" aria-label="담당">${option('전체','담당 전체')+option('양제현')+option('서울링크')}</select><input id="mt-q" type="search" placeholder="상품명, 계정, 이름 검색" aria-label="상품명, 계정, 이름 검색"></div></div>
 <section id="mt-focus">
 <div class="mt-pick"><div><span id="mt-kind"></span><select id="mt-pick" aria-label="게시물 선택"></select><a id="mt-link" target="_blank" rel="noopener noreferrer">원문 ↗</a></div><div><span id="mt-at"></span><button id="mt-prev" aria-label="이전 게시물">‹</button><button id="mt-next" aria-label="다음 게시물">›</button></div></div>
 <div id="mt-warning"></div>
 <div class="mt-duo">
 <article class="mt-plot">
 <div id="mt-lead"></div>
 <div id="mt-sales"></div>
 <div class="mt-shead"><div><h3>네이버 검색지수</h3><span id="mt-sdiff"></span></div><select id="mt-key" aria-label="검색어 선택"></select></div>
 <div id="mt-shortcuts" aria-label="검색어 바로 선택"></div><div id="mt-search"></div>
 <div class="mt-fine" id="mt-source"></div>
 </article>
 <article class="mt-break"><h3>채널별 매출</h3><div id="mt-legend"></div><div id="mt-bars"></div></article>
 </div></section>
 <section class="mt-all"><div class="mt-lhead"><h3 id="mt-label"></h3><div><label><input id="mt-done" type="checkbox">14일 완료만</label>
 <select id="mt-sort" aria-label="정렬">${option('recent','게시일 최신순')+option('gain','매출 증가율순')+option('loss','매출 감소율순')+option('size','게시 후 매출순')}</select></div></div>
 <div id="mt-insight"></div><div id="mt-list"></div></section>
 <details class="mt-method"><summary>매출과 검색지수 집계 기준</summary>
 <p>씨그로의 무신사, 지그재그 일반·직진, 에이블리, 29CM, W컨셉, 퀸잇 실결제액에서 취소·반품·회수를 제외했습니다. 12월 초부터 자료가 끊긴 카페24 일본몰과 카페24 퀸잇은 전 기간 제외했습니다.</p>
 <p>직전 14일은 D−14~D−1, 이후는 게시일을 포함한 D+0~D+13입니다. 14일 미만이면 누적액만 표시합니다. 같은 상품의 여러 게시물은 매출이 겹칠 수 있습니다. 기온, 할인, 광고, 다른 게시물의 영향도 함께 반영됩니다.</p>
 <p>시트롱은 부츠·뮬, 컬리지는 숏·롱, 페탈은 털안감 등 옵션을 포함합니다. 일반화와 방한화가 함께 나온 게시물은 혼합으로 구분했습니다.</p>
 <p><a href="https://developers.naver.com/products/service-api/datalab/datalab.md" target="_blank" rel="noopener">네이버 데이터랩 ↗</a> 통합검색의 일별 지수를 검색어별 기간 최고점 100으로 환산했습니다. 서로 다른 검색어의 절대 규모는 비교할 수 없습니다. 자료가 없는 날은 선을 끊었습니다.</p></details>`;
 $('groups').onclick=e=>{const b=e.target.closest('[data-group]');if(b){group=b.dataset.group;update(true)}};
 $('q').oninput=e=>{query=e.target.value.trim().toLowerCase();update(true)};
 $('sort').onchange=e=>{sort=e.target.value;update(true)};
 $('team').onchange=e=>{scope=e.target.value;update(true)};
 $('done').onchange=e=>{onlyDone=e.target.checked;update(true)};
 $('pick').onchange=e=>choose(+e.target.value);
 $('key').onchange=e=>{keyword=e.target.value;charts()};
 $('shortcuts').onclick=e=>{const b=e.target.closest('[data-term]');if(b){$('key').value=keyword=b.dataset.term;charts()}};
 for(const [id,n] of [['prev',-1],['next',1]])$(id).onclick=()=>choose(filtered[(filtered.indexOf(sel)+n+filtered.length)%filtered.length].id);
 $('list').onclick=e=>{const b=e.target.closest('[data-post]');if(b){choose(+b.dataset.post);$('focus').scrollIntoView({block:'start'});$('pick').focus({preventScroll:true})}};
 update(false);
}
function update(reset){
 filtered=posts.filter(p=>(group==='전체'||p.group===group)&&(scope==='전체'||p.team===scope)&&(!onlyDone||p.n===14)&&[p.user,p.name,p.product].join(' ').toLowerCase().includes(query))
 .sort((a,b)=>(sort==='size'?b.post-a.post:sort==='recent'?0:(a.change==null)-(b.change==null)||(a.change-b.change)*(sort==='gain'?-1:1))||b.date.localeCompare(a.date)||a.id-b.id);
 $$('[data-group]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.group===group));
 $('focus').hidden=!filtered.length;
 $('label').textContent='게시물별 비교 · '+filtered.length+'건';
 const done=filtered.filter(p=>p.n===14),up=done.filter(p=>p.post>p.pre).length,down=done.filter(p=>p.post<p.pre).length;
 $('insight').textContent=filtered.length?`14일 완료 ${done.length}건 중 상승 ${up}건 · 하락 ${down}건 · 동일 ${done.length-up-down}건   /   집계 중 ${filtered.length-done.length}건`:'검색 조건에 맞는 게시물이 없습니다.';
 if(!filtered.length){$('list').innerHTML='';return}
 $('pick').innerHTML=filtered.map(p=>option(p.id,fmt(p.date)+'   '+p.name+'  ·  '+p.product)).join('');
 const choice=sort==='recent'&&!query?done[0]:filtered[0];
 sel=reset?choice||filtered[0]:sel&&filtered.includes(sel)?sel:choice||filtered[0];
 $('list').innerHTML='<div class="mt-tr mt-th"><span>게시일</span><span>크리에이터</span><span>상품군</span><span>전 14일</span><span>게시 후 누적</span><span>증감률</span><span>브랜드 검색</span></div>'+filtered.map(p=>{
  const v=getSeries(p,'착한구두'),a=avg(v.slice(0,14)),b=avg(v.slice(14)),s=p.n===14&&b!=null?pct(a,b):null;
  return `<button class="mt-tr" data-post="${p.id}"><span>${fmt(p.date)}<small>${p.team}</small></span><span>${esc(p.name)}<small>${esc(p.user)}</small></span><span>${esc(p.product)}<small>${p.group}</small></span><span>${won(p.pre)}</span><span>${won(p.post)}</span><span class="${cls(p.change)}">${p.n===14?diff(p.change):p.n+'/14일'}</span><span class="${cls(s)}">${diff(s)}</span></button>`
 }).join('');
 choose(sel.id);
}
function choose(id){
 sel=posts[id];const p=sel;
 $('pick').value=id;$('kind').textContent=p.group;$('link').href=p.url;
 $('at').textContent=(filtered.indexOf(p)+1)+' / '+filtered.length;
 $$('[data-post]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.post===id));
 const same=posts.filter(r=>r!==p&&p.products.some(k=>r.products.includes(k))&&Math.abs(r.start-p.start)<14);
 $('warning').textContent=[p.team+' · '+p.user,'같은 상품군 전체 매출',same.length?'전후 기간에 다른 게시물 '+same.length+'건':'',p.group==='일반'?'':'기온 하락에 따른 수요 증가 가능'].filter(Boolean).join('   ·   ');
 const names=p.products.map(k=>k==='카더 앵클'?'카더':k);
 const keys=['착한구두',...names,...names.map(k=>'착한구두 '+k),...(p.group==='일반'?[]:['방한화'])];
 if(!keys.includes(keyword))keyword=keyword.startsWith('착한구두 ')?'착한구두 '+names[0]:keyword==='방한화'?'착한구두':names[0];
 $('shortcuts').innerHTML=keys.filter(k=>!k.startsWith('착한구두 ')).map(k=>`<button data-term="${esc(k)}">${esc(k==='방한화'?'시장 수요 · 방한화':k==='착한구두'?'브랜드 · 착한구두':'상품명 · '+k)}</button>`).join('');
 $('key').innerHTML=keys.map(k=>option(k,(k==='방한화'?'시장 수요 · ':names.includes(k)?'상품명 · ':'')+k+'  ('+getSeries(p,k).filter(x=>x!=null).length+'일)')).join('');$('key').value=keyword;
 $('lead').innerHTML=`<div><span>직전 14일 · ${ymd(p,0)}–${ymd(p,13)}</span><strong>${won(p.pre)}</strong></div><i>→</i><div><span>게시 후 ${p.n}일 · ${ymd(p,14)}–${ymd(p,13+p.n)}</span><strong>${won(p.post)}</strong></div><b class="${cls(p.change)}">${p.n===14?diff(p.change):'진행 중'}</b>`;
 const chs=ds.channels.map((name,j)=>({name,a:sum(p.daily.slice(0,14).map(x=>x[j])),b:sum(p.daily.slice(14,14+p.n).map(x=>x[j]))})).sort((a,b)=>b.b-a.b||b.a-a.a);
 const max=Math.max(1,...chs.flatMap(c=>[c.a,c.b]));
 $('legend').innerHTML=`<span>직전 14일</span><span>게시 후 ${p.n}일</span>`;
 $('bars').innerHTML=chs.map(c=>`<div><div><b>${c.name}</b><span>${won(c.a)}</span><strong>${won(c.b)}</strong></div><i style="width:${100*c.a/max}%"></i><i style="width:${100*c.b/max}%"></i></div>`).join('');
 charts();
}
function charts(){
 if(!sel||root.hidden||$('focus').hidden)return;
 $$('[data-term]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.term===keyword));
 const p=sel,s=getSeries(p,keyword),count=s.filter(x=>x!=null).length,pre=avg(s.slice(0,14)),post=avg(s.slice(14));
 $('sdiff').textContent=pre!=null&&post!=null?`일평균 ${pre.toFixed(1)} → ${post.toFixed(1)}  ·  ${diff(pct(pre,post))}`:`자료 ${count}/${14+p.n}일`;
 $('source').textContent=(keyword==='방한화'?'시장 전체 수요 참고용 · 착한구두와 무관한 검색 포함. ':keyword.startsWith('착한구두')?'':'상품명 단독 검색 · 다른 브랜드나 같은 이름의 검색이 포함될 수 있습니다. ')+`네이버 데이터랩 · ${fmt(ds.start)}–${fmt(ds.searchEnd)} 검색어별 최고 100 · 실제 검색 횟수와 다릅니다.`+(count<14+p.n?' 빈 날짜는 자료 없음.':'');
 const W=Math.max(260,Math.floor($('sales').getBoundingClientRect().width)),x0=W<450?37:51,r=8,dx=(W-x0-r)/28,mid=x0+14*dx,cx=i=>x0+(i+.5)*dx;
 function draw(id,v,H,isSales){
  const top=21,bottom=H-23,peak=Math.max(1,...v.filter(x=>x!=null)),step=Math.pow(10,Math.floor(Math.log10(peak)))/2,max=isSales?Math.ceil(peak/step)*step:100;
  const y=n=>bottom-(bottom-top)*n/max;
  let html=`<svg width="100%" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${isSales?'상품군 일별 매출':esc(keyword)+' 일별 검색지수'}">
  <rect x="${mid}" y="${top}" width="${dx*p.n}" height="${bottom-top}" fill="#eff8f5"/>
  <text x="${mid+5}" y="13" fill="#11654f">게시 ${fmt(p.date)}</text>`;
  if(p.n<14){
   const edge=mid+p.n*dx;
   html+=`<rect x="${edge}" y="${top}" width="${dx*(14-p.n)}" height="${bottom-top}" fill="#f4f6f8"/>`;
   if(dx*(14-p.n)>52)html+=`<text x="${(edge+W-r)/2}" y="${y(max*.31)}" text-anchor="middle">예정</text>`;
  }
  for(let f of [0,.5,1])html+=`<path d="M${x0} ${y(max*f)}H${W-r}" stroke="#dfe7ea" stroke-dasharray="${f?'3 3':'0'}"/><text text-anchor="end" x="${x0-5}" y="${y(max*f)+4}">${f&&isSales?man(max*f):max*f}</text>`;
  for(let i of (W<480?[1,8,15,21,26]:[1,5,9,13,17,21,26]))html+=`<text x="${cx(i)}" y="${H-5}" text-anchor="middle">${ymd(p,i)}</text>`;
  html+=`<path d="M${mid} 4V${bottom}" stroke="#16816c" stroke-dasharray="3 2"/>`;
  let line='';
  v.forEach((n,i)=>{
   if(n==null)return;
   if(isSales)html+=`<rect x="${cx(i)-dx*.35}" width="${dx*.7}" rx="${Math.min(3,dx*.2)}" y="${y(n)}" height="${bottom-y(n)}" fill="${i<14?'#99afbf':'#117663'}"/>`;
   else{
    line+=(i&&v[i-1]!=null?'L':'M')+cx(i)+' '+y(n);
    html+=`<circle cx="${cx(i)}" cy="${y(n)}" r="${count<10?3.8:2.6}" fill="#5959bc"/>`;
   }
  });
  if(!isSales)html+=`<path d="${line}" fill="none" stroke="#5959bc" stroke-linejoin="round" stroke-width="2.2"/>`;
  if(!isSales&&!count)html+=`<text x="${mid}" y="${y(45)}" text-anchor="middle">이 기간에 제공된 검색지수 없음</text>`;
  $(id).innerHTML=html+`<rect class="mt-cursor" y="${top}" width="${dx}" height="${bottom-top}" fill="#183f60" opacity="0"/></svg><div class="mt-tip" hidden></div>`;
  const el=$(id);
  el.tabIndex=0;el.setAttribute('aria-label',(isSales?'일별 매출':'검색지수')+' · 좌우 화살표로 날짜 확인');
  let current=14;
  function highlight(i){
   current=Math.max(0,Math.min(i,27));
   for(const t of ['sales','search']){
    const cursor=$(t).querySelector('.mt-cursor');
    cursor.setAttribute('opacity','.09');cursor.setAttribute('x',x0+dx*current);
   }
   const tip=el.lastElementChild;
   tip.textContent=ymd(p,current)+' · '+offset(current)+'　'+(p.values[current]==null?'집계 예정':won(p.values[current])+' / 검색 '+(s[current]?.toFixed(1)??'자료 없음'));
   tip.hidden=false;tip.style.left=Math.max(0,Math.min(W-tip.offsetWidth,cx(current)-tip.offsetWidth/2))+'px';
  }
  el.onpointermove=el.onpointerdown=e=>highlight(Math.floor((e.clientX-el.getBoundingClientRect().left-x0)/dx));
  el.onpointerleave=el.onblur=()=>{$$('.mt-cursor').forEach(a=>a.setAttribute('opacity',0));el.lastElementChild.hidden=true};
  el.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();highlight(current+(e.key==='ArrowRight'?1:-1))}};
 }
 draw('sales',p.values,195,true);draw('search',s,124,false);
}
async function open(){
 if(root.hidden||busy)return;
 if(ready){charts();return}
 busy=true;
 try{
  const r=await fetch('./market-trend.json',{cache:'no-cache'});
  if(!r.ok)throw Error('data');
  init(await r.json());ready=true;
 }catch(e){console.error(e);root.innerHTML='<button id="mt-retry">매출 자료 다시 불러오기</button>';$('retry').onclick=open}
 finally{busy=false}
}
new MutationObserver(open).observe(root,{attributes:true,attributeFilter:['hidden']});
let raf;
window.addEventListener('resize',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(ready)charts()})});
open();
})();
