(() => {
'use strict';
const root=document.getElementById('tab-market');
if(!root)return;
const $=id=>root.querySelector('#mt-'+id), $$=s=>[...root.querySelectorAll(s)];
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Math.round(n).toLocaleString('ko-KR'), won=n=>num(n)+'원', man=n=>Math.abs(n)<10000?won(n):(n/10000).toLocaleString('ko-KR',{maximumFractionDigits:1})+'만';
const sum=a=>a.reduce((v,n)=>v+n,0), pct=(a,b)=>a>0?(b/a-1)*100:null, diff=x=>x==null?'—':Math.abs(x)<.05?'0.0%':(x>0?'+':'')+x.toFixed(1)+'%', cls=x=>x>=.05?'pos':x<=-.05?'neg':'';
const countOf=(n,k,unit='건')=>n?num(n)+unit+' 중 '+num(k)+unit:'비교 자료 없음';
const riseOf=(n,k)=>n?countOf(n,k)+' 상승':'비교 자료 없음';
const daysOf=(n,total=14)=>countOf(total,n,'일');
const reactionPair=r=>'저장 '+metricLabel(r.saves)+' · 공유 '+metricLabel(r.shares);
// 문장 대신 쓰는 가로 막대. 막대 길이는 값에 비례하고 값 글자를 항상 함께 둔다.
const barRow=(label,value,width,tone='')=>'<span class="bc-row'+(tone?' bc-'+tone:'')+'"><b>'+label+'</b><span class="bc-track" aria-hidden="true"><i style="width:'+width+'%"></i></span><span class="bc-tally">'+value+'</span></span>';
const countBar=(label,n,k,unit='건')=>barRow(label,'<span>'+countOf(n,k,unit)+'</span>'+(n?'<strong>'+Math.round(100*k/n)+'%</strong>':''),n?100*k/n:0);
// 증감률: 100%(또는 묶음의 최댓값)를 막대 끝으로 두고 음수는 빨강
const pctScale=values=>Math.max(100,...values.filter(finite).map(Math.abs));
const pctBar=(label,v,max,peer=false)=>barRow(label,peer?'<strong>'+peerTint(v)+'</strong>':'<strong class="'+cls(v)+'">'+asPct(v)+'</strong>',finite(v)?Math.abs(v)/max*100:0,peer?'peer':v<0?'down':'');
const barChart=(rows,kind='')=>'<span class="bc-chart bc-mini '+kind+'">'+rows.join('')+'</span>';
const calcBox=html=>'<details class="calc"><summary>계산 기준</summary>'+html+'</details>';
// 2026-12-24 UI: Lucide 선 아이콘. 색 타일과 알약 칩에만 쓴다.
const iconPaths={
 calendar:'<path d="M8 2v4M16 2v4M3 10h18"/><rect width="18" height="18" x="3" y="4" rx="2"/>',
 up:'<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>',
 chart:'<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
 eye:'<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
 ad:'<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
 tag:'<path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42z"/><path d="M7.5 7.5h.01"/>',
 copy:'<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
 clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
 alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
 box:'<path d="M21 8 12 3 3 8v8l9 5 9-5V8"/><path d="m3 8 9 5 9-5M12 13v8"/>',
 bag:'<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18M16 10a4 4 0 0 1-8 0"/>',
 user:'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'
};
const icon=k=>'<svg class="mt-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+iconPaths[k]+'</svg>';
const tile=(k,color)=>'<i class="mt-tile is-'+color+'" aria-hidden="true">'+icon(k)+'</i>';
const chip=(k,color,text)=>'<em class="mt-chip is-'+color+'">'+icon(k)+text+'</em>';
const thin=n=>n>0&&n<5?' '+chip('alert','warn','표본 '+num(n)+'건 · 참고만'):'';
const flagKinds={'광고':['ad','orange'],'다른 게시':['copy','blue'],'행사':['tag','teal'],'재고':['box','navy'],'기준 부족':['alert','gray'],'자사몰만':['bag','gray'],'합산':['copy','gray']};
const flagChip=t=>chip(...(flagKinds[t]||['clock','gray']),t);
// 색만으로 구분하지 않도록 기호를 붙인다. 비교군은 제품 증감과 다른 중립색.
const signed=(v,text=diff(v))=>(v>=.05?'▲ ':v<=-.05?'▼ ':'')+text;
const peerTint=v=>'<span class="mt-peer">'+(finite(v)?signed(v):'—')+'</span>';
// 읽는 문장: 표·그래프 바로 위에 "무엇을 센 것이고 그래서 무엇인지". 값에서 만든다.
// 두 비율(화면에 보이는 반올림 %)의 차이가 10%p 이상이면 방향을 말하고, 미만이면 "차이가 크지 않았어요". 5건 미만은 참고만.
const say=t=>'<p class="mt-read">'+t+'</p>';
const share=(k,n)=>Math.round(100*k/n);
const versus=(aName,a,bName,b,more)=>{
 if(!a.n||!b.n)return '한쪽에 비교할 게시물이 없어 견줄 수 없어요.';
 const x=share(a.rise,a.n),y=share(b.rise,b.n),tail=a.n<5||b.n<5?'방향을 말하기엔 건수가 적어요':x-y>=10?more+' 오른 경우가 많았어요':y-x>=10?more+' 오른 경우가 오히려 적었어요':'차이가 크지 않았어요';
 return aName+'은 '+num(a.n)+'건 중 '+num(a.rise)+'건('+x+'%)'+thin(a.n)+', '+bName+'은 '+num(b.n)+'건 중 '+num(b.rise)+'건('+y+'%)'+thin(b.n)+'의 매출이 '+(a.n<5||b.n<5?'올랐지만, ':'올라, ')+tail+'.';
};
const corrWord=values=>{
 const v=values.filter(finite);if(!v.length)return '';
 const up=v.some(x=>x>=.3),down=v.some(x=>x<=-.3);
 return up&&down?'날짜에 따라 방향이 달랐어요.':up?'함께 늘어난 편이었어요.':down?'오히려 반대로 움직였어요.':'함께 움직였다고 보긴 어려워요.';
};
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
 ["2026-11-02","2026-11-12","무신사","패션위크","https://lamipick.com/musinsa/events/",[],""],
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
const trendLabels={up:'여러 기준에서 상승',down:'여러 기준에서 하락',mixed:'기준별 차이',weak:'비교 기준 부족',wait:'관찰 중',multi:'여러 제품',overlap:'다른 게시 포함'};
const badge=(k,text=trendLabels[k])=>`<span class="ms-tag ms-${k}">${esc(text)}</span>`;
const peerOn=(k,dt)=>ds.context?.[k]?.peerIndex?.[index(dt,ds.products[k].first)]??null;
const sameWindow=p=>[...posts,...extra].filter(r=>r!==p&&p.products.some(k=>r.products.includes(k))&&index(r.date,p.date)>=-14&&index(r.date,p.date)<=Math.min(13,index(ds.asof,p.date)));
function supplemental(includePending=false){
 // Only matching, independently checked single-product registration records.
 const map={'DhDKR6Bij73':['포븐','2026-12-17'],'DhC-6Wsypqt':['클로이','2026-12-17'],'DhImANTIXFO':['클로이','2026-12-20'],'DhNLIdThDx5':['클로이','2026-12-21']};
 let items=[];
 try{items=JSON.parse(document.getElementById('content-data')?.textContent||'{}').items||[]}catch{}
 return items.flatMap(x=>{
  const key=(x.url||'').match(/\/(?:reel|p)\/([\w-]+)/)?.[1],[k,day]=map[key]||[];
  if(!k||!x.product?.startsWith(k+' ')||x.date!==day||(!includePending&&x.date>ds.asof)||posts.some(p=>mediaId(p.url)===key))return [];
  return [{date:x.date,products:[k],name:x.name.replace('(혜나’s pick)','').trim(),user:'@'+x.h,extra:true}];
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
 if(n<need){kind='wait';reason='게시 후 '+daysOf(n)+' 집계'+(zeros>=5?' · 직전 미판매 '+zeros+'일':'')}
 else if(before.length!==14||!finite(change)||zeros>=5||![gap,qty,matched,trimmed].every(finite)){
  kind='weak';reason=zeros>=5?'직전 14일 중 판매 없는 날 '+zeros+'일':!base?'직전 판매 기준 없음':'수량 또는 비교군 부족';
 }else if([change,gap,qty,matched,trimmed].every(v=>v>0)&&wins>n/2){
  kind='up';reason='수량 증가 · 동종 상승률 초과';
 }else if([change,gap,qty,matched,trimmed].every(v=>v<0)&&after.filter((d,i)=>d.total<reference[i]).length>n/2){
  kind='down';reason='수량 감소 · 동종보다 더 하락';
 }else if(change>0&&gap<=0)reason='동종 상승률 이하';
 else if(change<0&&gap>=0)reason='동종보다 덜 하락';
 else if(change*trimmed<=0)reason='최고일 제외 시 달라짐';
 else if(change*qty<=0)reason='매출과 수량의 방향이 다름';
 else reason='요일별 차이';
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
 return {...a,p,k,kind:multi?'multi':a.kind,same,multi,reason:multi?p.products.length+'개 제품 합산':a.reason};
}
function stat(label,value,sub='',tone=''){
 return `<div><small>${esc(label)}</small><strong${tone?' class="'+tone+'"':''}>${esc(value)}</strong>${sub?'<span>'+esc(sub)+'</span>':''}</div>`;
}
const tint=(v,text)=>`<span class="${cls(v)}">${text}</span>`;
const plain=t=>String(t).replace('비교군 부족','상품군 자료 부족').replaceAll('동종','상품군');
const rho=r=>finite(r)?Math.abs(r)<.005?'0.00':(r>0?'+':'')+r.toFixed(2):'—';
const action=(name,data,text)=>`<button type="button" class="ms-action" data-ms-${name}="${esc(data)}">${esc(text)} →</button>`;
// The comparison pool is indexed by product, separately from the post filters.
const categoryFor=k=>ds.context?.[k]?.label||'상품군';
const peerFor=k=>'다른 '+categoryFor(k);
const bootCodes={BS:'앵클부츠',BL:'롱부츠',WT:'방한화'};
function rosterGrid(items){
 return `<ul class="cp-list">${items.map(([code,name])=>`<li><b>${esc(name)}</b><span>${esc(code)}</span></li>`).join('')}</ul>`;
}
function classGuide(){
 const snap=ds.peerRoster;
 if(!snap)return '';
 const grouped=Object.keys(ds.context).reduce((m,k)=>{(m[categoryFor(k)]??=[]).push(k);return m},{});
 const codes=['BS','BL','WT'];
 const row=(title,names)=>`<div><b>${esc(title)}</b><span>${names.map(esc).join(' · ')}</span></div>`;
 const classification=codes.map(c=>row(bootCodes[c]+' ('+c+')',grouped[bootCodes[c]]||[]))
  .concat(Object.entries(grouped).filter(([key])=>!Object.values(bootCodes).includes(key)).sort(([x],[y])=>+y.includes('·')-+x.includes('·')).map(([title,names])=>row(title,names))).join('');
 const period=dayRange(snap.start,snap.end);
 return `<details class="cp-guide" id="mt-peer-guide"><summary>상품군 분류 · 비교 제품 명단</summary>
 <p>같은 날 7개 입점몰에서 판매한 착한구두 신발 중 <b>같은 분류의 다른 상품 매출</b>을 더해 증감률을 비교해요. 추적 중인 ${Object.keys(ds.products).length}종과 샌더슨은 비교 대상에서 뺐어요.</p>
 <h3>분석 제품별 비교 기준</h3><div class="cp-map">${classification}</div>
 <p>부츠와 방한화는 사내 품번 앞 두 글자로 나눴어요. 놀킨은 상품명에 ‘미들부츠’가 있어도 BL이라 롱부츠예요. 품번을 확인할 수 없는 상품은 부츠·방한화 비교에서 뺐어요.</p>
 <p>블래티는 앵클과 롱, 페탈은 롱과 방한화 매출을 합쳤어요. 같은 분류 안에서도 디자인·가격·할인·재고는 다를 수 있어요.</p>
 <h3>비교에 들어간 상품 · ${period}</h3>
 <p>기간 중 매출이 잡힌 품번이에요. 같은 이름도 소재나 길이에 따라 품번이 다르고, 판매된 품번은 날짜마다 달라요.</p>
 ${codes.map(c=>{
  const group=snap.categories[c];
  return `<details class="cp-roster" data-styles="${c}"><summary>${bootCodes[c]} · ${group.length}개 품번<span>${[...new Set(group.map(r=>r[1]))].slice(0,4).map(esc).join(' · ')} 등</span></summary>${rosterGrid(group)}</details>`;
 }).join('')}</details>`;
}
function muviPeers(a){
 const snap=ds.peerRoster;
 if(!snap||a.old||a.k!=='무비'||date(a.dt,1)!==snap.sample||!finite(a.next.gap)||categoryFor(a.k)!=='앵클부츠')return '';
 const items=snap.categories.BS,day=items.filter(x=>x[2]&1),prior=items.filter(x=>x[2]&2);
 return `<div class="cp-muvi"><b>11/2 매출 · 직전 두 월요일 평균 대비</b>
 <div class="cp-rates"><span>무비 <strong>${asPct(a.next.amtPct)}</strong></span><span>다른 앵클부츠 <strong>${asPct(a.next.peerPct)}</strong></span><span>상승률 차이 <strong>${deltaPP(a.next.gap)}</strong></span></div>
 <details class="cp-roster"><summary>11/2에 팔린 다른 앵클부츠 ${day.length}개 품번</summary>${rosterGrid(day)}
 <p>보던은 두 품번으로 판매됐고, BSLTS4a999는 등록 상품명에 따라 노엘·디망쉬로 표기돼 한 품번으로 셌어요.</p></details>
 <details class="cp-roster"><summary>10/19·10/26 중 하루 이상 팔린 다른 앵클부츠 ${prior.length}개 품번</summary>${rosterGrid(prior)}</details></div>`;
}

function corrBlock(a){
 const c=a.corr;
 const r=(title,values)=>`<div><b>${title}</b>${values.map(v=>'<span class="'+cls(Math.round(v*100))+'">'+rho(v)+'</span>').join('')}</div>`;
 const note=!c.enough?'같은 기준으로 비교할 날짜가 적어 계수를 표시하지 않습니다.':c.count<7?'게시일이 '+c.count+'일뿐이라 계수는 참고용입니다.':'한 게시일의 매출이 결과를 크게 바꿀 수 있습니다.';
 const table=`<div class="ms-ct"><div><b>함께 움직인 정도(-1~+1)</b><span>당일</span><span>1일 뒤</span><span>2일 뒤</span><span>3일 뒤</span></div>${r('매출',c.raw)}${r(peerFor(a.k)+' 대비 매출',c.rel)}</div>`;
 return `<section class="ms-corr"><div class="ms-line"><h3>게시 건수와 매출의 상관관계</h3><span>비교 ${c.n}일 · 게시일 ${c.count}일</span></div>
 ${say(c.enough?'게시를 많이 한 날과 매출은 '+corrWord(c.raw):'게시 수와 매출이 함께 움직였는지 본 값이에요.')}
 ${c.enough?table:'<details><summary>자료가 부족한 표 보기</summary>'+table+'</details>'}
 <p>${note}</p>
 <details><summary>어떻게 비교했나요?</summary>+1에 가까울수록 많이 올린 날과 높은 매출이 함께 나타나고, 0 근처는 일정한 관계가 약합니다. 음수는 반대 방향입니다. 같은 날짜에 올린 여러 건은 한 날짜의 게시 건수로 셉니다. 첫 게시 14일 전부터 마지막 게시 14일 뒤까지, 당일과 이후 3일 매출이 모두 확인된 날짜만 네 열에 똑같이 사용합니다. 선택 밖 게시일은 시작일에서 뺍니다. 이후 3일에는 다른 게시물의 영향도 섞입니다. 상품군 대비 매출은 제품 일매출을 ${esc(peerFor(a.k))}의 같은 날 매출지수로 나눈 값입니다. 동점은 평균 순위를 사용합니다. 비교일 14일, 게시일 3일, 미게시일 5일 미만이거나 값이 일정하면 표시하지 않습니다. 시차별 비교는 탐색용이며 인과관계나 통계적 유의성을 뜻하지 않습니다.</details></section>`;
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
  const first=take(c?.engagement?.find(m=>m.slot==='24h'&&m.actualCollectedAt))||seoul?.w?.['24h']||x?.w?.['24h'];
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
  const early=k=>valid(first,k)&&!(k==='views'&&finite(latest?.views)&&first.views>latest.views)&&!first.isLate&&measuredDay((k==='views'&&first.viewsAt)||first.at,p.date)===1?first[k]:null;
  p.rx={early:early('views'),firstRx:finite(early('saves'))&&finite(early('shares'))?early('saves')+early('shares'):null,saves:metric('saves'),shares:metric('shares'),late,viewLate,review,views,latest:latest?.views??null,sales};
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
 const single=(key,title)=>stat(title,metricLabel(totalMetric(valid(key),key)),countOf(rows.length,valid(key).length)+' 비교 가능');
 return stat('7일 조회수',metricLabel(totalMetric(viewable,'views')),countOf(rows.length,viewable.length)+' 비교 가능')+
 stat('누적 조회수',metricLabel(totalMetric(rows,'latest')),countOf(rows.length,rows.filter(p=>finite(p.rx.latest)).length)+' 기록')+
 single('saves','7일 저장')+single('shares','7일 공유');
}


const midValue=values=>{
 const a=values.filter(finite).sort((a,b)=>a-b),n=a.length;
 return n?(a[(n-1)>>1]+a[n>>1])/2:null;
};
const firstDate=(season,k)=>season.posts.filter(p=>p.products.includes(k)).map(p=>p.date).sort()[0];
const ip={focus:'first',days:7,metric:'views',group:'전체',season:'current',show:true};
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
  const reason=blocked?'자사몰만 집계':count<n?daysOf(count,n)+' 집계':!finite(change)?'기준 부족':zeros>=5?'직전 미판매 '+zeros+'일':multi?'복수 제품':'';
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
// Smallest 1, 2, 2.5 or 5 step that covers the peak in at most five steps.
function axisTicks(peak){
 const unit=10**Math.floor(Math.log10(peak/5)),step=[1,2,2.5,5,10].map(n=>n*unit).find(n=>n*5>=peak);
 return Array.from({length:Math.ceil(peak/step)+1},(_,i)=>i*step);
}
function impactCell(a){
 if(!finite(a.change))return '—';
 const width=Math.min(Math.abs(a.change),100)*.46;
 return `<b class="${cls(a.change)}">${diff(a.change)}</b><span class="mi-track${Math.abs(a.change)>100?' mi-over':''}"><i style="width:${width}%;left:${a.change>=0?50:50-width}%"></i></span>`;
}
function impactTable(items,mode){
 const first=mode==='first',old=items[0]?.old,common=items[0]?.common;
 const header=first?['제품 · 첫 게시일','게시 전 일매출','게시 후 일매출','일매출 증감',common?'같은 날 게시':'상품군 대비 차이',common?'비교 상태':'수량 증감']:
  ['게시물 · 제품','7일 조회',old?'게시 전 일매출':ip.metric==='latest'?'누적 조회':'7일 저장·공유','일매출 증감',old?'게시 후 일매출':'상품군 대비 차이','수량 증감'];
 if(!items.length)return '<p class="mi-note">조건을 충족한 게시물이 없습니다.</p>';
 function line(a){
  const p=a.post,names=first?a.k:p.products.join(' · ');
  const id=first?esc(names):esc(p.user);
  const meta=stamp(a.dt)+' · '+(first?'게시 '+a.byDay.length+'건':names);
  const currentView=p&&measure(p,'views'),react=p&&!p.rx.late?reactionPair(p.rx):'—';
  const value=n=>finite(n)?won(n):'—';
  const caption=a.reason||(a.other?'다른 게시 '+a.other+'건':'');
  const cells=[id+'<small>'+esc(meta)+'</small>',
    first?value(a.base):metricLabel(currentView),
    first?value(a.observed):old?value(a.base):ip.metric==='latest'?metricLabel(p.rx.latest):react,impactCell(a),
    common?a.byDay.length+'건':old?value(a.observed):tint(a.gap,deltaPP(a.gap))+(finite(a.gap)?'<small>'+esc(peerFor(a.k))+'</small>':''),common?caption:tint(a.qty,asPct(a.qty))];
  const metrics=a.more.map((m,i)=>stat('게시 후 '+[3,7,14][i]+'일',asPct(m.change),finite(m.gap)?peerFor(a.k)+' 대비 '+deltaPP(m.gap):m.reason||'일평균 기준',cls(m.change))).join('');
  const check=campaignWindow(a,ip.days);
  const buttons=first?(old?'':periodButton(a.k,a.dt,a.k+' 첫 게시 구간')):old?'':action('post',p.id,'게시물 상세');
  const links=(first?a.byDay:[p]).map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.user)} 원문 ↗</a>`).join(' ');
  return `<details class="mi-detail"><summary class="mi-row">${cells.map((v,i)=>`<span data-label="${header[i]}">${v}${i===0&&!common?'<em>'+caption+'</em>':''}</span>`).join('')}</summary>
  <div class="mi-sub"><b>${esc(names)} · ${stamp(a.dt)}</b>　${a.reason?'요약 제외 · '+a.reason:caption}
  ${say('기간을 3·7·14일로 바꿔도 늘었는지 확인해요.')}
  <div class="ms-stats">${stat('직전 14일 일매출',value(a.base),'게시 후 '+ip.days+'일 '+value(a.observed))+metrics}</div>
  ${finite(a.base)?`<p>게시 직전 7일은 그 전주 대비 <b>${asPct(a.drift)}</b> · 게시 후 ${ip.days}일은 직전 7일 대비 <b>${asPct(a.recent)}</b> · 이후 최고 매출일을 빼면 직전 14일 대비 <b>${asPct(a.withoutPeak)}</b></p>`:''}
  <p class="ev-plain">${esc(salesVerdict(a,check))}</p>
  ${p?.excluded?'':(first?[a.k]:p.products).map(k=>linkedDay({old,key:a.dt+'|'+k},k+' 다음 날 비교')).join(' ')}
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
   return `<div class="mi-season"><h3>${label}</h3><div class="ms-stats">${stat('첫 게시 후 일매출',asPct(a.change),'제품들의 가운데 값',cls(a.change))+stat('매출이 오른 제품',countOf(a.n,a.rise,'개'),rows.length+'개 중 '+(rows.length-a.n)+'개 제외')}</div></div>`;
  };
  return `<div class="mi-title"><h3>첫 게시일부터 ${n}일, 두 시즌의 매출 변화</h3>${miPeriod()}</div>
   ${(()=>{const x=impactAggregate(then),y=impactAggregate(now);if(!x.n||!y.n)return '';const p=share(x.rise,x.n),q=share(y.rise,y.n);return say('게시 후 매출이 늘어난 제품은 이전 시즌 '+x.n+'개 중 '+x.rise+'개, 이번 시즌 '+y.n+'개 중 '+y.rise+'개라 '+(q-p>=10?'이번에 더 자주 늘었어요':p-q>=10?'이전에 더 자주 늘었어요':'차이가 크지 않았어요')+'.')})()}
   <div class="mi-compare">${seasonCard('이전 시즌 · 4–8월',then)}${seasonCard('이번 시즌 · 10–12월',now)}</div>
   <p class="mi-note">제품 구성이 달라 각 시즌의 증감률 분포만 비교해요.</p>
   ${calcBox(`<p>두 기간 모두 자료가 있는 ${previous.channels.join(' · ')} 기준입니다. 이전 시즌 29CM·W컨셉은 일부 날짜가 비었습니다. 게시 직전 14일 중 판매 없는 날이 5일 이상이거나 이후 기간이 짧은 제품은 제외했습니다. 전년 동기 비교나 상품군 보정은 적용하지 않았습니다.</p>`)}
   ${[['이전 시즌',then],['이번 시즌',now]].map(([t,rows])=>`<details class="mi-break" ${t==='이전 시즌'?'open':''}><summary>${t} 제품 ${rows.length}개</summary>${impactTable(rows,'first')}</details>`).join('')}`;
 }
 const set=isTop?rankedPosts(old,metric):null;
 const all=isTop?set.top:isArchive?previous.posts.map(post=>impactStats({k:post.products[0],dt:post.date,post,old:true})).sort((a,b)=>a.dt.localeCompare(b.dt)):firstImpact(false,false).filter(a=>ip.group==='전체'||a.group===ip.group);
 const a=impactAggregate(all),other=set&&impactAggregate(set.rest);
 const controls=isTop?miButtons('season',{current:'이번 시즌',previous:'이전 시즌'})+(old?'':miButtons('metric',metricName)):isArchive?'':miButtons('group',{'전체':'전체','일반':'일반','방한화':'방한화'});
 const heading=isTop?(metric==='viral'?'7일 조회수 10만 이상 게시물의 매출 변화':'반응 상위 25% 게시물의 매출 변화'):isArchive?'이전 시즌 게시물 · 4–9월':'첫 게시 이후 3자채널에서 더 팔렸을까?';
 const unit=isTop||isArchive?'제품별 게시일':'제품';
 const verdict=!a.n?'비교 가능한 자료가 아직 없습니다.':old?`${unit} ${a.n}개 중 ${a.rise}개에서 매출이 올랐습니다.`:
  `${unit} ${a.n}개 중 ${a.rise}개에서 매출이 올랐고, ${a.peerN?`${a.win}개는 같은 기간에 해당 상품군보다 매출 상승률이 높았어요.`: '상품군 비교는 집계 중입니다.'}`;
 const description=!isTop?'':metric==='both'?`7일 조회 ${metricLabel(set.cut)} 이상과 저장·공유 합계 ${metricLabel(set.second)} 이상을 모두 충족한 ${set.top.length}건입니다. 두 지표가 있는 게시물로 비교했습니다.`:metric==='viral'?`7일 조회수 확인 ${set.total}건 가운데 10만 회 이상 ${set.top.length}건입니다.`:`${metricName[metric]} 확인 ${set.total}건 중 상위 ${set.top.length}건${set.cut!=null?' ('+metricLabel(set.cut)+' 이상)':''}. ${metric==='latest'?'누적은 게시 후 경과일이 달라 인기도 참고용입니다. ':''}${old?'당시 성과추적 시트의 1주 조회입니다.':'지표가 확인된 게시물만 비교합니다.'}`;
 const note=isTop?description:isArchive?
 '4~8월 27건을 5개 공통 채널로 다시 집계했습니다. 9월 웨딩 1건은 자사몰만 확인돼 제외했습니다. 7일 조회는 당시 시트 기준입니다.':
 '첫 게시일을 포함한 '+n+'일의 일평균을 직전 14일과 비교했습니다. 첫 게시가 여러 제품을 함께 소개한 경우에도 제품별 실제 판매액을 사용했습니다.';
 return `<div class="mi-title"><h3>${heading}</h3>${miPeriod()}</div>
 <div class="mi-options">${controls}</div>
 <p class="mi-verdict">${verdict}</p>
 ${a.n?say('게시일부터 '+n+'일 매출을 게시 전 14일과 비교했어요'+(old?'':'(%p는 두 %의 차이)')+'.'):''}
 <div class="ms-stats">${stat('일평균 매출 증감',asPct(a.change),unit+'들의 가운데 값',cls(a.change))+
  (old?stat('매출 상승',countOf(a.n,a.rise,'개'),'비교 가능한 '+unit):stat('상품군 대비 차이',deltaPP(a.gap),'가운데 값',cls(a.gap)))+
  stat('일평균 판매 수량',asPct(a.qty),'가운데 값',cls(a.qty))+
  (other?stat('나머지 매출 증감',asPct(other.change),other.n+'개의 가운데 값',cls(other.change)):stat('다른 게시물과 겹침',countOf(a.n,a.over,'개'),'직전 14일과 게시 후 '+n+'일'))}</div>
 <p class="mi-note">${isTop?(metric==='latest'?'누적 조회는 게시 후 경과일이 달라 참고용이에요. ':'')+'비교 가능한 '+a.n+'개 중 '+a.over+'개는 다른 게시물과 기간이 겹쳐요. ':''}광고·할인·날씨의 영향도 포함돼요.</p>
 <details class="mi-method"><summary>비교 기준과 제외 사유</summary>
 ${isTop||isArchive?'직전 14일 대비 게시일 포함 '+n+'일의 일평균입니다. ':''}${note}${isTop?' 반응으로 먼저 순위를 정한 뒤 매출 비교 조건을 적용했습니다.':''}
 집계가 끝난 ${n}일과 직전 14일이 모두 있어야 합니다. 직전 기간에 판매 없는 날이 5일 이상이면 제외합니다. ${isTop||isArchive?'복수 제품 게시물은 참고만 하고, 같은 제품·날짜는 한 번만 셉니다.':'제품마다 첫 게시일 한 번만 셉니다. 같은 게시물이 여러 제품에 걸쳐 있어 서로 독립적인 표본은 아닙니다.'}
 ${isTop&&metric!=='viral'?'지표별로 값이 확인된 건수의 25%를 올림해 경계의 동점까지 포함합니다. 나머지 집단에서는 상위와 같은 제품·날짜를 제외합니다.':''}
 ${old?'이전 시즌에는 공통 5채널을 사용합니다. 샤일러는 품번이 유사한 라스카를 제외해 다시 계산했습니다. 상품군 자료와 저장·공유는 없습니다.':'상품군과의 차이는 제품 매출 증감률에서 같은 기간 해당 상품군의 매출 증감률을 뺀 값이에요. 7일 지표는 7일째 확인한 수치 중 지연·누락된 건을 제외하며, 이후 누적보다 큰 조회수는 검토 대상으로 둡니다.'}
 </details>
 <div class="mi-title mi-listhead"><b>${isTop||isArchive?'게시물별':'제품별'} 결과 · ${all.length}${isTop||isArchive?'건':'개'}</b><span>${all.some(a=>Math.abs(a.change)>100)?'100% 넘는 막대는 화살표로 표시해요':''}</span></div>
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
 ${say('게시한 날 '+rows.length+'건의 '+metricName[rxMode]+'와 매출 관계예요'+(clean.length>=8&&finite(value('change'))?'(상관 '+rho(value('change'))+', '+(Math.abs(value('change'))<.2?'뚜렷하지 않음':value('change')>0?'함께 늘어남':'반대로 움직임')+')':'(0이면 무관)')+'.')}
 <div class="ms-stats">${stat('제품별 게시일',rows.length+'개',new Set(rows.map(d=>d.k)).size+'개 제품')+stat('매출 증감과 상관',rho(value('change')),'게시일 포함 7일')+stat('상품군 대비 증감률과 상관',rho(value('gap')),'제품 증감률 − 상품군 증감률')+stat('다른 게시일과 겹침',rows.length-clean.length+'개','겹치지 않은 표본 '+clean.length+'개')}</div>
 ${pairPlot(rows)}
 <p>${rows.length<8?'비교 가능한 게시일이 8개 미만이라 상관을 보류해요. ':clean.length<8?'<b>겹치지 않은 게시일은 '+clean.length+'개뿐</b>이라 상관관계를 판단할 수 없어요. ':''}제품·계절·행사 차이도 섞여 참고용이에요.</p>
 <details><summary>비교에 포함한 게시물</summary>상관계수는 함께 움직인 정도를 -1~+1로 나타낸 값(스피어만)입니다. 양수면 반응이 많을수록 증감률이 높은 편이고, 음수면 그 반대입니다. 제품 상세는 게시 다음 날부터 14일을 비교합니다. 같은 제품·같은 날짜의 게시물은 ${metricName[rxMode]}를 모두 더해 한 번만 비교합니다. 7일 반응 누락·지연, 복수 제품, 직전 14일 중 판매 없는 날이 5일 이상이거나 매출 자료가 부족한 경우를 제외합니다. 게시일 포함 7일의 일평균 매출을 직전 14일과 비교합니다. 다른 게시일이 이 21일에 있으면 겹침으로 셉니다. 같은 기간의 다른 제품과 겹치는 행사나 광고를 제거한 결과는 아닙니다. 이 산점도는 상품군 필터만 반영합니다. 검색은 아래 제품 목록에 적용됩니다.</details></div>`;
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
// Direction is descriptive. Other uploads affect attribution and are tracked separately.
const overlaps=a=>a.p?!!a.same.length:!!(a.side||a.untracked?.length);
const standalone=a=>!a.multi&&!overlaps(a)&&a.n===14&&['up','down','mixed'].includes(a.kind);
const movement=x=>!finite(x)?'기준 없음':x>0?'상승':x<0?'하락':'보합';
function observedBadge(a){
 if(!a.n)return badge('wait','집계 전');
 if(!finite(a.change)||a.zeros>=5)return badge('weak','기준 부족');
 const direction=movement(a.change);
 return badge(a.change>0?'up':a.change<0?'down':'mixed',(a.n<14?'잠정 ':'')+direction);
}
function summaryTag(a){
 if(!a.n)return '매출 집계 전';
 if(!finite(a.change)||a.zeros>=5)return a.zeros>=5?'직전 미판매 '+a.zeros+'일':'직전 매출 부족';
 if(a.multi)return '제품 '+a.p.products.length+'종 합계';
 if(a.n<7)return a.n+'일 관측';
 if(a.kind==='up'||a.kind==='down')return '수량·상품군 대비도 '+movement(a.change);
 return a.kind==='wait'?a.n+'일 관측':plain(a.reason);
}
function mxDay(k,dt,old=false){
 const selected=(old?previous?.posts:posts)?.filter(p=>!p.excluded&&p.date===dt&&p.products.includes(k));
 return selected?.length?dailyRow(k,dt,selected,old):null;
}
function mxNames(row){
 return [...new Set(row.list.map(shortName))].join(' · ');
}
function mxTrigger(row){
 if(!row.next.ok)return '';
 const tomorrow=date(row.dt,1);
 const ads=row.list.filter(p=>timeFor(p).ad===tomorrow);
 const start=promotions([row.k],tomorrow,tomorrow,row.old).filter(e=>e[0]===tomorrow).map(e=>e[2]+' '+e[3]);
 if(ads.length)start.push(ads.map(shortName).join('·')+' 광고 첫 지출');
 return start.length?stamp(tomorrow)+' '+start.join(' · '):'';
}
function mxDetail(a,c){
 const block=!!a.m,dt=block?a.m.r:a.p.date,k=a.k;
 const row=a.multi?null:mxDay(k,dt);
 const end=block?'마지막 게시':'게시';
 const axis=c.count?dayRange(c.after,c.end):'매출 집계 전';
 const base=dayRange(c.start,c.beforeEnd);
 const title=block?(a.n?'게시 후 '+a.n+'일':'게시 후'):'게시일 포함 '+a.n+'일';
 const reliable=a.zeros<5&&a.base>0;
 const compare=finite(a.gap)&&reliable?peerFor(k)+' '+asPct(a.peer)+' · 차이 '+deltaPP(a.gap):'';
 const overall=!a.n?'아직 게시 후 매출을 집계 중이에요.':!reliable?'직전 14일 중 '+a.zeros+'일은 판매가 없어 금액으로 보세요.':
  a.change>0&&a.gap>0?'매출이 늘고 '+peerFor(k)+'의 상승률도 넘었어요.':
  a.change>0&&finite(a.gap)?'매출이 늘었지만 상승률은 '+peerFor(k)+'보다 높지 않았어요.':
  a.change<0&&a.gap>0?'매출은 줄었지만 '+peerFor(k)+'보다 감소 폭이 작았어요.':
  a.change<0?'매출이 줄었어요.':a.change===0?'매출이 같았어요.':'매출이 늘었어요.';
 const numbers=a.n&&finite(a.observed)?won(a.base)+' → '+won(a.observed):'';
 const days=row&&row.next.ok?row:null;
 const next=days?days.next.amt-days.now.amt:null;
 const top=days?chanContrib(days)[0]:null;
 const percent=top&&next?100*top.delta/next:null;
 const deltaCash=t=>(t>0?'+':t<0?'−':'')+won(Math.abs(t));
 const leader=top&&next?top.ch+' '+deltaCash(top.delta)+(percent>0&&percent<=100?' · '+(next>0?'증가':'감소')+'액의 '+percent.toFixed(1)+'%':''):'';
 const biggest=c.channels.slice().sort((u,v)=>(u.now-u.pre-v.now+v.pre)*(a.change>0?-1:1))[0];
 const long=biggest&&finite(a.change)&&a.change!==0?biggest.ch+' 일평균 '+deltaCash(Math.round(biggest.now-biggest.pre)):'';
 const rest=biggest?Math.round(c.observed-c.baseline-(biggest.now-biggest.pre)):null;
 const divergent=long&&rest*a.change<0;
 const balance=divergent?'그 외 '+(c.channels.length-1)+'개 채널 합계 일평균 '+deltaCash(rest):'';
 const hasNext=!!days&&finite(days.vsToday);
 const span=days&&a.n>0&&reliable?[1,8].map(i=>{
  const v=i===1?days.week:days.second;
  return v.ok?`<span>${i===1?'첫 주':'둘째 주'} <b class="${cls(rate(a.base,v.amt))}">${asPct(rate(a.base,v.amt))}</b></span>`:'';
 }).filter(Boolean).join(''):'';
 const crossed=block?[...new Set([...a.m.days.filter(x=>x.zone!==1&&x.dt<=ds.asof&&x.events.length).map(x=>stamp(x.dt)),...a.untracked])]:
   [...new Set(a.same.map(x=>stamp(x.date)))];
 const inBlock=block&&a.m.events.length>1&&a.m.events.length<=3?a.m.events.filter(x=>x.date<dt).map(x=>stamp(x.date)+' '+shortName(x)+' 게시').join(' · '):'';
 const causes=[inBlock,days&&mxTrigger(days),crossed.length?(block?'구간 밖 게시 ':'같은 제품의 다른 게시 ')+crossed.join('·'):''].filter(Boolean);
 const multi=block?a.m.events.length>1:a.multi;

 const attribution=causes.length?causes.join(' · ')+'. 게시물별 기여액은 구분하기 어려워요.':multi?block?'여러 건이 게시된 구간이라 한 게시물의 기여액을 특정할 수 없어요.':'여러 제품의 합계예요. 아래에서 제품별로 확인하세요.':'행사·광고·기온에 따른 변화도 포함돼요.';

 const daily=days?`<div class="mx-point"><span class="mx-key">${esc(stamp(dt)+' '+mxNames(days))} 게시 다음 날</span>
 <strong class="${cls(next)}">${hasNext?asPct(days.vsToday):deltaCash(next)}</strong>
 <span>${stamp(dt)} ${won(days.now.amt)} → ${stamp(date(dt,1))} ${won(days.next.amt)}</span>
 ${leader?'<b>가장 많이 바뀐 곳: '+esc(leader)+'</b>':''}
 <span>${days.now.qty}족 → ${days.next.qty}족${days.comparable?' · 같은 요일 대비 매출 '+asPct(days.next.amtPct):''}</span></div>`:'';
 const period=`<div class="mx-point"><span class="mx-key">${title} 일평균${a.n<14?' · 잠정':''}</span>
 <strong class="${reliable?cls(a.change):''}">${!a.n?'집계 전':!reliable?won(a.observed):asPct(a.change)}</strong>
 <span>${numbers}</span>${long?'<b>가장 많이 바뀐 곳: '+esc(long)+'</b>':''}${balance?'<span>'+esc(balance)+'</span>':''}
 <span>${compare||esc(a.multi?'복수 제품 합산':!reliable?'게시 전 판매 드묾':'')}</span></div>`;
 const sustained=days?.kept&&a.kind==='up'&&a.change>0&&a.gap>0;
 const rowTrend=sustained&&divergent&&top&&top.ch!==biggest.ch?
  '게시 직후 매출이 올랐어요. 다음 날은 '+top.ch+', '+title+'은 '+biggest.ch+' 매출이 상승을 이끌었어요.':
  sustained?'게시 직후 매출이 올랐고, '+title+' 평균도 '+peerFor(k)+'보다 더 올랐어요.':
  days&&a.n>=7&&reliable&&next>0&&a.change>0&&long&&leader&&top.ch!==biggest.ch?
  '다음 날은 '+top.ch+', '+title+' 전체는 '+biggest.ch+'에서 가장 많이 늘었어요.':
  days&&a.n>=7&&reliable&&next>0&&a.change<=0?'다음 날 매출이 늘었고 '+title+' 평균은 게시 전'+(a.change===0?'과 같았어요.':'보다 낮았어요.'):
  days&&a.n>=7&&reliable&&next<0&&a.change>0?'다음 날 매출은 줄었지만 '+title+' 평균은 게시 전보다 높았어요.':overall;
 return `<section class="mx-result"><p class="mx-answer">${esc(rowTrend)}</p>
 ${say('첫 %는 게시한 날, 둘째 %는 게시 전 14일과 비교한 매출 변화예요.')}
 <div class="mx-points">${daily}${period}</div>
 ${span?`<div class="mx-span"><span>${end} 다음 날부터, 게시 전 대비</span>${span}</div>`:''}
 <p class="mx-base">게시 전 비교 기간 ${base}　·　${title} ${axis}</p>
 <p class="mx-cause">${esc(attribution)}</p></section>`;
}


function renderBrief(a){
 const {m,k}=a,r=responses(a),notes=[];
 if(finite(a.drift))notes.push('게시 직전 7일은 그 전주 대비 '+diff(a.drift)+'. 직전 7일을 기준으로 보면 게시 기간 '+asPct(a.weekStart)+(a.n?', 이후 '+asPct(a.lastWeek):'')+'입니다.');
 if(a.untracked.length)notes.push(a.untracked.join(', ')+' 추가 게시가 있어요. 집계 목록에 빠진 게시물이라 영향이 섞일 수 있습니다.');
 if(a.side)notes.push('전후 비교에 포함된 다른 게시일은 '+m.days.filter(d=>d.zone!==1&&d.events.length).map(d=>stamp(d.dt)).join(' · ')+'입니다.');
 const check=campaignWindow({k,dt:m.l},14,m.span);
 const firstWeek=impactStats({k,dt:m.l}).more[1].change;
 $('brief').innerHTML=`<div class="ms-box">
 <div class="ms-line"><h3>${esc(k)} · ${dayRange(m.l,m.r)}　${observedBadge(a)}</h3>${action('posts',k,k+' 게시물 전체 보기')}</div>
 ${mxDetail(a,check)}
  ${promoDetails(check)}
 ${stockReport(k,m.l,m.r)}
 <details class="dr-postlinks"><summary>구간 내 게시물 ${m.events.length}건의 다음 날 비교</summary>${drLinks(m.events,k)}</details>
 <details class="mx-details"><summary>게시 전부터 오르고 있었나요?　${finite(a.drift)?'직전 7일 '+asPct(a.drift):'비교 기준 부족'}</summary><div class="ms-stats">${stat('게시 기간 일매출',asPct(a.start),peerFor(k)+' '+asPct(a.peerStart),cls(a.start))+stat('게시 후 '+a.n+'일 일매출',asPct(a.change),peerFor(k)+' '+asPct(a.peer),cls(a.change))+stat(peerFor(k)+' 대비 차이',deltaPP(a.gap),'이후 판매 수량 '+asPct(a.qty),cls(a.gap))+stat('선택 구간 첫날부터 7일',asPct(firstWeek),'직전 14일 대비 일매출',cls(firstWeek))}</div>
 <p>구간 직전 14일 기준입니다. ${esc(notes.join(' '))}</p></details>
 ${say('이 구간 게시물의 조회·저장·공유 합계예요.')}
 <div class="ms-stats mi-rxstats">${rxTotals(m.events)}</div>
 ${r.best?`<div class="ms-best">7일 반응 최다　${action('post',r.best.id,r.best.user+' · 저장 '+num(r.best.rx.saves)+' · 공유 '+num(r.best.rx.shares))} </div>`:''}
 </div>`;
 $('corr').innerHTML=corrBlock(a);
}
function renderPostBrief(p){
 const a=p.check,r=p.rx,s=r.sales;
 const check=campaignWindow({k:a.k,dt:p.date,post:p},14);
 $('postbrief').innerHTML=`<div class="ms-box">
 <div class="ms-line"><h3>${esc(p.product)} · ${stamp(p.date)} ${esc(shortName(p))}　${observedBadge(a)}</h3><div>${p.products.map(k=>periodButton(k,p.date,k+' 게시 구간')).join(' ')}</div></div>
 ${mxDetail(a,check)}
 ${drLinks([p])}
 ${p.products.map(k=>stockReport(k,p.date,p.date,13)).join('')}
 ${promoDetails(check)}
 ${say('게시 후 14일을 그 전 14일과 비교한 매출과 반응이에요.')}
 <div class="ms-stats">${stat('입점몰 하루 매출 변화',asPct(a.change),'게시일 포함 '+daysOf(a.n)+(a.n<14?' · 잠정':''),cls(a.change))+stat(a.multi?'상품군 비교 제외':peerFor(a.k)+' 대비',deltaPP(a.gap),a.multi?'복수 제품':'수량 '+asPct(a.qty),cls(a.gap))+stat(r.late?'7일 반응 · 시점 확인 필요':'7일 반응','저장 '+metricLabel(r.saves),'공유 '+metricLabel(r.shares))+stat('자사몰 구매',finite(s?.purchases)?num(s.purchases)+'건':'—',s?won(s.revenue)+' · '+(s.final?'2주 확정':'집계 중'):'추적값 없음')}</div>
 <p class="mi-inline"><b>7일 조회 ${metricLabel(measure(p,'views'))}</b>　누적 조회 ${metricLabel(r.latest)}　${rxStatus(p)}</p>
 <p>자사몰 구매는 입점몰 매출에 포함되지 않아요.</p>
 ${p.recorded?calcBox(`<p><b>매출 갱신 ${p.recorded.revisions}일</b> · 제품별 최신 일매출로 맞췄습니다. 게시물 마감 당시 합계는 직전 ${won(p.recorded.pre)}, 게시 후 ${won(p.recorded.post)}입니다.</p>`):''}</div>`;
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
 const title=d=>d.k+' '+stamp(d.dt)+' · '+metricName[rxMode]+' '+num(d.x)+'회 · '+peerFor(d.k)+' 대비 '+deltaPP(d.gap);
 const pctRank=r=>rows.length>1?100*r/(rows.length-1):50;
 const points=sorted.map((d,i)=>`<button class="ms-dot" data-ms-point="${i}" style="left:${pctRank(xs[i])}%;bottom:${pctRank(ys[i])}%" title="${esc(title(d))}" aria-label="${esc(title(d))}" aria-pressed="${i===sorted.length-1}"></button>`).join('');
 return `<div class="ms-figure">
 <div class="ms-plot"><span>상품군 대비 차이 큼 ↑</span><div>${points}</div><span>차이 작음 ↓</span><b>${metricName[rxMode]} 적음　→　많음</b></div>
 <div class="ms-legend"><label>제품별 게시일 <select id="mt-point" aria-label="산점도 게시일 선택">${sorted.map((d,i)=>option(i,d.k+' '+stamp(d.dt))).join('')}</select></label>
 ${sorted.map((d,i)=>`<div data-point-index="${i}" ${i===sorted.length-1?'':'hidden'}><strong>${metricName[rxMode]} ${num(d.x)}회</strong><div>게시일 포함 7일 매출 ${asPct(d.change)}<br>${esc(peerFor(d.k))} 대비 ${deltaPP(d.gap)}</div>${d.other?'다른 게시일과 겹침':'다른 게시일 없음'} · ${action('day',d.k+'|'+d.dt,'제품 보기')}</div>`).join('')}
 <p class="mt-read">점 하나가 게시한 날이고, 오른쪽일수록 ${metricName[rxMode]}, 위일수록 매출 흐름이 좋아요.</p></div></div>`;
}
function focusPoint(i){
 $('point').value=i;
 $$('[data-point-index]').forEach(el=>el.hidden=el.dataset.pointIndex!==String(i));
 $$('[data-ms-point]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.msPoint===String(i)));
}
function associationNote(){
 const rows=engagementPairs();
 const rr=rows.length>=8?spearman(rows.map(d=>d.x),rows.map(d=>d.gap)):null;
 const interpretation=!finite(rr)?'비교 가능한 표본이 부족합니다.':Math.abs(rr)<.2?'저장·공유가 많을수록 같은 상품군보다 매출이 더 오르는 경향은 뚜렷하지 않습니다.':rr>0?'저장·공유와 상품군 대비 매출 증감률 차이가 같은 방향으로 움직였습니다.':'저장·공유와 상품군 대비 매출 증감률 차이가 반대 방향으로 움직였습니다.';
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
 <p class="mt-read">마지막 열은 그 쇼핑몰을 빼고 계산한 값이에요.</p>`;
}
function shortPromo(c){
 const sku=c.events.filter(r=>r.specific);
 if(sku.length)return sku.map(r=>dayRange(r.e[0],r.e[1])+' '+r.e[2]+' '+r.e[3]+(r.e[6]==='시즌 기록'?' 관련 기록':'')).join(' · ');
 if(!c.events.length)return '등록된 행사 없음';
 return '상품의 할인 참여는 미확인';
}
function promoDetails(c,expand=false){
 const when=dayRange(c.start,c.beforeEnd)+'와 '+(c.count?dayRange(c.after,c.end):'이후 집계 전');
 const count=c.events.length;
 let result='';
 if(c.channels.length&&c.blocked.size){
  const sites=[...c.blocked].join('·');
  result=finite(c.removed)?`행사 채널(${sites})을 제외한 매출 변화 <b>${asPct(c.removed)}</b>`:
   `${sites} 매출을 빼면 남는 게시 전 매출이 ${(100*c.coverage).toFixed(1)}%라 증감률을 보류했습니다.`;
 }
 return `<details class="ev-box" ${expand?'open':''}><summary>${count?'채널별 매출 · 행사 '+count+'건':'채널별 매출과 행사'}　<span>${esc(shortPromo(c))}</span></summary>
 <div class="ev-body"><b>${when} 비교</b>
 <p>${result} ${esc(c.info)}${c.old?' 이전 시즌은 5개 채널 합계만 남아 있어요.':''}</p>
 ${eventEvidence(c)}
 <p>플랫폼 행사는 날짜만 일치합니다. ‘행사 상품 확인’은 착한구두 라이브 상품표 또는 행사 공지를 근거로 합니다. 실제 주문에 쿠폰이 쓰였는지는 알 수 없습니다. 하루 중 일부만 진행해도 겹친 날짜로 봅니다.</p>
 ${sensitivity(c)}
 ${c.channels.length&&count?'<p>행사 채널을 두 기간 모두 제외한 비교입니다. 남은 기준 매출이 20% 미만이면 표시하지 않습니다.</p>':''}
 </div></details>`;
}
function salesVerdict(a,c){
 if(a.post?.excluded)return '자사몰 매출만 확인돼 입점몰 비교에서 제외했어요.';
 if(!finite(a.change))return a.reason||'일평균을 계산할 자료가 부족해요.';
 const main=dayRange(c.after,c.end)+' 일평균 매출 '+asPct(a.change)+(finite(a.peer)?' · '+peerFor(a.k)+' '+asPct(a.peer):'');
 const early=a.post?.products.length>1||a.common&&!a.old?null:mxDay(a.k,a.dt,a.old);
 const next=early?.next.ok?'　게시 당일 → 다음 날 '+(finite(early.vsToday)?asPct(early.vsToday):won(early.now.amt)+' → '+won(early.next.amt)):'';
 return main+next+(a.reason?'　'+a.reason:'');
}

function readingCard(a,max){
 const c=campaignWindow(a,7),p=a.post;
 const row=p.products.length===1?mxDay(a.k,a.dt):null;
 const strong=row?.next.ok&&row.next.amt>row.now.amt;
 const title=a.reason?'집계 조건 확인':'7일 평균 '+movement(a.change);
 const kind=a.reason?'hold':a.change>0?'good':a.change<0?'down':'hold';
 const usual=row?.next.ok&&!row.sparse&&finite(row.next.amtPct)?' · 평소 그 요일보다 <b>'+asPct(row.next.amtPct)+'</b>':'';
 const first=row?.next.ok?'다음 날 매출: '+(finite(row.vsToday)?'게시한 날보다 <b>'+asPct(row.vsToday):'게시한 날부터 <b>'+won(row.now.amt)+' → '+won(row.next.amt))+'</b>'+usual:'';
 const lead=c.channels.slice().sort((x,y)=>(x.now-x.pre-y.now+y.pre)*(a.change>0?-1:1))[0];
 const top=strong?chanContrib(row)[0]:null;
 const body=first+(a.reason?'<br>'+esc(a.reason):'');
 const where=a.reason?'':esc(top&&lead&&a.change>0&&lead.ch!==top.ch?'다음 날은 '+top.ch+', 7일 평균은 '+lead.ch+'에서 가장 많이 늘었어요.':lead&&a.change!==0?'7일 평균은 '+lead.ch+'에서 가장 많이 '+(a.change>0?'늘었어요.':'줄었어요.'):'');
 const prior=finite(a.drift)?'게시 직전 7일은 전주 대비 '+asPct(a.drift)+'였습니다.':'';
 return `<details class="ev-story"><summary>
 <span class="ev-who"><b>${esc(p.products.join(' · '))}</b><small>${stamp(a.dt)} · ${esc(p.user)} · ${(p.rx.views/10000).toFixed(1)}만 조회</small></span>
 ${barChart([pctBar('이 제품',a.change,max),pctBar(peerFor(a.k),a.peer,max,true)],'ev-bars')}
 <span class="ev-take"><em class="ev-${kind}">${title}</em><span>${body}</span></span><span class="ev-chevron" aria-hidden="true"></span>
 </summary>
 <div class="ev-in"><b>${esc(p.products.join(' · '))} 일평균 매출　${finite(a.base)?won(a.base):'—'} → ${finite(a.observed)?won(a.observed):'—'}</b>
 <p>${where} ${prior} 판매 수량은 ${asPct(a.qty)}입니다. ${a.other?'같은 기간 이 제품의 다른 게시물도 '+a.other+'건 있습니다.':''}</p>
 ${linkedDay({key:a.dt+'|'+a.k,old:false},'다음 날 매출 확인')}
 ${stockReport(a.k,a.dt,a.dt,6)}
 ${promoDetails(c,true)}
 <div class="mi-links">${action('post',p.id,'이 게시물의 전후 14일 그래프')}${periodButton(a.k,a.dt,'이 게시물이 속한 구간')}<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">원문 ↗</a></div>
 </div></details>`;
}
function renderQuick(){
 const all=Object.keys(ds.products).map(k=>impactStats({k,dt:firstDate(ds,k)},7));
 const a=impactAggregate(all),panel=$('quick');
 const compared=a.rows.filter(r=>finite(r.gap));
 const growing=compared.filter(x=>x.change>0&&x.gap>0),middle=compared.filter(x=>x.change>0&&x.gap<=0),rest=compared.filter(x=>x.change<=0);
 const groups=[['같은 상품군보다 더 상승',growing,'good'],['상승했지만 상품군 이하',middle,'mild'],['그대로이거나 하락',rest,'down']];
 const checked=growing.map(x=>({k:x.k,c:campaignWindow(x,7)}));
 const still=checked.filter(({c})=>finite(c.removed)&&c.removed>0);
 const tooFew=checked.filter(({c})=>c.blocked.size&&!finite(c.removed));
 const lost=checked.filter(({c})=>finite(c.removed)&&c.removed<=0);
 const info=[];
 if(still.length)info.push('<b>'+still.map(r=>esc(r.k)).join(' · ')+'</b> 매출은 할인 행사한 쇼핑몰을 빼도 게시 전보다 늘었어요.');
 if(lost.length)info.push(lost.map(r=>esc(r.k)).join(' · ')+' 매출은 할인 행사한 쇼핑몰을 빼면 늘지 않았어요.');
 const priorGrowth=growing.filter(r=>still.some(t=>t.k===r.k)&&r.drift>0);
 if(priorGrowth.length)info.push(esc(priorGrowth.map(x=>x.k).join(' · '))+' 매출은 게시 전부터 오르고 있었어요.');
 if(tooFew.length)info.push(tooFew.map(r=>esc(r.k)).join(' · ')+' 제품은 행사한 쇼핑몰을 빼면 남는 매출이 너무 적어 판단하지 못했어요.');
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
 const now=dailyRows(),allRows=previous?[...now,...dailyRows(true)]:now;
 const measured=now.filter(r=>r.now.ok&&r.next.ok),rise=measured.filter(r=>r.dayRise).length;
 const qualified=measured.filter(r=>r.comparable),up=qualified.filter(r=>r.up);
 const signals=up.filter(r=>r.signal),tracked=signals.filter(r=>r.three.ok&&finite(r.three.gap));
 const y=now.find(r=>r.k==='무비'&&r.dt==='2026-11-01');
 const musinsa=y&&chanContrib(y).find(ch=>ch.ch==='무신사');
 const periods=[['next','다음 날'],['three','1~3일 평균'],['week','1~7일 평균']];
 const rateCard=([k,color],label,n,hits,basis)=>`<div class="ag-card">${tile(k,color)}<div class="ag-num"><span>${label}</span>
  <strong>${n?share(hits,n)+'%':'—'}</strong><span>${n?`${n}건 중 <b>${hits}건</b> 상승`:'비교 자료 없음'}</span>${thin(n)}</div>
  <span class="ag-track" aria-hidden="true"><i style="width:${n?100*hits/n:0}%"></i></span><em class="mt-chip is-${color}">${basis}</em></div>`;
 const ordinary=periods.map(([field,label])=>{
  const rows=now.filter(r=>!r.sparse&&r[field].ok&&finite(r[field].amtPct));
  const n=rows.length,hits=rows.filter(r=>r[field].amtPct>0).length;
  return rateCard({next:['up','blue'],three:['chart','teal'],week:['calendar','navy']}[field],label+' 매출',n,hits,'직전 2주 같은 요일 대비');
 }).join('');
 const risePct=measured.length?share(rise,measured.length):0;
 const buckets=previous?groupsFor(allRows,'views'):[],peak=buckets.at(-1);
 const below=buckets.slice(0,-1),base=sum(below.map(b=>b.n)),lower=sum(below.map(b=>b.rise));
 const half=list=>{const n=sum(list.map(b=>b.n)),k=sum(list.map(b=>b.rise));return n?share(k,n)+'% ('+countOf(n,k)+')'+thin(n):''};
 const wide=half(buckets.slice(2)),narrowReach=half(buckets.slice(0,2));
 const bandLine=wide&&narrowReach?'3일 평균 매출 상승 비율　7일 조회 3만 이상 '+wide+' · 미만 '+narrowReach:'';
 const rc=reachComparison(allRows);
 panel.innerHTML=`<section class="ag-lead">
 <div class="ag-top"><b>이번 시즌 · 입점몰 ${ds.channels.length}개 채널 합산</b><button type="button" class="ms-action" data-daily-home>게시물별 매출 보기 →</button></div>
 <h2>${measured.length?risePct>=45&&risePct<=55?`게시 다음 날 매출이 게시 당일보다 오른 건 <strong>절반 정도(${risePct}%)</strong>예요`:`게시 다음 날, ${measured.length}건 중 <strong>${rise}건(${risePct}%)</strong>은 게시 당일보다 매출이 올랐어요`:'게시 다음 날 매출을 집계하고 있어요'}</h2>
 <p>같은 날 같은 제품은 한 건으로 묶고, 한 게시물에 나온 여러 제품은 따로 셌어요.</p>
 <div class="ag-head"><h3>게시 후 매출이 오른 비율</h3><b>${stamp(ds.asof)}까지 집계</b></div>
 <div class="ag-cards">${rateCard(['bag','orange'],'다음 날 매출',measured.length,rise,'게시 당일 대비')}${ordinary}</div>
 <div class="ag-note"><aside>${tile('box','teal')}<div>
 <h3>판매량도 함께 늘었나요?</h3>
 ${qualified.length?`<p>비교 가능한 ${qualified.length}건 중 <b>${up.length}건</b>은 다음 날 매출이 게시 당일과 평소를 모두 넘었어요.</p>
 <p>그중 <b>${signals.length}건</b>은 평소보다 판매량도 늘고, 매출 상승률도 같은 상품군을 앞섰어요.</p>`:'<p>판매량과 상품군을 비교할 자료가 부족해요.</p>'}
 </div></aside>
 <p class="ag-limit">할인전·광고·날씨의 영향이 섞여 있어, 매출 증가분을 모두 게시물 효과로 볼 수는 없어요.</p>
 <details class="ag-method"><summary>집계 기준과 제외 건수</summary>
 <p>게시물 ${new Set(now.flatMap(r=>r.list)).size}건을 제품과 게시일로 나누면 ${now.length}건이에요. 당일과 다음 날 매출을 모두 확인한 ${measured.length}건으로 전일 대비 상승을 셌어요.</p>
 <p>평소와 비교할 때는 직전 14일 중 5일 이상 판매가 없거나, 기준 매출이 0원이거나, 해당 기간의 집계가 끝나지 않은 건을 뺐어요. 3일과 7일 평균에는 게시 당일을 넣지 않았어요.</p>
 <p>판매량과 같은 상품군까지 비교할 자료가 부족한 ${measured.length-qualified.length}건은 판매량 집계에서 제외했어요.${tracked.length?` 판매량도 늘고 상품군 상승률을 넘긴 사례 중 3일간 비교 가능한 ${tracked.length}건에서 ${tracked.filter(r=>r.kept).length}건은 3일 평균 매출도 평소보다 높고 상승률도 상품군을 앞섰어요.`:''}</p>
 </details></div></section>
 ${rc?`<details class="ag-fold"><summary>${tile('eye','blue')}<span>7일 조회 10만 회 이상 게시물</span><span>${peak?.n&&base?`두 시즌 공통 ${previous.channels.length}개 채널 · 3일 평균 매출 상승 비율　10만 이상 ${share(peak.rise,peak.n)}% (${peak.n}건 중 ${peak.rise}건)${thin(peak.n)} · 미만 ${share(lower,base)}% (${base}건 중 ${lower}건)${thin(base)}`:'조회수와 매출 비교'}</span></summary>
 ${rc}
 <details class="ev-cases"><summary>이번 시즌 10만 회 이상 · 게시일부터 7일간 상품군과 비교</summary>
 <div class="ev-heading"><button type="button" class="ms-action" data-quick="top">조회수 상위 25%도 보기 →</button></div>
 <p class="mt-read">${watched.length}건 중 10만 회 이상은 ${best.length}건${high.n?'이고, '+(high.n<best.length?'비교 가능한 '+high.n+'건 중 ':'그중 ')+'<b>'+high.win+'건</b>은 첫 7일 매출 상승률이 같은 상품군보다 높았어요':'인데 비교 자료가 부족해요'}.${thin(high.n)}</p>
 <div class="ev-cards">${best.map(a=>readingCard(a,pctScale(best.flatMap(x=>[x.change,x.peer])))).join('')||'집계 가능한 게시물이 없습니다.'}</div>
 </details>
 </details>`:''}
 <details class="ag-fold"><summary>${tile('chart','teal')}<span>조회수·저장·공유 구간별 비교</span><span>${bandLine||'24시간 조회 · 7일 조회 · 7일 저장과 공유'}</span></summary>
 <div id="mt-dr-bands">${drBuckets()}</div></details>
 ${y?`<details class="ag-fold"><summary>${tile('user','orange')}<span>홍서 · 무비　${stamp(y.dt)} 게시</span><span>다음 날 매출　게시 당일 대비 ${drPct(y.vsToday)}${!y.sparse&&finite(y.next.amtPct)?' · 평소 대비 '+drPct(y.next.amtPct):''} · 무신사 행사와 광고도 겹쳤어요</span></summary>
 <section class="dr-intro"><div class="dr-highlight"><b>홍서 · 무비　${stamp(y.dt)} 게시 ${timeFor(y.list[0]).time?timeFor(y.list[0]).time+'경':''}</b>
 ${say('홍서 게시 다음 날, 무비 매출이 '+(y.vsToday>=100?'두 배 넘게 늘었어요.':y.vsToday>0?'늘었어요.':'줄었어요.'))}
 ${barChart([
  barRow(stamp(y.dt)+' 게시한 날','<span>'+man(y.now.amt)+'원 · '+y.now.qty+'족</span>',100*y.now.amt/Math.max(y.now.amt,y.next.amt)),
  barRow(stamp(date(y.dt,1))+' 다음 날','<span>'+man(y.next.amt)+'원 · '+y.next.qty+'족</span><strong class="'+cls(y.vsToday)+'">'+asPct(y.vsToday)+'</strong>',100*y.next.amt/Math.max(y.now.amt,y.next.amt))])}
 ${muviPeers(y)}
 <p><b>게시 직후 상승은 뚜렷하지만</b>, 광고·행사가 겹쳐 게시만의 효과로 보긴 어려워요.</p>
 ${calcBox(`<p>${musinsa&&y.next.amt>y.now.amt?'게시 당일 대비 다음 날 매출 증가액의 '+(100*musinsa.delta/(y.next.amt-y.now.amt)).toFixed(1)+'%가 무신사에서 나왔어요.':''} 10/30 행사가 시작된 W컨셉에서는 11/2 매출이 없었습니다. 같은 날 무신사 패션위크와 홍서 광고가 시작됐고, 10/31 매릴리 게시도 겹쳤어요.</p>`)}
 ${linkedDay(y,'일별 매출과 행사 시작일 비교')}　${periodButton(y.k,y.dt,'무비 게시 구간 전후 2주 비교')}</div></section></details>`:''}
 <details class="ag-fold"><summary>${tile('calendar','navy')}<span>제품별 첫 게시일부터 7일</span><span>${compared.length?`${compared.length}개 중 ${growing.length}개 제품의 매출이 같은 상품군보다 더 올랐어요`:'상품군 비교 자료 집계 중'}</span></summary>
 <section class="ev-lead">
 <div class="ev-top">
 <div><div class="ev-label">이번 시즌 첫 게시부터 7일 · 무신사, 지그재그 등 입점몰 매출</div>
 <h2>${compared.length?`첫 게시 후 ${compared.length}개 중 <strong>${growing.length}개</strong>가<br> 같은 상품군보다 매출이 더 올랐어요`:'상품군의 비교 자료를 기다리고 있어요'}</h2>
 <p>${compared.length?`게시일부터 7일의 일평균 매출을 직전 14일 평균과 비교하면 ${growing.length+middle.length}개 제품이 늘었어요.`:'비교할 수 있는 제품과 기간을 확인하세요.'}</p></div>
 <div class="ev-strip">
 <div class="ev-scale" aria-hidden="true">${groups.map(([,rows,kind])=>`<i class="ev-${kind}" style="flex:${rows.length}"></i>`).join('')}</div>
 ${groups.map(([label,rows,kind])=>`<div class="ev-key"><i class="ev-${kind}"></i><span>${label}</span><b>${rows.length}개</b></div>`).join('')}
 </div></div>
 ${info.length?`<div class="ev-follow"><b>잘 오른 제품, 할인 행사 덕은 아닐까요?</b><span>${info.map(t=>'<span>'+t+'</span>').join('')}</span></div>`:''}
 <details class="ev-more" open><summary>제품별 결과와 제외 이유 보기 · 전체 ${all.length}개 중 ${all.length-compared.length}개 제외</summary>
 ${groups.map(([label,rows])=>`<div><b>${label}</b><span>${names(rows)}</span></div>`).join('')}
 <p>'직전 미판매 N일'은 게시 전 14일 중 하나도 안 팔린 날수예요.</p>
 <div><b>비교 자료 부족</b><span>${all.filter(x=>!compared.includes(x)).map(x=>periodButton(x.k,x.dt,x.k+' · '+(x.reason||'상품군 매출 부족'))).join(' ')}</span></div>
 </details>
 <div class="ev-calc">${calcBox(`<p>게시 전 14일과 게시일부터 7일의 하루 평균 매출을 비교했어요. 무비는 다른 앵클부츠, 놀킨은 다른 롱부츠와 비교해요. 방한화는 다른 방한화와 비교합니다.</p><p>게시 전 14일 중 판매가 없는 날이 5일 이상이거나 이후 7일 자료가 부족하면 제외합니다. 행사 채널을 제외할 때는 게시 전 매출이 20% 이상 남아야 비교합니다. 여러 제품이 한 글에 소개된 경우도 있어 ${compared.length}개 제품의 첫 게시물은 중복을 빼면 ${uniquePosts}건입니다.</p>`)}</div>
 </section>
 <details class="ev-calendar ev-runs"><summary>여러 번 올린 제품은?　${all.length}개 제품 · ${overview.length}개 게시 구간</summary>
 <p>위에서는 제품별 첫 게시만 비교합니다. 여러 번 올린 제품은 같은 제품의 게시가 일주일 이상 끊긴 곳에서 나눴어요. ${changed}개 제품이 두 구간 이상으로 나뉩니다.</p>
 <p>14일 집계를 마친 ${full.length}개 중 ${full.filter(x=>x.zeros<5&&finite(x.change)).length}개가 비교 가능했고, 그중 <b>${full.filter(x=>x.zeros<5&&x.change>0).length}개에서 일평균 매출이 올랐어요.</b> 다른 게시가 없는 ${separate.length}개만 보면 ${separate.filter(a=>a.change>0).length}개가 올랐어요.</p>
 ${example.length>1?`<p><b>놀킨</b>　${example.map(a=>periodButton(a.k,a.m.l,dayRange(a.m.l,a.m.r)+' · '+a.m.events.length+'건')).join('　')}</p>`:''}
 <p><button class="ms-action" data-quick="blocks">전체 구간별 결과 비교 →</button></p></details>
 </details>
 <div class="ev-next"><button data-quick="first">제품별 3일·7일·14일 비교와 상관관계 보기 →</button>${previous?'<button data-quick="seasons">지난 시즌과 비교하기 →</button>':''}</div>
 <details class="ag-fold"><summary>${tile('tag','orange')}<span>어떤 할인전을 확인했나요?</span><span>두 시즌 주요 일정 ${promoWindows.length}건</span></summary><div class="ev-calendar">
 <p>온라인 판매와 관련된 주요 행사와 착한구두 라이브를 모았습니다. 전체 쿠폰과 개별 할인 적용 이력은 제공되지 않습니다. 날짜가 겹쳐도 해당 주문이 할인됐다는 뜻은 아닙니다.</p>
 ${['무신사','지그재그','에이블리','29CM','W컨셉','퀸잇'].map(site=>`<div><b>${site}</b><span>${promoWindows.filter(e=>e[2]===site).map(e=>`<span>${dayRange(e[0],e[1])} · ${eventSource(e)}${e[4]?'':' (내부 확인)'}</span>`).join('')}</span></div>`).join('')}</div></details>`;
 [...panel.querySelectorAll('details')].forEach((d,i)=>{if(state[i]!==undefined)d.open=state[i]});
 panel.onclick=e=>{
  const key=e.target.closest('[data-quick]')?.dataset.quick;
  if(!key)return;
  leaveMark('summary');
  if(key==='blocks'){
   overviewType='products';overviewFilter='all';overviewGroup=$('sgroup').value='전체';
   overviewNeedle=$('sq').value=$('month').value='';
   switchView('summary');root.querySelector('.ms-board').scrollIntoView({block:'start'});return;
  }
  Object.assign(ip,{focus:key,days:7,metric:'views',group:'전체',season:'current',show:true});
  overviewType='products';renderImpact();switchView('summary');$('modes').scrollIntoView({block:'start'});
 };
}
// Short-term response. D+1 is the first full calendar day after a post.
// The weekday reference is always two pre-upload weekdays, including for week two.
const dr={old:false,k:'',q:'',filter:'all',open:'',metric:'views'};
const byCode=p=>mediaId(p.url);
const timeFor=p=>ds.timing?.[byCode(p)]||{};
const drmoney=n=>finite(n)?won(n):'—';
const dtLabel=i=>i===0?'게시일':(i>0?'+'+i:i)+'일';
const drPct=n=>`<b class="${cls(n)}">${asPct(n)}</b>`;
const rowsOf=(a,i,n=1)=>Array.from({length:n},(_,j)=>a.day(i+j));
const pctBetween=(base,next)=>finite(base)&&base>0&&finite(next)?100*(next/base-1):null;
const shortName=p=>p.name||posts.find(x=>p.user&&x.user===p.user)?.name||p.user;
function dailyRow(k,dt,list,old){
 const data=old?previous:ds,prod=data.products[k],key=dt+'|'+k;
 const pos=index(dt,prod.first),memo=new Map();
 function day(i){
  if(memo.has(i))return memo.get(i);
  const j=pos+i,d=date(dt,i),v=prod.daily[j];
  const ok=!!v&&(old||d<=ds.asof)&&v.length===(old?2:ds.channels.length)&&v.every(finite);
  const common=ok?(old?v[0]:previous?sum(previous.channels.map(c=>v[ds.channels.indexOf(c)])):null):null;
  const item={i,d,v:ok&&!old?v:null,amt:ok?(old?v[0]:sum(v)):null,common,qty:ok?(old?v[1]:prod.qty[j]):null,
    peer:ok&&!old?peerOn(k,d):null};
  memo.set(i,item);return item;
 }
 const a={key,k,dt,old,list,day,prod};
 const pre=rowsOf(a,-14,14);
 a.sparse=pre.filter(d=>d.amt===0).length>=5||!finite(mean(pre,'amt'))||mean(pre,'amt')<=0;
 a.sparseCommon=pre.filter(d=>d.common===0).length>=5||!finite(mean(pre,'common'))||mean(pre,'common')<=0;
 a.others=(old?previous.posts:[...posts,...extra]).filter(p=>!p.excluded&&p.products.includes(k)&&!list.includes(p)&&index(p.date,dt)>=-14&&index(p.date,dt)<=14);
 a.overlap=a.others.some(p=>index(p.date,dt)<=3)||list.length>1;
 a.validViews=list.length===1?measure(list[0],'views'):null;
 a.single=list.length===1&&list[0].products.length===1;
 a.measure=(first,n)=>{
  const days=rowsOf(a,first,n),baseline=days.flatMap(({i})=>{const w=i<0?i:i%7;return [day(w-14),day(w-7)]});
  const z={first,n,ok:days.every(d=>finite(d.amt))};
  for(const field of ['amt','qty','peer','common']){
   z[field]=mean(days,field);z[field+'Ref']=mean(baseline,field);z[field+'Pct']=pctBetween(z[field+'Ref'],z[field]);
  }
  z.gap=rateVs(z.amtPct,z.peerPct);return z;
 };
 a.now=a.measure(0,1);a.next=a.measure(1,1);a.three=a.measure(1,3);a.week=a.measure(1,7);a.second=a.measure(8,7);
 a.vsToday=pctBetween(a.now.amt,a.next.amt);
 a.comparable=a.next.ok&&!a.sparse&&finite(a.next.amtPct)&&finite(a.next.qtyPct)&&(old||finite(a.next.gap));
 a.above=a.comparable&&a.next.amtPct>0&&a.next.qtyPct>0&&(old||a.next.gap>0);
 a.peak=a.above&&a.next.amt<=a.now.amt;
 a.up=a.comparable&&a.next.amt>a.now.amt&&a.next.amt>a.next.amtRef;
 a.signal=a.up&&a.above;
 a.kept=a.signal&&a.three.ok&&a.three.amtPct>0&&(old||a.three.gap>0);
 a.changed=a.next.ok&&!a.sparse&&a.next.amt>a.next.amtRef;
 a.dayRise=a.next.ok&&a.next.amt>a.now.amt;
 a.status=!a.next.ok?'다음 날 집계 전':
  !a.comparable?(a.dayRise?'전일보다 상승':a.next.amt===a.now.amt?'전일과 같음':'전일보다 하락')+' · 기준 부족':
  a.peak?'당일 이하 · 평소 초과':a.kept?'다음 날·3일 평균 상승':a.up?'당일·평소 초과':
  a.dayRise?'당일보다 상승 · 평소 이하':a.changed?'평소 초과':a.next.amt===a.now.amt?'전일과 같음':'당일보다 하락 · 평소 이하';
 return a;
}
function dailyRows(old=false){
 if(old&&!previous)return [];
 const m=new Map();
 for(const p of old?previous.posts:posts){
  if(p.excluded)continue;
  for(const k of new Set(p.products)){
   if(!(old?previous:ds).products[k])continue;
   const id=p.date+'|'+k;
   if(!m.has(id))m.set(id,{k,dt:p.date,list:[]});
   m.get(id).list.push(p);
  }
 }
 return [...m.values()].map(({k,dt,list})=>dailyRow(k,dt,list,old)).sort((a,b)=>b.dt.localeCompare(a.dt)||a.k.localeCompare(b.k,'ko'));
}
function chanContrib(a,i=1){
 const day=a.day(i),before=a.day(i-1),offs=index(day.d,ds.products[a.k]?.first);
 if(a.old||!day.v||!before.v)return [];
 return ds.channels.map((ch,j)=>{
  const amount=day.v[j],from=before.v[j],delta=amount-from,same=ds.channelIndex?.[a.k]?.[j];
  return {ch,j,amount,from,delta,change:rate(from,amount),peer:rate(same?.[offs-1],same?.[offs])};
 }).sort((x,y)=>day.amt>=before.amt?y.delta-x.delta:x.delta-y.delta);
}
const cleanSamples=rows=>rows.filter(a=>a.single&&!a.overlap);
function groupsFor(rows,metric){
 const def=['early','views'].includes(metric)?[0,10000,30000,100000]:[0,100,500,1000];
 const pool=rows.filter(a=>a.single&&!a.sparseCommon&&a.three.ok&&finite(a.three.commonPct)&&finite(measure(a.list[0],metric)));
 return def.map((v,i)=>{
  const bin=pool.filter(a=>{const t=measure(a.list[0],metric);return t>=v&&t<(def[i+1]||Infinity)});
  const fmt=n=>n>=1e4?n/1e4+'만':num(n);
  const name=(i?fmt(v):'')+(i===0?fmt(def[i+1])+' 미만':i===3?' 이상':'~'+fmt(def[i+1])+' 미만');
  const win=bin.filter(a=>a.three.commonPct>0),n=bin.length;
  return {name,bin,n,rise:win.length,rate:n?Math.round(100*win.length/n):null,median:midValue(bin.map(a=>a.three.commonPct))};
 });
}
function linkedDay(a,label){
 return `<button type="button" class="ms-action" data-observe="${esc(a.key)}" data-old="${+a.old}">${esc(label)} →</button>`;
}
function drBuckets(){
 if(!previous)return '<p>지난 시즌 자료를 불러오면 같은 채널로 비교할 수 있어요.</p>';
 const now=dailyRows(),rx=dr.metric,views=rx==='views',early=rx==='early',isView=views||early;
 const rows=views?[...now,...dailyRows(true)]:now;
 const bins=groupsFor(rows,rx),sample=bins.flatMap(b=>b.bin);
 const split=isView?2:3,hi=bins.slice(split).flatMap(b=>b.bin),lo=bins.slice(0,split).flatMap(b=>b.bin);
 const active=a=>!a.old,former=a=>a.old;
 const outside=a=>!['@u.yo0x','@dlghdtj'].includes(a.list[0].user);
 const member=a=>a.list.some(p=>timeFor(p).ad&&timeFor(p).ad>=a.dt&&timeFor(p).ad<=date(a.dt,3));
 const eligibleNow=now.filter(a=>a.single&&!a.sparseCommon&&a.three.ok&&finite(a.three.commonPct));
 const hasV=a=>finite(a.validViews),hasR=a=>finite(measure(a.list[0],'reactions'));
 const both=eligibleNow.filter(a=>hasV(a)&&hasR(a));
 const tag=views?'7일 조회수':early?'24시간 조회수':'7일 저장·공유 합계';
 const scope=views?'두 시즌 전체':'이번 시즌',cut=isView?'3만 회':'1,000회';
 const band=b=>b.name.replace(/ (미만|이상)$/,'회 $1').replace(/만회/g,'만 회');
 const standard=a=>a.three.commonPct;
 const result=(list,metric=standard)=>{
  const values=list.map(metric).filter(finite),n=values.length,rise=values.filter(x=>x>0).length;
  return {n,rise,rate:n?Math.round(100*rise/n):null};
 };
 const tally=({n,rise,rate})=>`<span class="bc-tally"><span>${riseOf(n,rise)}</span>${n?`<strong>${rate}%</strong>`:''}${thin(n)}</span>`;
 const bars=group=>group.map(b=>`<div class="bc-row"><b>${band(b)}</b><span class="bc-track" aria-hidden="true"><i style="width:${b.rate||0}%"></i></span>${tally(b)}</div>`).join('');
 const pair=(label,above,below,metric=standard,limit=cut)=>`<div class="bc-pair"><b>${label}</b>${[above,below].map((group,i)=>`<div><span>${limit} ${i?'미만':'이상'}</span>${tally(result(group,metric))}</div>`).join('')}</div>`;
 const matched=(metric,limit,label,unit)=>{
  const test=a=>measure(a.list[0],metric)>=limit;
  return pair(label,both.filter(test),both.filter(a=>!test(a)),standard,unit);
 };
 const currentHi=hi.filter(active),ads=currentHi.filter(member).length,flags=hi.filter(a=>a.overlap).length;
 const high=bins[3],two=high.bin.filter(a=>!outside(a)&&standard(a)>0).length;
 const measureName=views?'조회수':early?'24시간 조회수':'저장+공유';
 const more=views?'조회수가 높을수록':early?'24시간 조회수가 높을수록':'저장·공유가 많을수록';
 const ladder=list=>{
  const have=list.filter(b=>b.n),low=have[0],top=have.at(-1);
  if(have.length<2)return '비교할 구간이 부족해요.';
  const x=share(top.rise,top.n),y=share(low.rise,low.n),ordered=have.every((b,i)=>!i||share(b.rise,b.n)>=share(have[i-1].rise,have[i-1].n));
  const small=[top,low].find(b=>b.n<5);
  const tail=small?'건수가 적어 판단하긴 일러요':x-y>=10?(ordered?more+' 오른 경우가 많았어요':'높은 구간에서 오른 경우가 더 많았어요'):y-x>=10?more+' 오른 경우가 오히려 적었어요':'차이가 크지 않았어요';
  return '게시 후 3일 매출을 평소와 비교하면 '+band(top)+' '+num(top.n)+'건 중 '+num(top.rise)+'건('+x+'%)'+thin(top.n)+', '+band(low)+' '+num(low.n)+'건 중 '+num(low.rise)+'건('+y+'%)'+thin(low.n)+'의 매출이 '+(small?'올랐지만, ':'올라, ')+tail+'.';
 };
 const two_=(list,metric=standard,limit=cut)=>versus(limit+' 이상',result(list[0],metric),'미만',result(list[1],metric),more);
 const trend=(a,b)=>{const d=share(a.rise,a.n)-share(b.rise,b.n);return d>=10?1:d<=-10?-1:0};
 const seasonNote=()=>{
  const all=trend(result(hi),result(lo));
  return [['이번 시즌',active],['지난 시즌',former]].map(([t,f])=>{
   const a=result(hi.filter(f)),b=result(lo.filter(f));
   if(a.n<5||b.n<5||!all||trend(a,b)!==-all)return '';
   return ' 다만 '+t+'만 보면 '+share(a.rise,a.n)+'% 대 '+share(b.rise,b.n)+'%로 반대였어요.';
  }).join('');
 };
 return `<section class="dr-bands"><div class="dr-heading"><h3>어느 구간에서 매출이 더 자주 올랐을까요?</h3>
 <div class="dr-switch">${[['views','7일 조회수'],['early','24시간 조회수'],['reactions','7일 저장+공유']].map(([k,v])=>`<button data-band="${k}" aria-pressed="${rx===k}">${v}</button>`).join('')}</div></div>
 ${say(ladder(bins))}
 <div class="bc-chart"><div class="bc-total"><b>${tag}별로 매출이 오른 게시물 비율</b><span>${scope} · ${riseOf(sample.length,result(sample).rise)}</span></div>${bars(bins)}</div>
 ${views?high.n?`<p><b>10만 회 이상은 건수가 적고</b>${high.rise&&two===high.rise?', 오른 게시물은 모두 홍서·서유영이에요':''}. 광고·행사도 겹쳐 예측하긴 어려워요.</p>`:'':early?'<p>24시간 조회수 집계와 다음 날 매출 집계는 시간이 일부 겹쳐요.</p>':''}
 <h4>같은 게시물을 ${cut} 기준으로 다시 나누면</h4>
 ${say(two_([hi,lo])+(views?seasonNote():''))}
 <div class="bc-split">${pair(scope,hi,lo)}${views?pair('이번 시즌',currentHi,lo.filter(active))+pair('지난 시즌',hi.filter(former),lo.filter(former)):''}</div>
 ${hi.length?`<p>${scope} ${cut} 이상 <b>${countOf(hi.length,flags)}</b>은 같은 제품의 다른 게시물과 기간이 겹쳐요.</p>`:''}
 <details><summary>${early?'게시 후 2~3일':'게시 후 7일'} 매출과 광고·다른 게시물 겹침 확인</summary>
 ${say((early?'2~3일 뒤 기준, ':'7일 기준, ')+two_([hi,lo],early?a=>a.measure(2,2).commonPct:a=>a.week.commonPct))}
 <div class="bc-split">${early?pair('2~3일 평균',hi,lo,a=>a.measure(2,2).commonPct):pair('1~7일 평균',hi,lo,a=>a.week.commonPct)}</div>
 <p>${early?'첫 24시간이 지난 뒤의 매출만 비교했어요.':'게시 다음 날부터 7일간 매출을 모두 확인한 경우만 비교했어요.'}</p>
 ${currentHi.length?`<p>이번 시즌 ${cut} 이상 ${countOf(currentHi.length,ads)}에서 게시 당일부터 3일 뒤 사이에 광고비가 처음 발생했어요.</p>`:''}
 ${views?`<h4>홍서·서유영을 제외한 3일 평균 매출</h4>${say('두 사람을 빼면 '+two_([hi.filter(outside),lo.filter(outside)]))}<div class="bc-split">${pair(scope,hi.filter(outside),lo.filter(outside))}</div><p>지난 시즌 광고는 당시 시트에 기록된 내용만 확인할 수 있어요.</p>`:''}
 ${early?'':`<h4>조회수와 저장·공유가 모두 있는 이번 시즌 게시물 ${both.length}건</h4>
 ${say((()=>{const r=(k,v,up)=>{const x=result(both.filter(a=>(measure(a.list[0],k)>=v)===up));return x.n?share(x.rise,x.n)+'%'+thin(x.n):'자료 없음'};return '같은 '+both.length+'건에서 오른 비율은 조회 3만 회 이상 '+r('views',30000,true)+' 대 미만 '+r('views',30000,false)+', 저장+공유 1,000회 이상 '+r('reactions',1000,true)+' 대 '+r('reactions',1000,false)+'예요.'})())}
 <div class="bc-split">${matched('views',30000,'7일 조회수','3만 회')}${matched('reactions',1000,'저장·공유 합계','1,000회')}</div>`}</details>
 <details><summary>구간별 게시물과 비교 기준 보기</summary>
 <p>게시 다음 날부터 3일간 일평균 매출이 직전 두 주 같은 요일 평균보다 높으면 상승으로 셌어요. 두 시즌 공통 5개 채널 기준이에요.${rx==='reactions'?' 게시 후 7일간 저장과 공유를 모두 확인한 게시물만 포함했어요.':''}</p>
 <p>한 제품만 소개하고 같은 날 같은 제품의 다른 게시물이 없는 ${sample.length}건이에요. 게시 전 14일 중 5일 이상 매출이 없거나 지표가 부족한 경우는 뺐어요. 게시 14일 전부터 3일 후까지 다른 게시물이 없는 경우는 ${cleanSamples(sample).length}건이에요.</p>
 <p>무신사, 지그재그 일반·직진, 에이블리, 퀸잇의 매출을 더했어요. ${views?'지난 시즌 조회수는 당시 시트에 기록된 1주 조회수예요.':'지난 시즌은 같은 기준의 기록이 없어 제외했어요.'}</p>
 ${views?['이번 시즌','지난 시즌'].map((t,i)=>`<h4>${t} 구간별로 매출이 오른 게시물 비율</h4>${say(t+' '+ladder(groupsFor(rows.filter(i?former:active),rx)))}<div class="bc-chart">${bars(groupsFor(rows.filter(i?former:active),rx))}</div>`).join(''):''}
 <h4>${scope} · 게시물별 매출 증감률</h4>
 ${say('게시물마다 3일 매출이 평소와 몇 % 달랐는지예요(중앙값은 가운데 값).')}
 ${bins.slice().reverse().map(b=>`<div class="dr-bandlist"><b>${band(b)}${b.n?' · 중앙값 '+drPct(b.median):''}</b> ${b.bin.map(a=>linkedDay(a,stamp(a.dt)+' '+shortName(a.list[0])+' '+a.k+' '+asPct(standard(a)))).join(' ')||'자료 없음'}</div>`).join('')}</details></section>`;
}

// Completion dates, not assumptions about stock duration or fulfillment.
const shopLog={
 '놀킨':[['11-02','입점몰 250 제외 품절 처리'],['11-10','W컨셉 블랙 전 사이즈 품절 해제'],['12-16','지그재그 블랙 220·230·240, 에이블리 250 품절 처리']],
 '무비':[['10-16','지그재그 코코아 230, 무신사 다크브라운 245 품절 확인'],['10-29','W컨셉 다크브라운 235 품절 처리'],['11-03','29CM 다크브라운 250, 지그재그 코코아 230 품절 처리'],['11-04','W컨셉 다크브라운 245 품절 처리']],
 '카민스':[['11-06','무신사 블랙 230 품절 해제'],['11-12','무신사 블랙 240, 지그재그 230·235 품절 처리'],['11-13','무신사 블랙 225 품절 처리']],
 '블래티':[['10-13','무신사 베이지 롱 240 품절 해제'],['11-23','무신사 블랙 스웨이드 롱 235·240·245 품절 처리'],['11-25','무신사 블랙 스웨이드 롱 230·235·240·245 품절 처리']],
 '페탈':[['10-29','무신사 블랙 레더 240, 브라운 레더 245 품절 처리'],['11-09','차콜 레더 225~250 공용 출고창고 3곳 재고 0 확인. 입점몰 별도'],['11-12','무신사 차콜 레더 245 품절 처리']],
 '벌키':[['10-19','입점몰 품절 처리 기록']], '체시':[['10-29','무신사 브라운 220 품절 처리']], '디케인':[['11-13','에이블리 블랙 230 품절 처리']],
 '타르트':[['11-23','지그재그 카멜 230·245 품절 처리'],['12-11','무신사 브라운 240 품절 해제']],
 '턴즈':[['11-25','무신사 카멜 235 품절 처리'],['12-10','직진배송 바코드 변경으로 반출·재등록']],
 '풀문':[['11-25','무신사 카멜 240, 에이블리 카멜 225·240 품절 처리'],['11-27','에이블리 카멜 240 품절 해제'],['12-01','W컨셉 품절 옵션 전체 해제']],
 '컬리지':[['11-30','지그재그 탄 숏 250 품절 처리']], '티건':[['12-02','지그재그 블랙 240 품절 처리'],['12-10','무신사 블랙·브라운 245 품절 해제']],
 '포븐':[['12-04','지그재그 베이지 260 품절 처리']], '클로이':[['12-15','에이블리 아이보리 230 품절 처리']]
};
const stockNames=['지그재그 직진','무신사 MFS','에이블리 도착보장'];
const stockAt=(k,d,j)=>{
 const s=ds.supply,entry=s?.series?.[k];
 if(!entry||d>s.asof)return null;
 const raw=entry.rows[j]?.[index(d,entry.start)];
 if(!raw)return null;
 const [z,n,arrive,known]=raw;
 return {z,n,arrive,known,d,full:n>0&&n===known&&z===n,half:n>=3&&n===known&&z*2>=n};
};
const notedOps=(k,l,r)=>(shopLog[k]||[]).map(([d,t])=>['2026-'+d,t]).filter(([d])=>d>=l&&d<=r);
function stockReport(k,dt,last=dt,limit=14){
 if(!ds.supply?.series?.[k])return '<p class="dr-fine">이 제품의 채널별 재고 기록을 확인할 수 없습니다.</p>';
 const start=date(dt,-14),stop=[ds.asof,date(last,limit)].sort()[0],annotations=notedOps(k,start,stop);
 const dates=Array.from({length:index(stop,start)+1},(_,i)=>date(start,i));
 const at=d=>d<dt?0:d<=last?1:2;
 const parts=stockNames.map((name,j)=>{
  const all=dates.map(d=>stockAt(k,d,j)).filter(Boolean);
  const phases=[0,1,2].map(n=>all.filter(x=>at(x.d)===n&&x.n===x.known&&x.n>=3));
  const sumPhase=g=>g.length?daysOf(g.filter(x=>x.half).length,g.length):'—';
  const incoming=all.filter(x=>x.arrive);
  const examples=all.filter(x=>x.full),partial=all.filter(x=>x.half);
  return {j,name,all,phases,incoming,examples,partial,row:`<div><span>${name}</span>${phases.map(x=>'<span>'+sumPhase(x)+'</span>').join('')}<span>${incoming.map(x=>stamp(x.d)).join(' · ')||'—'}</span></div>`};
 });
 const worst=parts.filter(x=>x.partial.length).sort((a,b)=>b.examples.length-a.examples.length||b.partial.length-a.partial.length)[0];
 const startIssues=parts.filter(x=>x.phases[1].some(x=>x.half));
 const label=startIssues.length?startIssues.map(x=>x.name).join('·')+' 게시 중 옵션 부족':worst?'전후 기간에 옵션 부족 관측':annotations.length?'옵션별 처리 내역 확인':parts.some(x=>x.phases.some(g=>g.length))?'관측일에 절반 이상 부족 미확인':'비교 가능한 재고 자료 없음';
 const show=d=>d?.n?countOf(d.n,d.z,'개')+(d.n!==d.known?'*':'')+(d.arrive?' 입고':''):d?.arrive?'입고':'—';
 const memos=[];
 for(const x of parts){
  const issue=x.examples.filter(v=>v.n>=3);
  if(issue.length){
   const grouped=[];
   for(const p of issue){const a=grouped.at(-1);if(a&&index(p.d,a.end)===1&&a.n===p.n)a.end=p.d;else grouped.push({start:p.d,end:p.d,n:p.n})}
   memos.push(esc(x.name)+'　'+grouped.map(g=>dayRange(g.start,g.end)+' '+g.n+'개 옵션 모두 0').join(' · '));
  }
 }
 return `<details class="dr-stock"><summary>재고·입고 확인　<span>${esc(k)} · ${label}</span></summary>
 <p>${dayRange(start,stop)} · <b>재고를 확인한 날 중 옵션 절반 이상이 품절인 날</b>을 셌어요. 기존에 재고가 있던 옵션을 3개 이상 확인한 날만 포함해요.</p>
 ${memos.length?'<p><b>'+memos.join('<br>')+'</b></p>':''}
 ${say('배송 방식별로 옵션 절반 이상이 품절이던 날수예요.')}
 <div class="dr-stocktab"><div><span>배송 채널</span><span>직전</span><span>게시 중</span><span>이후</span><span>입고 기록</span></div>${parts.map(p=>p.row).join('')}</div>
 ${annotations.map(([d,t])=>'<p>'+stamp(d)+' · '+esc(t)+'</p>').join('')}
 <details><summary>날짜별로 확인한 옵션 중 재고가 0인 옵션 수</summary><div class="dr-stocktab dr-daystock"><div><span>일자</span><span>직진</span><span>MFS</span><span>도착보장</span></div>
 ${dates.map(d=>`<div class="${at(d)===1?'dr-on':''}"><span>${stamp(d)}</span>${parts.map(x=>'<span>'+show(stockAt(k,d,x.j))+'</span>').join('')}</div>`).join('')}</div></details>
 <p>채널 관리자 일별 기록과 위탁 입고 내역 기준입니다. 9/10 이후 그날까지 재고가 한 번이라도 양수였던 색상·사이즈만 봅니다. 일부 옵션 누락(*)·미수집·음수는 부족 일수 집계에서 제외합니다. 입고 기록과 품절 해제는 별개입니다. 각 배송 방식에 한정되며 상품 전체 품절이나 하루 종일 주문 불가를 의미하지 않습니다. 재고 자료는 ${stamp(ds.supply.asof)}까지입니다.</p></details>`;
}
const priorComments={
 1:'에이블리 메가세일 시작일부터 이미 판매가 증가해 별도 해석이 필요합니다.',2:'당시 담당자는 큰 영향이 보이지 않는다고 기록했어요.',3:'4/27 메가세일과 게시일이 겹쳐요.',4:'당시 담당자가 영향이 작다고 기록했어요.',
 5:'당시 시트는 업로드 이후 판매 건이 58%라 영상 영향 가능성을 남겼어요. 관측 기간 길이와 광고가 섞여 있어 58%를 기여율로 해석할 수 없습니다. 지그재그 광고·무신사 배너, 5/12 추가 게시, 5/19 시작한 무신사 행사도 겹칩니다.',
 6:'당시 담당자는 뚜렷한 영향을 보지 못했어요.',7:'같은 날 같은 제품을 올린 다른 게시물과 매출이 중복됩니다. 채널 광고와 배너도 겹쳤어요.',8:'영상 반응 후 판매가 늘었을 가능성을 적었어요. 같은 날 다른 게시와 광고도 겹칩니다.',
 9:'직진 품절 뒤 일반배송 전환, 5/28 재입고 후 무신사 매출 증가가 기록됐어요.',10:'테오·데릴은 입고와 판매 증가가 겹쳐요. 선셋·스푸키는 영향이 작다는 기록입니다.',11:'당시 시트에는 \'영향 없음\'으로 적혀 있어요.',12:'두 채널 모두 블랙프라이데이와 겹쳤어요.',14:'별도 분석에서 뚜렷한 상승을 확인하지 못했어요.',15:'동일 제품의 다른 게시물과 기간이 겹쳐요.',18:'별도 분석에서 뚜렷한 상승을 확인하지 못했어요.',19:'같은 상품의 다른 게시와 매출이 중복됩니다.',22:'다른 게시물도 있어 개별 기여도를 분리할 수 없어요.'
};
function priorRemark(p){return priorComments[previous.posts.indexOf(p)+1]||'해당 시트에서 입점몰 영향에 관한 별도 판단을 확인하지 못했어요.'}



function shiftNote(a){
 if(!a.next.ok)return '다음 날 자료가 아직 없습니다.';
 const top=chanContrib(a)[0],delta=a.next.amt-a.now.amt;
 const share=top&&delta?100*top.delta/delta:null;
 const first=`게시 당일 ${drmoney(a.now.amt)} → 다음 날 ${drmoney(a.next.amt)}${finite(a.vsToday)?' ('+asPct(a.vsToday)+')':''} · ${a.now.qty}족 → ${a.next.qty}족.`;
 let channel='';
 if(top&&delta){
  channel=` ${top.ch} ${drmoney(top.from)} → ${drmoney(top.amount)}${share>0&&share<=100?' · 전체 '+(delta>0?'증가':'감소')+'액의 '+share.toFixed(1)+'%':''}.${finite(top.peer)?' 이 채널의 '+peerFor(a.k)+' 매출은 전날 대비 '+asPct(top.peer)+'예요.':''}`;
 }
 const validity=!a.comparable?' 평소와 비교할 기준이 부족해요.':a.kept?' 다음 날과 이후 3일 평균 모두 평소보다 높았어요.':a.next.amt>a.now.amt&&a.next.amt<=a.next.amtRef?' 평소 같은 요일보다는 높지 않았어요.':a.changed&&a.next.amt<=a.now.amt?' 평소 같은 요일보다 높았어요.':'';
 return first+validity+channel;
}
function nearEvents(a,d){
 const out=a.others.filter(x=>x.date===d).map(x=>'다른 게시 '+shortName(x));
 if(a.dt===d)out.push(...a.list.map(x=>shortName(x)+(timeFor(x).time?' '+timeFor(x).time:'')));
 if(!a.old){
  for(const p of [...a.list,...a.others])if(timeFor(p).ad===d)out.push(shortName(p)+' 광고 첫 지출');
  stockNames.forEach((label,j)=>{if(stockAt(a.k,d,j)?.arrive)out.push(label+' 입고')});
  out.push(...notedOps(a.k,d,d).map(r=>r[1]));
 }
 for(const e of promotions([a.k],d,d,a.old))if(e[0]===d)out.push(e[2]+' '+e[3]+' 시작');
 if(a.k==='무비'&&['2026-10-30','2026-11-04'].includes(d))out.push('다른 착용 노출');
 return [...new Set(out)].join(' · ');
}
function dailyDetail(a){
 const days=Array.from({length:18},(_,j)=>a.day(j-3));
 const max=Math.max(...days.map(r=>r.amt||0),1);
 const lines=days.map(r=>{
  const note=nearEvents(a,r.d),peer=a.old?null:rate(a.day(r.i-1).peer,r.peer);
  return `<div class="dr-line ${r.i===0?'dr-on':r.i===1?'dr-next':''}"><span>${stamp(r.d)} <small>${dtLabel(r.i)}</small></span>
  <span class="dr-v"><i style="width:${(r.amt||0)/max*100}%"></i><b>${drmoney(r.amt)}</b></span><span>${r.qty??'—'}</span><span>${drPct(rate(a.day(r.i-1).amt,r.amt))}</span><span>${peerTint(peer)}</span><span>${esc(note)}</span></div>`;
 });
 const cut=a.old?-1:days.findIndex(r=>r.d>ds.asof);
 const view=cut<0?lines.join(''):lines.slice(0,cut).join('')+`<details class="dr-wait"><summary>${stamp(days[cut].d)}부터 집계 전</summary>${lines.slice(cut).join('')}</details>`;
 const events=promotions([a.k],date(a.dt,-3),date(a.dt,3),a.old);
 const startChecks=a.old?'':events.map(e=>{
  const i=index(e[0],a.dt),j=ds.channels.findIndex(name=>groupFor(name)===e[2]),indices=e[2]==='지그재그'?[1,2]:[j];
  const at=i=>a.day(i).v?sum(indices.map(ix=>a.day(i).v[ix])):null;
  return `<p>${stamp(e[0])} ${e[2]} ${eventSource(e)} 시작 · 이 채널의 ${esc(a.k)} 매출은 행사 전날 ${drmoney(at(i-1))}, 시작일 ${drmoney(at(i))}, 게시 다음 날 ${drmoney(at(1))}입니다.</p>`;
 }).join('');
 const old=a.old;
 const describe=v=>v.ok?drPct(v.amtPct):'미집계';
 return `<div class="dr-in"><h3>${esc(a.k)} · ${stamp(a.dt)} 게시</h3>
 ${a.list.map(p=>`<p><a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(shortName(p))} 원문 ↗</a>　${timeFor(p).time?timeFor(p).time+'경':''}${old?'':'　24시간 조회 '+metricLabel(p.rx.early)}　7일 조회 ${metricLabel(measure(p,'views'))}${old?'':' · 저장 '+metricLabel(p.rx.late?null:p.rx.saves)+' · 공유 '+metricLabel(p.rx.late?null:p.rx.shares)}${p.products.length>1?' · 함께 소개한 제품 '+esc(p.products.join(' · ')):''}${old?'<br><b>이전 시트 메모</b>　'+esc(priorRemark(p)):''}</p>`).join('')}
 <p class="dr-read">${esc(shiftNote(a))}</p>
 ${old?'':muviPeers(a)}
 ${a.overlap?'<p><b>다른 게시가 겹칩니다.</b> '+a.others.filter(p=>index(p.date,a.dt)<=3).map(p=>stamp(p.date)+' '+esc(shortName(p))).join(' · ')+(a.list.length>1?' 같은 날 '+a.list.length+'건':'')+'　한 게시물의 기여액은 따로 계산할 수 없어요.</p>':''}
 ${say('게시 앞뒤 기간별 하루 평균 매출 비교예요.')}
 <div class="dr-tests"><div><span>비교 기간</span><span>일평균 매출</span><span>평소 대비</span><span>수량 증감률</span>${old?'<span>비교 자료 없음</span>':'<span>'+esc(peerFor(a.k))+' 증감률</span>'}</div>
 ${[['직전 3일',a.measure(-3,3)],['게시 당일',a.now],['다음 날',a.next],['이후 1~3일',a.three],['이후 1~7일',a.week],['이후 8~14일',a.second]].map(([t,v])=>`<div><span>${t}</span><span>${drmoney(v.amt)}</span><span>${describe(v)}</span><span>${drPct(v.qtyPct)}</span><span>${peerTint(v.peerPct)}</span></div>`).join('')}</div>
 <p class="dr-fine">게시일부터의 변화는 게시 전 2주의 같은 요일 평균에 비교합니다. 직전 3일은 바로 앞 2주의 같은 요일과 비교합니다. ${old?'지난 시즌은 5개 채널 합계로, 상품군 비교와 채널 분리는 제공되지 않습니다.':'같은 날짜에 판매한 '+esc(peerFor(a.k))+' 매출과 비교했어요.'} 자료가 덜 모인 기간은 비워 뒀습니다.</p>
 <h4>언제부터 움직였을까요?</h4>
 ${say('게시한 날 앞뒤의 하루하루 매출이에요.')}
 <div class="dr-days"><div class="dr-line"><span>날짜</span><span>일매출</span><span>판매량</span><span>전일 대비</span><span>${old?'비교 없음':esc(peerFor(a.k))+' 전일비'}</span><span>게시 · 행사 · 입고</span></div>${view}</div>
 ${!old?`<h4>게시 다음 날, 어디서 변했을까요?</h4>${say('게시한 날과 다음 날 매출을 쇼핑몰별로 나눴어요.')}<div class="dr-tests"><div><span>채널</span><span>당일</span><span>다음 날</span><span>증감률</span><span>${esc(peerFor(a.k))} 증감률</span></div>${chanContrib(a).map(r=>`<div><span>${r.ch}</span><span>${won(r.from)}</span><span>${won(r.amount)}</span><span>${drPct(r.change)}</span><span>${drPct(r.peer)}</span></div>`).join('')}</div>
 ${startChecks}<p class="dr-fine">행사 날짜는 채널 기준이고 개별 상품의 할인 적용은 별도입니다. 시각은 한국 시간으로 등록 기록 또는 미디어 ID에서 추정해 실제 공개와 차이가 날 수 있습니다. 광고 첫 지출은 해당 게시물과 직접 연결된 실적을 확인한 경우만 표시합니다. 표시가 없어도 광고가 없었다고 단정할 수 없어요.</p>${stockReport(a.k,a.dt)}`:''}
 <div class="mi-links">${old?'':periodButton(a.k,a.dt,'구간별 추이')+a.list.map(p=>action('post',p.id,shortName(p)+' 상세')).join(' ')}</div></div>`;
}
const flowText=a=>!a.peak?a.status:a.next.amt===a.now.amt?'당일과 같음 · 평소 초과':'당일보다 하락 · 평소 초과';
const flowTone=a=>!a.next.ok||!a.comparable?'':a.up?'dr-yes':a.next.amt<a.now.amt&&!a.changed?'dr-no':'dr-mid';
function dailyMini(a){
 const who=[...new Set(a.list.map(p=>shortName(p)))].join(' · ');
 return `<details class="dr-entry" data-id="${esc(a.key)}"><summary>
 <span><b>${esc(a.k)}</b> <small>${stamp(a.dt)} · ${esc(who)}</small></span>
 <span data-lab="7일 조회">${a.list.length>1?a.list.length+'건 겹침':finite(a.validViews)?num(a.validViews):'—'}</span>
 <span data-lab="당일→다음 날">${drPct(a.vsToday)}</span><span data-lab="평소 대비 다음 날">${drPct(a.next.amtPct)}</span><span data-lab="평소 대비 1~3일">${drPct(a.three.amtPct)}</span><span data-lab="평소 대비 1~7일">${drPct(a.week.amtPct)}</span>
 <span><em class="${flowTone(a)}">${flowText(a)}</em></span></summary><div class="dr-detail"></div></details>`;
}
function pendingPosts(){
 const pending=supplemental(true);
 if(!pending.length)return '';
 const entries=pending.sort((a,b)=>a.date.localeCompare(b.date)).map(p=>{
  const k=p.products[0],row=ds.products[k]&&p.date<=ds.asof?dailyRow(k,p.date,[{...p,rx:{}}],false):null;
  const sales=row?.now.ok&&row.next.ok?drmoney(row.now.amt)+' → '+drmoney(row.next.amt)+' ('+asPct(row.vsToday)+')':'매출 집계 대기';
  return `<p>${stamp(p.date)} · ${esc(p.name)} · <b>${esc(k)}</b>　${sales}</p>`;
 });
 const got=pending.map(p=>{const k=p.products[0],row=ds.products[k]&&p.date<=ds.asof?dailyRow(k,p.date,[{...p,rx:{}}],false):null;return row?.now.ok&&row.next.ok?row.vsToday:null}).filter(finite);
 return `<details class="dr-pending"><summary>정식 집계 전 게시물 ${pending.length}건 · ${stamp(ds.asof)} 마감</summary><p>등록 대기 건은 비율과 CSV에서 제외합니다. 금액은 게시한 날 → 다음 날의 그 제품 전체 매출이에요.</p>${got.length?say('확인되는 '+got.length+'건 중 '+got.filter(v=>v>0).length+'건은 다음 날 매출이 더 많았어요.'):''}${entries.join('')}</details>`;
}
let loadedRows=[];
function loadDailyList(){
 const m=dr.q.trim().toLowerCase(),old=dr.old,rows=dailyRows(old);
 renderTrail();
 loadedRows=rows.filter(a=>(!dr.k||dr.k===a.k)&&[a.k,...a.list.flatMap(p=>[p.name,p.user,shortName(p)])].join(' ').toLowerCase().includes(m)&&
 (dr.filter==='all'||dr.filter==='rise'&&a.dayRise||dr.filter==='both'&&a.up||dr.filter==='signal'&&a.signal||dr.filter==='peak'&&a.peak||dr.filter==='kept'&&a.kept||dr.filter==='solo'&&!a.overlap&&a.single||dr.filter==='top'&&a.list.some(p=>measure(p,'views')>=100000)));
 const excluded=old&&previous?previous.posts.filter(p=>p.excluded):[];
 const box=$('daily-list');
 box.innerHTML=`<p class="dr-fine">제품·게시일 기준 ${loadedRows.length}건</p>
 <div class="dr-label"><span>제품 · 게시일 · 계정</span><span>7일 조회</span><span>당일→다음 날</span><span>평소 대비<br>다음 날¹</span><span>평소 대비<br>1~3일¹</span><span>평소 대비<br>1~7일¹</span><span>흐름</span></div>
 ${loadedRows.map(dailyMini).join('')||'<p>조건에 맞는 게시물이 없습니다.</p>'}
 ${excluded.map(p=>'<p class="dr-fine">'+stamp(p.date)+' '+esc(p.user)+' · '+esc(p.products.join(' · '))+' · 자사몰만 확인돼 입점몰 비교에서 제외했어요.</p>').join('')}`;
 for(const el of box.querySelectorAll('details.dr-entry')){
  if(dr.open===el.dataset.id){el.open=true;el.querySelector('.dr-detail').innerHTML=dailyDetail(loadedRows.find(x=>x.key===dr.open))}
  el.ontoggle=()=>{
   const key=el.dataset.id;
   if(el.open){
    dr.open=key;
    if(!el.querySelector('.dr-detail').childElementCount)el.querySelector('.dr-detail').innerHTML=dailyDetail(loadedRows.find(x=>x.key===key));
   }else if(key===dr.open)dr.open='';
   if(mode==='daily'&&el.isConnected)viewURL(true);
  };
 }
 foldDaily();
}
function mountDaily(){
 const old=dr.old,rows=dailyRows(old),series=old?previous:ds;
 const signal=rows.filter(a=>a.signal),kept=signal.filter(a=>a.kept);
 const names=Object.keys(series.products);
 if(!names.includes(dr.k))dr.k='';
 $('daily').innerHTML=`<section class="dr-over"><div class="dr-heading"><h3>게시 다음 날부터 매출이 달라졌을까?</h3><div class="dr-switch"><button data-era="0" aria-pressed="${!old}">이번 시즌 ${posts.length}건</button>${previous?'<button data-era="1" aria-pressed="'+old+'">이전 시즌 '+previous.posts.length+'건</button>':''}</div></div>
 ${(()=>{const n=rows.filter(a=>a.next.ok).length,r=rows.filter(a=>a.dayRise).length,u=rows.filter(a=>a.up).length,c=rows.filter(a=>a.comparable).length;return say('제품과 게시일로 묶은 '+countOf(n,r)+'은 다음 날 매출이 늘었어요. 평소와도 비교 가능한 '+countOf(c,u)+'은 당일과 평소를 모두 넘었어요.')})()}
 <div class="ms-stats">${stat('평소와 비교할 자료가 있는 날',rows.filter(a=>a.comparable).length+'개','나머지는 자료가 모자라요')+stat(old?'판매량까지 늘어난 날':'판매량도 늘고 상품군 상승률도 넘은 날',signal.length+'개','게시한 날·평소보다 많은 날 중')+stat('이후 3일 평균도 높았던 경우',kept.length+'개','이 중 3일 집계를 마친 '+signal.filter(a=>a.three.ok).length+'개 기준')+stat('당일 이하 · 평소 초과',rows.filter(a=>a.peak).length+'개','판매량'+(old?'':'·상품군')+' 조건도 충족')}</div>
 <details class="mx-details"><summary>평소와 비교한 기준과 다른 게시물</summary>
 <p>평소는 게시 전 2주의 같은 요일 평균입니다. 직전 14일 중 미판매가 5일 이상이거나 비교값이 없으면 평소와의 비교에서 제외합니다.</p>
 <p>다음 날은 매출이 게시 당일과 평소를 넘고 수량도 평소보다 많은 경우, 3일은 일평균 매출이 평소보다 높은 경우입니다. ${old?'지난 시즌은 상품군 자료가 없어요.':'두 기간 모두 같은 상품군보다 매출 증가율이 높아야 합니다.'} 3일 평균까지 오른 ${kept.length}개 중 ${kept.filter(a=>a.overlap).length}개는 전 14일~후 3일 같은 제품의 다른 게시가 겹쳐요.</p>
 <p>다른 게시물은 14일 전부터 3일 후까지 확인했어요. 같은 제품을 같은 날 소개하면 매출은 한 번만 세고, 여러 제품을 함께 소개하면 제품별로 분리합니다.</p></details>${old?'':pendingPosts()}</section>
 <div class="dr-filter"><select id="mt-dr-k" aria-label="제품별 게시일 제품 선택">${option('','제품 전체')+names.map(k=>option(k)).join('')}</select>
 <select id="mt-dr-filter" aria-label="매출 흐름 필터">${option('all','흐름 전체')+option('rise','당일 대비 상승')+option('both','당일·평소 모두 초과')+option('signal',old?'판매량도 상승':'판매량 증가·상품군 상승률 초과')+option('kept','다음 날·3일 평균 상승')+option('peak','당일 이하지만 평소보다 높음 · 수량 증가')+option('top','조회 10만 이상')+option('solo','단일 제품 · 다른 게시 없음')}</select>
 <input type="search" id="mt-dr-q" aria-label="제품 또는 계정 검색" placeholder="제품·크리에이터·계정 검색"><button data-dr-clear>초기화</button><button data-dr-csv>결과 CSV ↓</button></div>
 <p class="mt-read">¹ '당일→다음 날'은 게시한 날과 비교한 값, 'N건 겹침'은 같은 날 같은 제품 게시물 수예요.</p>
 <div id="mt-daily-list"></div>`;
 for(const [key,event] of [['k','change'],['q','input'],['filter','change']]){
  const el=$('dr-'+key);el.value=dr[key];
  el['on'+event]=()=>{dr[key]=el.value;dr.open='';loadDailyList();viewURL(key==='q')};
 }
 loadDailyList();
}
function dlResponse(){
 const csv=[['게시일','제품','계정','7일 조회','24시간 조회','7일 저장+공유','공통 5채널 1~3일 %','공통 5채널 1~7일 %','반응 구간 포함 지표','같은 제품 다른 게시 겹침(전 14일~후 3일)','게시일 매출','다음 날 매출','당일 대비 %','다음 날 같은 요일 대비 %','게시 전 14일 매출 합계','게시일부터 14일 매출 합계','전 2주 → 후 2주 증감 %','다음 날 판매량 증감 %','다음 날 같은 상품군의 다른 제품 매출 증감률 %','이후 1~3일 %','이후 1~7일 %','이후 8~14일 %','해석','추가 확인','비교 대상']];
 for(const a of loadedRows){const w=twoWeeks([a],a.dt,a.old);csv.push([a.dt,a.k,a.list.map(p=>p.user).join(' / '),a.validViews,!a.old&&a.list.length===1?measure(a.list[0],'early'):null,!a.old&&a.list.length===1?measure(a.list[0],'reactions'):null,a.three.commonPct,a.week.commonPct,a.single&&!a.sparseCommon&&finite(a.three.commonPct)?[['views','7일 조회'],['early','24시간 조회'],['reactions','7일 저장·공유']].filter(([key])=>(key==='views'||!a.old)&&finite(measure(a.list[0],key))).map(row=>row[1]).join(' / '):'',a.overlap?'있음':'없음',a.now.amt,a.next.amt,a.vsToday,a.next.amtPct,w.pre,w.post,w.pct,a.next.qtyPct,a.next.peerPct,a.three.amtPct,a.week.amtPct,a.second.amtPct,a.status,a.old?a.list.map(priorRemark).join(' / '):nearEvents(a,date(a.dt,1)),a.old?'비교 없음':peerFor(a.k)])}
 const fmt=v=>{const s=typeof v==='number'?String(+v.toFixed(2)):String(v??'');return '"'+(typeof v==='string'&&/^[=+@-]/.test(s)?"'":'')+s.replace(/"/g,'""')+'"'};
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff'+csv.map(r=>r.map(fmt).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 link.download='착한구두_게시다음날_'+(dr.old?'이전':'이번')+'시즌.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),6000);
}



// A fixed seven-day reach is comparable across uploads. Later snapshots are a separate reference.
function reachComparison(rows){
 const eligible=rows.filter(a=>a.single);
 const weekly=eligible.filter(a=>finite(a.validViews)&&a.validViews>=100000)
  .sort((a,b)=>b.validViews-a.validViews);
 const latest=a=>a.list[0].rx.latest;
 const added=eligible.filter(a=>(!finite(a.validViews)||a.validViews<100000)&&finite(latest(a))&&latest(a)>=100000)
  .sort((a,b)=>latest(b)-latest(a));
 if(!weekly.length&&!added.length)return '';
 const buckets=previous?groupsFor(rows,'views'):[];
 const high=buckets.at(-1),below=buckets.slice(0,-1);
 const n=sum(below.map(b=>b.n)),up=sum(below.map(b=>b.rise));
 const pct=(x,t)=>Math.round(100*x/t)+'%';
 const countLabel=(x,t)=>riseOf(t,x);
 const sameScope=high?.n&&n?`<div class="rc-summary">
  <strong>두 시즌 공통 5개 채널 · 다음 날부터 3일 평균 매출이 평소보다 오른 비율</strong>
  ${say(versus('10만 회 이상',high,'미만',{n,rise:up},'조회수가 높을수록'))}
  ${barChart([[high.rise,high.n,'7일 조회 10만 회 이상'],[up,n,'7일 조회 10만 회 미만']].map(([x,t,label])=>barRow(label,'<span>'+countLabel(x,t)+'</span><strong>'+pct(x,t)+'</strong>',100*x/t)))}
  </div>`:'';
 const views=v=>finite(v)?num(v):'—';
 const row=a=>{
  const p=a.list[0],before=rowsOf(a,-14,14),missing=before.filter(d=>d.amt===0).length;
  const sale=s=>!s.ok?'—':a.sparse?drmoney(s.amt):drPct(s.amtPct);
  const basis=a.sparse?`<span class="rc-warning">${missing>=5?'게시 전 14일 중 '+missing+'일 미판매':'게시 전 기준 부족'} · 직전 일평균 ${drmoney(mean(before,'amt'))}</span>`:'';
  const title=shortName(p);
  return `<button type="button" data-observe="${esc(a.key)}" data-old="${+a.old}">
   <span class="rc-id"><b>${esc(a.k)}</b>　${esc(title)} <span>· ${stamp(a.dt)}</span></span>
   <span class="rc-reach"><span>7일 조회 </span>${views(a.validViews)}</span>
   <span class="rc-total"><span>누적 조회 </span>${views(latest(a))}</span>
   ${[a.next,a.three,a.week].map((s,i)=>`<span class="rc-sale"><span>${a.sparse?'일평균 매출':'평소 대비'}<br>${['다음 날','1~3일','1~7일'][i]}</span>${sale(s)}</span>`).join('')}
   ${basis}</button>`;
 };
 const table=(list,kind)=>`<div class="rc-table" data-reach="${kind}"><div aria-hidden="true"><span>제품 · 크리에이터</span><span>7일 조회</span><span>누적 조회</span><span>평소 대비<br>다음 날</span><span>평소 대비<br>1~3일</span><span>평소 대비<br>1~7일</span></div>${list.map(row).join('')}</div>`;
 const tableRead=(list,head,tail)=>{
  const ok=list.filter(a=>a.three.ok&&!a.sparse),more=ok.filter(a=>a.three.amtPct>0).length;
  return say(head+' '+list.length+'건 중 '+(ok.length<list.length?'비교 가능한 '+ok.length+'건에서 ':'')+more+'건은 게시 후 3일 매출이 평소보다 많았어요'+(tail||'')+'.'+thin(ok.length));
 };
 return `<section class="rc-panel"><h3>조회수 10만 이상, 매출도 올랐을까요?</h3>
 ${sameScope}<p>아래 게시물은 이번 시즌 7개, 지난 시즌 5개 채널 기준이에요.</p>
 ${weekly.length?`<h4>7일 조회 10만 이상 · ${weekly.length}건</h4>${tableRead(weekly,'7일 조회 10만 회를 넘긴')}${table(weekly,'week')}`:''}
 ${added.length?`<h4>누적 조회 10만 이상 · 추가 ${added.length}건</h4>${tableRead(added,'나중에 10만을 넘긴','(집계 기간은 제각각)')}${table(added,'latest')}`:''}
 ${calcBox(`<p>${sameScope?'위 비율은 두 시즌 공통 5개 채널에서 단일 제품 게시물을 비교했어요. ':''}증감률은 제품별 일평균 매출을 평소와 비교한 값이에요. 평소는 직전 두 주의 같은 요일입니다. 이번 시즌은 7개, 지난 시즌은 5개 채널입니다.${[...weekly,...added].some(a=>a.sparse)?' 평소 자료가 부족한 제품은 증감률 대신 일평균 매출 금액을 적었어요.':''}</p><p>추가 사례는 7일 조회가 10만 미만이거나 미확인인 게시물이에요. ‘—’는 수치 미확인입니다.</p>`)}</section>`;
}

function drLinks(ps,only){
 return '<div class="dr-links">'+ps.flatMap(p=>p.products.filter(k=>!only||only===k).map(k=>linkedDay({key:p.date+'|'+k,old:false},stamp(p.date)+' '+k+' · '+shortName(p)+' 다음 날 비교'))).join(' ')+'</div>';
}
function drNav(){
 root.addEventListener('click',e=>{
  const t=e.target.closest('button')?.dataset;if(!t)return;
  if(t.band){const seen=[...$('dr-bands').querySelectorAll('details')].map(d=>d.open);dr.metric=t.band;$('dr-bands').innerHTML=drBuckets();$('dr-bands').querySelectorAll('details').forEach((d,i)=>d.open=!!seen[i]);return}
  if(t.drCsv!=null){dlResponse();return}
  if(t.observe||t.dailyHome!=null||t.era!=null||t.drClear!=null){
   if(t.observe||t.dailyHome!=null)leaveMark('daily');
   const old=t.drClear!=null?dr.old:!!previous&&(t.old==='1'||t.era==='1');
   Object.assign(dr,{old,k:'',q:'',filter:'all',open:t.observe||''});
   if(dr.open)dr.k=dr.open.split('|')[1];
   switchView('daily');
   (dr.open?$('daily-list').querySelector('[open]'):null)?.scrollIntoView({block:'start'});
   if(!dr.open)$('modes').scrollIntoView({block:'start'});
  }
 });
}


function initSummary(){
 const count=k=>overview.filter(a=>a.kind===k).length;
 const clean=posts.filter(p=>standalone(p.check));
 const done=overview.filter(a=>a.n===14),pending=count('wait')+count('weak');
 const up=overview.filter(a=>a.kind==='up'),down=overview.filter(a=>a.kind==='down');
 const names=arr=>arr.map(a=>esc(a.k)+' '+dayRange(a.m.l,a.m.r)+(a.n<14?'(잠정)':'')).join(' · ')||'없음';

 $('summary').innerHTML=`<section class="mi-panel" id="mt-impact"></section>
 <div class="mi-title mi-other"><h3>이번 시즌 · 제품별 게시 구간</h3></div>
 <details class="ms-box ms-overall"><summary>마지막 게시 이후의 경향과 판정 기준</summary>
 <div class="ms-line"><h3>매출·수량·상품군 대비 모두 상승한 구간 ${up.length}개</h3><span>전체 ${countOf(overview.length,done.length,'구간')}에서 게시 후 14일 집계 완료</span></div>
 <p>여러 기준에서 상승　<b>${names(up)}</b></p><p>여러 기준에서 하락　<b>${names(down)}</b></p>
 <div class="ms-stats">${stat('기준별 차이',count('mixed')+'구간','매출·수량·상품군 등')+stat('집계 중 또는 기준 부족',pending+'구간','7일 미만 '+count('wait')+'구간 · 기준 부족 '+count('weak')+'구간')+stat('다른 게시 포함',overview.filter(overlaps).length+'구간','위 집계와 중복')+stat('단독 비교 가능 게시물',clean.length+'건','단일 제품 게시물')}</div>
 <p>같은 제품의 다른 게시가 있어도 매출 변화는 표시합니다. 여러 게시물의 매출은 중복될 수 있어 합산하지 않습니다.</p>
 ${associationNote()}
 <details><summary>상승·하락을 판단한 기준</summary>
 <p>같은 제품의 게시가 7일 이상 끊기면 다음 구간으로 나눕니다. 게시물별은 게시일 포함 최대 14일의 일평균을 직전 14일과 비교합니다. 저장·공유는 게시 7일 시점의 콘텐츠 기록입니다.</p>
 <p>첫 게시 전 14일과 마지막 게시 다음 날부터 최대 14일의 일평균을 비교합니다. 7일 미만은 관찰 중, 7~13일은 잠정입니다. 게시물별은 게시일을 포함해 14일이 끝나야 판정합니다. 기준 기간에 판매 없는 날이 5일 이상이거나 비교값이 부족하면 보류합니다.</p>
 <p>매출·수량·상품군 대비·요일 비교·최고일 제외 결과까지 방향이 같고 비교일의 절반 넘게 같은 방향일 때 ‘여러 기준에서 상승·하락’으로 분류합니다. 조건이 엇갈리면 ‘기준별 차이’로 분류합니다. 각 상품군 집계에서 추적 제품과 샌더슨은 제외했어요.</p>
 <p>단독 비교는 단일 제품·전후 구간 내 다른 동일 제품 게시 없음·14일 완료·비교 기준 충족입니다. 광고·행사·재고·기온은 별도로 확인하세요.</p></details>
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
  if(t.msDay!=null||t.msProduct!=null)leaveMark('product');
  else if(t.msPosts!=null||t.msPost!=null)leaveMark('posts');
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
 $('sfilter').innerHTML=option('all','비교 조건 전체')+(byPost?option('clean','단독 비교 가능'):'')+Object.entries(trendLabels).filter(([k])=>byPost||!['multi'].includes(k)).map(([k,t])=>option(k,t)).join('');
 $('sfilter').value=overviewFilter;
 const groupMatch=g=>overviewGroup==='전체'||g===overviewGroup;
 const source=byPost?posts.map(p=>p.check).sort((a,b)=>b.p.date.localeCompare(a.p.date)):seasonalRows(corr?'':$('month').value);
 const rows=source.filter(a=>{
  const items=byPost?[a.p]:a.m.events;
  return groupMatch(byPost?a.p.group:a.group)&&(overviewFilter==='all'||a.kind===overviewFilter||
   (overviewFilter==='clean'&&standalone(a))||(overviewFilter==='overlap'&&overlaps(a)))&&items.some(p=>[byPost?p.product:a.k,p.user,p.name].join(' ').toLowerCase().includes(overviewNeedle));
 });
 const cols=corr?['제품','비교일 중 게시일','당일','+1일','+2일','+3일']:byPost?['계정 · 제품','매출 흐름','7일 조회·저장·공유','일매출 증감률','상품군 대비 차이','집계']:['제품 · 게시 구간','매출 흐름','게시 중 매출 증감률','게시 후 매출 증감률','상품군 대비 차이','수량 증감률'];
 const cell=(v,sub='',cl='')=>`<span class="${cl}">${v}${sub?'<small>'+esc(sub)+'</small>':''}</span>`;
 const percent=(v,sub='')=>cell(asPct(v),sub,cls(v));
 const ended=rows.filter(a=>a.n===14&&finite(a.change)),note=corr?'':byPost?'14일이 끝난 '+ended.length+'건 중 '+ended.filter(a=>a.change>0).length+'건이 게시 전보다 늘었어요(14일 전 값은 잠정).':rows.length+'구간 중 '+rows.filter(a=>a.kind==='up').length+'구간이 \'상승\'(매출·수량·상품군 비교 모두)이에요.';
 const able=rows.filter(a=>a.corr?.enough&&finite(a.corr.raw[0])),strong=able.filter(a=>a.corr.raw[0]>=.3).length;
 const corrNote=corr?(able.length?'계산 가능한 '+able.length+'구간 중 게시 당일에 게시 수와 매출이 함께 늘어난 건 '+strong+'구간이에요.':'게시 수와 매출이 함께 움직였는지 볼 자료가 부족해요.'):'';
 const counts=byPost||corr?'':`<div class="ms-counts">${['up','down','mixed','wait','weak'].map(k=>badge(k,trendLabels[k]+' '+rows.filter(a=>a.kind===k).length+'구간')).join('')}</div>`;
 $('sbody').innerHTML=counts+(corr?rxCorrelation(engagementPairs(rxMode).filter(d=>groupMatch(d.group)))+'<h3 class="ms-sub">게시 건수와 일매출의 관계</h3>':'')+
 `<p class="ms-intro">${rows.length}${byPost?'건':'구간'}</p>${say(corr?corrNote:note)}
 <div class="ms-row ms-head">${cols.map(c=>cell(c)).join('')}</div>`+rows.map(a=>{
  const {p,m,k}=a;
  const id=byPost?cell(esc(p.user),stamp(p.date)+' · '+p.product):cell(esc(k),dayRange(m.l,m.r)+' · '+m.events.length+'건');
  const tag=cell(observedBadge(a),summaryTag(a)+(overlaps(a)?' · 다른 게시 포함':''),'ms-outcome');
  const gap=cell(deltaPP(a.gap),finite(a.peer)?peerFor(a.k)+' '+diff(a.peer):'',cls(a.gap));
  const content=corr?cell(daysOf(a.corr.count,a.corr.n)+' 게시',a.corr.enough?'매출 · '+peerFor(a.k)+' 대비':'표본 부족')+a.corr.raw.map((v,i)=>cell(rho(v),rho(a.corr.rel[i]),cls(Math.round(v*100)))).join(''):
    byPost?tag+cell(metricLabel(measure(p,'views')),reactionPair(p.rx)+(p.rx.late?' · 확인 필요':''))+percent(a.change)+gap+cell(daysOf(a.n)):
    tag+percent(a.start)+percent(a.change,daysOf(a.n))+gap+percent(a.qty);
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
// A post stays on one line. A product range starts after seven empty days.
const ledgerDefaults=()=>({q:'',pick:'',old:false,order:'recent',item:'',team:''});
const desks={feed:ledgerDefaults(),ranges:ledgerDefaults()};
const inLedger=()=>Object.hasOwn(desks,mode);
let ledgerRows=[],restoring=false;
const ledgerAmount=n=>finite(n)?won(n):'—';
const ledgerCount=n=>finite(n)?num(n):'—';
const norm=t=>String(t??'').toLowerCase().replace(/\s/g,'');
const ledgerName=p=>shortName(p)||p.user;
const searchFields=p=>[p.user,p.name,ledgerName(p),p.team,...p.products].join(' ');
// 게시 전 14일 합계와 게시일부터 14일(d0~d13) 합계. 매출은 '게시 당일·다음 날'과 같은 일자별 값을 쓴다.
function twoWeeks(rows,dt,old){
 const n=old?14:Math.max(0,Math.min(14,index(ds.asof,dt)+1));
 const total=i=>{
  const v=rows.map(a=>{const d=rowsOf(a,i,14).map(x=>x.amt);return d.every(finite)?sum(d):null});
  return v.length&&v.every(finite)?sum(v):null;
 };
 const pre=total(-14),post=n===14?total(0):null;
 return {n,pre,post,pct:rows.every(a=>!a.sparse)?pctBetween(pre,post):null};
}
function ledgerSource(){
 const {old}=desks[mode];
 if(mode==='ranges')return overview.map(a=>{
  const m=a.m,[pre,during,after]=m.segments;
  return {a,m,k:a.k,dt:m.l,end:m.r,key:a.k+'|'+m.l,terms:norm([a.k,categoryFor(a.k),...m.events.flatMap(p=>[p.user,p.name,ledgerName(p)])].join(' ')),
   pre:pre.mean,during:during.mean,after:after.mean,change:a.change,peer:a.peer,qty:a.qty,day:after.n};
 });
 const dates=new Map(dailyRows(old).map(a=>[a.key,a]));
 return (old?previous.posts:posts).map(p=>{
  const rows=p.products.map(k=>dates.get(p.date+'|'+k)).filter(a=>a?.list.includes(p));
  const total=f=>{
   const v=rows.map(f);
   return v.length&&v.length===p.products.length&&v.every(finite)?sum(v):null;
  };
  const now=total(a=>a.now.amt),next=total(a=>a.next.amt),base=total(a=>a.next.amtRef);
  const good=rows.every(a=>!a.sparse)&&finite(base)&&base>0;
  const weeks=twoWeeks(rows.length===p.products.length?rows:[],p.date,old);
  const view=measure(p,'views'),single=p.products.length===1&&rows.length===1;
  return {p,rows,old,dt:p.date,key:mediaId(p.url)||p.url,k:p.products.join(' · '),terms:norm(searchFields(p)+' '+(old?'':p.products.map(categoryFor).join(' '))),view,
   save:p.rx.late?null:p.rx.saves,share:p.rx.late?null:p.rx.shares,now,next,base,good,total,change:pctBetween(now,next),
   normal:good?pctBetween(base,next):null,weeks,two:weeks.pct,peer:single?rows[0].next.peerPct:null,
   overlap:rows.some(a=>a.overlap),multi:p.products.length>1};
 });
}
function ledgerFacts(r){
 const end=r.m?r.m.segments[2].end||r.end:date(r.dt,1),keys=r.m?[r.k]:r.p.products;
 const ev=promotions(keys,r.dt,end,!!r.old),ads=r.old?[]:[...posts,...extra].filter(p=>p.products.some(k=>keys.includes(k))&&timeFor(p).ad>=r.dt&&timeFor(p).ad<=end);
 const stock=[];
 if(!r.old)for(const k of keys)stockNames.forEach((label,j)=>{
  const dates=Array.from({length:index(end,r.dt)+1},(_,i)=>date(r.dt,i)).filter(d=>stockAt(k,d,j)?.half);
  if(dates.length)stock.push(k+' '+label+' '+stamp(dates[0])+(dates.length>1?' 등 '+dates.length+'일':''));
 });
 const flags=[];
 if(r.p?.excluded)flags.push('자사몰만');
 else{
  if(r.m&&r.day<14)flags.push(r.day?r.day+'일 잠정':'집계 전');
  if(r.p&&!finite(r.next))flags.push('집계 전');
  if((r.p&&!r.good)||r.a?.kind==='weak'||r.a?.zeros>=5)flags.push('기준 부족');
  if(r.p?.recorded)flags.push('금액 갱신');
  if(r.multi)flags.push('합산');
  if(ads.length)flags.push('광고');
  if(stock.length)flags.push('재고');
  if(r.overlap||r.a?.side||r.a?.untracked?.length)flags.push('다른 게시');
  if(ev.length)flags.push('행사');
 }
 return {ev,ads,stock,flags,end};
}
const ledgerColumns={
 feed:[['dt','게시일'],['k','제품 · 크리에이터'],['view','7일 조회'],['save','7일 저장'],['share','7일 공유'],['now','게시 당일'],['next','다음 날'],['change','당일 대비'],['normal','전 2주 같은 요일 대비'],['two','전 2주 → 후 2주 매출'],['peer','같은 상품군(비교)'],['flags','참고']],
 ranges:[['dt','게시 구간'],['k','제품 · 게시물'],['pre','직전 14일'],['during','게시 중'],['after','게시 후'],['change','직전 대비'],['peer','같은 상품군(비교)'],['qty','판매량 증감'],['flags','참고']]
};
const ledgerFields=()=>ledgerColumns[mode].filter(([k])=>!desks[mode].old||!['save','share','peer'].includes(k));
function ledgerDraw(){
 const el=$('ledger'),ranges=mode==='ranges',d=desks[mode],fields=ledgerFields();
 const choices=[['','전체 보기'],...(ranges?[['full','14일 완료'],['part','집계 중']]:[['viral','조회 10만 이상'],['seen','조회수 확인'],['normal','당일·평소 모두 초과'],['single','단일 제품']]),['rise',ranges?'게시 후 매출 상승':'다음 날 상승'],['stock','재고 주의'],['revised','금액 갱신']].filter(([k])=>!(k==='revised'&&(ranges||d.old)||k==='stock'&&d.old));
 const order=[['recent','최신순'],['early','오래된순'],...fields.slice(1,-1).flatMap(([k,t])=>[[k,t+(k==='k'?' 이름순':' 높은순')],...(k==='k'?[]:[['-'+k,t+' 낮은순']])])];
 const opts=a=>a.map(([k,t])=>option(k,t)).join('');
 el.innerHTML=`<div class="ld-tools${ranges?' ld-small':d.old?' ld-past':''}">
  <label class="ld-search"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg><input id="mt-find" type="search" placeholder="제품명, 크리에이터, 계정 검색" aria-label="제품명, 크리에이터, 계정 검색"></label>
  ${!ranges&&previous?'<select id="mt-season" aria-label="시즌 선택"><option value="now">이번 시즌</option><option value="old">지난 시즌</option></select>':''}
  <select id="mt-only" aria-label="조회수 및 매출 필터">${opts(choices)}</select>
  ${!ranges&&!d.old?'<select id="mt-who" aria-label="담당자 선택">'+opts([['','담당 전체'],...Array.from(new Set(posts.map(p=>p.team))).map(x=>[x,x])])+'</select>':''}
  <select id="mt-order" aria-label="정렬 기준">${opts(order)}</select>
  <button type="button" data-ld-reset>초기화</button></div>
  <div class="ld-meta"><b id="mt-number" aria-live="polite"></b><span>${ranges?'이번 시즌 · 일평균 매출 · 게시 전후 최대 14일 비교':(d.old?'지난 시즌 5개':'이번 시즌 7개')+' 채널 · 평소는 직전 2주 같은 요일 평균'}</span><button type="button" data-ld-how aria-expanded="false">비교 기준 ⓘ</button></div>${ranges?'':'<details id="mt-cover" class="calc"><summary>확인된 수치</summary><p></p></details>'}
  <div id="mt-how" hidden>${ranges?'같은 제품의 게시가 7일 이상 끊기면 구간을 나눴어요. 게시 중은 첫 게시일부터 마지막 게시일까지예요. 매출과 판매량 증감률은 마지막 게시 다음 날부터 최대 14일간의 일평균을 직전 14일과 비교했어요.':'게시물 하나가 한 줄이에요. 당일 대비와 전 2주 같은 요일 대비는 모두 다음 날 매출 기준이에요. 전 2주 → 후 2주 매출은 게시 전 14일 합계와 게시일부터 14일 합계를 비교해요. 여러 제품을 소개한 게시물은 매출만 합산해요. 같은 날 같은 제품의 매출은 여러 줄에 표시될 수 있어 더하면 중복돼요. 조회·저장·공유는 게시 후 7일 수치예요.'}
  <p>${d.old?'지난 시즌은 비교 상품군과 저장·공유 기록이 없어요.':'같은 상품군(비교)은 이 제품의 성과가 아니라 비교용이에요. 같은 분류에서 추적 제품과 샌더슨을 뺀 뒤 나머지 제품의 매출을 합쳐 계산해요.  시트의 기존 일반 부츠를 품번에 따라 앵클과 롱으로 나누고 방한화도 따로 봐요.'} ‘—’는 미확인 또는 비교 불가예요. ${ranges?'':'평소 비교는 직전 14일 중 판매가 없는 날이 5일 이상이면 생략해요.'}</p>
  <p>${(d.old?previous:ds).channels.map(esc).join(' · ')}. 행사·광고·재고 기록은 일부 채널에서만 확인돼요. 매출 변화만으로 게시물의 효과를 확정할 수 없어요.</p>${d.old?'':pendingPosts()}</div>
  <div id="mt-lines" class="${ranges?'ld-ranges':d.old?'ld-old':'ld-feed'}"></div>`;
 $('find').value=d.q;
 if($('season'))$('season').value=d.old?'old':'now';
 for(const [id,k] of [['only','pick'],['who','team'],['order','order']]){
  const select=$(id);
  if(!select){d[k]='';continue}
  select.value=d[k];if(select.selectedIndex<0){select.selectedIndex=0;d[k]=select.value}
 }
 ledgerRows=ledgerSource();
 ledgerRows.forEach(r=>r.facts=ledgerFacts(r));
 ledgerList();
}
function ledgerList(){
 const d=desks[mode],ranges=mode==='ranges',columns=ledgerFields().filter(([k])=>!['view','save','share'].includes(k)),{pick,order}=d;
 const words=d.q.toLowerCase().split(/\s+/).filter(Boolean);
 const shown=ledgerRows.filter(r=>words.every(word=>r.terms.includes(word))&&(!d.team||r.p?.team===d.team)&&(
  !pick||pick==='full'&&r.day===14||pick==='part'&&r.day<14||pick==='viral'&&r.view>=100000||pick==='seen'&&finite(r.view)||
  pick==='normal'&&r.next>r.now&&r.normal>0||pick==='single'&&!r.multi||pick==='rise'&&(ranges?r.after>r.pre:r.next>r.now)||
  pick==='stock'&&r.facts.stock.length||pick==='revised'&&r.p?.recorded));
 const asc=order.startsWith('-'),key=order.replace(/^-/,'');
 shown.sort((a,b)=>(key==='k'?a.k.localeCompare(b.k,'ko'):key==='early'?a.dt.localeCompare(b.dt):key==='recent'?0:
  Number(!finite(a[key]))-Number(!finite(b[key]))||(finite(a[key])&&finite(b[key])?(b[key]-a[key])*(asc?-1:1):0))||b.dt.localeCompare(a.dt));
 if(!shown.some(r=>r.key===d.item))d.item='';
 const count=ranges?new Set(shown.map(r=>r.k)).size+'개 제품 · '+shown.length+'구간':'게시물 '+shown.length+'건';
 $('number').textContent=count+(shown.length!==ledgerRows.length?' / 전체 '+ledgerRows.length+(ranges?'구간':'건'):'');
 if($('cover')){
  const seen=k=>shown.filter(r=>finite(r[k])).length+'/'+shown.length;
  $('cover').hidden=!shown.length;
  $('cover').lastElementChild.textContent='7일 조회 '+seen('view')+(d.old?'':' · 7일 저장 '+seen('save')+' · 7일 공유 '+seen('share'))+(d.old?'':'　게시 7일째에 잰 수치가 없으면 ‘—’예요.');
 }
 const header=columns.map(([k,t])=>{
  const dateCol=k==='dt',active=dateCol?['recent','early'].includes(order):key===k;
  const sort=dateCol?(order==='recent'?'early':'recent'):k==='k'?k:order===k?'-'+k:k;
  return k==='flags'?'<span>참고</span>':`<button type="button" data-lsort="${sort}" class="${active?'is-sort':''}">${t}${active?(order==='early'||asc?' ↑':' ↓'):''}</button>`;
 }).join('');
 $('lines').innerHTML=shown.length?'<div class="ld-grid ld-top">'+header+'</div>'+shown.map(r=>{
  const opened=r.key===d.item;
  const cells=columns.map(([k,label])=>{
   const v=r[k];
   let content='';
   if(k==='dt')content=(ranges?dayRange(r.dt,r.end):stamp(r.dt));
   else if(k==='k')content=`<b>${esc(r.k)}</b><small>${ranges?r.m.events.length+'건 · '+esc(categoryFor(r.k)):esc(ledgerName(r.p))}</small>`;
   else if(k==='flags')content=r.facts.flags.length?r.facts.flags.slice(0,2).map(flagChip).join('')+(r.facts.flags.length>2?'<span>+'+(r.facts.flags.length-2)+'</span>':''):'';
   else if(k==='two'){
    const w=r.weeks,m=n=>man(n).replace(/원$/,'');
    content=r.p.excluded?'—':w.n<14?'집계 중 ('+w.n+'/14일)':finite(v)?tint(v,signed(v))+`<span><span>전 ${m(w.pre)}</span> <span>→ 후 ${m(w.post)} 원</span></span>`:'—';
   }
   else if(['change','normal','peer','qty'].includes(k)){
    content=finite(v)?k==='peer'?peerTint(v):tint(v,signed(v)):k==='change'&&(ranges?r.pre:r.now)===0&&(ranges?r.after:r.next)>0?'신규':'—';
    if(k==='peer'&&finite(v))content+='<small>'+esc(peerFor(r.k))+'</small>';
   }else content=ledgerAmount(v);
   return `<span class="ld-${k}" data-field="${label}">${content}</span>`;
  }).join('');
  return `<div class="ld-entry"><button type="button" class="ld-grid ld-line" data-lrow="${esc(r.key)}" aria-expanded="${opened}">${cells}<i aria-hidden="true"></i></button>${opened?ledgerDetail(r):''}</div>`;
 }).join(''):'<div class="ld-none">조건에 맞는 결과가 없어요. <button type="button" data-ld-reset>필터 초기화</button></div>';
 // 주소로 연 게시물이 접힌 자리에 있으면 접지 않고, 이후에도 펼친 상태를 지킨다.
 if(d.item&&shown.findIndex(r=>r.key===d.item)>=20)fullList.lines=true;
 foldList('lines',d.q||d.pick||d.team);
}
function ledgerPlot(r){
 const days=r.m?r.m.days.map(x=>({dt:x.dt,n:x.total,zone:x.zone,posted:!!x.events.length})):
  Array.from({length:29},(_,j)=>({dt:date(r.dt,j-14),n:r.total(a=>a.day(j-14).amt),zone:j<14?0:j===14?1:2,posted:j===14||r.rows.some(a=>a.others.some(p=>p.date===date(r.dt,j-14)))}));
 const peak=Math.max(1,...days.map(d=>d.n||0));
 const bar=d=>`<button type="button" data-bar="${stamp(d.dt)} · ${finite(d.n)?won(d.n):'집계 전'}${d.posted?' · 게시일':''}" class="ld-bar ld-z${d.zone}${finite(d.n)?'':' ld-miss'}" aria-label="${stamp(d.dt)} ${ledgerAmount(d.n)}${d.posted?' 게시일':''}"><i style="height:${finite(d.n)?Math.max(d.n?2:0,100*d.n/peak):0}%">${d.posted?'<b></b>':''}</i></button>`;
 const focus=days[14];
 return `<div class="ld-chart">
 <div class="ld-cap"><b>일별 매출</b><span>● 게시일</span><output>${stamp(focus.dt)} · ${ledgerAmount(focus.n)} · 게시일</output></div>
 <div class="ld-bars">${days.map(bar).join('')}</div>
 <div class="ld-axis"><span>${stamp(days[0].dt)}부터</span><b>${r.m?dayRange(r.dt,r.end):stamp(r.dt)} 게시</b><span>${stamp(days.at(-1).dt)}까지</span></div></div>`;
}
function ledgerDetail(r){
 const {m,p,rows,old,facts:f}=r,ranges=!!m;
 const pair=(t,n,v)=>`<div><span>${esc(t)}</span><b>${ledgerAmount(n)}</b>${finite(v)?tint(v,signed(v)):''}</div>`;
 const items=ranges?ds.channels.map((ch,i)=>[ch,m.segments[0].byChannel[i],m.segments[2].byChannel[i]]):old?[]:
  ds.channels.map((ch,i)=>[ch,r.total(a=>a.day(0).v?.[i]),r.total(a=>a.day(1).v?.[i])]);
 const valid=items.filter(([,a,b])=>finite(a)&&finite(b)).sort((a,b)=>b[2]-b[1]-(a[2]-a[1]));
 const channels=valid.filter(([,a,b])=>a||b).map(([ch,a,b])=>`<div><span>${esc(ch)}</span><span>${won(a)}</span><span>${won(b)}</span>${tint(b-a,(b>a?'+':'')+won(b-a))}</div>`).join('');
 const how=ranges?'게시 후 일평균 매출':'다음 날 매출';
 const delta=ranges?r.change:r.normal;
 const msg=finite(delta)?how+'이 '+(ranges?'게시 전보다':'평소보다')+' '+(Math.abs(delta)<.05?'비슷해요.':Math.abs(delta).toFixed(1)+'% '+(delta>0?'늘었어요.':'줄었어요.')):!finite(ranges?r.after:r.next)?'매출 집계 전이에요.':'비교할 기준 매출이 부족해요.';
 const ref=p?.recorded;
 const posted=ranges?m.events.map(x=>stamp(x.date)+' '+esc(ledgerName(x))).join(' · '):esc(p.user)+(timeFor(p).time?' · '+esc(timeFor(p).time)+'경':'');
 const extraPosts=ranges?[...m.days.filter(d=>d.zone!==1&&d.events.length).flatMap(d=>d.events),...extra.filter(x=>x.products.includes(r.k)&&x.date>=m.first&&x.date<=m.last)]:
  [...new Set(rows.flatMap(a=>[...a.list,...a.others].filter(x=>x!==p&&x.date<=date(r.dt,3))))];
 const links=ranges?periodButton(r.k,r.dt,'제품 상세 · 전후 2주')+m.events.map(x=>action('post',x.id,stamp(x.date)+' '+ledgerName(x))).join(''):
  rows.map(a=>linkedDay(a,a.k+' 일별 비교')).join('')+(!old?action('post',p.id,'게시물 상세 · 전후 2주'):'')+
  (/^https:\/\//.test(p.url)?`<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">원문 ↗</a>`:'');
 const badges=[];
 if(ranges&&r.day<14)badges.push('게시 후 '+r.day+'일만 집계된 잠정치예요. 줄무늬는 집계 전이에요.');
 if(r.multi)badges.push('한 게시물의 '+p.products.length+'개 제품 매출을 합쳤어요. 제품별 비교는 아래에서 열 수 있어요.');
 if(f.ads.length)badges.push('광고 첫 지출　'+f.ads.map(x=>stamp(timeFor(x).ad)+' '+esc(ledgerName(x))).join(' · '));
 if(extraPosts.length)badges.push('같은 제품의 다른 게시　'+extraPosts.map(x=>stamp(x.date)+' '+esc(ledgerName(x))).join(' · '));
 if(f.stock.length)badges.push('판매 옵션 절반 이상 재고 0　'+f.stock.map(esc).join(' · '));
 if(f.ev.length)badges.push('기간이 겹친 행사　'+[...new Set(f.ev.map(e=>esc(e[2]+' '+e[3])+' '+dayRange(e[0],e[1])))].join(' · '));
 if(old)badges.push('지난 시즌 기록　'+esc(priorRemark(p)));
 if(ref)badges.unshift(`<b>시트 마감 후 ${ref.revisions}일 매출 갱신</b>　직전 14일 합계 ${won(ref.pre)} → ${won(p.pre)} · 게시일부터 ${p.n}일 합계 ${won(ref.post)} → ${won(p.post)}`);
 const reach=ranges?[]:ledgerFields().filter(([k])=>['view','save','share'].includes(k));
 return `<div class="ld-detail">
 ${reach.length?'<p class="ld-reach">'+reach.map(([k,t])=>t+' <b>'+ledgerCount(r[k])+'</b>').join(' · ')+(reach.every(([k])=>finite(r[k]))?'':'　게시 7일째에 잰 수치가 없어요.')+'</p>':''}
 <div class="ld-caption"><strong>${p?.excluded?'자사몰 자료만 있어 입점몰 매출 비교에서 제외했어요.':msg}</strong><span>${posted}</span></div>
 ${p?.excluded?'':`<div class="ld-visual">${ledgerPlot(r)}
 <div class="ld-context">${ranges?
  pair('게시 전 14일 평균',r.pre)+pair('게시 중 '+m.span+'일 평균',r.during,r.a.start)+pair('게시 후 '+r.day+'일 평균',r.after,r.change):
  pair('게시 당일',r.now)+pair('다음 날',r.next,r.change)+pair('평소 같은 요일',r.good?r.base:null)}
 ${finite(r.peer)?`<div><span>${esc(peerFor(r.k))}${ranges?' · 직전 대비':' · 평소 대비'}</span>${peerTint(r.peer)}</div>`:''}
 ${!ranges&&rows.length===1&&finite(rows[0].now.qty)&&finite(rows[0].next.qty)?`<div><span>판매량</span><b>${num(rows[0].now.qty)}족 → ${num(rows[0].next.qty)}족</b></div>`:''}
 </div></div>`}
 ${channels?`<details class="ld-changes"><summary>채널별 ${ranges?'하루 평균':'당일과 다음 날'} 매출${valid[0][2]>valid[0][1]?' · '+esc(valid[0][0])+' +'+won(valid[0][2]-valid[0][1])+'로 가장 많이 증가':''}</summary><div><b>채널</b><b>${ranges?'직전':'당일'}</b><b>${ranges?'게시 후':'다음 날'}</b><b>증감</b></div>${channels}</details>`:''}
 ${badges.map(t=>'<p>'+t+'</p>').join('')}
 <div class="ld-links">${links}<button type="button" data-ld-close>접기 ↑</button></div></div>`;
}
function ledgerEvents(){
 const el=$('ledger');
 const peek=e=>{const b=e.target.closest('[data-bar]');if(b)b.closest('.ld-chart').querySelector('output').textContent=b.dataset.bar};
 el.addEventListener('pointerover',peek);el.addEventListener('focusin',peek);
 el.oninput=e=>{
  if(e.target!==$('find'))return;
  const d=desks[mode];d.q=e.target.value;d.item='';ledgerList();viewURL(true);
 };
 el.onchange=e=>{
  const d=desks[mode],v=e.target.value;
  if(e.target===$('find'))return;
  if(e.target===$('season')){desks[mode]={...ledgerDefaults(),q:d.q,old:v==='old'};ledgerDraw()}
  else{
   const k={'mt-only':'pick','mt-who':'team','mt-order':'order'}[e.target.id];if(!k)return;
   d[k]=v;d.item='';ledgerList();
  }
  viewURL();
 };
 el.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  const t=b.dataset,d=desks[mode];
  if(t.ldHow!=null){$('how').hidden=!$('how').hidden;b.setAttribute('aria-expanded',!$('how').hidden);return}
  if(t.bar){peek(e);return}
  if(t.ldReset!=null){desks[mode]=ledgerDefaults();ledgerDraw();$('find').focus({preventScroll:true})}
  else if(t.lsort){d.order=$('order').value=t.lsort;d.item='';ledgerList()}
  else if(t.lrow||t.ldClose!=null){
   const key=t.lrow||d.item,trigger=b.closest('.ld-entry').querySelector('.ld-line'),top=trigger.getBoundingClientRect().top;
   d.item=d.item===key?'':key;
   ledgerList();
   const row=$$('[data-lrow]').find(b=>b.dataset.lrow===key);
   row?.focus({preventScroll:true});
   if(row){
    const y=row.getBoundingClientRect().top;
    if(top<120||top>innerHeight*(narrow.matches ? .28 : .55))row.scrollIntoView({block:'start',behavior:'instant'});
    else if(Math.abs(y-top)>1)scrollBy({top:y-top,behavior:'instant'});
   }
  }else return;
  viewURL();
 };
}
function restoreMarket(qs,back=false){
 restoring=true;
 try{
  const target=qs.get('marketView'),selected=Object.hasOwn(ds.products,qs.get('product'));
  const afterPaint=el=>{if(el)requestAnimationFrame(()=>el.scrollIntoView({block:'start',behavior:'instant'}))};
  if(back)trail=[];
  if(selected)product=qs.get('product');
  low=qs.get('from');high=qs.get('to');
  if(target==='daily'){
   const old=!!previous&&qs.get('period')==='previous';
   const k=qs.get('product')||'',open=qs.get('openProduct')||k;
   const filter=['signal','kept','top','solo','rise','both','peak'].includes(qs.get('flow'))?qs.get('flow'):'all';
   Object.assign(dr,{old,k,q:qs.get('find')||'',open:open&&qs.get('on')?qs.get('on')+'|'+open:'',filter});
   switchView('daily',false);
   if(dr.open)afterPaint($('daily-list').querySelector('[open]'));
  }else if(target==='posts'){
   postProduct=$('postproduct').value=selected?product:'';
   scope=$('team').value=group='전체';onlyDone=$('done').checked=false;query=$('q').value='';sort=$('sort').value='recent';
   update(true);
   const pick=filtered.find(p=>(mediaId(p.url)||p.url)===qs.get('marketPost'));
   if(pick){showRest('list');choose(pick.id)}
   switchView('posts',false);
  }else if(target==='product'||selected&&!target&&(low||high))switchView('product',false);
  else if(qs.has('impact')||qs.has('marketList')||qs.has('marketMonth')||target==='summary'){
   if(back){
    Object.assign(ip,{focus:'first',metric:'views',season:'current',days:7});loadImpactState(qs);
    overviewType=['corr','posts'].includes(qs.get('marketList'))?qs.get('marketList'):'products';
    $('month').value=qs.get('marketMonth')||'';renderImpact();
   }
   switchView('summary',false);
  }else if(['quick','bands','reach','peers'].includes(target)){
   switchView('quick',false);
   const el=target==='bands'?$('dr-bands'):target==='reach'?root.querySelector('.rc-panel'):target==='peers'?$('peer-guide'):null;
   if(el){const fold=el.closest('details.ag-fold')||el;if(fold.tagName==='DETAILS')fold.open=true;afterPaint(fold)}
  }else{
   const to=target==='ranges'||selected&&!target?'ranges':'feed';
   desks[to]={q:qs.get('find')||(selected?product:''),pick:qs.get('only')||'',team:qs.get('who')||'',old:!!previous&&to==='feed'&&qs.get('period')==='previous',order:qs.get('order')||'recent',item:qs.get('item')||''};
   switchView(to,false);
   if(desks[to].item)afterPaint($('lines').querySelector('[aria-expanded=true]'));
  }
 }finally{restoring=false}
}
function ledgerInit(qs){
 ledgerEvents();
 window.addEventListener('popstate',()=>{
  if(location.hash==='#tab-market'&&ready)restoreMarket(new URLSearchParams(location.search),true);
 });
 restoreMarket(qs);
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
 const previousDate=new Date(Date.now()+9*3600000-86400000).toISOString().slice(0,10);
 root.innerHTML=`
 <div class="mt-head"><h2>3자채널 경향</h2>
 <div class="mt-date">이번 시즌 매출 <b>${stamp(ds.asof)}까지</b>${ds.asof<previousDate?' · 이후 집계 대기':''}</div></div>${previous?'':'<p class="mt-read">지난 시즌 자료를 불러오지 못해 비교를 숨겼어요.</p>'}
 <div id="mt-modes" hidden><button data-mview="feed">게시물별</button><button data-mview="ranges">제품별</button><button data-mview="quick">종합 분석</button></div>
 ${classGuide()}
 <section id="mt-ledger" hidden></section>
 <div id="mt-trail" hidden></div>
 <section id="mt-daily" hidden></section><section id="mt-quick" hidden></section><section id="mt-summary"  hidden></section><div id="mt-products" hidden></div><div id="mt-postview">
 <div class="mt-filters"><div id="mt-groups" aria-label="상품 구분">${['전체','일반','방한화','혼합'].map(k=>`<button data-group="${k}">${k} <b>${posts.filter(p=>k==='전체'||p.group===k).length}</b></button>`).join('')}</div>
 <div class="mt-tools"><select id="mt-postproduct" aria-label="게시물 제품 필터">${option('','제품 전체')+Object.keys(ds.products).map(k=>option(k)).join('')}</select><select id="mt-team" aria-label="담당">${option('전체','담당 전체')+option('양제현')+option('서울링크')}</select><input id="mt-q" type="search" placeholder="상품명, 계정, 이름 검색" aria-label="상품명, 계정, 이름 검색"></div></div>
 <section id="mt-focus">
 <div class="mt-pick"><div><span id="mt-kind"></span><select id="mt-pick" aria-label="게시물 선택"></select><a id="mt-link" target="_blank" rel="noopener noreferrer">원문 ↗</a></div><div><span id="mt-at"></span><button id="mt-prev" aria-label="이전 게시물">‹</button><button id="mt-next" aria-label="다음 게시물">›</button></div></div>
 <div id="mt-warning"></div><div id="mt-postbrief"></div>
 <div class="mt-duo">
 <article class="mt-plot">
 <p class="mt-read">초록 막대가 게시한 뒤의 하루 매출이에요.</p>
 <div id="mt-lead"></div>
 <div id="mt-sales"></div>
 <details class="ms-search"><summary>검색 관심도 참고 · 실제 검색 횟수 미연결</summary>${volumeNote()}<div class="mt-shead"><div><h3>네이버 검색지수</h3><span id="mt-sdiff"></span></div><select id="mt-key" aria-label="검색어 선택"></select></div>
 <div id="mt-shortcuts" aria-label="검색어 바로 선택"></div><div id="mt-search"></div>
 <div class="mt-fine" id="mt-source"></div></details>
 </article>
 <article class="mt-break"><h3>채널별 하루 평균 매출</h3><p class="mt-read">쇼핑몰별 게시 전·후 비교예요.</p><div id="mt-legend"></div><div id="mt-bars"></div></article>
 </div></section>
 <section class="mt-all"><div class="mt-lhead"><h3 id="mt-label"></h3><div><label><input id="mt-done" type="checkbox">14일 완료만</label>
 <select id="mt-sort" aria-label="정렬">${option('recent','게시일 최신순')+option('gain','매출 증가율순')+option('loss','매출 감소율순')+option('size','게시 후 매출순')}</select></div></div>
 <div id="mt-insight"></div><div id="mt-list"></div></section>
 </div><details class="mt-method"><summary>매출과 검색지수 집계 기준</summary>
 <p>씨그로에서 집계한 무신사, 지그재그 일반·직진, 에이블리, 29CM, W컨셉, 퀸잇 실결제액에서 취소·반품·회수를 제외했습니다. 12월 초부터 자료가 끊긴 카페24 일본몰과 카페24 퀸잇은 전 기간 제외했습니다.</p>
 <p>제품별은 첫 게시 직전 14일, 첫 게시부터 마지막 게시까지, 다음 날부터 14일로 나눕니다. 게시물이 없는 날도 포함하고 같은 날 매출은 한 번만 셉니다. 월을 선택하면 그 달의 첫 게시일과 마지막 게시일이 비교 기준입니다. 진행 중인 구간은 마감일까지의 일평균입니다.</p><p>게시물별은 게시 직전 14일과 게시일을 포함한 D+0~D+13을 비교합니다. 14일 미만은 관찰된 날의 일평균 증감률을 잠정 표시하고 누적액의 증감률은 비교하지 않습니다. 같은 상품의 여러 게시물은 매출이 겹칠 수 있습니다. 기온, 할인, 광고, 다른 게시물의 영향도 함께 반영됩니다.</p>
 <p>이번 시즌 단일 제품 게시물은 같은 날짜의 제품별 최신 매출과 수량을 사용합니다. 마감 당시와 다른 경우 게시물 상세에 기존 합계도 표시합니다. 복수 제품은 기존 합산 기준을 유지합니다.</p>
 <p>같은 제품의 게시가 7일 이상 끊기면 구간을 나눕니다. 서로 다른 구간의 전후 비교일은 겹칠 수 있어 매출을 더하지 않습니다. 자사몰 구매는 링크·할인코드로 확인한 금액입니다.</p>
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
 renderTrail();
 filtered=posts.filter(p=>(!postProduct||p.products.includes(postProduct))&&(group==='전체'||p.group===group)&&(scope==='전체'||p.team===scope)&&(!onlyDone||p.n===14)&&[p.user,p.name,p.product].join(' ').toLowerCase().includes(query))
 .sort((a,b)=>(sort==='size'?b.post-a.post:sort==='recent'?0:(a.change==null)-(b.change==null)||(a.change-b.change)*(sort==='gain'?-1:1))||b.date.localeCompare(a.date)||a.id-b.id);
 $$('[data-group]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.group===group));
 $('focus').hidden=!filtered.length;
 $('label').textContent='게시물별 비교 · '+filtered.length+'건';
 const done=filtered.filter(p=>p.n===14),single=done.filter(p=>p.products.length===1);
 const unique=[...new Map(single.map(p=>[p.date+'|'+p.product,p])).values()];
 const up=unique.filter(p=>p.post>p.pre).length,down=unique.filter(p=>p.post<p.pre).length;
 $('insight').textContent=filtered.length?`14일이 끝난 ${done.length}건(집계 중 ${filtered.length-done.length}건)을 같은 제품·날짜는 1건으로 세면 ${unique.length}건, ${up}건은 늘고 ${down}건은 줄었어요${unique.length-up-down?'(같음 '+(unique.length-up-down)+'건)':''}.`:'검색 조건에 맞는 게시물이 없습니다.';
 if(!filtered.length){$('list').innerHTML='';foldPosts();if(ready&&mode==='posts')viewURL();return}
 $('pick').innerHTML=filtered.map(p=>option(p.id,fmt(p.date)+'   '+p.name+'  ·  '+p.product)).join('');
 const choice=sort==='recent'&&!query?done[0]:filtered[0];
 sel=reset?choice||filtered[0]:sel&&filtered.includes(sel)?sel:choice||filtered[0];
 $('list').innerHTML='<div class="mt-tr mt-th"><span>게시일</span><span>크리에이터</span><span>상품군</span><span>직전 14일 합계</span><span>게시 후 합계</span><span>일평균 증감</span><span>매출 흐름</span></div>'+filtered.map(p=>{
  return `<button class="mt-tr" data-post="${p.id}"><span>${fmt(p.date)}<small>${p.team}</small></span><span>${esc(p.name)}<small>${esc(p.user)}</small></span><span>${esc(p.product)}<small>${p.group}</small></span><span>${won(p.pre)}</span><span>${won(p.post)}<small>${p.n?p.n+'일 합계':'집계 전'}</small></span><span class="${cls(p.n===14?p.change:p.check.change)}">${p.n===14?diff(p.change):asPct(p.check.change)+'<small>'+daysOf(p.n)+' 일평균</small>'}</span><span>${observedBadge(p.check)}${overlaps(p.check)?'<small>다른 게시 포함</small>':''}</span></button>`
 }).join('');
 foldPosts();
 choose(sel.id);
}
function choose(id){
 sel=posts[id];const p=sel;
 $('pick').value=id;$('kind').textContent=p.group;$('link').href=p.url;
 $('at').textContent=filtered.length+'건 중 '+(filtered.indexOf(p)+1)+'번째';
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
 if(inLedger()||mode==='daily'||mode==='summary'||mode==='quick')return;
 if(isProduct()&&!$('products').hidden){productPlot();return}
 if(!sel||root.hidden||$('focus').hidden)return;
 $$('[data-term]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.term===keyword));
 const p=sel,s=getSeries(p,keyword),count=s.filter(x=>x!=null).length,pre=avg(s.slice(0,14)),post=avg(s.slice(14,14+p.n));
 $('sdiff').textContent=pre!=null&&post!=null?`일평균 ${pre.toFixed(1)} → ${post.toFixed(1)}  ·  ${diff(pct(pre,post))}`:`${daysOf(count,14+p.n)} 집계`;
 $('source').textContent=(keyword==='방한화'?'시장 전체 수요 참고용 · 착한구두와 무관한 검색 포함. ':keyword.startsWith('착한구두')?'':'상품명 단독 검색 · 다른 브랜드나 같은 이름의 검색이 포함될 수 있습니다. ')+`네이버 데이터랩 · ${fmt(ds.start)}–${fmt(ds.searchEnd)} 검색어별 최고 100 · 실제 검색 횟수와 다릅니다.`+(count<14+p.n?' 빈 날짜는 자료 없음.':'');
 const W=Math.max(260,Math.floor($('sales').getBoundingClientRect().width)),x0=W<450?37:51,r=8,dx=(W-x0-r)/28,mid=x0+14*dx,cx=i=>x0+(i+.5)*dx;
 function draw(id,v,H,isSales){
  const top=21,bottom=H-23,peak=Math.max(1,...v.filter(x=>x!=null)),ticks=isSales?axisTicks(peak):[0,50,100],max=ticks.at(-1);
  const y=n=>bottom-(bottom-top)*n/max;
  let html=`<svg width="100%" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${isSales?'상품군 일별 매출':esc(keyword)+' 일별 검색지수'}">
  <rect x="${mid}" y="${top}" width="${dx*p.n}" height="${bottom-top}" fill="#eff8f5"/>
  <text x="${mid+5}" y="13" fill="#11654f">게시 ${fmt(p.date)}</text>`;
  if(p.n<14){
   const edge=mid+p.n*dx;
   html+=`<rect x="${edge}" y="${top}" width="${dx*(14-p.n)}" height="${bottom-top}" fill="#f4f6f8"/>`;
   if(dx*(14-p.n)>52)html+=`<text x="${(edge+W-r)/2}" y="${y(max*.31)}" text-anchor="middle">예정</text>`;
  }
  for(let t of ticks)html+=`<path d="M${x0} ${y(t)}H${W-r}" stroke="#dfe7ea" stroke-dasharray="${t?'3 3':'0'}"/><text text-anchor="end" x="${x0-5}" y="${y(t)+4}">${t&&isSales?man(t):t}</text>`;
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
   tip.textContent=ymd(p,current)+' · '+offset(current)+'　'+(p.values[current]==null?'집계 예정':won(p.values[current])+' · 검색 '+(s[current]?.toFixed(1)??'자료 없음'));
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
function viewURL(replace=false){
 const url=new URL(location.href);
 if(restoring||!ready||url.hash!=='#tab-market')return;
 for(const key of ['product','from','to','marketView','marketPost','marketList','marketMonth','impact','days','by','period','on','flow','find','openProduct','item','only','order','who'])url.searchParams.delete(key);
 if(inLedger()){
  url.searchParams.set('marketView',mode);
  const d=desks[mode];
  if(d.old)url.searchParams.set('period','previous');
  for(const [k,value] of Object.entries({find:d.q,only:d.pick,order:d.order==='recent'?'':d.order,item:d.item,who:d.team}))if(value)url.searchParams.set(k,value);
 }else if(isProduct()){
  url.searchParams.set('product',product);
  if(model.runs.length>1||low!==model.run.l||high!==model.run.r){url.searchParams.set('from',low);url.searchParams.set('to',high)}else url.searchParams.set('marketView','product');
 }else if(mode==='posts'){
  url.searchParams.set('marketView','posts');
  if(sel&&filtered.includes(sel))url.searchParams.set('marketPost',mediaId(sel.url)||sel.url);
  if(postProduct)url.searchParams.set('product',postProduct);
 }else if(mode==='daily'){
  url.searchParams.set('marketView','daily');
  if(dr.k)url.searchParams.set('product',dr.k);
  if(dr.old)url.searchParams.set('period','previous');
  if(dr.filter!=='all')url.searchParams.set('flow',dr.filter);
  if(dr.q)url.searchParams.set('find',dr.q);
  if(dr.open){
   const [on,name]=dr.open.split('|');url.searchParams.set('on',on);
   if(name!==dr.k)url.searchParams.set('openProduct',name);
  }
 }else if(mode==='quick')url.searchParams.set('marketView','quick');
 else if(overviewType!=='products')url.searchParams.set('marketList',overviewType);
 else if($('month').value)url.searchParams.set('marketMonth',$('month').value);
 if(mode==='summary'){writeImpactURL(url);if(!url.searchParams.has('impact')&&!url.searchParams.has('marketList')&&!url.searchParams.has('marketMonth'))url.searchParams.set('impact','first')}
 if(url.href!==location.href)history[replace?'replaceState':'pushState'](history.state,'',url);
}
// Link jumps remember where they started. The menu starts over.
let trail=[];
const backTo={feed:'게시물 목록으로',ranges:'제품 목록으로',quick:'종합 분석으로',daily:'게시 다음 날로',summary:'조건별 비교로',product:'제품별 화면으로',posts:'게시물별 화면으로'};
function leaveMark(next){
 if(next!==mode)trail.push({mode,y:scrollY,dr:{...dr},product,low,high,post:sel?.id,list:{group,scope,onlyDone,sort,postProduct,text:$('q').value}});
}
function goBack(){
 const s=trail.pop();if(!s)return;
 Object.assign(dr,s.dr);({product,low,high}=s);
 ({group,scope,onlyDone,sort,postProduct}=s.list);query=s.list.text.trim().toLowerCase();
 $('team').value=scope;$('done').checked=onlyDone;$('sort').value=sort;$('postproduct').value=postProduct;$('q').value=s.list.text;
 $$('#mt-groups button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.group===group));
 restoring=true;try{update(false);if(filtered.some(p=>p.id===s.post))choose(s.post);}finally{restoring=false}
 switchView(s.mode);scrollTo({top:s.y,behavior:'instant'});
}
function showAll(){
 if(mode==='daily'){dr.k=dr.open=$('dr-k').value='';loadDailyList()}
 else{postProduct=$('postproduct').value='';update(false)}
 viewURL();$('modes').scrollIntoView({block:'start'});
}
const narrow=matchMedia('(max-width:760px)'),fullList={};
const listRows=id=>[...$(id).querySelectorAll(id==='list'?'[data-post]':id==='lines'?'.ld-entry':'.dr-entry')];
function showRest(id,focus){
 const first=listRows(id).find(row=>row.hidden);
 listRows(id).forEach(row=>row.hidden=false);$(id+'-rest')?.remove();
 if(focus)(first?.querySelector('summary,.ld-line')||first)?.focus({preventScroll:true});
}
function foldList(id,whole){
 showRest(id);
 const rest=listRows(id).slice(20);
 if(!narrow.matches||whole||fullList[id]||!rest.length)return;
 rest.forEach(row=>row.hidden=true);
 $(id).insertAdjacentHTML('afterend','<button type="button" id="mt-'+id+'-rest" class="mt-rest">나머지 '+rest.length+'건 모두 보기</button>');
 $(id+'-rest').onclick=()=>{fullList[id]=true;showRest(id,true)};
}
const foldDaily=()=>foldList('daily-list',dr.k||dr.q||dr.filter!=='all'||dr.open);
const foldPosts=()=>foldList('list',query||group!=='전체'||scope!=='전체'||onlyDone||sort!=='recent'||postProduct||trail.length);
narrow.onchange=()=>{if($('daily-list'))foldDaily();if(filtered)foldPosts();if(ready&&inLedger())ledgerList()};
function renderTrail(){
 if(mode==='posts'&&trail.length)showRest('list');
 const from=trail.at(-1),only=mode==='daily'?dr.k:mode==='posts'?postProduct:'';
 const fallback=mode==='product'?'ranges':mode==='summary'?'quick':['posts','daily'].includes(mode)?'feed':'';
 $('trail').hidden=!from&&!only&&!fallback;
 $('trail').innerHTML=(from?'<button type="button" data-trail="back">← '+backTo[from.mode]+' 돌아가기</button>':fallback?'<button type="button" data-trail="home">← '+backTo[fallback]+' 돌아가기</button>':'')+
  (only?'<span><b>'+esc(only)+'</b>만 보는 중</span><button type="button" data-trail="all">전체 보기</button>':'');
}
function switchView(next,save=true){
 mode=next;
 const current=inLedger()?mode:mode==='product'?'ranges':mode==='quick'||mode==='summary'?'quick':'feed';
 $('ledger').hidden=!inLedger();
 if($('peer-guide'))$('peer-guide').open=false;
 $('daily').hidden=mode!=='daily';$('quick').hidden=mode!=='quick';$('products').hidden=!isProduct();$('postview').hidden=mode!=='posts';$('summary').hidden=mode!=='summary';
 $$('#mt-modes [data-mview]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mview===current));
 if(inLedger())ledgerDraw();else if(mode==='daily')mountDaily();else if(mode==='quick')renderQuick();else if(isProduct())productRender();else if(mode==='summary')renderSummary();else charts();
 renderTrail();
 if(save)viewURL();
}
function productInit(){
 const qs=new URLSearchParams(location.search);loadImpactState(qs);
 if(Object.hasOwn(ds.products,qs.get('product')))product=qs.get('product');
 low=qs.get('from');high=qs.get('to');
 $('modes').onclick=e=>{const b=e.target.closest('button');if(b){trail=[];switchView(b.dataset.mview)}};
 $('trail').onclick=e=>{const to=e.target.closest('[data-trail]')?.dataset.trail;if(to==='back')goBack();else if(to==='all')showAll();else if(to==='home')$('modes').querySelector('[aria-pressed=true]').click()};
 $('products').innerHTML=`
 <div class="mp-tools"><div><select aria-label="제품 선택" id="mt-product"></select></div>
 <div class="mp-range"><label>구간 시작 <select id="mt-from"></select></label><span>—</span><label>구간 끝 <select id="mt-to"></select></label></div></div>
 <div id="mt-presets" aria-label="게시 구간 선택"></div><p id="mt-gap"></p>

 <section class="mp-panel">
 <div class="mp-caption"><h3 id="mt-ptitle"></h3><span id="mt-pnote"></span></div>
 <p class="mt-read" id="mt-segread"></p>
 <div id="mt-segments"></div>
 <div class="mp-chartbox"><div class="mp-cap"><h3>일별 매출</h3><span>● 게시일</span></div>
 <p class="mt-read">막대 하나가 하루 매출, ●가 게시한 날이에요.</p>
 <div id="mt-pgraph" tabindex="0" aria-label="일별 매출과 네이버 검색지수. 방향키로 날짜 확인"></div>
 <div id="mt-days"></div>
 <details class="ms-search"><summary>검색 관심도 참고 · 실제 검색 횟수 미연결</summary>${volumeNote()}<div class="mp-cap mp-nav"><h3>네이버 검색지수</h3><select id="mt-pterm" aria-label="제품별 검색어"></select><span id="mt-searchavg"></span></div>
 <div id="mt-psearch"></div>
 <div id="mt-psource"></div></details></div>
 <div id="mt-brief"></div> <div id="mt-corr"></div><section id="mt-context"></section>
 <details class="mp-channel"><summary>7개 채널별 일평균 매출</summary><p class="mt-read">쇼핑몰별 하루 평균 매출이에요.</p><div id="mt-pchannels"></div></details>
 </section>
 <section class="mt-all"><div class="mt-lhead"><h3>게시 구간별 비교</h3></div><p class="mt-read" id="mt-listread"></p><div id="mt-productlist"></div></section>`;
 const products=Object.keys(ds.products).map(k=>windowFor(k)).sort((a,b)=>b.all.length-a.all.length||a.k.localeCompare(b.k,'ko'));
 overview=products.flatMap(m=>m.runs.slice().reverse().map(r=>productTrend(windowFor(m.k,r.l,r.r))));
 if(['corr','posts'].includes(qs.get('marketList')))overviewType=qs.get('marketList');
 initSummary();
 $('product').innerHTML=['일반','방한화'].map(g=>`<optgroup label="${g}">${products.filter(m=>ds.products[m.k].group===g).map(m=>option(m.k,m.k+' · '+m.all.length+'건 · '+m.runs.length+'구간')).join('')}</optgroup>`).join('');
 $('productlist').innerHTML='<div class="mp-row mp-th"><span>제품</span><span>게시 기간</span><span>직전 14일</span><span>게시 기간</span><span>직전 대비</span><span>이후 최대 14일</span></div>'+overview.map(({m})=>{
  const [a,b,c]=m.segments,t=pct(a.mean,b.mean);
  return `<button class="mp-row" data-pname="${esc(m.k)}" data-first="${m.l}" data-last="${m.r}"><span>${esc(m.k)} <small>${m.events.length}건</small></span><span>${stamp(m.l)}${m.l!==m.r?' – '+stamp(m.r):''}</span><span>${won(a.mean)}</span><span>${won(b.mean)}</span><span class="${cls(t)}">${diff(t)}</span><span>${c.n?won(c.mean):'—'}${c.n<14?'<small>'+daysOf(c.n)+'</small>':''}</span></button>`;
 }).join('');
 const busier=overview.filter(({m})=>m.segments[1].mean>m.segments[0].mean).length;
 $('listread').textContent='\'직전 대비\'가 +면 게시 중에 더 팔린 것이고, '+overview.length+'구간 중 '+busier+'구간이 그랬어요.';
 function select(k,a,b){product=k;low=a;high=b;productRender();viewURL()}
 $('product').onchange=e=>select(e.target.value);
 $('from').onchange=e=>select(product,e.target.value,high<e.target.value?e.target.value:high);
 $('to').onchange=e=>select(product,low>e.target.value?e.target.value:low,e.target.value);
 $('presets').onclick=e=>{const b=e.target.closest('button');if(b)select(product,b.dataset.first,b.dataset.last)};
 $('pterm').onchange=e=>{seriesKey=e.target.value;productPlot()};
 $('productlist').onclick=e=>{const b=e.target.closest('[data-pname]');if(b){select(b.dataset.pname,b.dataset.first,b.dataset.last);$('products').scrollIntoView({block:'start'})}};
 $('days').onclick=e=>{const b=e.target.closest('[data-idx]');if(b)pin(+b.dataset.idx)};
 drNav();
 ledgerInit(qs);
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
  ${say('하루 판매 켤레와 한 켤레 결제액이에요(작은 %는 게시 전 대비).')}
  <table aria-label="판매량, 족당 결제액과 채널별 매출"><thead><tr><th>일평균</th><th>직전 14일</th><th>게시 기간</th><th>${c.n?'이후 '+c.n+'일':'이후 미집계'}</th></tr></thead><tbody>
  ${cells('판매 수량',qty,v=>v==null?'—':v.toFixed(1)+'족')}
  ${cells('족당 결제액',prices,money)}
  ${cells('지그재그',zig,money)}
  ${cells('그 외 5채널',other,money)}
  </tbody></table>
 </div><div><h3>비교 기준에 따른 매출 변화</h3>
  ${say((()=>{const x=change(weekdays,closed[2]?c.mean:null),y=change(closed[0]?a.mean:null,trimmed);return x==null||y==null?'비교 방법을 바꿔 본 표예요.':x>0&&y>0?'비교 방법을 바꿔도 게시 후 매출은 늘었어요.':x<0&&y<0?'비교 방법을 바꿔도 게시 후 매출은 줄었어요.':'비교 방법에 따라 결과가 달라요.'})())}
  <table aria-label="게시 전 추세, 요일을 맞추거나 최고 매출일을 제외한 일평균 매출 비교"><thead><tr><th>일평균 매출</th><th>기준</th><th>비교</th><th>증감률</th></tr></thead><tbody>
  ${checkRow('게시 전 추세',range(pre[0].dt,pre[6].dt)+' → '+range(pre[7].dt,pre[13].dt),first,last)}
  ${checkRow('같은 요일 비교',c.n?'직전 같은 요일 → 이후 '+c.n+'일':'이후 집계 전',weekdays,closed[2]?c.mean:null)}
  ${checkRow('이후 최고일 제외',peak?'직전 14일 → '+stamp(peak.dt)+' 제외 '+(c.n-1)+'일':'이후 2일 이상 필요',closed[0]?a.mean:null,trimmed)}
  </tbody></table>
 </div></div>`;
}
function renderContext(m){
 const box=$('context'),meta=ds.context?.[m.k],rates=meta?.ranges?.[m.l+'/'+m.r];
 const [a,b,c]=m.segments;
 const basis='증감률은 직전 14일 대비입니다. 지그재그는 일반과 직진배송을 합쳤어요. 같은 요일 비교는 게시 후 각 날짜에 맞춰 직전 14일에서 같은 요일 두 날의 평균을 구했습니다. 최고일을 뺄 때는 직전 14일을 그대로 사용했습니다.';
 if(!rates){box.innerHTML='<p>같은 기간 다른 상품의 매출을 확인 중입니다.</p>'+salesChecks(m)+calcBox('<p>'+basis+'</p>');return}
 const [peer,lastYear,all,express]=rates,ref=esc(meta.label),n=esc(m.k);
 const calc=f=>[b,c].map(s=>s.n?pct(f(a),f(s)):null);
 const mine=calc(s=>s.mean),fast=calc(s=>s.byChannel[2]),other=calc(s=>s.mean-s.byChannel[2]);
 const row=(label,values,style='',peer=false)=>`<tr class="${style}"><th scope="row">${label}</th>${values.map(v=>peer?'<td>'+peerTint(v)+'</td>':'<td class="'+cls(v)+'">'+diff(v)+'</td>').join('')}</tr>`;
 const changes=[row(n,mine,'mb-key'),row('다른 '+ref,peer,'',true),row('작년 다른 '+ref,lastYear,'',true),row('다른 신발 합계',all,'',true),
   row(n+' · 직진',fast,'mb-sep'),row('다른 '+ref+' · 직진',express,'',true),row(n+' · 지그재그 직진만 제외',other)];
 const notes=[],charts=[],extraBasis=[];
 const phase=c.n?c:b,period=c.n?'게시 후 '+c.n+'일':'게시 기간',j=c.n?1:0;
 if(a.total>0&&phase.total>0){
  const share=s=>Math.round(100*s.byChannel[2]/s.mean);
  charts.push(barChart([['직전',share(a)],[period,share(phase)]].map(([t,v])=>barRow('지그재그 직진배송 비중 · '+(t==='직전'?'게시 전':t),'<strong>'+v+'%</strong>',v)),'bc-stack'));
 }
 if(c.n>=7&&a.n===14&&a.total>0){
  const post=m.days.filter(d=>d.zone===2&&d.values);
  const pre=m.days.slice(0,14);
  const wins=post.filter(d=>{const j=index(d.dt,m.first)%7;return d.total>(pre[j].total+pre[j+7].total)/2}).length;
  const zz=s=>s.byChannel[1]+s.byChannel[2],outside=s=>s.mean-zz(s);
  charts.push(barChart([barRow('게시 전 같은 요일보다 많이 팔린 날','<strong>'+c.n+'일 중 '+wins+'일</strong>',100*wins/c.n)],'bc-stack'));
  const zShare=c.mean>a.mean?(zz(c)-zz(a))/(c.mean-a.mean):null;
  if(zShare>=.5&&zShare<=1)charts.push(barChart([barRow('늘어난 매출 중 지그재그 몫','<strong>'+(zShare*100).toFixed(1)+'%</strong>',zShare*100)],'bc-stack'));
  const rest=d=>d.total-d.values[1]-d.values[2],top=post.reduce((p,d)=>rest(d)>rest(p)?d:p);
  const v=pct(outside(a),outside(c)),trim=pct(outside(a),(outside(c)*c.n-rest(top))/(c.n-1));
  if(v>0&&trim<0)charts.push(barChart([pctBar('지그재그를 뺀 나머지 매출 변화',v,pctScale([v,trim])),pctBar('└ 가장 많이 팔린 '+stamp(top.dt)+' 하루를 빼면',trim,pctScale([v,trim]))],'bc-stack'));
 }
 if(m.first<='2026-12-07'&&phase.end>='2026-12-17'&&meta.week!=null){
  const four=first=>sum(m.days.filter(d=>d.dt>=first&&d.dt<=date(first,3)).map(d=>d.values[2]));
  const rel=pct(four('2026-12-07'),four('2026-12-14'));
  if(rel!=null)charts.push('<p>직진배송 12/14–17, 전주 같은 요일(12/7–10) 대비</p>'+barChart([pctBar(n,rel,pctScale([rel,meta.week])),pctBar('다른 '+ref,meta.week,pctScale([rel,meta.week]),true)],'bc-stack'));
 }
 if(a.zeros>=5)notes.push('직전 14일 중 '+a.zeros+'일은 판매가 없어 증감률이 크게 나올 수 있어요.');
 if(m.k==='페탈')extraBasis.push('페탈은 사내 품번에 따라 롱부츠와 방한화를 합쳐 비교합니다.');
 if(m.k==='블래티')extraBasis.push('블래티는 앵클부츠와 롱부츠를 합쳐 비교합니다.');
 if(m.days.some(d=>d.events.some(p=>p.user==='@acofmag')))extraBasis.push('어코프 게시물은 할인코드에 연결된 6종을 기준으로 분류했습니다.');
 if(['디케인','페탈'].includes(m.k)&&m.days.some(d=>d.dt==='2026-11-16'&&d.events.some(p=>p.user==='@z00_daa')))notes.push('11/16 주다 게시물에서 페탈과 디케인 두 제품이 모두 노출됐는지는 확인되지 않았습니다.');
 if(!a.total)notes.push('직전 매출이 0원이어서 해당 제품의 증감률을 계산할 수 없습니다.');
 if(c.n&&c.n<14){notes.push('마지막 게시 후 '+c.n+'일만 반영해서, 14일이 차면 숫자가 바뀔 수 있어요.');extraBasis.push(stamp(c.end)+'까지 반영했고, 14일 집계는 '+stamp(c.last)+' 마감 기준입니다. 게시 후 수치는 14일이 될 때까지 잠정치입니다.')}
 const events=promotions([m.k],m.first,phase.end).map(e=>`<span>${e[2]} · ${eventSource(e)} ${dayRange(e[0],e[1])}</span>`);
 let title='같은 기간의 다른 상품';
 if(a.zeros>=5)title='판매가 드물었던 기준 기간';
 else if(phase.n>=3&&mine[j]!=null&&peer[j]!=null)title=period+' · '+(mine[j]>0&&peer[j]<0?'이 제품은 상승, 다른 '+ref+' 매출은 하락':mine[j]<0&&peer[j]>0?'이 제품은 하락, 다른 '+ref+' 매출은 상승':mine[j]>0&&peer[j]>0?'이 제품과 다른 '+ref+' 모두 상승':mine[j]<0&&peer[j]<0?'이 제품과 다른 '+ref+' 모두 하락':'다른 '+ref+'과의 차이');
 box.innerHTML=`<header><h3>같은 기간 다른 상품은?</h3><span>첫 게시 전 14일 대비 일평균 매출 변화</span></header>
 ${say(phase.n&&mine[j]!=null&&peer[j]!=null?period+' '+n+((m.k.charCodeAt(m.k.length-1)-44032)%28?'은 ':'는 ')+asPct(mine[j])+', 다른 '+ref+' 매출은 '+asPct(peer[j])+'였어요.':n+((m.k.charCodeAt(m.k.length-1)-44032)%28?'을':'를')+' 다른 신발과 비교한 표예요.')}
 <div class="mb-columns"><table aria-label="제품과 다른 ${ref}의 일평균 매출 증감률"><thead><tr><th>비교 대상</th><th>게시 기간</th><th>${c.n?'이후 '+c.n+'일'+(c.n<14?' · 잠정':''):'이후 미집계'}</th></tr></thead><tbody>${changes.join('')}</tbody></table>
 <div class="mb-note"><strong>${title}</strong>${charts.length?say('아래 막대는 매출 변화가 어디서 왔는지 나눈 거예요.'):''}${charts.join('')}${notes.map(note=>'<p>'+note+'</p>').join('')}
 ${events.length?'<div class="mb-links">기간 중 채널 행사'+events.join('')+'</div>':''}</div></div>
 ${salesChecks(m)}
 <footer>${calcBox(`<p>${basis} ${extraBasis.join(' ')}</p><p>비교 대상은 입점몰 7개 채널(씨그로 집계)에서 판매한 착한구두 ${ref} 중 추적 제품 ${Object.keys(ds.products).length}종과 기존 비교에서 제외한 샌더슨을 뺀 상품입니다. 작년 증감률은 작년 같은 날짜로 계산했습니다. 직진은 지그재그 직진배송을 뜻합니다. ‘—’는 집계 전이거나 비교할 수 없는 값입니다.</p>`)}</footer>`;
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
  const state=kind==='weak'||zeros>=5?'기준 매출 부족':!n?'집계 전':n<14?'잠정':'14일 완료';
  const post=n&&zeros<5&&finite(change)?'이후 '+n+'일 '+asPct(change)+' · ':'';
  return `<button type="button" data-first="${b.l}" data-last="${b.r}" aria-pressed="${selected}"><span>${run.no}차 · ${dayRange(b.l,b.r)}<small>${b.events.length}건</small></span><span>${post}${state}</span></button>`;
 });
 $('presets').innerHTML=shortcuts.join('');
 const gaps=m.runs.slice(1).map(r=>dayRange(date(r.l,-r.gap),date(r.l,-1))+' '+r.gap+'일');
 const chosen=low!==m.run.l||high!==m.run.r;
 const common=m.runs.some(r=>r.gap&&r.gap<28);
 $('gap').innerHTML=`버튼의 %는 게시 전 대비 게시 후 매출 변화예요. ${gaps.length?'<b>'+gaps.join(' · ')+' 게시 없음</b>'+(common?'　구간끼리 비교일이 겹칠 수 있어 매출을 더하지 않아요.':''):''}${chosen?' <b>지금은 '+m.run.no+'차 중 '+dayRange(low,high)+'만 선택했어요.</b>':''}`;
 renderBrief(productTrend(m));
 $('ptitle').textContent=product+' · '+m.run.no+'차 · '+m.events.length+'건 · 실제 게시 '+new Set(m.events.map(p=>p.date)).size+'일';
 const side=m.days.filter(d=>d.zone!==1&&d.events.length);
 $('pnote').textContent=[a.zeros?'직전 14일 중 판매 없는 날 '+a.zeros+'일':'',side.length?'비교 기간에 다른 게시일 '+side.length+'일 포함':'',ds.products[product].group==='방한화'?'기온에 따른 수요 변화 유의':''].filter(Boolean).join(' · ');
 const phase=['구간 직전','게시 기간','<span class="mp-long">마지막 </span>게시 후'];
 $('segread').textContent='하루 평균 매출은 게시 전 '+won(a.mean)+', 게시 중 '+(b.n?won(b.mean):'—')+', 게시 후 '+(c.n?won(c.mean):'아직 없음')+(c.n&&a.mean>0?'('+asPct(pct(a.mean,c.mean))+(c.n<14?', 잠정':'')+')':'')+'이에요.';
 $('segments').innerHTML=m.segments.map((s,i)=>{
  const change=pct(a.mean,s.mean);
  return `<article class="mp-phase mp-z${i}"><div><b>${phase[i]} · ${i===2&&s.n<14?daysOf(s.n):s.n+'일'}</b><span>${s.n?dayRange(s.first,s.end):stamp(s.first)+'부터'}</span></div>
  <div><strong>${s.n?won(s.mean):'—'}</strong><small>일평균</small></div>
  <div><span>${s.n?'총 '+won(s.total):'집계 예정'}</span>${i===2&&s.n<14?`<em class="${s.n?cls(change):''}">${s.n?'잠정 '+asPct(change):'집계 전'}</em>`:i?'<em class="'+cls(change)+'">직전 대비 '+diff(change)+'</em>':''}</div></article>`;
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
  const ticks=isSale?axisTicks(peak):[0,50,100],max=ticks.at(-1),y=v=>bottom-height*v/max;
  let html=`<svg width="${W}" height="${H}" role="img" aria-label="${esc(product)} ${isSale?'일별 매출과 게시일':esc(seriesKey)+' 검색지수'}">`;
  const last=m.days.findIndex(d=>!d.values);
  for(const [start,n,color] of [[0,14,'#f1f5f8'],[14,m.span,'#e8f5ef'],[14+m.span,14,'#eef4fc']]){
   html+=`<rect x="${L+dx*start}" y="${top}" width="${dx*n}" height="${height}" fill="${color}"/>`;
  }
  if(last>=0){
   html+=`<rect x="${L+dx*last}" y="${top}" width="${(N-last)*dx}" height="${height}" fill="#f5f5f5"/>`;
   if((N-last)*dx>=38)html+=`<text x="${W-R-(N-last)*dx/2}" y="${y(.35*max)}" text-anchor="middle">예정</text>`;
  }
  for(const t of ticks){
   html+=`<path d="M${L} ${y(t)} H${W-R}" stroke="#d8e2e5" stroke-dasharray="3 3"/><text x="${L-6}" y="${y(t)+4}" text-anchor="end">${isSale&&t?man(t):t}</text>`;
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
  const r=await fetch('./market-trend.json?v=7',{cache:'no-cache'});
  if(!r.ok)throw Error('data');
  const optional=async path=>{
   try{const res=await fetch(path,{cache:'no-cache',signal:AbortSignal.timeout(7000)});return res.ok?await res.json():null}catch{return null}
  };
  const [now,archived,content]=await Promise.all([r.json(),optional('./market-previous.json?v=1'),optional('./data.json')]);
  previous=archived;liveContent=content||{};
  if(previous)previous.posts.forEach(p=>p.rx={views:p.views,latest:null});
  init(now);ready=true;
 }catch(e){console.error(e);root.innerHTML='<p class="mt-read">매출 자료를 불러오지 못했어요. 아래 버튼을 눌러 다시 시도해 주세요.</p><button id="mt-retry">매출 자료 다시 불러오기</button>';$('retry').onclick=open}
 finally{busy=false}
}
window.addEventListener('edit-status-updated',e=>{
 if(!ready||!Array.isArray(e.detail?.creators)||liveContent.syncedAt===e.detail.syncedAt)return;
 const expanded=$$('#mt-impact details').map(d=>d.open);
 liveContent=e.detail;bindResponses();renderSummary();renderImpact();if(mode==='quick')renderQuick();if(mode==='daily')mountDaily();
 if(inLedger()){ledgerRows=ledgerSource();ledgerRows.forEach(r=>r.facts=ledgerFacts(r));ledgerList()}
 $$('#mt-impact details').forEach((d,i)=>{if(expanded[i])d.open=true});
 if(model)renderBrief(productTrend(model));
 if(sel)renderPostBrief(sel);
});
new MutationObserver(open).observe(root,{attributes:true,attributeFilter:['hidden']});
let raf;
window.addEventListener('resize',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(ready)charts()})});
open();
})();
