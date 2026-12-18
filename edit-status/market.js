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
 <div class="mt-head"><div><h2>3자채널 경향</h2><p>게시일을 기준으로 매출과 검색 추이를 비교합니다.</p></div><div class="mt-date">씨그로 7채널 · ${ds.asof.replaceAll('-','.')} 마감 · 전체 ${posts.length}건 중 ${complete}건 비교 완료</div></div>
 <div id="mt-modes" hidden><button data-mview="product">제품별</button><button data-mview="posts">게시물별</button></div>
 <div id="mt-products" hidden></div><div id="mt-postview">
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
 </div><details class="mt-method"><summary>매출과 검색지수 집계 기준</summary>
 <p>씨그로의 무신사, 지그재그 일반·직진, 에이블리, 29CM, W컨셉, 퀸잇 실결제액에서 취소·반품·회수를 제외했습니다. 12월 초부터 자료가 끊긴 카페24 일본몰과 카페24 퀸잇은 전 기간 제외했습니다.</p>
 <p>제품별은 첫 게시 직전 14일, 첫 게시부터 마지막 게시까지, 다음 날부터 14일로 나눕니다. 게시물이 없는 날도 포함하고 같은 날 매출은 한 번만 셉니다. 선택한 달의 첫 게시일과 마지막 게시일이 비교 기준입니다. 진행 중인 구간은 마감일까지의 일평균입니다.</p><p>게시물별은 게시 직전 14일과 게시일을 포함한 D+0~D+13을 비교합니다. 14일 미만이면 누적액만 표시합니다. 같은 상품의 여러 게시물은 매출이 겹칠 수 있습니다. 기온, 할인, 광고, 다른 게시물의 영향도 함께 반영됩니다.</p>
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
 if(ds.products){$('modes').hidden=false;productInit()}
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
 if(isProduct()&&!$('products').hidden){productPlot();return}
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
// Product windows use full calendar days. A day with two uploads is one sales observation.
let product='놀킨', mode='product', low, high, seriesKey='착한구두', model, activeDay;
const index=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/day);
const isProduct=()=>mode==='product'&&ds.products;
const tagged=k=>posts.filter(p=>p.products.includes(k)).sort((a,b)=>a.date.localeCompare(b.date));
const stamp=d=>Number(d.slice(5,7))+'/'+Number(d.slice(-2));
function windowFor(k,a,b){
 const data=ds.products[k],all=tagged(k),dates=Array.from(new Set(all.map(p=>p.date)));
 const l=dates.includes(a)?a:dates[0],r=dates.includes(b)&&b>=l?b:dates.at(-1);
 const first=date(l,-14),last=date(r,14),span=index(r,l)+1;
 const days=Array.from({length:span+28},(_,i)=>{
  const dt=date(first,i),dayIndex=index(dt,data.first),raw=data.daily[dayIndex];
  const values=dt<=ds.asof&&raw?.length===ds.channels.length&&raw.every(Number.isFinite)?raw:null;
  const qty=values&&Number.isFinite(data.qty?.[dayIndex])?data.qty[dayIndex]:null;
  return {dt,values,qty,total:values?sum(values):null,events:all.filter(p=>p.date===dt),zone:i<14?0:i<span+14?1:2};
 });
 const segments=[0,1,2].map(zone=>{
  const group=days.filter(d=>d.zone===zone),closed=group.filter(d=>d.values);
  const total=sum(closed.map(d=>d.total)),n=closed.length;
  return {zone,first:group[0].dt,last:group.at(-1).dt,end:closed.at(-1)?.dt,n,total,mean:n?total/n:null,zeros:closed.filter(d=>d.total===0).length,
   byChannel:ds.channels.map((_,i)=>n?sum(closed.map(d=>d.values[i]))/n:null)};
 });
 return {k,first,last,all,dates,l,r,span,days,segments,events:all.filter(p=>p.date>=l&&p.date<=r)};
}
function viewURL(){
 const url=new URL(location.href);
 if(url.hash!=='#tab-market')return;
 for(const key of ['product','from','to','marketView'])url.searchParams.delete(key);
 if(isProduct()){
  url.searchParams.set('product',product);
  if(low!==model.dates[0]||high!==model.dates.at(-1)){url.searchParams.set('from',low);url.searchParams.set('to',high)}
 }else url.searchParams.set('marketView','posts');
 history.replaceState(null,'',url);
}
function switchView(next,save=true){
 mode=next;
 root.querySelector('.mt-date').textContent='씨그로 7채널 · '+ds.asof.replaceAll('-','.')+' 마감 · '+(isProduct()?'제품 '+Object.keys(ds.products).length+'개 · 게시물 '+posts.length+'건':'전체 '+posts.length+'건 중 '+posts.filter(p=>p.n===14).length+'건 비교 완료');
 $('products').hidden=!isProduct();$('postview').hidden=!!isProduct();
 $$('[data-mview]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mview===mode));
 if(isProduct())productRender();else charts();
 if(save)viewURL();
}
function productInit(){
 const qs=new URLSearchParams(location.search);
 if(Object.hasOwn(ds.products,qs.get('product')))product=qs.get('product');
 low=qs.get('from');high=qs.get('to');
 $('modes').onclick=e=>{const b=e.target.closest('button');if(b)switchView(b.dataset.mview)};
 $('products').innerHTML=`
 <div class="mp-tools"><div><select aria-label="제품 선택" id="mt-product"></select><div id="mt-presets"></div></div>
 <div class="mp-range"><label>첫 게시 <select id="mt-from"></select></label><span>—</span><label>마지막 게시 <select id="mt-to"></select></label></div></div>
 <section class="mp-panel">
 <div class="mp-caption"><h3 id="mt-ptitle"></h3><span id="mt-pnote"></span></div>
 <div id="mt-segments"></div>
 <div class="mp-chartbox"><div class="mp-cap"><h3>일별 매출</h3><span>● 게시일　·　날짜를 누르면 게시물 링크가 표시됩니다</span></div>
 <div id="mt-pgraph" tabindex="0" aria-label="일별 매출과 네이버 검색지수. 방향키로 날짜 확인"></div>
 <div id="mt-days"></div>
 <div class="mp-cap mp-nav"><h3>네이버 검색지수</h3><select id="mt-pterm" aria-label="제품별 검색어"></select><span id="mt-searchavg"></span></div>
 <div id="mt-psearch"></div>
 <div id="mt-psource"></div></div>
 <section id="mt-context"></section>
 <details class="mp-channel"><summary>7개 채널별 일평균 매출</summary><div id="mt-pchannels"></div></details>
 </section>
 <section class="mt-all"><div class="mt-lhead"><h3>제품별 비교</h3><span>전체 게시 기간 기준 · 일평균 매출</span></div><div id="mt-productlist"></div></section>`;
 const products=Object.keys(ds.products).map(k=>windowFor(k)).sort((a,b)=>b.all.length-a.all.length||a.k.localeCompare(b.k,'ko'));
 $('product').innerHTML=['일반','방한화'].map(g=>`<optgroup label="${g}">${products.filter(m=>ds.products[m.k].group===g).map(m=>option(m.k,m.k+' · '+m.all.length+'건')).join('')}</optgroup>`).join('');
 $('productlist').innerHTML='<div class="mp-row mp-th"><span>제품</span><span>게시 기간</span><span>직전 14일</span><span>게시 기간</span><span>직전 대비</span><span>이후 14일</span></div>'+products.map(m=>{
  const [a,b,c]=m.segments,t=pct(a.mean,b.mean);
  return `<button class="mp-row" data-pname="${esc(m.k)}"><span>${esc(m.k)} <small>${m.all.length}건</small></span><span>${stamp(m.l)}${m.l!==m.r?' – '+stamp(m.r):''}</span><span>${won(a.mean)}</span><span>${won(b.mean)}</span><span class="${cls(t)}">${diff(t)}</span><span>${c.n?won(c.mean):'—'}${c.n<14?'<small>'+c.n+'/14일</small>':''}</span></button>`;
 }).join('');
 function select(k,a,b){product=k;low=a;high=b;productRender();viewURL()}
 $('product').onchange=e=>select(e.target.value);
 $('from').onchange=e=>select(product,e.target.value,high<e.target.value?e.target.value:high);
 $('to').onchange=e=>select(product,low>e.target.value?e.target.value:low,e.target.value);
 $('presets').onclick=e=>{const b=e.target.closest('button');if(b)select(product,b.dataset.first,b.dataset.last)};
 $('pterm').onchange=e=>{seriesKey=e.target.value;productPlot()};
 $('productlist').onclick=e=>{const b=e.target.closest('[data-pname]');if(b){select(b.dataset.pname);$('products').scrollIntoView({block:'start'})}};
 $('days').onclick=e=>{const b=e.target.closest('[data-idx]');if(b)pin(+b.dataset.idx)};
 switchView(qs.get('marketView')==='posts'?'posts':'product',false);
}
function pin(i){
 activeDay=activeDay===i?null:i;
 $$('.mp-event').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.idx)===activeDay));
 if(activeDay==null)$('eventdetail')?.remove();
 else{
  $('eventdetail')?.remove();
  const d=model.days[i];
  $('days').insertAdjacentHTML('beforeend',`<div id="mt-eventdetail"><b>${fmt(d.dt)}　${won(d.total)}</b>${d.events.map(p=>`<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.name)} · ${esc(p.team)} ↗</a>`).join('')}</div>`);
 }
 productPlot();
}
function salesChecks(m){
 const [a,b,c]=m.segments;
 const days=m.segments.map(s=>m.days.filter(d=>d.zone===s.zone&&d.dt<=ds.asof));
 const [pre,,post]=days,closed=days.map(g=>g.length>0&&g.every(d=>d.values));
 const money=v=>v==null?'—':won(v);
 const change=(x,y)=>x==null||y==null?null:pct(x,y);
 const delta=(x,y)=>{
  const v=change(x,y);
  return '<span class="'+cls(v)+'">'+diff(v)+'</span>';
 };
 const cells=(title,values,format)=>`<tr><th scope="row">${title}</th>${values.map((v,i)=>'<td>'+format(v)+(i&&v!=null?'<small>'+delta(values[0],v)+'</small>':'')+'</td>').join('')}</tr>`;
 const qty=days.map(g=>avg(g.map(d=>d.qty)));
 const prices=m.segments.map((s,i)=>qty[i]>0?s.total/(qty[i]*s.n):null);
 const zig=m.segments.map((s,i)=>closed[i]?s.byChannel[1]+s.byChannel[2]:null);
 const other=m.segments.map((s,i)=>closed[i]?s.mean-zig[i]:null);
 const first=avg(pre.slice(0,7).map(d=>d.total)),last=avg(pre.slice(7,14).map(d=>d.total));
 const weekdays=closed[0]&&closed[2]?avg(post.map(d=>{
  const j=index(d.dt,m.first)%7;
  return (pre[j].total+pre[j+7].total)/2;
 })):null;
 const peak=closed[2]&&post.length>1?post.reduce((best,d)=>d.total>best.total?d:best):null;
 const trimmed=peak?(c.total-peak.total)/(c.n-1):null;
 const checkRow=(label,help,x,y)=>`<tr><th scope="row">${label}<small>${help}</small></th><td>${money(x)}</td><td>${money(y)}</td><td>${delta(x,y)}</td></tr>`;
 const range=(a,b)=>stamp(a)+'–'+stamp(b);
 return `<div class="mb-checks"><div>
  <h3>판매 수량과 결제액</h3>
  <table aria-label="판매량, 족당 결제액과 채널별 매출"><thead><tr><th>일평균</th><th>직전 14일</th><th>게시 기간</th><th>${c.n?'이후 '+c.n+'일':'이후 미집계'}</th></tr></thead><tbody>
  ${cells('판매 수량',qty,v=>v==null?'—':v.toFixed(1)+'족')}
  ${cells('족당 결제액',prices,money)}
  ${cells('지그재그',zig,money)}
  ${cells('그 외 5채널',other,money)}
  </tbody></table>
  <p>증감률은 직전 14일 대비입니다. 지그재그는 일반과 직진배송을 합쳤습니다. 족당 결제액은 각 구간의 총결제액을 판매 수량으로 나눈 값입니다.</p>
 </div><div><h3>비교 기준에 따른 매출 변화</h3>
  <table aria-label="게시 전 추세, 요일을 맞추거나 최고 매출일을 제외한 일평균 매출 비교"><thead><tr><th>일평균 매출</th><th>기준</th><th>비교</th><th>증감률</th></tr></thead><tbody>
  ${checkRow('게시 전 추세',range(pre[0].dt,pre[6].dt)+' → '+range(pre[7].dt,pre[13].dt),first,last)}
  ${checkRow('같은 요일 비교',c.n?'직전 같은 요일 → 이후 '+c.n+'일':'이후 집계 전',weekdays,closed[2]?c.mean:null)}
  ${checkRow('이후 최고일 제외',peak?'직전 14일 → '+stamp(peak.dt)+' 제외 '+(c.n-1)+'일':'이후 2일 이상 필요',closed[0]?a.mean:null,trimmed)}
  </tbody></table>
  <p>게시 후 각 날짜에 맞춰 직전 14일에서 같은 요일 두 날의 평균을 구했습니다. 최고일을 뺄 때는 직전 14일을 그대로 사용했습니다.${c.n<14?' 게시 후 수치는 14일이 될 때까지 잠정치입니다.':''}</p>
 </div></div>`;
}
function renderContext(m){
 const box=$('context'),meta=ds.context?.[m.k],rates=meta?.ranges?.[m.l+'/'+m.r];
 const [a,b,c]=m.segments;
 if(!rates){box.innerHTML='<p>같은 기간 다른 상품의 매출을 확인 중입니다.</p>'+salesChecks(m);return}
 const [peer,lastYear,all,express]=rates,ref=esc(meta.label),n=esc(m.k);
 const calc=f=>[b,c].map(s=>s.n?pct(f(a),f(s)):null);
 const mine=calc(s=>s.mean),fast=calc(s=>s.byChannel[2]),other=calc(s=>s.mean-s.byChannel[2]);
 const row=(label,values,style='')=>`<tr class="${style}"><th scope="row">${label}</th>${values.map(v=>'<td class="'+cls(v)+'">'+diff(v)+'</td>').join('')}</tr>`;
 const changes=[row(n,mine,'mb-key'),row('다른 '+ref,peer),row('작년 다른 '+ref,lastYear),row('다른 신발 전체',all),
   row(n+' · 직진',fast,'mb-sep'),row('다른 '+ref+' · 직진',express),row(n+' · 직진 제외',other)];
 const notes=[];
 const phase=c.n?c:b,period=c.n?'게시 후 '+c.n+'일':'게시 기간',j=c.n?1:0;
 if(a.total>0&&phase.total>0){
  const share=s=>Math.round(100*s.byChannel[2]/s.mean);
  notes.push('지그재그 직진배송 매출 비중은 직전 '+share(a)+'%, '+period+' '+share(phase)+'%입니다.');
 }
 if(c.n>=7&&a.n===14&&a.total>0){
  const post=m.days.filter(d=>d.zone===2&&d.values);
  const pre=m.days.slice(0,14);
  const wins=post.filter(d=>{const j=index(d.dt,m.first)%7;return d.total>(pre[j].total+pre[j+7].total)/2}).length;
  const zz=s=>s.byChannel[1]+s.byChannel[2],outside=s=>s.mean-zz(s);
  notes.push('게시 후 '+c.n+'일 중 '+wins+'일은 직전 두 주의 같은 요일 평균을 넘었습니다.');
  const zShare=c.mean>a.mean?(zz(c)-zz(a))/(c.mean-a.mean):null;
  if(zShare>=.5&&zShare<=1)notes.push('일평균 매출 증가액의 '+(zShare*100).toFixed(1)+'%가 지그재그 일반·직진배송 합계에서 나왔습니다.');
  const rest=d=>d.total-d.values[1]-d.values[2],top=post.reduce((p,d)=>rest(d)>rest(p)?d:p);
  const v=pct(outside(a),outside(c)),trim=pct(outside(a),(outside(c)*c.n-rest(top))/(c.n-1));
  if(v>0&&trim<0)notes.push('지그재그를 뺀 5채널은 '+diff(v)+'입니다. 이 중 매출이 가장 높았던 '+stamp(top.dt)+' 하루를 제외하면 '+diff(trim)+'입니다.');
 }
 if(m.first<='2026-12-07'&&phase.end>='2026-12-17'&&meta.week!=null){
  const four=first=>sum(m.days.filter(d=>d.dt>=first&&d.dt<=date(first,3)).map(d=>d.values[2]));
  const rel=pct(four('2026-12-07'),four('2026-12-14'));
  if(rel!=null)notes.push(`12/14–17 직진배송은 전주 같은 요일(12/7–10) 대비 ${n} <b>${diff(rel)}</b>, 다른 ${ref} <b>${diff(meta.week)}</b>였습니다.`);
 }
 if(a.zeros>=5)notes.push('직전 14일 중 '+a.zeros+'일은 판매가 없어 증감률이 크게 나올 수 있습니다. 재고와 판매 시작일을 함께 확인하세요.');
 if(m.k==='페탈')notes.push('페탈은 털안감 옵션을 포함해 일반 부츠와 방한화를 합쳐 비교합니다.');
 if(m.days.some(d=>d.events.some(p=>p.user==='@acofmag')))notes.push('어코프 게시물은 할인코드에 연결된 6종을 기준으로 분류했습니다.');
 if(['디케인','페탈'].includes(m.k)&&m.days.some(d=>d.dt==='2026-11-16'&&d.events.some(p=>p.user==='@z00_daa')))notes.push('11/16 주다 게시물에서 페탈과 디케인 두 제품이 모두 노출됐는지는 확인되지 않았습니다.');
 if(!a.total)notes.push('직전 매출이 0원이어서 해당 제품의 증감률을 계산할 수 없습니다.');
 if(c.n&&c.n<14)notes.push('마지막 게시 후 '+stamp(c.end)+'까지 '+c.n+'일만 반영했습니다. 14일 집계는 '+stamp(c.last)+' 마감 기준입니다.');
 const events=[
  ['2026-11-16','2026-12-02','지그재그 겨울 직잭팟','https://www.fnnews.com/news/202611161329110531'],
  ['2026-11-22','2026-12-02','무신사 무진장','https://www.musinsa.com/content/1569521073297955688'],
  ['2026-12-07','2026-12-13','직잭 어워즈','https://partnerlounge.kakaostyle.com/press/1618']
 ].filter(([start,end])=>end>=m.first&&start<=phase.end).map(([start,end,name,url])=>`<a target="_blank" rel="noopener noreferrer" href="${url}">${name} ${stamp(start)}–${stamp(end)} ↗</a>`);
 let title='같은 기간의 다른 상품';
 if(a.zeros>=5)title='판매가 드물었던 기준 기간';
 else if(phase.n>=3&&mine[j]!=null&&peer[j]!=null)title=period+' · '+(mine[j]>0&&peer[j]<0?'제품은 상승, 비교군은 하락':mine[j]<0&&peer[j]>0?'제품은 하락, 비교군은 상승':mine[j]>0&&peer[j]>0?'제품과 비교군 모두 상승':mine[j]<0&&peer[j]<0?'제품과 비교군 모두 하락':'비교군과의 차이');
 box.innerHTML=`<header><h3>같은 기간 다른 상품은?</h3><span>첫 게시 전 14일 대비 일평균 매출 변화</span></header>
 <div class="mb-columns"><table aria-label="제품과 비교군의 일평균 매출 증감률"><thead><tr><th>비교 대상</th><th>게시 기간</th><th>${c.n?'이후 '+c.n+'일'+(c.n<14?' · 잠정':''):'이후 미집계'}</th></tr></thead><tbody>${changes.join('')}</tbody></table>
 <div class="mb-note"><strong>${title}</strong>${notes.map(note=>'<p>'+note+'</p>').join('')}
 ${events.length?'<div class="mb-links">기간 중 채널 행사'+events.join('')+'</div>':''}</div></div>
 ${salesChecks(m)}
 <footer>비교군은 씨그로 7개 채널에서 판매한 착한구두 신발 중 추적 제품 ${Object.keys(ds.products).length}종과 기존 비교에서 제외한 샌더슨을 뺀 상품입니다. 작년 증감률은 작년 같은 날짜로 계산했습니다. 직진은 지그재그 직진배송을 뜻합니다. 행사·광고·재고·기온의 영향도 포함돼 있어 게시물의 기여도는 알 수 없습니다. ‘—’는 집계 전이거나 비교할 수 없는 값입니다.</footer>`;
}
function productRender(){
 const m=model=windowFor(product,low,high),[a,b,c]=m.segments;
 low=m.l;high=m.r;activeDay=null;
 $('product').value=product;
 for(const [id,d] of [['from',low],['to',high]]){
  $(id).innerHTML=m.dates.map(t=>option(t,fmt(t))).join('');$(id).value=d;$(id).disabled=m.dates.length===1;
 }
 const months=Array.from(new Set(m.dates.map(d=>d.slice(0,7))));
 const shortcuts=[['전체 기간',m.dates],...(months.length>1?months.map(mo=>[Number(mo.slice(-2))+'월',m.dates.filter(d=>d.startsWith(mo))]):[])];
 $('presets').innerHTML=shortcuts.map(([title,dates])=>`<button data-first="${dates[0]}" data-last="${dates.at(-1)}" aria-pressed="${low===dates[0]&&high===dates.at(-1)}">${title} · ${m.all.filter(p=>dates.includes(p.date)).length}건</button>`).join('');
 $('ptitle').textContent=product+' · '+m.events.length+'건 / 게시일 '+new Set(m.events.map(p=>p.date)).size+'일';
 const side=m.days.filter(d=>d.zone!==1&&d.events.length);
 $('pnote').textContent=[a.zeros?'직전 14일 중 판매 없는 날 '+a.zeros+'일':'',side.length?'비교 기간에 다른 게시일 '+side.length+'일 포함':'',ds.products[product].group==='방한화'?'기온에 따른 수요 변화 유의':'','같은 날 매출은 한 번만 집계'].filter(Boolean).join(' · ');
 const phase=['첫 게시 전','게시 기간','<span class="mp-long">마지막 </span>게시 후'];
 $('segments').innerHTML=m.segments.map((s,i)=>{
  const change=pct(a.mean,s.mean);
  return `<article class="mp-phase mp-z${i}"><div><b>${phase[i]} · ${s.n}${i===2&&s.n<14?'/14':''}일</b><span>${stamp(s.first)}${s.last!==s.first?' – '+stamp(s.last):''}</span></div>
  <div><strong>${s.n?won(s.mean):'—'}</strong><small>일평균</small></div>
  <div><span>${s.n?'총 '+won(s.total):'집계 예정'}</span>${i===2&&s.n<14?`<em>${s.n?stamp(s.end)+'까지':'집계 전'}</em>`:i?'<em class="'+cls(change)+'">직전 대비 '+diff(change)+'</em>':''}</div></article>`;
 }).join('');
 $('days').innerHTML=m.days.map((d,i)=>d.events.length?`<button class="mp-event" data-idx="${i}" aria-pressed="false"><b>${d.zone===1?'':'구간 밖 · '}${stamp(d.dt)}</b> ${d.events.map(e=>esc(e.name)).join(' · ')}</button>`:'').join('');
 const term=product==='카더 앵클'?'카더':product;
 const keys=['착한구두',term,'착한구두 '+term,...(ds.products[product].group==='방한화'?['방한화']:[])];
 if(!keys.includes(seriesKey))seriesKey='착한구두';
 $('pterm').innerHTML=keys.map(k=>option(k,(k==='방한화'?'시장 수요 · ':k===term?'상품명 · ':'')+k)).join('');
 $('pterm').value=seriesKey;
 renderContext(m);
 $('pchannels').innerHTML='<div><span>채널</span><span>직전</span><span>게시 기간</span><span>이후 '+c.n+'일</span></div>'+ds.channels.map((ch,i)=>`<div><span>${ch}</span>${m.segments.map(s=>'<b>'+(s.n?won(s.byChannel[i]):'—')+'</b>').join('')}</div>`).join('');
 $$('[data-pname]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pname===product));
 productPlot();
}
function productPlot(){
 if(!model||root.hidden||!isProduct())return;
 const m=model,N=m.days.length,focus=$('pgraph'),W=Math.floor(focus.getBoundingClientRect().width);
 if(!W)return;
 const L=W<520?42:60,R=14,dx=(W-L-R)/N,cx=i=>L+dx*(i+.5);
 const search=m.days.map(d=>d.values?ds.search[seriesKey]?.[index(d.dt,ds.start)]??null:null);
 const count=search.filter(t=>t!=null).length;
 const pre=search.slice(0,14),during=search.slice(14,14+m.span),after=search.slice(14+m.span).slice(0,m.segments[2].n);
 $('searchavg').textContent=count?'평균　'+[pre,during,after].map(a=>avg(a)?.toFixed(1)??'—').join('  →  '):'선택 구간에 제공된 검색지수 없음';
 $('psource').textContent=(seriesKey==='방한화'?'날씨에 따른 시장 수요 참고용입니다. ':seriesKey.startsWith('착한구두')?'':'동일한 이름의 다른 검색도 포함됩니다. ')+`검색어별 기간 최고 100 · ${count}일 제공 · 누락일이 있는 구간은 평균을 표시하지 않습니다.`;
 const labels=[],width=W<650?36:48;
 m.days.forEach((d,i)=>{
  if(!d.events.length)return;
  const x=cx(i),pos=Math.max(width/2,Math.min(W-width/2,x));
  let lane=0;
  while(labels.some(a=>a.lane===lane&&Math.abs(pos-a.pos)<width+2))lane++;
  labels.push({x,i,lane,pos,d});
 });
 const colors=['#92a9b9','#117863','#4777b3'];
 for(const id of ['pgraph','psearch']){
  const isSale=id==='pgraph',el=$(id);
  const top=isSale?32+Math.max(0,...labels.map(a=>a.lane))*22:12;
  const height=isSale?(W<550?157:191):94,bottom=top+height,H=bottom+26;
  const values=isSale?m.days.map(d=>d.total):search;
  const peak=Math.max(1,...values.filter(n=>n!=null));
  const step=10**Math.floor(Math.log10(peak))/2;
  const max=isSale?Math.ceil(peak/step)*step:100,y=v=>bottom-height*v/max;
  let html=`<svg width="${W}" height="${H}" role="img" aria-label="${esc(product)} ${isSale?'일별 매출과 게시일':esc(seriesKey)+' 검색지수'}">`;
  const last=m.days.findIndex(d=>!d.values);
  for(const [start,n,color] of [[0,14,'#f1f5f8'],[14,m.span,'#e8f5ef'],[14+m.span,14,'#eef4fc']]){
   html+=`<rect x="${L+dx*start}" y="${top}" width="${dx*n}" height="${height}" fill="${color}"/>`;
  }
  if(last>=0){
   html+=`<rect x="${L+dx*last}" y="${top}" width="${(N-last)*dx}" height="${height}" fill="#f5f5f5"/>`;
   if((N-last)*dx>=38)html+=`<text x="${W-R-(N-last)*dx/2}" y="${y(.35*max)}" text-anchor="middle">예정</text>`;
  }
  for(const f of (isSale?[0,.25,.5,.75,1]:[0,.5,1])){
   html+=`<path d="M${L} ${y(f*max)} H${W-R}" stroke="#d8e2e5" stroke-dasharray="3 3"/><text x="${L-6}" y="${y(f*max)+4}" text-anchor="end">${isSale&&f?man(max*f):max*f}</text>`;
  }
  const stride=Math.max(1,Math.ceil(54/dx));
  for(let i=0;i<N;i+=stride)html+=`<text x="${Math.min(cx(i),W-17)}" y="${bottom+18}" text-anchor="middle">${stamp(m.days[i].dt)}</text>`;
  let path='';
  values.forEach((v,i)=>{
   if(v==null)return;
   if(isSale)html+=`<rect data-sale="${v}" x="${cx(i)-dx*.36}" y="${y(v)}" width="${dx*.72}" height="${bottom-y(v)}" rx="${Math.min(2,dx*.16)}" fill="${colors[m.days[i].zone]}"/>`;
   else{
    path+=(i&&values[i-1]!=null?'L':'M')+cx(i)+' '+y(v);
    html+=`<circle cx="${cx(i)}" cy="${y(v)}" r="${Math.min(3,dx*.31)}" fill="#5757b4"/>`;
   }
  });
  if(!isSale)html+=`<path d="${path}" stroke="#5757b4" fill="none" stroke-width="2"/>`;
  if(isSale)for(const {x,pos,lane} of labels)html+=`<path d="M${pos} ${top-8-lane*22}L${x} ${top}" stroke="#bd5b2b" opacity=".75"/>`;
  for(const {x,pos,lane,d,i} of labels){
   const on=activeDay===i,col=on?'#973d0d':d.zone===1?'#bd5b2b':'#667885',yy=top-16-lane*22;
   html+=`<path d="M${x},${top}V${bottom}" stroke="${col}" stroke-dasharray="3 3" stroke-width="${on?2:1}" opacity="${on?1:.54}"/>`;
   if(isSale)html+=`<g data-marker="${i}" data-inrange="${d.zone===1?'yes':'no'}" style="cursor:pointer"><circle cx="${x}" cy="${top}" r="3" fill="${col}"/><rect x="${pos-width/2}" y="${yy-9}" width="${width}" height="18" fill="${on?col:d.zone===1?'#fbe7d8':'#dee5eb'}" rx="4"/><text x="${pos}" y="${yy+4}" text-anchor="middle" fill="${on?'white':d.zone===1?'#94421b':'#37485b'}" font-weight="bold">${stamp(d.dt)}</text></g>`;
  }
  html+=`<rect class="mp-hover" y="${top}" height="${height}" width="${dx}" x="${cx(activeDay||0)-dx/2}" fill="#273942" opacity="${activeDay==null?0:.12}" pointer-events="none"/></svg><div class="mt-tip" hidden></div>`;
  el.innerHTML=html;
  const which=e=>Math.max(0,Math.min(N-1,Math.floor((e.clientX-el.getBoundingClientRect().left-L)/dx)));
  function inspect(i){
   const d=m.days[i],tip=el.lastElementChild;
   $$('.mp-hover').forEach(c=>{c.setAttribute('x',cx(i)-dx/2);c.setAttribute('opacity',.12)});
   tip.textContent=[stamp(d.dt),d.values?won(d.total):'집계 예정',search[i]==null?'':'검색 '+search[i].toFixed(1),...d.events.map(p=>p.name)].filter(Boolean).join(' · ');
   tip.hidden=false;
   tip.style.left=Math.max(0,Math.min(W-tip.offsetWidth,cx(i)-tip.offsetWidth/2))+'px';
  }
  el.onpointerdown=el.onpointermove=e=>{if(!e.target.closest('[data-marker]'))inspect(which(e))};
  el.onpointerleave=el.onblur=()=>{
   el.lastElementChild.hidden=true;
   $$('.mp-hover').forEach(c=>{c.setAttribute('x',cx(activeDay||0)-dx/2);c.setAttribute('opacity',activeDay==null?0:.12)});
  };
  let current=14;
  el.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();current=Math.min(N-1,Math.max(0,current+(e.key==='ArrowRight'?1:-1)));inspect(current)}};
  el.onclick=e=>{
   const i=Number(e.target.closest('[data-marker]')?.dataset.marker??which(e));
   if(m.days[i].events.length)pin(i);
  };
 }
}

async function open(){
 if(root.hidden||busy)return;
 if(ready){charts();return}
 busy=true;
 try{
  const r=await fetch('./market-trend.json?v=4',{cache:'no-cache'});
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
