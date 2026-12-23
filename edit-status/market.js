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

// Day-level analysis. Never add sales from overlapping post windows.
let overview=[],extra=[],postProduct='',overviewType='products',overviewFilter='all',overviewNeedle='',overviewGroup='전체';
const promoWindows=[
 ["2026-04-02","2026-04-19","퀸잇","럭퀸세일","https://www.newswire.co.kr/newsRead.php?no=1031563",[],""],
 ["2026-04-27","2026-05-12","에이블리","8주년 메가세일","https://www.edaily.co.kr/News/Read?newsId=02961846645419400",["샤일러"],"시즌 기록"],
 ["2026-06-14","2026-06-24","무신사","여름 무진장","https://www.musinsa.com/content/1513784270864952550?contentCategoryCode=019002001",[],""],
 ["2026-06-15","2026-06-29","지그재그","여름 직잭팟","https://partnerlounge.kakaostyle.com/press/1473",[],""],
 ["2026-06-22","2026-07-07","에이블리","여름 블랙프라이데이","https://www.ablyads.com/ably-summerbf-goal",[],""],
 ["2026-06-28","2026-06-28","지그재그","착한구두 라이브 특가","",["데릴"],"라이브 공지"],
 ["2026-07-13","2026-07-27","지그재그","서머 시즌오프","https://www.edaily.co.kr/News/Read?newsId=02443606645514192",[],""],
 ["2026-07-20","2026-07-30","무신사","상반기 결산 온라인 특가","https://www.yna.co.kr/view/AKR20260717017500030",[],""],
 ["2026-09-28","2026-10-12","지그재그","가을 직잭팟","https://partnerlounge.kakaostyle.com/press/1560",[],""],
 ["2026-10-26","2026-10-26","에이블리","착한구두 라이브 특가","",["블래티"],"라이브 상품표"],
 ["2026-10-30","2026-11-08","W컨셉","쓱데이","https://wconceptpartner.co.kr/newsroom/?bmode=view&idx=175336380&q=YToyOntzOjEyOiJrZXl3b3JkX3R5cGUiO3M6MzoiYWxsIjtzOjQ6InBhZ2UiO2k6MTt9&t=board",[],""],
 ["2026-11-04","2026-11-18","퀸잇","럭퀸세일","https://www.ktnews.com/news/articleView.html?idxno=149914",[],""],
 ["2026-11-09","2026-11-15","지그재그","쇼핑몰 쿠폰 행사","https://partnerlounge.kakaostyle.com/press/1584",[],""],
 ["2026-11-09","2026-11-19","29CM","겨울 이구위크","https://www.yna.co.kr/view/AKR20261106067700030",[],""],
 ["2026-11-09","2026-11-25","W컨셉","더블유위크","https://wconceptpartner.co.kr/newsroom/?bmode=view&idx=175521323&q=YToyOntzOjEyOiJrZXl3b3JkX3R5cGUiO3M6MzoiYWxsIjtzOjQ6InBhZ2UiO2k6MTt9&t=board",[],""],
 ["2026-11-16","2026-12-02","지그재그","겨울 직잭팟","https://partnerlounge.kakaostyle.com/press/1596",[],""],
 ["2026-11-16","2026-12-03","에이블리","에블프","https://ktnews.com/news/articleView.html?idxno=150195",[],""],
 ["2026-11-18","2026-11-18","무신사","페탈 쿠폰 노출 확인","",["페탈"],"당일 확인"],
 ["2026-11-22","2026-12-02","무신사","겨울 무진장 온라인","https://prd-new.corp.musinsa.com/newsroom/press/detail/1787",[],""],
 ["2026-11-27","2026-11-29","W컨셉","어게인 세일","https://wconceptpartner.co.kr/newsroom/?bmode=view&idx=176020679&q=YToyOntzOjEyOiJrZXl3b3JkX3R5cGUiO3M6MzoiYWxsIjtzOjQ6InBhZ2UiO2k6MTt9&t=board",[],""],
 ["2026-12-07","2026-12-13","지그재그","직잭 어워즈","https://partnerlounge.kakaostyle.com/press/1618",[],""],
 ["2026-12-07","2026-12-15","에이블리","홀리데이","https://www.pinpointnews.co.kr/news/articleView.html?idxno=511540",[],""],
 ["2026-12-07","2026-12-17","무신사","연말 결산 빅세일","https://www.musinsa.com/content/1577142824235332368",[],""],
 ["2026-12-14","2026-12-14","지그재그","착한구두 라이브 특가","",["페탈","무비","시트롱","포븐","풀문","놀킨"],"라이브 상품표"]
];
const finite=Number.isFinite;
const rate=(base,next)=>finite(base)&&finite(next)?pct(base,next):null;
const deltaPP=v=>finite(v)?diff(v)+'p':'—';
const rateVs=(v,peer)=>finite(v)&&finite(peer)?v-peer:null;
const mean=(rows,key)=>avg(rows.map(d=>d[key]));
const asPct=v=>finite(v)?diff(v):'—';
const trendLabels={up:'상승 경향',down:'하락 경향',mixed:'방향 혼재',weak:'비교 기준 부족',wait:'관찰 중',multi:'여러 제품',overlap:'다른 게시물 겹침'};
const badge=(k,text=trendLabels[k])=>`<span class="ms-tag ms-${k}">${esc(text)}</span>`;
const titleOf=a=>((a.n<14&&['up','down','mixed'].includes(a.kind))?'잠정 ':'')+trendLabels[a.kind];
const peerOn=(k,dt)=>ds.context?.[k]?.peerIndex?.[index(dt,ds.products[k].first)]??null;
const sameWindow=p=>[...posts,...extra].filter(r=>r!==p&&p.products.some(k=>r.products.includes(k))&&index(r.date,p.date)>=-14&&index(r.date,p.date)<=Math.min(13,index(ds.asof,p.date)));
function supplemental(){
 // Only matching, independently checked single-product registration records.
 const map={'DhDKR6Bij73':'포븐','DhC-6Wsypqt':'클로이'};
 let items=[];
 try{items=JSON.parse(document.getElementById('content-data')?.textContent||'{}').items||[]}catch{}
 return items.flatMap(x=>{
  const key=(x.url||'').match(/\/(?:reel|p)\/([\w-]+)/)?.[1],k=map[key];
  if(!k||!x.product?.startsWith(k+' ')||x.date!=='2026-12-17'||x.date>ds.asof||posts.some(p=>mediaId(p.url)===key))return [];
  return [{date:x.date,products:[k],name:x.name,user:'@'+x.h,extra:true}];
 });
}
function readTrend(before,after,need=7){
 const n=after.length,base=mean(before,'total'),observed=mean(after,'total');
 const change=rate(base,observed),peer=rate(mean(before,'peer'),mean(after,'peer'));
 const gap=rateVs(change,peer),qty=rate(mean(before,'qty'),mean(after,'qty'));
 const zeros=before.filter(d=>d.total===0).length;
 const priorWeek=mean(before.slice(7),'total'),drift=rate(mean(before.slice(0,7),'total'),priorWeek);
 const lastWeek=rate(priorWeek,observed);
 const reference=after.map(d=>{
   if(before.length!==14)return null;
   const j=index(d.dt,before[0].dt)%7;
   return avg([before[j]?.total??null,before[j+7]?.total??null]);
 });
 const matched=rate(avg(reference),observed),wins=after.filter((d,i)=>d.total>reference[i]).length;
 const trimmed=n>1?rate(base,(observed*n-Math.max(...after.map(d=>d.total)))/(n-1)):null;
 let kind='mixed',reason='';
 if(n<need){kind='wait';reason='게시 후 '+n+'/14일 집계'+(zeros>=5?' · 직전 미판매 '+zeros+'일':'')}
 else if(before.length!==14||!finite(change)||zeros>=5||![gap,qty,matched,trimmed].every(finite)){
  kind='weak';reason=zeros>=5?'직전 14일 중 판매 없는 날 '+zeros+'일':!base?'직전 판매 기준 없음':'수량 또는 비교군 부족';
 }else if([change,gap,qty,matched,trimmed].every(v=>v>0)&&wins>n/2){
  kind='up';reason='수량도 늘고 동종 제품보다 상승';
 }else if([change,gap,qty,matched,trimmed].every(v=>v<0)&&after.filter((d,i)=>d.total<reference[i]).length>n/2){
  kind='down';reason='수량도 줄고 동종 제품보다 하락';
 }else if(change>0&&gap<=0)reason='매출은 올랐지만 동종 제품도 상승';
 else if(change<0&&gap>=0)reason='매출은 줄었지만 동종 제품보다 선방';
 else if(change*trimmed<=0)reason='최고 매출일 제외 시 추세 불분명';
 else if(change*qty<=0)reason='매출과 수량의 방향이 다름';
 else reason='같은 요일 비교에서 일관되지 않음';
 return {n,kind,reason,base,change,observed,peer,gap,qty,zeros,drift,lastWeek,matched,wins,trimmed};
}
function ranks(xs){
 const sorted=xs.map((v,i)=>({v,i})).sort((a,b)=>a.v-b.v),result=[];
 for(let i=0;i<sorted.length;){
  let j=i+1;while(j<sorted.length&&sorted[j].v===sorted[i].v)j++;
  for(let k=i;k<j;k++)result[sorted[k].i]=(i+j-1)/2;
  i=j;
 }
 return result;
}
function spearman(x,y){
 if(x.length<2||x.length!==y.length||!x.every(finite)||!y.every(finite))return null;
 const a=ranks(x),b=ranks(y),mid=(x.length-1)/2;
 let xy=0,xx=0,yy=0;
 a.forEach((v,i)=>{const dx=v-mid,dy=b[i]-mid;xy+=dx*dy;xx+=dx*dx;yy+=dy*dy});
 return xx&&yy?xy/Math.sqrt(xx*yy):null;
}
function association(days){
 // Identical start dates for lags 0..3. Exclude unregistered or out-of-scope start dates.
 const pairs=days.slice(0,-3).map((d,i)=>({x:d.events.length,seq:days.slice(i,i+4)}))
   .filter(({seq})=>!seq[0].untracked&&!seq[0].outside&&seq.every(d=>finite(d.total)));
 const x=pairs.map(p=>p.x),count=x.filter(Boolean).length, n=x.length;
 const enough=n>=14&&count>=3&&n-count>=5;
 const raw=[],rel=[];
 for(let lag=0;lag<=3;lag++){
  raw.push(enough?spearman(x,pairs.map(p=>p.seq[lag].total)):null);
  rel.push(enough?spearman(x,pairs.map(({seq})=>seq[lag].peer>0?seq[lag].total/seq[lag].peer:null)):null);
 }
 return {n,count,raw,rel,enough};
}
function productTrend(m){
 const {k}=m,days=m.days.filter(d=>d.dt<=ds.asof).map(d=>({...d,peer:peerOn(k,d.dt),
   outside:d.zone!==1&&d.events.length>0,untracked:extra.some(p=>p.products.includes(k)&&p.date===d.dt)}));
 const part=i=>days.filter(d=>d.zone===i);
 const pre=part(0),during=part(1),after=part(2),a=readTrend(pre,after);
 const side=days.filter(d=>d.outside),untracked=days.filter(d=>d.untracked);
 if((side.length||untracked.length)&&!['weak','wait'].includes(a.kind)){
  a.kind='overlap';a.reason='다른 게시일과 겹쳐 이 구간의 영향을 분리하기 어려워요';
 }
 const start=rate(a.base,mean(during,'total')),peerStart=rate(mean(pre,'peer'),mean(during,'peer'));
 return {...a,m,k,group:ds.products[k].group,start,peerStart,weekStart:rate(mean(pre.slice(7),'total'),mean(during,'total')),
  corr:association(days),
  side:side.length,untracked:untracked.map(d=>stamp(d.dt))};
}
function postTrend(p){
 const same=sameWindow(p),multi=p.products.length>1,k=p.products[0];
 const days=p.daily.map((_,i)=>{
  const dt=date(p.date,i-14),prd=ds.products?.[k],j=prd?index(dt,prd.first):-1;
  return {dt,total:p.values[i],peer:multi?null:peerOn(k,dt),qty:multi?null:prd?.qty?.[j]??null};
 });
 const a=readTrend(days.slice(0,14),days.slice(14,14+p.n),14);
 const kind=multi?'multi':a.n<14?'wait':same.length?'overlap':a.kind;
 return {...a,p,k,kind,same,multi,reason:multi?p.products.length+'개 제품의 합산 매출':a.n<14?a.reason:same.length?'같은 제품의 다른 게시물 '+same.length+'건':a.reason};
}
function stat(label,value,sub=''){
 return `<div><small>${esc(label)}</small><strong>${esc(value)}</strong>${sub?'<span>'+esc(sub)+'</span>':''}</div>`;
}
const rho=r=>finite(r)?Math.abs(r)<.005?'0.00':(r>0?'+':'')+r.toFixed(2):'—';
const action=(name,data,text)=>`<button type="button" class="ms-action" data-ms-${name}="${esc(data)}">${esc(text)} →</button>`;
function corrBlock(a){
 const c=a.corr;
 const r=(title,values)=>`<div><b>${title}</b>${values.map(v=>'<span class="'+cls(v)+'">'+rho(v)+'</span>').join('')}</div>`;
 const note=!c.enough?'같은 기준으로 비교할 날짜가 적어 계수를 표시하지 않습니다.':c.count<7?'게시일이 '+c.count+'일뿐이라 계수는 참고용입니다.':'한 게시일의 매출이 결과를 크게 바꿀 수 있습니다.';
 return `<section class="ms-corr"><div class="ms-line"><h3>게시 건수와 매출의 상관관계</h3><span>비교 ${c.n}일 · 게시일 ${c.count}일</span></div>
 <div class="ms-ct"><div><b>스피어만 상관계수</b><span>당일</span><span>1일 뒤</span><span>2일 뒤</span><span>3일 뒤</span></div>${r('매출',c.raw)}${r('동종 대비 매출',c.rel)}</div>
 <p>${note} +1에 가까울수록 많이 올린 날과 높은 매출이 함께 나타나고, 0 근처는 일정한 관계가 약합니다. 음수는 반대 방향입니다.</p>
 <details><summary>어떻게 비교했나요?</summary>같은 날짜에 올린 여러 건은 한 날짜의 게시 건수로 셉니다. 첫 게시 14일 전부터 마지막 게시 14일 뒤까지, 당일과 이후 3일 매출이 모두 확인된 날짜만 네 열에 똑같이 사용합니다. 선택 밖 게시일은 시작일에서 뺍니다. 이후 3일에는 다른 게시물의 영향도 섞입니다. 동종 대비 매출은 제품 일매출을 다른 ${esc(ds.context?.[a.k]?.label||'동종 제품')}의 같은 날 매출지수로 나눈 값입니다. 동점은 평균 순위를 사용합니다. 비교일 14일, 게시일 3일, 미게시일 5일 미만이거나 값이 일정하면 표시하지 않습니다. 시차별 비교는 탐색용이며 인과관계나 통계적 유의성을 뜻하지 않습니다.</details></section>`;
}




// Match by URL, never by creator alone. Keep cumulative counts separate from fixed-age observations.
let liveContent={},previous=null,rxMode='views';
const timeOf=t=>typeof t==='number'?t:Date.parse(t)||0;
const measuredDay=(t,dt)=>timeOf(t)?index(new Date(timeOf(t)+9*3600000).toISOString().slice(0,10),dt):null;
const mediaId=url=>String(url||'').match(/\/(?:reels?|p)\/([\w-]+)/)?.[1]||String(url||'').match(/youtube\.com\/watch\?v=([\w-]+)/)?.[1];
function bindResponses(){
 let content={};
 try{content=JSON.parse(document.getElementById('content-data')?.textContent||'{}')}catch{}
 const source=[...content.items||[],...content.seoulItems||[]];
 const find=(rows,key,field='url')=>{
  const hits=key?rows.filter(x=>mediaId(x[field])===key):[];
  return hits.length===1?hits[0]:null;
 };
 const take=m=>m&&({...m,at:m.actualCollectedAt,viewsAt:m.viewsCollectedAt});
 posts.forEach(p=>{
  const key=mediaId(p.url),x=find(source,key);
  const c=find(liveContent.creators||[],key,'postUrl'),seoul=find(liveContent.seoulItems||[],key);
  const slot=take(c?.engagement?.find(m=>m.slot==='1week'&&m.actualCollectedAt));
  const week=slot||seoul?.w?.['7d']||x?.w?.['7d'];
  const valid=(m,k)=>finite(m?.[k])&&m[k]>=0&&!m.missingMetrics?.includes(k)&&!m.estimatedMetrics?.includes(k)&&!m.roundedMetrics?.includes(k);
  const metric=k=>valid(week,k)?week[k]:null;
  const sales=x?.salesTracking==='direct'&&finite(x.rev?.revenue)?x.rev:null;
  const snaps=[x?.cumulativeViews,...Object.values(x?.w||{}),...Object.values(x?.pub?.w||{}),
   ...(x?.receivedInsights||[]).filter(v=>mediaId(v.postUrl)===key),...Object.values(seoul?.w||{}),
   ...(c?.engagement||[]).map(take),take(c?.engagementBaseline),take(c?.latestViews)]
   .filter(m=>valid(m,'views')&&timeOf(m.viewsAt||m.at)).sort((a,b)=>timeOf(a.viewsAt||a.at)-timeOf(b.viewsAt||b.at));
  const latest=snaps.at(-1),views=metric('views');
  const late=!!week&&(!!week.isLate||measuredDay(week.at,p.date)!==7);
  const viewLate=!!week?.isLate||measuredDay(week?.viewsAt||week?.at,p.date)!==7;
  const review=finite(views)&&finite(latest?.views)&&latest.views<views;
  p.rx={saves:metric('saves'),shares:metric('shares'),late,viewLate,review,views,latest:latest?.views??null,sales};
  p.check=postTrend(p);
 });
}
const reactions=p=>finite(p.rx.saves)&&finite(p.rx.shares)?p.rx.saves+p.rx.shares:null;
const metricLabel=n=>finite(n)?num(n)+'회':'—';
const qualifying=p=>finite(reactions(p))&&!p.rx.late;
const metricName={views:'7일 조회수',reactions:'7일 저장·공유',both:'둘 다 상위',viral:'7일 10만 뷰 이상',latest:'누적 조회수'};
const measure=(p,kind)=>kind==='reactions'?(qualifying(p)?reactions(p):null):kind==='latest'?p.rx.latest:
 kind==='views'&&(p.rx.viewLate||p.rx.review)?null:p.rx[kind];
const rxStatus=p=>p.rx.review?'누적보다 커서 검토 중':finite(p.rx.views)&&p.rx.viewLate?'시점 불일치':'';
const totalMetric=(rows,key)=>{const vs=rows.map(p=>measure(p,key)).filter(finite);return vs.length?sum(vs):null};
function rxTotals(rows){
 const viewable=rows.filter(p=>finite(measure(p,'views')));
 const valid=key=>rows.filter(p=>!p.rx.late&&finite(p.rx[key]));
 const single=(key,title)=>stat(title,metricLabel(totalMetric(valid(key),key)),'비교 가능 '+valid(key).length+'/'+rows.length+'건');
 return stat('7일 조회수',metricLabel(totalMetric(viewable,'views')),'비교 가능 '+viewable.length+'/'+rows.length+'건')+
 stat('누적 조회수',metricLabel(totalMetric(rows,'latest')),'최신 기록 '+rows.filter(p=>finite(p.rx.latest)).length+'/'+rows.length+'건')+
 single('saves','7일 저장')+single('shares','7일 공유');
}


const midValue=values=>{
 const a=values.filter(finite).sort((a,b)=>a-b),n=a.length;
 return n?(a[(n-1)>>1]+a[n>>1])/2:null;
};
const firstDate=(season,k)=>season.posts.filter(p=>p.products.includes(k)).map(p=>p.date).sort()[0];
const ip={focus:'first',days:7,metric:'views',group:'전체',season:'current',show:false};
const focusNames={first:'첫 게시 전후',top:'반응 상위',seasons:'시즌 비교',archive:'이전 게시물'};
function loadImpactState(qs){
 if(Object.hasOwn(focusNames,qs.get('impact')))ip.focus=qs.get('impact');
 if([3,7,14].includes(+qs.get('days')))ip.days=+qs.get('days');
 if(Object.hasOwn(metricName,qs.get('by')))ip.metric=qs.get('by');
 if(qs.get('period')==='previous')ip.season='previous';
}
function writeImpactURL(url){
 if(ip.focus!=='first')url.searchParams.set('impact',ip.focus);
 if(ip.days!==7)url.searchParams.set('days',ip.days);
 if(ip.focus==='top'){
  if(ip.season==='previous')url.searchParams.set('period','previous');
  else if(ip.metric!=='views')url.searchParams.set('by',ip.metric);
 }
}
// Product series count a date only once, even for multiple creator posts.
// The historical snapshot only exports the common five-channel aggregates.
function impactStats({k,dt,post=null,old=false,common=false},horizon=ip.days){
 const season=old?previous:ds;
 const item=season.products[k],multi=post?.products.length>1;
 const names=multi?post.products:[k];
 const blocked=!!post?.excluded||names.some(n=>!season.products[n]);
 const chs=common?previous.channels.map(c=>ds.channels.indexOf(c)):null;
 const seq=Array.from({length:28},(_,i)=>{
  const on=date(dt,i-14);
  if(blocked||(!old&&on>ds.asof))return {};
  const cells=names.map(n=>{
   const product=season.products[n],j=index(on,product.first),c=product.daily[j];
   if(!c)return {};
   return old?{sale:c[0],qty:c[1]}:{sale:chs?sum(chs.map(col=>c[col])):sum(c),qty:chs?null:product.qty[j]};
  });
  const total=cells.every(c=>finite(c.sale))?sum(cells.map(c=>c.sale)):null;
  const qty=cells.every(c=>finite(c.qty))?sum(cells.map(c=>c.qty)):null;
  return {total:multi&&!old?post.values[i]:total,qty,peer:old||common||multi?null:peerOn(k,on)};
 });
 const before=seq.slice(0,14),base=mean(before,'total'),zeros=before.filter(d=>d.total===0).length;
 const calculate=n=>{
  const after=seq.slice(14,14+n),observed=mean(after,'total'),count=after.filter(d=>finite(d.total)).length;
  const change=rate(base,observed),peer=rate(mean(before,'peer'),mean(after,'peer'));
  const qty=rate(mean(before,'qty'),mean(after,'qty'));
  const reason=blocked?'자사몰만 집계':count<n?'집계 '+count+'/'+n+'일':!finite(change)?'기준 부족':zeros>=5?'직전 미판매 '+zeros+'일':multi?'복수 제품':'';
  return {change,qty,peer,gap:rateVs(change,peer),reason,count,base,observed};
 };
 const related=(old?previous.posts:[...posts,...extra]).filter(x=>names.some(n=>x.products.includes(n))&&index(x.date,dt)>=-14&&index(x.date,dt)<horizon&& (old||x.date<=ds.asof));
 const others=post?related.filter(x=>x!==post):related.filter((x,i)=>i!==related.findIndex(t=>t.date===dt&&!t.extra));
 const byDay=related.filter(x=>x.date===dt&&!x.extra);
 const a=calculate(horizon);
 const prev=mean(before.slice(7),'total'),drift=rate(mean(before.slice(0,7),'total'),prev),recent=rate(prev,a.observed);
 const daily=seq.slice(14,14+horizon).map(x=>x.total);
 const withoutPeak=daily.every(finite)?rate(base,(sum(daily)-Math.max(...daily))/(horizon-1)):null;
 return {...a,old,common,post,k,dt,drift,recent,withoutPeak,group:item?.group,byDay,other:others.length,more:[3,7,14].map(calculate),
    highlight:!a.reason&&a.change>0&&a.gap>0,token:dt+'|'+k};
}
function firstImpact(old,common){
 const source=old?previous:ds;
 return Object.keys(source.products).map(k=>impactStats({k,dt:firstDate(source,k),old,common})).sort((a,b)=>a.dt.localeCompare(b.dt));
}
function impactAggregate(all){
 const dedup=new Map();
 for(const a of all)if(!a.reason&&!dedup.has(a.token))dedup.set(a.token,a);
 const rows=[...dedup.values()],n=rows.length;
 const median=key=>midValue(rows.map(a=>a[key]));
 return {n,rows,change:median('change'),gap:median('gap'),qty:median('qty'),
  rise:rows.filter(a=>a.change>0).length,win:rows.filter(a=>a.highlight).length,
  peerN:rows.filter(a=>finite(a.gap)).length,over:rows.filter(a=>a.other).length};
}
function rankedPosts(old,metric){
 if(metric==='both'||metric==='viral'){
  const byViews=rankedPosts(false,'views'),byRx=rankedPosts(false,'reactions');
  // Restore all eligible posts before applying a new threshold (including same-day rows).
  const pool=posts.filter(p=>finite(measure(p,'views'))&&(metric==='viral'||qualifying(p)))
   .map(post=>({...impactStats({post,k:post.products[0],dt:post.date}),score:post.rx.views})).sort((a,b)=>b.score-a.score);
  const test=p=>metric==='viral'?p.score>=100000:p.score>=byViews.cut&&reactions(p.post)>=byRx.cut;
  const top=pool.filter(test),ids=new Set(top.map(p=>p.token));
  return {top,total:pool.length,rest:pool.filter(p=>!test(p)&&!ids.has(p.token)),cut:byViews.cut,second:byRx.cut};
 }
 const eligible=(old?previous.posts:posts).filter(p=>!p.excluded&&finite(measure(p,metric))).sort((a,b)=>measure(b,metric)-measure(a,metric));
 const cut=eligible.length?measure(eligible[Math.ceil(eligible.length/4)-1],metric):null;
 const pairs=eligible.map(post=>({...impactStats({k:post.products[0],dt:post.date,post,old}),score:measure(post,metric)}));
 const top=pairs.filter(a=>a.score>=cut),ids=new Set(top.map(a=>a.token));
 return {top,cut,total:pairs.length,rest:pairs.filter(a=>a.score<cut&&!ids.has(a.token))};
}
const miButtons=(prop,options)=>`<div class="mi-buttons">${Object.entries(options).map(([v,l])=>`<button type="button" data-mi="${prop}" value="${v}" aria-pressed="${String(prop==='correlation'?rxMode:ip[prop])===v}">${esc(l)}</button>`).join('')}</div>`;
const miPeriod=()=>miButtons('days',{'3':'3일','7':'7일','14':'14일'});
function impactCell(a){
 if(!finite(a.change))return '—';
 const width=Math.min(Math.abs(a.change),100)*.46;
 return `<b class="${cls(a.change)}">${diff(a.change)}</b><span class="mi-track"><i style="width:${width}%;left:${a.change>=0?50:50-width}%"></i></span>`;
}
function impactTable(items,mode){
 const first=mode==='first',old=items[0]?.old,common=items[0]?.common;
 const header=first?['제품 · 첫 게시일','게시 전 일매출','게시 후 일매출','일매출 증감',common?'같은 날 게시':'동종과 차이',common?'비교 상태':'수량 증감']:
  ['게시물 · 제품','7일 조회',old?'게시 전 일매출':ip.metric==='latest'?'누적 조회':'7일 저장 / 공유','일매출 증감',old?'게시 후 일매출':'동종과 차이','수량 증감'];
 if(!items.length)return '<p class="mi-note">조건을 충족한 게시물이 없습니다.</p>';
 function line(a){
  const p=a.post,names=first?a.k:p.products.join(' · ');
  const id=first?esc(names):esc(p.user);
  const meta=stamp(a.dt)+' · '+(first?'게시 '+a.byDay.length+'건':names);
  const currentView=p&&measure(p,'views'),react=p&&!p.rx.late?[p.rx.saves,p.rx.shares].map(v=>finite(v)?num(v):'—').join(' / '):'—';
  const value=n=>finite(n)?won(n):'—';
  const caption=a.reason|| (a.other?'다른 게시물 '+a.other+'건':'추가 게시 없음');
  const cells=[id+'<small>'+esc(meta)+'</small>',
    first?value(a.base):metricLabel(currentView),
    first?value(a.observed):old?value(a.base):ip.metric==='latest'?metricLabel(p.rx.latest):react,impactCell(a),
    common?a.byDay.length+'건':old?value(a.observed):deltaPP(a.gap),common?caption:asPct(a.qty)];
  const metrics=a.more.map((m,i)=>stat('게시 후 '+[3,7,14][i]+'일',asPct(m.change),finite(m.gap)?'동종과 차이 '+deltaPP(m.gap):m.reason||'일평균 기준')).join('');
  const check=campaignWindow(a,ip.days);
  const buttons=first?(old?'':periodButton(a.k,a.dt,a.k+' 첫 게시 구간')):old?'':action('post',p.id,'게시물 상세');
  const links=(first?a.byDay:[p]).map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.user)} 원문 ↗</a>`).join(' ');
  return `<details class="mi-detail"><summary class="mi-row">${cells.map((v,i)=>`<span data-label="${header[i]}">${v}${i===0&&!common?'<em>'+caption+'</em>':''}</span>`).join('')}</summary>
  <div class="mi-sub"><b>${esc(names)} · ${stamp(a.dt)}</b>　${a.reason?'요약 제외 · '+a.reason:caption}
  <div class="ms-stats">${stat('직전 14일 일매출',value(a.base),'게시 후 '+ip.days+'일 '+value(a.observed))+metrics}</div>
  ${finite(a.base)?`<p>게시 직전 7일은 그 전주 대비 <b>${asPct(a.drift)}</b> · 게시 후 ${ip.days}일은 직전 7일 대비 <b>${asPct(a.recent)}</b> · 이후 최고 매출일을 빼면 직전 14일 대비 <b>${asPct(a.withoutPeak)}</b></p>`:''}
  <p class="ev-plain">${salesVerdict(a,check)}</p>
  ${p?.excluded?'':promoDetails(check)}
  ${!old?`<div class="mi-links">${(first?a.byDay:[p]).map(x=>`<span>${esc(x.user)}　누적 ${metricLabel(x.rx.latest)} · 7일 조회 ${metricLabel(measure(x,'views'))} · 저장 ${metricLabel(x.rx.saves)} · 공유 ${metricLabel(x.rx.shares)} ${x.rx.late?'(시점 확인 필요)':''}</span>`).join('')}</div>`:''}
  <div class="mi-links">${buttons} ${links}</div></div></details>`;
 }
 return `<div class="mi-table"><div class="mi-row mi-head">${header.map(t=>'<span>'+t+'</span>').join('')}</div>${items.map(line).join('')}</div>`;
}


function impactStory(){
 const isTop=ip.focus==='top',isArchive=ip.focus==='archive',old=isArchive||(isTop&&ip.season==='previous'),n=ip.days;
 const metric=old?'views':ip.metric;
 if((old||ip.focus==='seasons')&&!previous)return '<p class="mi-note">이전 시즌 자료를 불러오지 못했습니다. 새로고침 후 다시 확인하세요.</p>';
 if(ip.focus==='seasons'){
  const then=firstImpact(true,true),now=firstImpact(false,true);
  const seasonCard=(label,rows)=>{
   const a=impactAggregate(rows);
   return `<div class="mi-season"><h3>${label}</h3><div class="ms-stats">${stat('첫 게시 후 일매출',asPct(a.change),'증감률 중앙값')+stat('매출이 오른 제품',a.rise+' / '+a.n+'개',rows.length+'개 중 '+(rows.length-a.n)+'개 제외')}</div></div>`;
  };
  return `<div class="mi-title"><h3>첫 게시일부터 ${n}일, 두 시즌의 매출 변화</h3>${miPeriod()}</div>
   <div class="mi-compare">${seasonCard('이전 시즌 · 4–8월',then)}${seasonCard('이번 시즌 · 10–12월',now)}</div>
   <p class="mi-note">두 기간 모두 자료가 있는 ${previous.channels.join(' · ')} 기준입니다. 이전 시즌 29CM·W컨셉은 일부 날짜가 비었습니다. 게시 직전 14일 중 판매 없는 날이 5일 이상이거나 이후 기간이 짧은 제품은 제외했습니다. 제품 구성이 달라 각 시즌의 증감률 분포만 비교합니다. 전년 동기 비교나 동종 보정은 적용하지 않았습니다.</p>
   ${[['이전 시즌',then],['이번 시즌',now]].map(([t,rows])=>`<details class="mi-break" ${t==='이전 시즌'?'open':''}><summary>${t} 제품 ${rows.length}개</summary>${impactTable(rows,'first')}</details>`).join('')}`;
 }
 const set=isTop?rankedPosts(old,metric):null;
 const all=isTop?set.top:isArchive?previous.posts.map(post=>impactStats({k:post.products[0],dt:post.date,post,old:true})).sort((a,b)=>a.dt.localeCompare(b.dt)):firstImpact(false,false).filter(a=>ip.group==='전체'||a.group===ip.group);
 const a=impactAggregate(all),other=set&&impactAggregate(set.rest);
 const controls=isTop?miButtons('season',{current:'이번 시즌',previous:'이전 시즌'})+(old?'':miButtons('metric',metricName)):isArchive?'':miButtons('group',{'전체':'전체','일반':'일반','방한화':'방한화'});
 const heading=isTop?(metric==='viral'?'7일 조회수 10만 이상 게시물의 매출 변화':'반응 상위 25% 게시물의 매출 변화'):isArchive?'이전 시즌 게시물 · 4–9월':'첫 게시 이후 3자채널에서 더 팔렸을까?';
 const unit=isTop||isArchive?'제품별 게시일':'제품';
 const verdict=!a.n?'비교 가능한 자료가 아직 없습니다.':old?`${unit} ${a.n}개 중 ${a.rise}개에서 매출이 올랐습니다.`:
  `${unit} ${a.n}개 중 ${a.rise}개에서 매출이 올랐고, ${a.peerN?`${a.win}개는 같은 기간 동종 제품보다 더 올랐습니다.`: '동종 비교는 집계 중입니다.'}`;
 const description=!isTop?'':metric==='both'?`7일 조회 ${metricLabel(set.cut)} 이상과 저장·공유 합계 ${metricLabel(set.second)} 이상을 모두 충족한 ${set.top.length}건입니다. 두 지표가 있는 게시물로 비교했습니다.`:metric==='viral'?`7일 조회수 확인 ${set.total}건 가운데 10만 회 이상 ${set.top.length}건입니다.`:`${metricName[metric]} 확인 ${set.total}건 중 상위 ${set.top.length}건${set.cut!=null?' ('+metricLabel(set.cut)+' 이상)':''}. ${metric==='latest'?'누적은 게시 후 경과일이 달라 인기도 참고용입니다. ':''}${old?'당시 성과추적 시트의 1주 조회입니다.':'지표가 확인된 게시물만 비교합니다.'}`;
 const note=isTop?description:isArchive?
 '4~8월 27건을 5개 공통 채널로 다시 집계했습니다. 9월 웨딩 1건은 자사몰만 확인돼 제외했습니다. 7일 조회는 당시 시트 기준입니다.':
 '첫 게시일을 포함한 '+n+'일의 일평균을 직전 14일과 비교했습니다. 첫 게시가 여러 제품을 함께 소개한 경우에도 제품별 실제 판매액을 사용했습니다.';
 return `<div class="mi-title"><h3>${heading}</h3>${miPeriod()}</div>
 <div class="mi-options">${controls}</div>
 <p class="mi-verdict">${verdict}</p>
 ${a.n&&!old&&a.peerN===a.n?`<p class="mi-note">${a.win>a.n/2?'비교 대상의 절반 넘게 비슷한 제품보다 매출이 더 올랐습니다. 행사까지 겹쳤는지 확인해 보세요.':'비슷한 제품보다 더 오른 경우가 절반 이하입니다. 게시물이 전반적으로 매출을 끌어올렸다고 보기는 어렵습니다.'}</p>`:''}
 <div class="ms-stats">${stat('일평균 매출 증감',asPct(a.change),unit+' 기준 중앙값')+
  (old?stat('매출 상승',a.rise+' / '+a.n,'비교 가능한 '+unit):stat('동종과의 차이',deltaPP(a.gap),'증감률 차이의 중앙값'))+
  stat('일평균 판매 수량',asPct(a.qty),'증감률 중앙값')+
  (other?stat('나머지 매출 증감',asPct(other.change),other.n+'개 비교 · 중앙값'):stat('다른 게시물과 겹침',a.over+' / '+a.n,'직전 14일과 게시 후 '+n+'일'))}</div>
 <p class="mi-note">${isTop||isArchive?'직전 14일 대비 게시일 포함 '+n+'일의 일평균입니다. ':''}${note}${isTop?' 반응으로 먼저 순위를 정한 뒤 매출 비교 조건을 적용했습니다. 비교 가능한 제품별 게시일 '+a.n+'개 중 '+a.over+'개는 같은 제품의 다른 게시물과 기간이 겹칩니다.':''} 광고·할인·날씨도 함께 작용해 게시물의 순수 기여액은 알 수 없습니다.</p>
 <details class="mi-method"><summary>비교 기준과 제외 사유</summary>
 집계가 끝난 ${n}일과 직전 14일이 모두 있어야 합니다. 직전 기간에 판매 없는 날이 5일 이상이면 제외합니다. ${isTop||isArchive?'복수 제품 게시물은 참고만 하고, 같은 제품·날짜는 한 번만 셉니다.':'제품마다 첫 게시일 한 번만 셉니다. 같은 게시물이 여러 제품에 걸쳐 있어 서로 독립적인 표본은 아닙니다.'}
 ${isTop&&metric!=='viral'?'지표별로 값이 확인된 건수의 25%를 올림해 경계의 동점까지 포함합니다. 나머지 집단에서는 상위와 같은 제품·날짜를 제외합니다.':''}
 ${old?'이전 시즌에는 공통 5채널을 사용합니다. 샤일러는 품번이 비슷한 라스카를 제외해 다시 계산했습니다. 동종 비교군, 저장·공유는 없습니다.':'동종과의 차이는 해당 제품 매출 증감률에서 같은 날짜의 다른 동종 제품 증감률을 뺀 값입니다. 7일 지표는 7일째 확인한 수치 중 지연·누락된 건을 제외하며, 이후 누적보다 큰 조회수는 검토 대상으로 둡니다.'}
 </details>
 <div class="mi-title mi-listhead"><b>${isTop||isArchive?'게시물별':'제품별'} 결과 · ${all.length}${isTop||isArchive?'건':'개'}</b><span>행을 누르면 전후 매출과 겹친 할인전을 확인할 수 있어요</span></div>
 ${impactTable(ip.focus==='first'&&!ip.show?all.slice(0,4):all,isTop||isArchive?'post':'first')}
 ${ip.focus==='first'&&all.length>4?`<button type="button" class="mi-more" data-mi="show" value="${ip.show?'0':'1'}">${ip.show?'목록 접기':'제품 '+all.length+'개 모두 보기'}</button>`:''}`;
}
function renderImpact(){
 const box=$('impact');
 box.innerHTML=`<div class="mi-bar">${miButtons('focus',focusNames)}<button class="ms-action" data-ms-jump>상관관계 그래프 ↓</button><span>${ip.focus==='seasons'||ip.focus==='archive'||ip.focus==='top'&&ip.season==='previous'?'두 시즌 공통 5채널':'이번 시즌 7채널'}</span></div>${impactStory()}`;
 box.onclick=e=>{
  const b=e.target.closest('[data-mi]');if(!b)return;
  const k=b.dataset.mi;
  ip[k]=k==='days'?+b.value:k==='show'?b.value==='1':b.value;
  renderImpact();viewURL();
 };
}


function responses(a){
 const rows=a.m.events.filter(qualifying),best=rows.slice().sort((a,b)=>reactions(b)-reactions(a))[0];
 return {best};
}
function engagementPairs(metric='reactions'){
 // Collapse same-day uploads before pairing reactions with the one sales observation.
 const groups=new Map();
 for(const p of posts)for(const k of p.products){
  const key=p.date+'|'+k;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(p);
 }
 return [...groups.values()].flatMap(rows=>{
  if(rows.some(p=>p.products.length!==1||p.n<7||!finite(measure(p,metric))))return [];
  const p=rows[0],k=p.products[0];
  if(extra.some(e=>e.date===p.date&&e.products.includes(k)))return [];
  const before=p.values.slice(0,14),after=p.values.slice(14,21);
  const peers=p.values.slice(0,21).map((_,i)=>peerOn(k,date(p.date,i-14)));
  const change=rate(avg(before),avg(after)),peer=rate(avg(peers.slice(0,14)),avg(peers.slice(14)));
  if(before.filter(v=>v===0).length>=5||!finite(change)||!finite(peer))return [];
  return [{k,group:p.group,dt:p.date,x:sum(rows.map(p=>measure(p,metric))),change,gap:change-peer,other:p.check.same.some(q=>q.date!==p.date&&q.date<=date(p.date,6))}];
 });
}
function rxCorrelation(rows){
 const value=key=>rows.length>=8?spearman(rows.map(d=>d.x),rows.map(d=>d[key])):null;
 const clean=rows.filter(d=>!d.other);
 return `<div class="ms-rx"><h3>${metricName[rxMode]}와 게시 후 매출은 함께 움직였을까?</h3>
 <div class="mi-options">${miButtons('correlation',{views:'7일 조회수',reactions:'7일 저장·공유'})}</div>
 <div class="ms-stats">${stat('제품별 게시일',rows.length+'개',new Set(rows.map(d=>d.k)).size+'개 제품')+stat('매출 증감과 상관',rho(value('change')),'게시일 포함 7일')+stat('동종 대비 증감률과 상관',rho(value('gap')),'제품 증감률 − 동종 증감률')+stat('다른 게시일과 겹침',rows.length-clean.length+'개','겹치지 않은 표본 '+clean.length+'개')}</div>
 ${pairPlot(rows)}
 <p>${rows.length<8?'비교 가능한 게시일이 8개 미만이라 상관을 보류합니다.':'스피어만 상관계수입니다. 양수면 반응이 많을수록 증감률이 높은 편이고, 음수면 그 반대입니다.'} 다른 게시일이 섞이지 않은 관측은 ${clean.length}개입니다. ${clean.length<8?'이것만으로는 상관관계를 판단할 수 없습니다.':''} 제품과 계절, 행사 차이도 섞여 있어 참고용입니다.</p>
 <details><summary>비교에 포함한 게시물</summary>같은 제품·같은 날짜의 게시물은 ${metricName[rxMode]}를 모두 더해 한 번만 비교합니다. 7일 반응 누락·지연, 복수 제품, 직전 14일 중 판매 없는 날이 5일 이상이거나 매출 자료가 부족한 경우를 제외합니다. 게시일 포함 7일의 일평균 매출을 직전 14일과 비교합니다. 다른 게시일이 이 21일에 있으면 겹침으로 셉니다. 같은 기간의 다른 제품과 겹치는 행사나 광고를 제거한 결과는 아닙니다. 이 산점도는 상품군 필터만 반영합니다. 검색은 아래 제품 목록에 적용됩니다.</details></div>`;
}
function volumeNote(){
 return `<div class="ms-volume"><strong>실제 검색 횟수 미연결</strong>　네이버 데이터랩은 검색어마다 최고점을 100으로 둡니다. 빈 날짜는 0회로 계산하지 않습니다. 상품명은 동명 검색, ‘방한화’는 계절 수요가 섞입니다. 두 지수 모두 판정에서 제외했습니다. 아래 파일은 검색어 목록이며 월간 검색수는 비어 있습니다.
 <div><button class="ms-action" data-ms-download>월간 검색수 조회 목록 받기 (CSV) ↓</button><a href="https://ads.naver.com/help/faq/1406" target="_blank" rel="noopener noreferrer">네이버 키워드 도구 안내 ↗</a></div></div>`;
}
function downloadTerms(){
 const terms=Object.keys(ds.products).map(k=>k==='카더 앵클'?'카더':k);
 const keys=['착한구두',...terms,...terms.map(k=>'착한구두 '+k)];
 const csv=['조회 묶음,검색어,월간 PC 검색수,월간 모바일 검색수,조회일',...keys.map((k,i)=>[1+Math.floor(i/5),k,'','',''].join(','))];
 const link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob(['\uFEFF'+csv.join('\r\n')],{type:'text/csv;charset=utf-8'}));
 link.download='착한구두_검색량_조회목록.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
function renderBrief(a){
 const {m,k}=a,r=responses(a),notes=[];
 if(finite(a.drift))notes.push('게시 직전 7일은 그 전주 대비 '+diff(a.drift)+'. 직전 7일을 기준으로 보면 게시 기간 '+asPct(a.weekStart)+(a.n?', 이후 '+asPct(a.lastWeek):'')+'입니다.');
 if(a.untracked.length)notes.push(a.untracked.join(', ')+' 추가 게시가 있어요. 집계 목록에 빠진 게시물이라 영향이 섞일 수 있습니다.');
 if(a.side)notes.push('전후 비교에 포함된 다른 게시일은 '+m.days.filter(d=>d.zone!==1&&d.events.length).map(d=>stamp(d.dt)).join(' · ')+'입니다.');
 const check=campaignWindow({k,dt:m.l},14,m.span);
 const simple=a.zeros>=5?'게시 전 14일 중 '+a.zeros+'일은 매출이 없어 증가율이 커 보여도 판단을 보류합니다.':a.n<7?'마지막 게시 다음 날부터 '+a.n+'일만 집계돼 판단을 보류합니다.':a.kind==='weak'?'기준 매출 또는 비교 자료가 부족합니다.':(a.n<14?'아직 '+a.n+'일 잠정치입니다. ':'')+salesVerdict({...a,reason:''},check);
 const peer=ds.context?.[k]?.label||'동종 제품';
 $('brief').innerHTML=`<div class="ms-box">
 <div class="ms-line"><h3>${esc(k)} · ${dayRange(m.l,m.r)}　${badge(a.kind,titleOf(a))}　${esc(a.reason)}</h3>${action('posts',k,k+' 게시물 전체 보기')}</div>
 <p class="ev-plain">${esc(simple)}${a.n>=7&&a.zeros<5&&check.events.some(x=>x.specific&&x.post)?'<span>이 제품의 행사도 겹쳐 게시물만의 효과로 보기는 어려워요.</span>':''}</p>
 ${promoDetails(check)}
 <div class="ms-stats">${stat('게시 기간 일매출',asPct(a.start),'다른 '+peer+' '+asPct(a.peerStart))+stat('게시 후 '+a.n+'일 일매출',asPct(a.change),'다른 '+peer+' '+asPct(a.peer))+stat('이후 동종과 차이',deltaPP(a.gap),'이후 판매 수량 '+asPct(a.qty))+stat('선택 구간 첫날부터 7일',asPct(impactStats({k,dt:m.l}).more[1].change),'직전 14일 대비 일매출')}</div>
 <div class="ms-stats mi-rxstats">${rxTotals(m.events)}</div>
 <p>선택한 구간 직전 14일 대비입니다. 게시 후는 마지막 게시 다음 날부터, 첫날부터 7일은 게시 당일부터 셉니다. ${esc(notes.join(' '))}</p>
 ${r.best?`<div class="ms-best">7일 반응 최다　${action('post',r.best.id,r.best.user+' · 저장 '+num(r.best.rx.saves)+' · 공유 '+num(r.best.rx.shares))} <small>선택 구간 내 지연·누락 제외 · 게시물 전체 반응</small></div>`:''}
 </div>`;
 $('corr').innerHTML=corrBlock(a);
}
function renderPostBrief(p){
 const a=p.check,r=p.rx,s=r.sales;
 const check=campaignWindow({k:a.k,dt:p.date,post:p},14);
 const simple=a.multi?'여러 제품이 등장해 개별 제품의 성과를 나눌 수 없습니다.':a.n<14?'게시일 포함 '+a.n+'/14일 집계 중입니다. 전체 기간이 끝날 때까지 판단을 보류합니다.':a.zeros>=5?'게시 전 판매가 드물어 증감률 해석에 주의하세요.':salesVerdict({...a,reason:''},check);
 const cause=a.multi?'여러 제품이 함께 소개돼 개별 제품의 매출을 구분하기 어렵습니다.':a.same.length?'전후 기간에 같은 제품의 다른 게시물이 있어 이 게시물의 기여도는 분리하기 어렵습니다.':'광고·기온·재고도 함께 작용할 수 있어 증감 전체를 이 게시물의 효과로 볼 수 없습니다.';
 $('postbrief').innerHTML=`<div class="ms-box">
 <div class="ms-line"><h3>${badge(a.kind)}　${esc(a.reason)}</h3><div>${p.products.map(k=>periodButton(k,p.date,k+' 게시 구간')).join(' ')}</div></div>
 <p class="ev-plain">${esc(simple)}</p>
 ${promoDetails(check)}
 <div class="ms-stats">${stat('3자채널 일매출',asPct(a.change),'게시일 포함 '+a.n+'/14일'+(a.n<14?' · 잠정':''))+stat('동종과 차이',deltaPP(a.gap),a.multi?'복수 제품':'수량 '+asPct(a.qty))+stat('7일 저장 / 공유',[r.saves,r.shares].map(v=>finite(v)?num(v):'—').join(' / '),r.late?'시점 확인 필요':'게시물 전체 반응')+stat('자사몰 구매',finite(s?.purchases)?num(s.purchases)+'건':'—',s?won(s.revenue)+' · '+(s.final?'2주 확정':'집계 중'):'추적값 없음')}</div>
 <p class="mi-inline"><b>7일 조회 ${metricLabel(measure(p,'views'))}</b>　누적 조회 ${metricLabel(r.latest)}　${rxStatus(p)}</p>
 <p>${cause} 자사몰은 링크·할인코드 추적분으로 3자채널 매출과 별도입니다. 반응·구매는 콘텐츠 탭의 수집 시점 기준입니다.</p>
 ${p.recorded?`<p><b>매출 갱신 ${p.recorded.revisions}일</b> · 제품별 최신 일매출로 맞췄습니다. 게시물 마감 당시 합계는 직전 ${won(p.recorded.pre)}, 게시 후 ${won(p.recorded.post)}입니다.</p>`:''}</div>`;
}




function seasonalRows(month){
 if(!month)return overview;
 return overview.flatMap(a=>{
  const dates=a.m.run.dates.filter(dt=>dt.startsWith(month));
  return dates.length?[productTrend(windowFor(a.k,dates[0],dates.at(-1)))]:[];
 });
}
function pairPlot(rows){
 if(rows.length<2)return '';
 const sorted=rows.slice().sort((a,b)=>a.x-b.x);
 const xs=ranks(sorted.map(d=>d.x)),ys=ranks(sorted.map(d=>d.gap));
 const title=d=>d.k+' '+stamp(d.dt)+' · '+metricName[rxMode]+' '+num(d.x)+'회 · 동종과 차이 '+deltaPP(d.gap);
 const pctRank=r=>rows.length>1?100*r/(rows.length-1):50;
 const points=sorted.map((d,i)=>`<button class="ms-dot" data-ms-point="${i}" style="left:${pctRank(xs[i])}%;bottom:${pctRank(ys[i])}%" title="${esc(title(d))}" aria-label="${esc(title(d))}" aria-pressed="${i===sorted.length-1}"></button>`).join('');
 return `<div class="ms-figure">
 <div class="ms-plot"><span>동종과의 차이 큼 ↑</span><div>${points}</div><span>차이 작음 ↓</span><b>${metricName[rxMode]} 적음　→　많음</b></div>
 <div class="ms-legend"><label>제품별 게시일 <select id="mt-point" aria-label="산점도 게시일 선택">${sorted.map((d,i)=>option(i,d.k+' '+stamp(d.dt))).join('')}</select></label>
 ${sorted.map((d,i)=>`<div data-point-index="${i}" ${i===sorted.length-1?'':'hidden'}><strong>${metricName[rxMode]} ${num(d.x)}회</strong><div>게시일 포함 7일 매출 ${asPct(d.change)}<br>동종과 차이 ${deltaPP(d.gap)}</div>${d.other?'다른 게시일과 겹침':'다른 게시일 없음'} · ${action('day',d.k+'|'+d.dt,'제품 보기')}</div>`).join('')}
 <p>점 하나가 한 제품의 게시일입니다. 두 축은 순위입니다. 점을 눌러 실제 수치를 확인하세요. 제품 상세는 게시 다음 날부터 14일을 비교합니다.</p></div></div>`;
}
function focusPoint(i){
 $('point').value=i;
 $$('[data-point-index]').forEach(el=>el.hidden=el.dataset.pointIndex!==String(i));
 $$('[data-ms-point]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.msPoint===String(i)));
}
function associationNote(){
 const rows=engagementPairs();
 const rr=rows.length>=8?spearman(rows.map(d=>d.x),rows.map(d=>d.gap)):null;
 const interpretation=!finite(rr)?'비교 가능한 표본이 부족합니다.':Math.abs(rr)<.2?'저장·공유가 많을수록 동종보다 매출이 더 오르는 경향은 뚜렷하지 않습니다.':rr>0?'저장·공유와 동종 대비 매출 증감률 차이가 같은 방향으로 움직였습니다.':'저장·공유와 동종 대비 매출 증감률 차이가 반대 방향으로 움직였습니다.';
 return `<div class="ms-best">${interpretation} <small>제품별 게시일 ${rows.length}개 · 상관 ${rho(rr)}</small>${action('explain','','상관관계 보기')}</div>`;
}



// The two Zigzag feeds are separate in the source but share a promotion calendar.
const dayRange=(lo,hi)=>lo===hi?stamp(lo):stamp(lo)+'–'+stamp(hi);
const groupFor=ch=>ch.startsWith('지그재그')?'지그재그':ch;
const dateHit=(e,start,end)=>!!end&&start<=end&&e[1]>=start&&e[0]<=end;
const brandHit=(e,keys)=>e[5].some(k=>keys.includes(k));
function promotions(keys,start,end,old=false){
 const allowed=old?previous.channels:ds.channels;
 return promoWindows.filter(e=>dateHit(e,start,end)&&allowed.some(ch=>groupFor(ch)===e[2])&&
  (!e[5].length||e[6]==='시즌 기록'||brandHit(e,keys)));
}
function noteFor(keys,dt,end,old){
 const h=[];
 if(old){
  if(keys.includes('데릴')&&['2026-05-07','2026-05-12'].includes(dt))h.push('당시 데릴은 지그재그 광고와 무신사 배너에도 노출됐습니다.');
  if(dt==='2026-05-12'&&keys.includes('테오'))h.push('당시 테오도 지그재그 광고와 무신사 배너에 노출됐습니다.');
  if(dt==='2026-05-12'&&keys.includes('선셋'))h.push('당시 선셋은 지그재그 광고에도 노출됐습니다.');
  if(dt==='2026-05-21'&&keys.includes('데릴'))h.push('데릴은 직진배송 품절로 일반 배송으로 전환됐고, 5/28 재입고 뒤 무신사 판매가 늘었습니다.');
  if(dt==='2026-05-22')h.push('테오 직진배송 입고와 무신사 테오·데릴 재입고가 겹칩니다.');
  if(keys.includes('샤일러')&&dt<'2026-05-01')h.push('시즌 리뷰에서 메가세일이 시작된 4/27부터 이미 판매가 늘었다고 기록했습니다.');
 }else{
  const inRange=t=>t>=date(dt,-14)&&t<=end;
  if(keys.includes('블래티')&&inRange('2026-11-02'))h.push('11/2 블래티 게시물의 파트너십 광고도 시작됐습니다.');
  if(keys.some(k=>['포븐','클로이'].includes(k))&&end>='2026-12-08'&&date(dt,-14)<='2026-12-18')h.push('12/8–18 자사몰 1+1 광고 집행도 확인됐습니다. 입점몰 할인과 별개입니다.');
 }
 return h.join(' ');
}
function campaignWindow({k,dt,post=null,old=false,common=false},n,offset=0){
 const keys=post?.products||[k],start=date(dt,-14),beforeEnd=date(dt,-1),after=date(dt,offset);
 const last=date(after,n-1),end=old?last:last>ds.asof?ds.asof:last;
 const count=Math.max(0,index(end,after)+1);
 const calendar=promotions(keys,start,end,old||common);
 const sales=!old&&(post?.daily||ds.products[k]?.daily);
 const origin=post?start:ds.products[k]?.first;
 const entries=(from,numDays)=>Array.from({length:numDays},(_,i)=>sales?.[index(from,origin)+i]);
 const before=entries(start,14),later=entries(after,count);
 const hasSales=!!sales&&count>0&&[...before,...later].every(row=>row?.length===ds.channels.length&&row.every(finite));
 const channels=hasSales?ds.channels.map((ch,j)=>({ch,j,site:groupFor(ch),pre:avg(before.map(v=>v[j])),now:avg(later.map(v=>v[j]))})).filter(r=>!common||previous.channels.includes(r.ch)):[];
 const combined=rows=>rows.length?rate(sum(rows.map(c=>c.pre)),sum(rows.map(c=>c.now))):null;
 const baseline=sum(channels.map(c=>c.pre)),observed=sum(channels.map(c=>c.now));
 for(const c of channels){
   c.drop=combined(channels.filter(r=>c!==r));c.share=observed>0?100*c.now/observed:null;
   c.change=rate(c.pre,c.now);
 }
 const events=calendar.map(e=>({e,specific:brandHit(e,keys),pre:dateHit(e,start,beforeEnd),
  active:offset>0&&dateHit(e,dt,date(after,-1)),post:count>0&&dateHit(e,after,end)}));
 const blocked=new Set(events.filter(h=>h.pre||h.post).map(h=>h.e[2]));
 const clean=channels.filter(c=>!blocked.has(c.site));
 const coverage=baseline>0?sum(clean.map(c=>c.pre))/baseline:0;
 const removed=blocked.size&&coverage>=.2?combined(clean):null;
 return {keys,dt,start,beforeEnd,after,end,count,n,offset,old,common,events,channels,blocked,coverage,removed,
  change:combined(channels),baseline,observed,info:noteFor(keys,dt,end,old)};
}
function eventSource(e){
 const label=esc(e[3]);
 return e[4]?`<a target="_blank" rel="noopener noreferrer" href="${esc(e[4])}">${label} ↗</a>`:label;
}
function eventEvidence(c){
 const dates=c.events.map(({e,specific,pre,active,post})=>{
  const when=[pre?'게시 전':'',active?'게시 기간':'',post?'게시 후':''].filter(Boolean).join('·');
  const tag=specific?e[6]==='시즌 기록'?'상품 관련 기록':e[6]==='당일 확인'?'상품 쿠폰 확인':'행사 상품 확인':e[5].length&&e[6]!=='시즌 기록'?'다른 상품 확인':'플랫폼 행사';
  return `<li><b>${when}</b><span>${dayRange(e[0],e[1])}</span><span>${esc(e[2])} · ${eventSource(e)}</span><em class="${specific?'ev-yes':''}">${tag}</em></li>`;
 }).join('');
 return `<ul class="ev-dates">${dates||'<li>확인된 행사 일정이 없습니다. 별도 할인이나 쿠폰은 있었을 수 있습니다.</li>'}</ul>`;
}
function sensitivity(c){
 if(!c.channels.length)return '';
 const rows=c.channels.map(r=>`<div><span>${esc(r.ch)}</span><span>${won(r.pre)}</span><span>${won(r.now)}</span><span class="${cls(r.drop)}">${asPct(r.drop)}</span></div>`).join('');
 return `<div class="ev-ch"><div><span>판매 채널</span><span>직전 일평균</span><span>이후 일평균</span><span>이 채널 제외</span></div>${rows}</div>
 <p>오른쪽은 그 채널을 전후 모두 뺀 나머지 매출의 증감률입니다. 직진배송과 일반 배송을 구분했습니다.</p>`;
}
function shortPromo(c){
 const sku=c.events.filter(r=>r.specific);
 if(sku.length)return sku.map(r=>dayRange(r.e[0],r.e[1])+' '+r.e[2]+' '+r.e[3]+(r.e[6]==='시즌 기록'?' 관련 기록':'')).join(' · ');
 if(!c.events.length)return '등록된 행사와 겹치지 않음';
 return '상품의 할인 참여는 미확인';
}
function promoDetails(c,expand=false){
 const when=dayRange(c.start,c.beforeEnd)+'와 '+(c.count?dayRange(c.after,c.end):'이후 집계 전');
 const count=c.events.length;
 let result='';
 if(c.channels.length&&c.blocked.size){
  const sites=[...c.blocked].join('·');
  result=finite(c.removed)?`${sites} 매출을 양쪽에서 모두 빼면 <b>${asPct(c.removed)}</b>입니다.`:
   `${sites} 매출을 빼면 남는 게시 전 매출이 ${(100*c.coverage).toFixed(1)}%라 증감률을 보류했습니다.`;
 }
 return `<details class="ev-box" ${expand?'open':''}><summary>${count?'행사 '+count+'건 겹침':'행사 확인 내역'}　<span>${esc(shortPromo(c))}</span></summary>
 <div class="ev-body"><b>${when} 비교</b>
 <p>${c.offset?'아래는 게시 직전과 마지막 게시 다음 날부터의 비교입니다. 게시 중에만 열린 행사는 두 기간에 포함되지 않습니다. ':''}${result} ${esc(c.info)}${c.old?' 이전 시즌 자료는 5개 채널 합계만 있어 채널별로 뺄 수 없습니다.':''}</p>
 ${eventEvidence(c)}
 <p>플랫폼 행사는 날짜만 일치합니다. ‘행사 상품 확인’은 착한구두 라이브 상품표 또는 행사 공지를 근거로 합니다. 실제 주문에 쿠폰이 쓰였는지는 알 수 없습니다. 하루 중 일부만 진행해도 겹친 날짜로 봅니다.</p>
 ${sensitivity(c)}
 ${c.channels.length&&count?'<p>행사 채널은 행사일만 빼면 비교 요일이 달라질 수 있어 두 기간에서 통째로 뺐습니다. 직전 매출의 20% 미만만 남으면 비교를 보류합니다. 할인 영향을 정확히 제거한 수치는 아닙니다.</p>':''}
 </div></details>`;
}
function salesVerdict(a,c){
 if(a.reason)return a.reason+' · 매출 흐름은 참고만 하세요.';
 if(!finite(a.change))return '아직 비교할 매출이 부족합니다.';
 if(a.change<=0)return a.peer!=null&&a.gap>0?'매출은 줄었지만 비슷한 제품보다 감소 폭이 작았습니다.':'매출 상승을 확인하기 어렵습니다.';
 const flip=c.channels.find(r=>finite(r.drop)&&r.drop<=0);
 if(flip)return flip.ch+' 매출을 양쪽에서 빼면 '+asPct(flip.drop)+'입니다. 상승이 이 채널에 집중됐어요.';
 if(finite(a.gap)&&a.gap<=0)return '매출은 늘었지만 비슷한 제품도 이만큼 올랐습니다.';
 if(c.blocked.size&&finite(c.removed)&&c.removed<=0)return '행사가 있던 채널을 빼면 매출 상승이 사라집니다.';
 return finite(a.gap)?'비슷한 제품보다 매출이 더 올랐습니다.':'게시 후 매출이 늘었습니다.';
}



function readingCard(a){
 const c=campaignWindow(a,7),p=a.post;
 const winner=finite(a.change)&&a.change>0;
 const drops=c.channels.filter(x=>finite(x.drop)).sort((a,b)=>a.drop-b.drop);
 const flip=winner&&drops.length&&drops[0].drop<=0?drops[0]:null;
 const overlap=c.events.find(r=>r.specific&&r.post&&r.e[6].startsWith('라이브'));
 let title='',body='',kind='hold';
 if(a.reason){
  title='판단 보류';body=esc(a.reason)+' · 전후 매출을 바로 비교하기 어렵습니다.';
 }else if(flip){
  kind='watch';title=flip.ch==='지그재그 직진'?'직진배송 확인':'판매 채널 확인';
  const where=flip.ch==='지그재그 직진'?'지그재그 직진배송':flip.ch;
  body=`게시 후 매출의 <b>${flip.share.toFixed(1)}%</b>가 ${esc(where)}에서 나왔어요. 이 채널을 빼면 <b>${asPct(flip.drop)}</b>입니다.${flip.ch==='지그재그 직진'?' 재고와 노출을 먼저 확인하세요.':''}`;
 }else if(winner&&finite(a.gap)&&a.gap>0&&finite(c.removed)&&c.removed>0&&drops.length&&drops[0].drop>0){
  kind='good';title='한 번 더 테스트';
  body=`행사가 겹친 채널을 모두 빼도 <b>${asPct(c.removed)}</b>입니다. ${a.drift>0?'게시 전부터 상승세였어요. ':''}${c.info.includes('광고')?'광고도 겹쳤어요. ':''}행사와 광고가 없는 주에 다시 확인하세요.`;
 }else if(!winner&&overlap&&c.events.some(h=>h.pre)){
  title='효과 판단 보류';
  body=`게시 전에는 채널 행사가, 게시 후에는 ${dayRange(overlap.e[0],overlap.e[1])} ${overlap.e[2]} 특가가 있었어요. 매출 하락을 게시물 탓으로 보기 어렵습니다.`;
 }else {title=winner?'추가 확인':'상승 미확인';body=salesVerdict(a,c);}
 const prior=finite(a.drift)?'직전 7일도 그 전주보다 '+asPct(a.drift)+'였습니다.':'';
 return `<details class="ev-story"><summary>
 <span class="ev-who"><b>${esc(p.products.join(' · '))}</b><small>${stamp(a.dt)} · ${esc(p.user)} · ${(p.rx.views/10000).toFixed(1)}만 조회</small></span>
 <span class="ev-result"><b class="${cls(a.change)}">${asPct(a.change)}</b><small>비슷한 제품 ${asPct(a.peer)}</small></span>
 <span class="ev-take"><em class="ev-${kind}">${title}</em><span>${body}</span></span><span class="ev-chevron" aria-hidden="true"></span>
 </summary>
 <div class="ev-in"><b>${esc(p.products.join(' · '))} 일평균 매출　${finite(a.base)?won(a.base):'—'} → ${finite(a.observed)?won(a.observed):'—'}</b>
 <p>${prior} 판매 수량은 ${asPct(a.qty)}입니다. ${a.other?'같은 기간 이 제품의 다른 게시물도 '+a.other+'건 있습니다.':''}</p>
 ${promoDetails(c,true)}
 <div class="mi-links">${action('post',p.id,'이 게시물의 전후 14일 그래프')}${periodButton(a.k,a.dt,'이 게시물이 속한 구간')}<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">원문 ↗</a></div>
 </div></details>`;
}
function renderQuick(){
 const all=Object.keys(ds.products).map(k=>impactStats({k,dt:firstDate(ds,k)},7));
 const a=impactAggregate(all),panel=$('quick');
 const compared=a.rows.filter(r=>finite(r.gap));
 const growing=compared.filter(x=>x.change>0&&x.gap>0),middle=compared.filter(x=>x.change>0&&x.gap<=0),rest=compared.filter(x=>x.change<=0);
 const groups=[['더 크게 상승',growing,'good'],['비슷하거나 덜 상승',middle,'watch'],['보합·하락',rest,'hold']];
 const checked=growing.map(x=>({k:x.k,c:campaignWindow(x,7)}));
 const still=checked.filter(({c})=>finite(c.removed)&&c.removed>0);
 const tooFew=checked.filter(({c})=>c.blocked.size&&!finite(c.removed));
 const lost=checked.filter(({c})=>finite(c.removed)&&c.removed<=0);
 const info=[];
 if(still.length)info.push('<b>'+still.map(r=>esc(r.k)).join(' · ')+'</b> 매출은 게시 전보다 늘었어요.');
 if(lost.length)info.push(lost.map(r=>esc(r.k)).join(' · ')+' 매출은 행사 채널을 빼면 상승하지 않았어요.');
 const priorGrowth=growing.filter(r=>still.some(t=>t.k===r.k)&&r.drift>0);
 if(priorGrowth.length)info.push(esc(priorGrowth.map(x=>x.k).join(' · '))+' 매출은 게시 전부터 오르고 있었어요.');
 if(tooFew.length)info.push(tooFew.map(r=>esc(r.k)).join(' · ')+' 매출은 비교할 자료가 적어 판단을 보류했어요.');
 const uniquePosts=new Set(compared.flatMap(r=>r.byDay.map(p=>p.id))).size;
 const watched=posts.filter(p=>finite(measure(p,'views')));
 const best=watched.filter(p=>p.rx.views>=100000).sort((a,b)=>b.rx.views-a.rx.views)
  .map(post=>impactStats({k:post.products[0],dt:post.date,post},7));
 const high=impactAggregate(best);
 const full=overview.filter(a=>a.n===14),separate=full.filter(a=>!a.side&&!a.untracked.length&&['up','down','mixed'].includes(a.kind));
 const changed=new Set(overview.filter(a=>a.m.runs.length>1).map(a=>a.k)).size;
 const example=overview.filter(a=>a.k==='놀킨').reverse();
 const ranges=panel.querySelectorAll('details');
 const state=[...ranges].map(d=>d.open);
 const names=rows=>rows.map(r=>periodButton(r.k,r.dt,r.k)).join(' ')||'해당 없음';
 panel.innerHTML=`<section class="ev-lead">
 <div class="ev-top">
 <div><div class="ev-label">이번 시즌 첫 게시 후 7일 · 무신사, 지그재그 등 입점몰 매출</div>
 <h2>${compared.length?`비교한 제품 ${compared.length}개 중 <strong>${growing.length}개</strong>가<br> 비슷한 제품보다 매출이 더 올랐어요`:'동종 제품의 비교 자료를 기다리고 있어요'}</h2>
 <p>${compared.length?`매출이 오른 제품은 ${growing.length+middle.length}개입니다. ${middle.length?'그중 '+middle.length+'개는 비슷한 제품도 그만큼 올랐어요. ':''}${growing.length<=compared.length/2?'게시 후 매출이 전반적으로 더 올랐다고 보기는 어려워요.':'여러 제품이 더 올랐지만 행사와 광고도 함께 살펴봐야 해요.'}`:'제품별 매출과 비교 가능한 기간을 확인하세요.'}</p></div>
 <div class="ev-strip">
 <div class="ev-scale" aria-hidden="true">${groups.map(([,rows,kind])=>`<i class="ev-${kind}" style="flex:${rows.length}"></i>`).join('')}</div>
 ${groups.map(([label,rows,kind])=>`<div class="ev-key"><i class="ev-${kind}"></i><span>${label}</span><b>${rows.length}개</b></div>`).join('')}
 </div></div>
 ${info.length?`<div class="ev-follow"><b>더 오른 ${growing.length}개 제품에서 행사 채널을 빼면?</b><span>${info.join(' ')}</span></div>`:''}
 <p class="ev-def">게시 전 14일과 게시일부터 7일의 하루 평균 매출을 비교했어요. 방한화는 다른 방한화와 비교합니다. 행사·광고·날씨 영향이 섞여 게시물만의 효과는 알 수 없어요.</p>
 <details class="ev-more"><summary>제품별 결과와 제외 이유 보기 · 전체 ${all.length}개 중 ${all.length-compared.length}개 보류</summary>
 ${groups.map(([label,rows])=>`<div><b>${label}</b><span>${names(rows)}</span></div>`).join('')}
 <div><b>판단 보류</b><span>${all.filter(x=>!compared.includes(x)).map(x=>periodButton(x.k,x.dt,x.k+' · '+(x.reason||'동종 매출 부족'))).join(' ')}</span></div>
 <p>게시 전 14일 중 판매가 없는 날이 5일 이상이거나 이후 7일 자료가 부족하면 제외합니다. 비슷한 제품은 같은 입점몰에서 판매한 착한구두의 다른 동종 신발입니다. 행사 채널을 제외할 때는 게시 전 매출이 20% 이상 남아야 비교합니다. 여러 제품이 한 글에 소개된 경우도 있어 ${compared.length}개 제품의 첫 게시물은 중복을 빼면 ${uniquePosts}건입니다.</p>
 </details>
 </section>
 <details class="ev-calendar ev-runs"><summary>여러 번 올린 제품은?　${all.length}개 제품 · ${overview.length}개 게시 구간</summary>
 <p>위에서는 제품별 첫 게시만 비교합니다. 여러 번 올린 제품은 같은 제품의 게시가 일주일 이상 끊긴 곳에서 나눴어요. ${changed}개 제품이 두 구간 이상으로 나뉩니다.</p>
 <p>${overview.length}개 구간 중 ${full.length}개는 마지막 게시 후 14일이 지났습니다. 전후에 다른 게시가 없고 기준 자료도 충분한 ${separate.length}개 중 ${separate.filter(a=>a.change>0).length}개에서 일평균 매출이 올랐어요. 할인과 날씨는 여전히 영향을 줄 수 있습니다.</p>
 ${example.length>1?`<p><b>놀킨</b>　${example.map(a=>periodButton(a.k,a.m.l,dayRange(a.m.l,a.m.r)+' · '+a.m.events.length+'건')).join('　')}</p>`:''}
 <p><button class="ms-action" data-quick="blocks">전체 구간별 결과 비교 →</button></p></details>
 <section class="ev-cases">
 <div class="ev-heading"><h3>조회수 10만 이상이면 더 팔렸을까요?</h3><button type="button" class="ms-action" data-quick="top">조회수 상위 25%도 보기 →</button></div>
 <p>7일 조회수를 확인한 ${watched.length}건 중 ${best.length}건이 10만 회 이상입니다. ${high.n?'비교 가능한 '+high.n+'건 중 '+high.win+'건은 비슷한 제품보다 매출이 더 올랐어요.':''}<br><b>각 게시물을 올린 날부터 7일간의 일평균 매출을 직전 14일과 비교</b>했어요. 제품을 누르면 채널별 근거가 열립니다.</p>
 <div class="ev-cards">${best.map(readingCard).join('')||'집계 가능한 게시물이 없습니다.'}</div>
 </section>
 <div class="ev-next"><button data-quick="first">제품별 첫 게시 후 3일·7일·14일 비교 →</button><button data-quick="seasons">지난 시즌과 비교하기 →</button></div>
 <details class="ev-calendar"><summary>어떤 할인전을 확인했나요?　두 시즌 주요 일정 ${promoWindows.length}건</summary>
 <p>온라인 판매와 관련된 주요 행사와 착한구두 라이브를 모았습니다. 전체 쿠폰과 개별 할인 적용 이력은 제공되지 않습니다. 날짜가 겹쳐도 해당 주문이 할인됐다는 뜻은 아닙니다.</p>
 ${['무신사','지그재그','에이블리','29CM','W컨셉','퀸잇'].map(site=>`<div><b>${site}</b><span>${promoWindows.filter(e=>e[2]===site).map(e=>`<span>${dayRange(e[0],e[1])} · ${eventSource(e)}${e[4]?'':' (내부 확인)'}</span>`).join('')}</span></div>`).join('')}</details>`;
 [...panel.querySelectorAll('details')].forEach((d,i)=>{if(state[i]!==undefined)d.open=state[i]});
 panel.onclick=e=>{
  const key=e.target.closest('[data-quick]')?.dataset.quick;
  if(!key)return;
  if(key==='blocks'){
   overviewType='products';overviewFilter='all';overviewGroup=$('sgroup').value='전체';
   overviewNeedle=$('sq').value=$('month').value='';
   switchView('summary');root.querySelector('.ms-board').scrollIntoView({block:'start'});return;
  }
  Object.assign(ip,{focus:key,days:7,metric:'views',group:'전체',season:'current',show:key==='first'});
  overviewType='products';renderImpact();switchView('summary');$('modes').scrollIntoView({block:'start'});
 };
}


function initSummary(){
 const count=k=>overview.filter(a=>a.kind===k).length;
 const clean=posts.filter(p=>!p.check.multi&&!p.check.same.length&&p.n===14&&p.check.kind!=='weak');
 const done=overview.filter(a=>a.n===14),pending=count('wait')+count('weak')+count('overlap');
 const up=overview.filter(a=>a.kind==='up'),down=overview.filter(a=>a.kind==='down');
 const names=arr=>arr.map(a=>esc(a.k)+' '+dayRange(a.m.l,a.m.r)+(a.n<14?'(잠정)':'')).join(' · ')||'없음';
 const nOver=posts.filter(p=>p.check.same.length).length;
 $('summary').innerHTML=`<section class="mi-panel" id="mt-impact"></section>
 <div class="mi-title mi-other"><h3>이번 시즌 · 제품별 게시 구간</h3><span>같은 제품의 게시가 7일 이상 끊기면 다음 구간으로 나눕니다</span></div>
 <details class="ms-box ms-overall"><summary>마지막 게시 이후의 경향과 판정 기준</summary>
 <div class="ms-line"><h3>${up.length?'상승 경향을 보인 구간 '+up.length+'개':'일관된 상승을 보인 구간은 아직 없어요'}</h3><span>${Object.keys(ds.products).length}개 제품 · 게시 후 14일 완료 ${done.length}/${overview.length}구간</span></div>
 <p>상승 경향　<b>${names(up)}</b>　 ·　하락 경향　<b>${names(down)}</b></p>
 <div class="ms-stats">${stat('방향 혼재',count('mixed')+'개','비교 기준에 따라 방향이 다름')+stat('판단 보류',pending+'개','관찰 중 '+count('wait')+' · 기준 부족 '+count('weak')+' · 겹침 '+count('overlap'))+stat('다른 게시물과 겹침',nOver+'/'+posts.length+'건','동일 제품 전후 구간')+stat('단독 비교 가능',clean.length+'건','14일 완료 · 기준 충족')}</div>
 <p>${nOver?'같은 제품의 게시물이 겹쳐 개별 기여도를 나누기 어렵습니다.':''} 게시물별 매출은 합산하지 않습니다.${extra.length?' 집계 외 추가 게시 '+extra.length+'건('+extra.map(p=>stamp(p.date)+' '+esc(p.products[0])).join(', ')+')도 겹침 확인에 반영했습니다.':''}</p>
 ${associationNote()}
 <details><summary>상승·하락을 판단한 기준</summary>
 <p>첫 게시 전 14일과 마지막 게시 다음 날부터 최대 14일의 일평균을 비교합니다. 7일 미만은 관찰 중, 7~13일은 잠정입니다. 게시물별은 게시일을 포함해 14일이 끝나야 판정합니다. 기준 기간에 판매 없는 날이 5일 이상이거나 비교값이 부족하면 보류합니다.</p>
 <p>매출과 수량, 다른 동종 제품보다 더 움직인 폭, 같은 요일 대비 평균, 이후 최고 매출일을 뺀 결과까지 방향이 같고, 같은 요일보다 같은 방향으로 움직인 날이 절반을 넘어야 상승·하락으로 봅니다. 이외에는 방향 혼재입니다. 동종은 추적 제품과 샌더슨을 제외한 착한구두의 같은 분류 신발입니다.</p>
 <p>단독 비교는 단일 제품·전후 구간 내 다른 동일 제품 게시 없음·14일 완료·비교 기준 충족입니다. 기온, 행사, 광고와 재고 영향을 모두 제거할 수 없어 인과관계는 판단하지 않습니다.</p></details>
 </details>
 <div class="ms-board"><div class="ms-line ms-controls">
 <div class="ms-tabs">${[['products','게시 구간 '+overview.length],['posts','게시물 '+posts.length],['corr','상관관계']].map(([v,t])=>`<button data-ms-type="${v}">${t}</button>`).join('')}</div>
 <div class="ms-tools"><select id="mt-month" aria-label="제품별 게시월">${option('','전체 기간')+[...new Set(posts.map(p=>p.date.slice(0,7)))].sort().reverse().map(d=>option(d,Number(d.slice(-2))+'월 게시')).join('')}</select><select id="mt-sgroup" aria-label="요약 상품군">${['전체','일반','방한화','혼합'].map(k=>option(k,k==='전체'?'상품군 전체':k)).join('')}</select>
 <select id="mt-sfilter" aria-label="판정 필터"></select><input id="mt-sq" type="search" placeholder="제품·계정 검색" aria-label="요약 제품·계정 검색"></div></div>
 <div id="mt-sbody"></div></div>
 <details class="ms-search"><summary>검색량 자료와 조회용 키워드</summary>${volumeNote()}</details>`;
 renderImpact();
 const month=new URLSearchParams(location.search).get('marketMonth');
 if([...$('month').options].some(o=>o.value===month))$('month').value=month;
 $('month').onchange=()=>{renderSummary();viewURL()};
 $('sgroup').onchange=e=>{overviewGroup=e.target.value;renderSummary()};
 $('sfilter').onchange=e=>{overviewFilter=e.target.value;renderSummary()};
 $('sq').oninput=e=>{overviewNeedle=e.target.value.trim().toLowerCase();renderSummary()};
 $('summary').querySelector('.ms-tabs').onclick=e=>{
  const b=e.target.closest('[data-ms-type]');if(!b)return;
  overviewType=b.dataset.msType;overviewFilter='all';
  if(overviewType!=='posts'&&overviewGroup==='혼합')overviewGroup=$('sgroup').value='전체';
  renderSummary();viewURL();
 };
 root.addEventListener('click',e=>{
  const t=e.target.closest('button')?.dataset;if(!t)return;
  if(t.msDownload!=null)return downloadTerms();
  if(t.msPoint!=null)return focusPoint(t.msPoint);
  if(t.msJump!=null){
   overviewGroup=$('sgroup').value='전체';overviewNeedle=$('sq').value='';
   rxMode='views';root.querySelector('[data-ms-type="corr"]').click();
   root.querySelector('.ms-board').scrollIntoView({block:'start'});return;
  }
  if(t.msExplain!=null){
   rxMode='reactions';
   overviewGroup=$('sgroup').value='전체';overviewNeedle=$('sq').value='';
   root.querySelector('[data-ms-type="corr"]').click();
   root.querySelector('.ms-board').scrollIntoView({block:'start'});return;
  }
  if(t.msDay!=null){
   [product,low]=t.msDay.split('|');high=low;switchView('product');
  }else if(t.msProduct!=null){
   product=t.msProduct;low=t.first||null;high=t.last||null;switchView('product');
  }else if(t.msPosts!=null||t.msPost!=null){
   postProduct=$('postproduct').value=t.msPosts||'';
   scope=$('team').value=group='전체';onlyDone=$('done').checked=false;query=$('q').value='';sort=$('sort').value='recent';
   update(true);
   if(t.msPost!=null)choose(+t.msPost);
   else if(filtered.length)choose(filtered[0].id);
   switchView('posts');
  }else return;
  $('modes').scrollIntoView({block:'start'});
 });
 $$('.ms-search').forEach(d=>d.ontoggle=()=>{if(d.open)charts()});
 renderSummary();
}
function renderSummary(){
 const byPost=overviewType==='posts',corr=overviewType==='corr';
 $$('[data-ms-type]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.msType===overviewType));
 $('sgroup').querySelector('[value="혼합"]').hidden=!byPost;
 $('month').hidden=byPost||corr;
 $('sfilter').hidden=corr;
 $('sfilter').innerHTML=option('all','판정 전체')+(byPost?option('clean','단독 비교 가능'):'')+Object.entries(trendLabels).filter(([k])=>byPost||!['multi'].includes(k)).map(([k,t])=>option(k,t)).join('');
 $('sfilter').value=overviewFilter;
 const groupMatch=g=>overviewGroup==='전체'||g===overviewGroup;
 const source=byPost?posts.map(p=>p.check).sort((a,b)=>b.p.date.localeCompare(a.p.date)):seasonalRows(corr?'':$('month').value);
 const rows=source.filter(a=>{
  const items=byPost?[a.p]:a.m.events;
  return groupMatch(byPost?a.p.group:a.group)&&(overviewFilter==='all'||a.kind===overviewFilter||
   (overviewFilter==='clean'&&['up','down','mixed'].includes(a.kind)))&&items.some(p=>[byPost?p.product:a.k,p.user,p.name].join(' ').toLowerCase().includes(overviewNeedle));
 });
 const cols=corr?['제품','게시일 / 비교일','당일','+1일','+2일','+3일']:byPost?['계정 · 제품','판정','7일 조회 · 저장 / 공유','일매출','동종과 차이','집계']:['제품 · 게시 구간','판정','게시 중','게시 후','동종과 차이','수량'];
 const cell=(v,sub='',cl='')=>`<span class="${cl}">${v}${sub?'<small>'+esc(sub)+'</small>':''}</span>`;
 const percent=(v,sub='')=>cell(asPct(v),sub,cls(v));
 const note=corr?'위는 게시 건수와 매출, 아래는 게시 건수와 동종 대비 매출의 상관계수입니다. 게시일 3일 미만 등 표본 부족은 —로 표시합니다.':byPost?'게시일 포함 최대 14일의 일평균을 직전 14일과 비교합니다. 14일 미만은 잠정치입니다. 저장·공유는 게시 7일 시점의 콘텐츠 기록입니다.':'각 구간 직전 14일과 일평균을 비교합니다. 게시 후는 마지막 게시 다음 날부터 최대 14일입니다. 다른 구간의 게시물이 섞이면 판정을 보류합니다. 비교 날짜가 겹칠 수 있어 구간별 매출은 합산하지 않습니다.';
 const counts=byPost||corr?'':`<div class="ms-counts">${['up','down','mixed','wait','weak','overlap'].map(k=>badge(k,trendLabels[k]+' '+rows.filter(a=>a.kind===k).length)).join('')}</div>`;
 $('sbody').innerHTML=counts+(corr?rxCorrelation(engagementPairs(rxMode).filter(d=>groupMatch(d.group)))+'<h3 class="ms-sub">게시 건수와 일매출의 관계</h3>':'')+
 `<p class="ms-intro">${rows.length}${byPost?'건':'구간'}　·　${note}</p>
 <div class="ms-row ms-head">${cols.map(c=>cell(c)).join('')}</div>`+rows.map(a=>{
  const {p,m,k}=a;
  const id=byPost?cell(esc(p.user),stamp(p.date)+' · '+p.product):cell(esc(k),dayRange(m.l,m.r)+' · '+m.events.length+'건');
  const tag=cell(badge(a.kind,titleOf(a)),a.reason);
  const gap=cell(deltaPP(a.gap),finite(a.peer)?'동종 '+diff(a.peer):'',cls(a.gap));
  const content=corr?cell(a.corr.count+' / '+a.corr.n,a.corr.enough?'매출 / 동종 대비':'표본 부족')+a.corr.raw.map((v,i)=>cell(rho(v),rho(a.corr.rel[i]),cls(v))).join(''):
    byPost?tag+cell(metricLabel(measure(p,'views')),[p.rx.saves,p.rx.shares].map(v=>finite(v)?num(v):'—').join(' / ')+(p.rx.late?' · 확인 필요':''))+percent(a.change)+gap+cell(a.n+'/14일'):
    tag+percent(a.start)+percent(a.change,a.n+'/14일')+gap+percent(a.qty);
  return `<button class="ms-row" ${byPost?'':'data-first="'+m.l+'" data-last="'+m.r+'"'} data-ms-${byPost?'post':'product'}="${byPost?p.id:esc(k)}">${id+content}</button>`;
 }).join('')+(rows.length?'':'<p class="ms-intro">조건에 맞는 결과가 없습니다.</p>');
 $$('[data-mi="correlation"]').forEach(button=>button.onclick=()=>{rxMode=button.value;renderSummary()});
 if($('point')){
  $('point').onchange=e=>focusPoint(e.target.value);
  focusPoint($('point').options.length-1);
 }
 $$('#mt-sbody button.ms-row').forEach(b=>[...b.children].forEach((el,i)=>el.dataset.label=cols[i]));
}


// Recorded post windows can close before an overlapping product-day is refreshed.
// Preserve the source snapshot for reconciliation and use the product calendar for comparisons.
function alignedWindow(p){
 const products=[...new Set(p.products)];
 let revisions=0;
 const daily=p.daily.map((row,i)=>{
  const dt=date(p.date,i-14);
  if(dt>ds.asof)return null;
  const cells=products.map(k=>{
   const item=ds.products[k];
   return item?.daily[index(dt,item.first)];
  });
  if(!cells.every(r=>r?.length===ds.channels.length&&r.every(finite)))return row;
  const current=ds.channels.map((_,j)=>sum(cells.map(r=>r[j])));
  if(!row||current.some((v,j)=>v!==row[j]))revisions++;
  return current;
 });
 const recorded=revisions?{revisions,pre:sum(p.daily.slice(0,14).flat()),post:sum(p.daily.slice(14).filter(Boolean).flat())}:null;
 return {...p,daily,recorded};
}
function init(body){
 ds=body;
 posts=ds.posts.map(alignedWindow).map((p,id)=>{
  const values=p.daily.map(v=>v?.length===ds.channels.length&&v.every(finite)?sum(v):null);
  const n=values.slice(14).filter(finite).length;
  if(!values.slice(0,14+n).every(finite))throw Error('Missing day inside sales window');
  const start=(Date.parse(p.date)-Date.parse(ds.start))/day-14,pre=sum(values.slice(0,14)),post=sum(values.slice(14,14+n));
  return {...p,values,start,id,n,pre,post,change:n===14?pct(pre,post):null,product:p.products.join(' · ')};
 });
 extra=supplemental();bindResponses();
 const complete=posts.filter(p=>p.n===14).length;
 root.innerHTML=`
 <div class="mt-head"><div><h2>3자채널 경향</h2><p>무신사·지그재그 등 입점몰에서 게시 후 매출이 달라졌는지 확인합니다.</p></div><div class="mt-date">씨그로 7채널 · ${ds.asof.replaceAll('-','.')} 마감 · 전체 ${posts.length}건 중 ${complete}건 비교 완료</div></div>
 <div id="mt-modes" hidden><button data-mview="quick">한눈에 보기</button><button data-mview="summary">조건별 비교</button><button data-mview="product">제품별</button><button data-mview="posts">게시물별</button></div>
 <section id="mt-quick" hidden></section><section id="mt-summary" hidden></section><div id="mt-products" hidden></div><div id="mt-postview">
 <div class="mt-filters"><div id="mt-groups" aria-label="상품 구분">${['전체','일반','방한화','혼합'].map(k=>`<button data-group="${k}">${k} <b>${posts.filter(p=>k==='전체'||p.group===k).length}</b></button>`).join('')}</div>
 <div class="mt-tools"><select id="mt-postproduct" aria-label="게시물 제품 필터">${option('','제품 전체')+Object.keys(ds.products).map(k=>option(k)).join('')}</select><select id="mt-team" aria-label="담당">${option('전체','담당 전체')+option('양제현')+option('서울링크')}</select><input id="mt-q" type="search" placeholder="상품명, 계정, 이름 검색" aria-label="상품명, 계정, 이름 검색"></div></div>
 <section id="mt-focus">
 <div class="mt-pick"><div><span id="mt-kind"></span><select id="mt-pick" aria-label="게시물 선택"></select><a id="mt-link" target="_blank" rel="noopener noreferrer">원문 ↗</a></div><div><span id="mt-at"></span><button id="mt-prev" aria-label="이전 게시물">‹</button><button id="mt-next" aria-label="다음 게시물">›</button></div></div>
 <div id="mt-warning"></div><div id="mt-postbrief"></div>
 <div class="mt-duo">
 <article class="mt-plot">
 <div id="mt-lead"></div>
 <div id="mt-sales"></div>
 <details class="ms-search"><summary>검색 관심도 참고 · 실제 검색 횟수 미연결</summary>${volumeNote()}<div class="mt-shead"><div><h3>네이버 검색지수</h3><span id="mt-sdiff"></span></div><select id="mt-key" aria-label="검색어 선택"></select></div>
 <div id="mt-shortcuts" aria-label="검색어 바로 선택"></div><div id="mt-search"></div>
 <div class="mt-fine" id="mt-source"></div></details>
 </article>
 <article class="mt-break"><h3>채널별 하루 평균 매출</h3><div id="mt-legend"></div><div id="mt-bars"></div></article>
 </div></section>
 <section class="mt-all"><div class="mt-lhead"><h3 id="mt-label"></h3><div><label><input id="mt-done" type="checkbox">14일 완료만</label>
 <select id="mt-sort" aria-label="정렬">${option('recent','게시일 최신순')+option('gain','매출 증가율순')+option('loss','매출 감소율순')+option('size','게시 후 매출순')}</select></div></div>
 <div id="mt-insight"></div><div id="mt-list"></div></section>
 </div><details class="mt-method"><summary>매출과 검색지수 집계 기준</summary>
 <p>씨그로의 무신사, 지그재그 일반·직진, 에이블리, 29CM, W컨셉, 퀸잇 실결제액에서 취소·반품·회수를 제외했습니다. 12월 초부터 자료가 끊긴 카페24 일본몰과 카페24 퀸잇은 전 기간 제외했습니다.</p>
 <p>제품별은 첫 게시 직전 14일, 첫 게시부터 마지막 게시까지, 다음 날부터 14일로 나눕니다. 게시물이 없는 날도 포함하고 같은 날 매출은 한 번만 셉니다. 월을 선택하면 그 달의 첫 게시일과 마지막 게시일이 비교 기준입니다. 진행 중인 구간은 마감일까지의 일평균입니다.</p><p>게시물별은 게시 직전 14일과 게시일을 포함한 D+0~D+13을 비교합니다. 14일 미만은 관찰된 날의 일평균 증감률을 잠정 표시하고 누적액의 증감률은 비교하지 않습니다. 같은 상품의 여러 게시물은 매출이 겹칠 수 있습니다. 기온, 할인, 광고, 다른 게시물의 영향도 함께 반영됩니다.</p>
 <p>이번 시즌 단일 제품 게시물은 같은 날짜의 제품별 최신 매출과 수량을 사용합니다. 마감 당시와 다른 경우 게시물 상세에 기존 합계도 표시합니다. 복수 제품은 기존 합산 기준을 유지합니다.</p>
 <p>시트롱은 부츠·뮬, 컬리지는 숏·롱, 페탈은 털안감 등 옵션을 포함합니다. 일반화와 방한화가 함께 나온 게시물은 혼합으로 구분했습니다.</p>
 <p><a href="https://developers.naver.com/products/service-api/datalab/datalab.md" target="_blank" rel="noopener">네이버 데이터랩 ↗</a> 통합검색의 일별 지수를 검색어별 기간 최고점 100으로 환산했습니다. 서로 다른 검색어의 절대 규모는 비교할 수 없습니다. 자료가 없는 날은 선을 끊었습니다.</p></details>`;
 $('groups').onclick=e=>{const b=e.target.closest('[data-group]');if(b){group=b.dataset.group;update(true)}};
 $('q').oninput=e=>{query=e.target.value.trim().toLowerCase();update(true)};
 $('sort').onchange=e=>{sort=e.target.value;update(true)};
 $('postproduct').onchange=e=>{postProduct=e.target.value;update(true)};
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
 filtered=posts.filter(p=>(!postProduct||p.products.includes(postProduct))&&(group==='전체'||p.group===group)&&(scope==='전체'||p.team===scope)&&(!onlyDone||p.n===14)&&[p.user,p.name,p.product].join(' ').toLowerCase().includes(query))
 .sort((a,b)=>(sort==='size'?b.post-a.post:sort==='recent'?0:(a.change==null)-(b.change==null)||(a.change-b.change)*(sort==='gain'?-1:1))||b.date.localeCompare(a.date)||a.id-b.id);
 $$('[data-group]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.group===group));
 $('focus').hidden=!filtered.length;
 $('label').textContent='게시물별 비교 · '+filtered.length+'건';
 const done=filtered.filter(p=>p.n===14),single=done.filter(p=>p.products.length===1);
 const unique=[...new Map(single.map(p=>[p.date+'|'+p.product,p])).values()];
 const up=unique.filter(p=>p.post>p.pre).length,down=unique.filter(p=>p.post<p.pre).length;
 $('insight').textContent=filtered.length?`14일 완료 ${done.length}건 · 집계 중 ${filtered.length-done.length}건　|　복수 제품 제외, 같은 제품·날짜 한 번씩 ${unique.length}개 중 상승 ${up} · 하락 ${down} · 동일 ${unique.length-up-down}`:'검색 조건에 맞는 게시물이 없습니다.';
 if(!filtered.length){$('list').innerHTML='';if(ready&&mode==='posts')viewURL();return}
 $('pick').innerHTML=filtered.map(p=>option(p.id,fmt(p.date)+'   '+p.name+'  ·  '+p.product)).join('');
 const choice=sort==='recent'&&!query?done[0]:filtered[0];
 sel=reset?choice||filtered[0]:sel&&filtered.includes(sel)?sel:choice||filtered[0];
 $('list').innerHTML='<div class="mt-tr mt-th"><span>게시일</span><span>크리에이터</span><span>상품군</span><span>전 14일</span><span>게시 후 누적</span><span>증감률</span><span>해석</span></div>'+filtered.map(p=>{
  return `<button class="mt-tr" data-post="${p.id}"><span>${fmt(p.date)}<small>${p.team}</small></span><span>${esc(p.name)}<small>${esc(p.user)}</small></span><span>${esc(p.product)}<small>${p.group}</small></span><span>${won(p.pre)}</span><span>${won(p.post)}</span><span class="${cls(p.change)}">${p.n===14?diff(p.change):p.n+'/14일'}</span><span>${badge(p.check.kind)}${p.check.same.length&&p.check.kind!=='overlap'?'<small>다른 게시물 겹침</small>':''}</span></button>`
 }).join('');
 choose(sel.id);
}
function choose(id){
 sel=posts[id];const p=sel;
 $('pick').value=id;$('kind').textContent=p.group;$('link').href=p.url;
 $('at').textContent=(filtered.indexOf(p)+1)+' / '+filtered.length;
 $$('[data-post]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.post===id));
 const same=p.check.same;renderPostBrief(p);
 if(ready&&mode==='posts')viewURL();
 $('warning').textContent=[p.team+' · '+p.user,'해당 제품 합산 매출',same.length?'전후 기간에 다른 게시물 '+same.length+'건':'',p.group==='일반'?'':'기온 하락에 따른 수요 증가 가능'].filter(Boolean).join('   ·   ');
 const names=p.products.map(k=>k==='카더 앵클'?'카더':k);
 const keys=['착한구두',...names,...names.map(k=>'착한구두 '+k),...(p.group==='일반'?[]:['방한화'])];
 if(!keys.includes(keyword))keyword=keyword.startsWith('착한구두 ')?'착한구두 '+names[0]:keyword==='방한화'?'착한구두':names[0];
 $('shortcuts').innerHTML=keys.filter(k=>!k.startsWith('착한구두 ')).map(k=>`<button data-term="${esc(k)}">${esc(k==='방한화'?'시장 수요 · 방한화':k==='착한구두'?'브랜드 · 착한구두':'상품명 · '+k)}</button>`).join('');
 $('key').innerHTML=keys.map(k=>option(k,(k==='방한화'?'시장 수요 · ':names.includes(k)?'상품명 · ':'')+k+'  ('+getSeries(p,k).filter(x=>x!=null).length+'일)')).join('');$('key').value=keyword;
 $('lead').innerHTML=`<div><span>직전 14일 합계 · ${ymd(p,0)}–${ymd(p,13)}</span><strong>${won(p.pre)}</strong></div><i>→</i><div><span>게시일부터 ${p.n}일 합계 · ${ymd(p,14)}–${ymd(p,13+p.n)}</span><strong>${won(p.post)}</strong></div><b class="${cls(p.change)}">${p.n===14?diff(p.change):'진행 중'}</b>`;
 const chs=ds.channels.map((name,j)=>({name,a:avg(p.daily.slice(0,14).map(x=>x[j])),b:avg(p.daily.slice(14,14+p.n).map(x=>x[j]))})).sort((a,b)=>b.b-a.b||b.a-a.a);
 const max=Math.max(1,...chs.flatMap(c=>[c.a,c.b]));
 $('legend').innerHTML=`<span>직전 14일</span><span>게시 후 ${p.n}일</span>`;
 $('bars').innerHTML=chs.map(c=>`<div><div><b>${c.name}</b><span>${won(c.a)}</span><strong>${finite(c.b)?won(c.b):'—'}</strong></div><i style="width:${100*c.a/max}%"></i><i style="width:${100*c.b/max}%"></i></div>`).join('');
 charts();
}
function charts(){
 if(mode==='summary'||mode==='quick')return;
 if(isProduct()&&!$('products').hidden){productPlot();return}
 if(!sel||root.hidden||$('focus').hidden)return;
 $$('[data-term]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.term===keyword));
 const p=sel,s=getSeries(p,keyword),count=s.filter(x=>x!=null).length,pre=avg(s.slice(0,14)),post=avg(s.slice(14,14+p.n));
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
// Consecutive uploads can be seven dates apart. Split only after seven complete days with no upload.
const gapLimit=7;
function runsFor(k){
 const runs=[];
 for(const dt of new Set(tagged(k).map(p=>p.date))){
  const before=runs.at(-1),gap=before?index(dt,before.r)-1:0;
  if(!before||gap>=gapLimit)runs.push({l:dt,r:dt,dates:[dt],gap,no:runs.length+1});
  else {before.r=dt;before.dates.push(dt)}
 }
 return runs;
}
function periodButton(k,dt,text){
 const block=runsFor(k).find(r=>r.dates.includes(dt));
 if(!block)return action('product',k,text);
 return `<button type="button" class="ms-action" data-ms-product="${esc(k)}" data-first="${block.l}" data-last="${block.r}">${esc(text)} →</button>`;
}
function windowFor(k,a,b){
 const data=ds.products[k],all=tagged(k),runs=runsFor(k);
 const run=runs.find(r=>r.dates.includes(b))||runs.find(r=>r.dates.includes(a))||runs.at(-1);
 const dates=run.dates;
 const l=dates.includes(a)?a:run.l,r=dates.includes(b)&&b>=l?b:run.r;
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
  if(days.some(d=>d.zone===zone&&d.dt<=ds.asof&&!d.values))throw Error('Incomplete product calendar: '+k);
  return {zone,first:group[0].dt,last:group.at(-1).dt,end:closed.at(-1)?.dt,n,total,mean:n?total/n:null,zeros:closed.filter(d=>d.total===0).length,
   byChannel:ds.channels.map((_,i)=>n?sum(closed.map(d=>d.values[i]))/n:null)};
 });
 return {k,first,last,all,runs,run,dates,l,r,span,days,segments,events:all.filter(p=>p.date>=l&&p.date<=r)};
}
function viewURL(){
 const url=new URL(location.href);
 if(url.hash!=='#tab-market')return;
 for(const key of ['product','from','to','marketView','marketPost','marketList','marketMonth','impact','days','by','period'])url.searchParams.delete(key);
 if(isProduct()){
  url.searchParams.set('product',product);
  if(model.runs.length>1||low!==model.run.l||high!==model.run.r){url.searchParams.set('from',low);url.searchParams.set('to',high)}
 }else if(mode==='posts'){
  url.searchParams.set('marketView','posts');
  if(sel&&filtered.includes(sel))url.searchParams.set('marketPost',mediaId(sel.url)||sel.url);
  if(postProduct)url.searchParams.set('product',postProduct);
 }else if(mode==='quick'){/* default view */}
 else if(overviewType!=='products')url.searchParams.set('marketList',overviewType);
 else if($('month').value)url.searchParams.set('marketMonth',$('month').value);
 if(mode==='summary'){writeImpactURL(url);if(!url.searchParams.has('impact')&&!url.searchParams.has('marketList')&&!url.searchParams.has('marketMonth'))url.searchParams.set('impact','first')}
 history.replaceState(null,'',url);
}
function switchView(next,save=true){
 mode=next;
 root.querySelector('.mt-date').textContent='씨그로 7채널 · '+ds.asof.replaceAll('-','.')+' 매출 마감 · '+(isProduct()||mode==='quick'?'제품 '+Object.keys(ds.products).length+'개 · 게시물 '+posts.length+'건':'전체 '+posts.length+'건 중 '+posts.filter(p=>p.n===14).length+'건 14일 집계 완료');
 $('quick').hidden=mode!=='quick';$('products').hidden=!isProduct();$('postview').hidden=mode!=='posts';$('summary').hidden=mode!=='summary';
 $$('[data-mview]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mview===mode));
 if(mode==='quick')renderQuick();else if(isProduct())productRender();else if(mode==='summary')renderSummary();else charts();
 if(save)viewURL();
}
function productInit(){
 const qs=new URLSearchParams(location.search);loadImpactState(qs);
 if(Object.hasOwn(ds.products,qs.get('product')))product=qs.get('product');
 low=qs.get('from');high=qs.get('to');
 $('modes').onclick=e=>{const b=e.target.closest('button');if(b)switchView(b.dataset.mview)};
 $('products').innerHTML=`
 <div class="mp-tools"><div><select aria-label="제품 선택" id="mt-product"></select></div>
 <div class="mp-range"><label>구간 시작 <select id="mt-from"></select></label><span>—</span><label>구간 끝 <select id="mt-to"></select></label></div></div>
 <div id="mt-presets" aria-label="게시 구간 선택"></div><p id="mt-gap"></p>
 <div id="mt-brief"></div>
 <section class="mp-panel">
 <div class="mp-caption"><h3 id="mt-ptitle"></h3><span id="mt-pnote"></span></div>
 <div id="mt-segments"></div>
 <div class="mp-chartbox"><div class="mp-cap"><h3>일별 매출</h3><span>● 게시일　·　날짜를 누르면 게시물 링크가 표시됩니다</span></div>
 <div id="mt-pgraph" tabindex="0" aria-label="일별 매출과 네이버 검색지수. 방향키로 날짜 확인"></div>
 <div id="mt-days"></div>
 <details class="ms-search"><summary>검색 관심도 참고 · 실제 검색 횟수 미연결</summary>${volumeNote()}<div class="mp-cap mp-nav"><h3>네이버 검색지수</h3><select id="mt-pterm" aria-label="제품별 검색어"></select><span id="mt-searchavg"></span></div>
 <div id="mt-psearch"></div>
 <div id="mt-psource"></div></details></div>
 <div id="mt-corr"></div><section id="mt-context"></section>
 <details class="mp-channel"><summary>7개 채널별 일평균 매출</summary><div id="mt-pchannels"></div></details>
 </section>
 <section class="mt-all"><div class="mt-lhead"><h3>게시 구간별 비교</h3><span>구간마다 직전 14일과 비교 · 일평균 매출</span></div><div id="mt-productlist"></div></section>`;
 const products=Object.keys(ds.products).map(k=>windowFor(k)).sort((a,b)=>b.all.length-a.all.length||a.k.localeCompare(b.k,'ko'));
 overview=products.flatMap(m=>m.runs.slice().reverse().map(r=>productTrend(windowFor(m.k,r.l,r.r))));
 if(['corr','posts'].includes(qs.get('marketList')))overviewType=qs.get('marketList');
 initSummary();
 $('product').innerHTML=['일반','방한화'].map(g=>`<optgroup label="${g}">${products.filter(m=>ds.products[m.k].group===g).map(m=>option(m.k,m.k+' · '+m.all.length+'건 · '+m.runs.length+'구간')).join('')}</optgroup>`).join('');
 $('productlist').innerHTML='<div class="mp-row mp-th"><span>제품</span><span>게시 기간</span><span>직전 14일</span><span>게시 기간</span><span>직전 대비</span><span>이후 최대 14일</span></div>'+overview.map(({m})=>{
  const [a,b,c]=m.segments,t=pct(a.mean,b.mean);
  return `<button class="mp-row" data-pname="${esc(m.k)}" data-first="${m.l}" data-last="${m.r}"><span>${esc(m.k)} <small>${m.events.length}건</small></span><span>${stamp(m.l)}${m.l!==m.r?' – '+stamp(m.r):''}</span><span>${won(a.mean)}</span><span>${won(b.mean)}</span><span class="${cls(t)}">${diff(t)}</span><span>${c.n?won(c.mean):'—'}${c.n<14?'<small>'+c.n+'/14일</small>':''}</span></button>`;
 }).join('');
 function select(k,a,b){product=k;low=a;high=b;productRender();viewURL()}
 $('product').onchange=e=>select(e.target.value);
 $('from').onchange=e=>select(product,e.target.value,high<e.target.value?e.target.value:high);
 $('to').onchange=e=>select(product,low>e.target.value?e.target.value:low,e.target.value);
 $('presets').onclick=e=>{const b=e.target.closest('button');if(b)select(product,b.dataset.first,b.dataset.last)};
 $('pterm').onchange=e=>{seriesKey=e.target.value;productPlot()};
 $('productlist').onclick=e=>{const b=e.target.closest('[data-pname]');if(b){select(b.dataset.pname,b.dataset.first,b.dataset.last);$('products').scrollIntoView({block:'start'})}};
 $('days').onclick=e=>{const b=e.target.closest('[data-idx]');if(b)pin(+b.dataset.idx)};
 const selected=Object.hasOwn(ds.products,qs.get('product'));
 if(qs.get('marketView')==='posts'){
  if(selected){postProduct=$('postproduct').value=product;update(true)}
  const pick=filtered.find(p=>(mediaId(p.url)||p.url)===qs.get('marketPost'));
  if(pick)choose(pick.id);
  switchView('posts',false);
 }else if(selected||qs.get('marketView')==='product')switchView('product');
 else if(qs.has('impact')||qs.has('marketList')||qs.has('marketMonth')||qs.get('marketView')==='summary')switchView('summary',false);
 else switchView('quick',false);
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
 const events=promotions([m.k],m.first,phase.end).map(e=>`<span>${e[2]} · ${eventSource(e)} ${dayRange(e[0],e[1])}</span>`);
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
 const segments=overview.filter(a=>a.k===product).reverse();
 const shortcuts=segments.map(({m:b,n,change,zeros,kind})=>{
  const selected=m.run.l===b.l&&m.run.r===b.r,run=b.run;
  const state=kind==='weak'||zeros>=5?'기준 매출 부족':kind==='overlap'?'다른 게시와 겹침':n<7?'집계 중':n<14?'잠정':'14일 완료';
  const post=n>=7&&zeros<5&&finite(change)?'이후 '+n+'일 '+asPct(change)+' · ':'';
  return `<button type="button" data-first="${b.l}" data-last="${b.r}" aria-pressed="${selected}"><span>${run.no}차 · ${dayRange(b.l,b.r)}<small>${b.events.length}건</small></span><span>${post}${state}</span></button>`;
 });
 $('presets').innerHTML=shortcuts.join('');
 const gaps=m.runs.slice(1).map(r=>dayRange(date(r.l,-r.gap),date(r.l,-1))+' '+r.gap+'일');
 const chosen=low!==m.run.l||high!==m.run.r;
 const common=m.runs.some(r=>r.gap&&r.gap<28);
 $('gap').innerHTML=`${gaps.length?'<b>'+gaps.join(' · ')+' 게시 없음</b>　7일 이상 비면 따로 봅니다. '+(common?'서로 다른 구간의 전후 비교일은 겹칠 수 있어 매출을 더하지 않습니다.':''):'같은 날 여러 건이 올라와도 매출은 한 번만 셉니다.'}${chosen?' <b>지금은 '+m.run.no+'차 중 '+dayRange(low,high)+'만 선택했어요. 위 구간을 누르면 범위가 복원됩니다.</b>':''}`;
 renderBrief(productTrend(m));
 $('ptitle').textContent=product+' · '+m.run.no+'차 · '+m.events.length+'건 / 실제 게시 '+new Set(m.events.map(p=>p.date)).size+'일';
 const side=m.days.filter(d=>d.zone!==1&&d.events.length);
 $('pnote').textContent=[a.zeros?'직전 14일 중 판매 없는 날 '+a.zeros+'일':'',side.length?'비교 기간에 다른 게시일 '+side.length+'일 포함':'',ds.products[product].group==='방한화'?'기온에 따른 수요 변화 유의':'','같은 날 매출은 한 번만 집계'].filter(Boolean).join(' · ');
 const phase=['구간 직전','게시 기간','<span class="mp-long">마지막 </span>게시 후'];
 $('segments').innerHTML=m.segments.map((s,i)=>{
  const change=pct(a.mean,s.mean);
  return `<article class="mp-phase mp-z${i}"><div><b>${phase[i]} · ${s.n}${i===2&&s.n<14?'/14':''}일</b><span>${s.n?dayRange(s.first,s.end):stamp(s.first)+'부터'}</span></div>
  <div><strong>${s.n?won(s.mean):'—'}</strong><small>일평균</small></div>
  <div><span>${s.n?'총 '+won(s.total):'집계 예정'}</span>${i===2&&s.n<14?`<em>${s.n?'잠정 '+asPct(change):'집계 전'}</em>`:i?'<em class="'+cls(change)+'">직전 대비 '+diff(change)+'</em>':''}</div></article>`;
 }).join('');
 $('days').innerHTML=m.days.map((d,i)=>d.events.length?`<button class="mp-event" data-idx="${i}" aria-pressed="false"><b>${d.zone===1?'':'구간 밖 · '}${stamp(d.dt)}</b> ${d.events.map(e=>esc(e.name)).join(' · ')}</button>`:'').join('');
 const term=product==='카더 앵클'?'카더':product;
 const keys=['착한구두',term,'착한구두 '+term,...(ds.products[product].group==='방한화'?['방한화']:[])];
 if(!keys.includes(seriesKey))seriesKey='착한구두';
 $('pterm').innerHTML=keys.map(k=>option(k,(k==='방한화'?'시장 수요 · ':k===term?'상품명 · ':'')+k)).join('');
 $('pterm').value=seriesKey;
 renderContext(m);
 $('pchannels').innerHTML='<div><span>채널</span><span>직전</span><span>게시 기간</span><span>이후 '+c.n+'일</span></div>'+ds.channels.map((ch,i)=>`<div><span>${ch}</span>${m.segments.map(s=>'<b>'+(s.n?won(s.byChannel[i]):'—')+'</b>').join('')}</div>`).join('');
 $$('[data-pname]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pname===product&&b.dataset.first===m.run.l&&b.dataset.last===m.run.r));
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
  const r=await fetch('./market-trend.json?v=5',{cache:'no-cache'});
  if(!r.ok)throw Error('data');
  const optional=async path=>{
   try{const res=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(7000)});return res.ok?await res.json():null}catch{return null}
  };
  const [now,archived,content]=await Promise.all([r.json(),optional('./market-previous.json?v=1'),optional('./data.json')]);
  previous=archived;liveContent=content||{};
  if(previous)previous.posts.forEach(p=>p.rx={views:p.views,latest:null});
  init(now);ready=true;
 }catch(e){console.error(e);root.innerHTML='<button id="mt-retry">매출 자료 다시 불러오기</button>';$('retry').onclick=open}
 finally{busy=false}
}
window.addEventListener('edit-status-updated',e=>{
 if(!ready||!Array.isArray(e.detail?.creators)||liveContent.syncedAt===e.detail.syncedAt)return;
 const expanded=$$('#mt-impact details').map(d=>d.open);
 liveContent=e.detail;bindResponses();renderSummary();renderImpact();if(mode==='quick')renderQuick();
 $$('#mt-impact details').forEach((d,i)=>{if(expanded[i])d.open=true});
 if(model)renderBrief(productTrend(model));
 if(sel)renderPostBrief(sel);
});
new MutationObserver(open).observe(root,{attributes:true,attributeFilter:['hidden']});
let raf;
window.addEventListener('resize',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(ready)charts()})});
open();
})();
