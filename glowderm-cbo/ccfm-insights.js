(()=>{
'use strict';
if(location.protocol==='file:'){location.replace('https://jehyeonyang-oss.github.io/chaakan-creator-guide/glowderm-cbo/ccfm.html'+location.search+location.hash);return}
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const num=v=>Number.isFinite(v)?Math.round(v).toLocaleString('ko-KR'):'—';
const won=v=>Number.isFinite(v)?num(v)+'원':'—';
const pct=(v,d=1)=>Number.isFinite(v)?(v*100).toFixed(d)+'%':'—';
const div=(a,b)=>a!=null&&b>0?a/b:null;
const offset=(day,delta)=>new Date(Date.parse(day+'T00:00:00Z')+86400000*delta).toISOString().slice(0,10);
const md=d=>d?.slice(5,10).replace('-','/')||'—';
const span=([s,e])=>s===e?md(s):`${md(s)} – ${md(e)}`;
const when=d=>d?`${d.slice(0,10)} ${d.slice(11,16)}`:'미확인';
const kst=()=>new Date(Date.now()+32400000).toISOString().slice(0,10);
const sum=(rows,key)=>rows.length&&rows.every(r=>Number.isFinite(r[key]))?rows.reduce((s,r)=>s+r[key],0):null;
const inside=(str,[s,e])=>str>=s&&str<=e;
const rangeDays=([s,e])=>Math.round((Date.parse(e)-Date.parse(s))/86400000)+1;
const attributed=(rows,key,spend)=>{
 const events=key==='meta'?rows:rows.map(d=>d.by_window?.[key]||{});
 const purchases=sum(events,'purchases'),revenue=sum(events,'revenue');
 return {purchases,revenue,cart:sum(events,'cart'),checkout:sum(events,'checkout'),roas:div(revenue,spend),cpa:div(spend,purchases),computed:key==='meta'&&rows.some(x=>x.revenue_computed)};
};
const orders=v=>v==null?'—':num(v)+'건';
const signed=(v,unit)=>v==null?'—':(v>0?'+':'')+num(v)+unit;
const difference=(a,b,k)=>a[k]==null||b[k]==null?null:a[k]-b[k];
function attribution(ads,r){
 const {meta,'7d_click':seven,'1d_view':view,'1d_ev':ev}=r.attrib;
 const card=(k,label,x)=>`<div data-window="${k}"><b>${label}</b><strong>${pct(x.roas)}</strong><span>구매 ${orders(x.purchases)} · ${won(x.revenue)}${x.computed?'*':''}</span><span>CPA ${won(x.cpa)}</span></div>`;
 const diff=ads.flatMap(a=>a.daily.filter(d=>inside(d.date,period)).map(d=>({a,d,p:d.by_window?.['1d_click'],s:d.by_window?.['7d_click']})))
   .filter(({d,p,s})=>[d,s].some(x=>['purchases','revenue'].some(k=>p?.[k]!=null&&x?.[k]!=null&&p[k]!==x[k])))
   .sort((a,b)=>b.d.date.localeCompare(a.d.date));
 const pair=x=>orders(x?.purchases)+' · '+won(x?.revenue)+(x?.revenue_computed?'*':'');
 const line=x=>pair(x)+' · '+pct(x.roas);
 const delta=x=>signed(difference(x,r,'purchases'),'건')+' / '+signed(difference(x,r,'revenue'),'원');
 const details=diff.length?disclosure('attribution-details',`구매 수치가 달라진 날짜와 소재 · ${diff.length}건`,table(['노출일','소구 · 광고 ID 끝 6자리','계정','클릭 후 1일','Meta 기본','클릭 후 7일'],diff.map(({d,a,p,s})=>[md(d.date),esc(theme(a))+' · '+esc(a.id.slice(-6)),esc(a.label),pair(p),pair(d),pair(s)]),'기여 기간별 구매 차이')):'';
 const warning=r.spend!=null&&(r.purchases==null||r.revenue==null)?blank('클릭 후 1일 자료가 일부 없어 해당 합계를 — 로 표시합니다.'):'';
 $('attribution').innerHTML=`<div class="attribution-grid">${card('1d_click','클릭 후 1일 · 목표 150%',r)}${card('meta','비교용 · Meta 기본',meta)}${card('7d_click','비교용 · 클릭 후 7일',seven)}</div>
 ${warning}<div class="attribution-meta">${r.spend!=null?`<div><b>클릭 후 1일 대비</b><span>Meta 기본 ${delta(meta)}</span><span>클릭 후 7일 ${delta(seven)}</span></div>`:''}
 <div><span>조회 후 1일　${line(view)}</span><span>참여 조회 후 1일　${line(ev)}</span></div></div>
 <p class="hint">Meta 기본은 클릭 7일·조회 1일·참여 조회 1일을 포함하므로 기준별 수치를 더하지 마세요.${meta.computed?' * Meta 기본 구매금액은 ROAS 역산값':''}</p>${details}`;
}
const totals=(ads,period)=>{
 const rows=ads.flatMap(a=>a.daily.filter(d=>inside(d.date,period)));
 const r={};
 for(const k of ['spend','impressions','clicks','lpv'])r[k]=rows.length?sum(rows,k):null;
 const attrib=Object.fromEntries(['1d_click','7d_click','meta','1d_view','1d_ev'].map(key=>[key,attributed(rows,key,r.spend)]));
 Object.assign(r,attrib['1d_click']);
 const videos=rows.filter(x=>x.vplay!=null||x.v3!=null);
 for(const k of ['vplay','v3','v25','v50','v75','v95','v100'])r[k]=sum(videos,k);
 return {...r,attrib,videoImp:sum(videos,'impressions'),ctr:div(r.clicks,r.impressions),cpm:div(r.spend==null?null:r.spend*1000,r.impressions),cpc:div(r.spend,r.clicks),aov:div(r.revenue,r.purchases),cvr:div(r.purchases,r.clicks),atc:div(r.cart,r.lpv),hook:div(r.v3,sum(videos,'impressions')),arrival:div(r.lpv,r.clicks),pay:div(r.purchases,r.checkout)};
};
const acct=a=>({'984589474000645':'CCFM 1계정','1752054442892598':'CCFM 2계정'}[a.id]||a.label);
const productName={'34':'레티날','17':'멜라크림','28':'팩클렌저'};
const product=a=>/레티날/.test(a.name)?'34':/기미크림|멜라크림/.test(a.name)?'17':/클렌저/.test(a.name)?'28':productName[a.current_product_no]?String(a.current_product_no):'unknown';
const theme=a=>a.name.split('_')[2]||a.name;
const format=a=>a.media_kind==='image'?'이미지':a.media_kind==='video'||a.daily.some(x=>x.vplay>0||x.v3>0)?'영상':'형식 미확인';
const lengthGroup=a=>format(a)!=='영상'?format(a):!(a.duration_seconds>0)?'길이 미확인':a.duration_seconds<10?'10초 미만':'10초 이상';
const adFormat=a=>format(a)+(format(a)==='영상'&&a.duration_seconds>0?' · '+a.duration_seconds.toFixed(1)+'초':'');
function formats(ads){
 const rows=ranked(ads,format,period),byTime=ranked(ads.filter(a=>format(a)==='영상'),lengthGroup,period);
 const paid=x=>x.items.filter(a=>a.daily.some(d=>d.spend>0&&inside(d.date,period))).length;
 const metrics=(x,sub=false)=>[`<span class="${sub?'subformat':'mainformat'}">${x.key}</span> <small>${paid(x)}개</small>`,`<b>${pct(x.roas)}</b>`,orders(x.purchases),won(x.spend),won(x.revenue),won(x.cpa),pct(x.cvr,2),pct(x.ctr,2),won(x.cpc),pct(x.attrib.meta.roas),pct(x.attrib['7d_click'].roas),num(x.clicks),num(x.lpv),num(x.cart),num(x.checkout),won(x.cpm)];
 const body=['이미지','영상','형식 미확인'].flatMap(k=>{
  const x=rows.find(v=>v.key===k);
  return !x?[]:[metrics(x),...(k==='영상'?['10초 미만','10초 이상','길이 미확인'].flatMap(t=>{const v=byTime.find(y=>y.key===t);return v?[metrics(v,true)]:[]}):[])];
 });
 $('format-list').innerHTML=body.length?table(['형식','1일 ROAS','구매','지출','구매금액','CPA','구매 / 클릭','링크 CTR','CPC','기본 ROAS','7일 ROAS','클릭','LPV','담기','결제 시작','CPM'],body,'형식별 성과')+
 blank('영상 합계에 길이별 행이 포함됩니다. 전달 파일과 재생 기록으로 분류하고 길이는 전달본을 기준으로 봅니다. 광고 수는 지출이 있는 광고 ID 기준입니다.') : blank('선택한 조건에 지출이 있는 광고가 없습니다.');
}

const group=(ads,f)=>{const m=new Map();for(const a of ads){const key=f(a);if(!m.has(key))m.set(key,[]);m.get(key).push(a)}return [...m]};
const ranked=(ads,f,p)=>group(ads,f).map(([key,items])=>({key,items,...totals(items,p)})).filter(r=>r.spend>0).sort((a,b)=>b.spend-a.spend);
const blank=s=>`<p class="hint">${esc(s)}</p>`;
function table(head,body,label){
 return `<div class="scrollbox" role="region" tabindex="0" aria-label="${esc(label)}"><table class="sheet"><thead><tr>${head.map(k=>`<th scope="col">${esc(k)}</th>`).join('')}</tr></thead><tbody>${body.map(row=>`<tr>${row.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
const tags=(s,flag='')=>`<span class="chip ${flag}">${esc(s)}</span>`;
function disclosure(id,title,content,open=false){
 return `<details id="${id}" class="fold"${open?' open':''}><summary>${esc(title)}</summary>${content}</details>`;
}
const link=(address,txt)=>{
 let url=String(address||'');
 if(/^\d+\.\d+$/.test(url))url='https://chaakan.slack.com/archives/C0B7Q9L0N8Z/p'+url.replace('.','');
 return /^https:\/\/chaakan\.slack\.com\/archives\/C0B7Q9L0N8Z\/p\d{16}(?:\?|$)/.test(url)?`<a href="${esc(url)}" rel="noopener noreferrer" target="_blank">${esc(txt)} ↗</a>`:'';
};
let data,all=[],period,ops,states,crm,slackMode='week',failed=false;
function change(v,old,ratio,lower=false){
 if(v==null||old==null)return '비교 불가';
 const diff=v-old;
 if(!diff)return '변동 없음';
 if(!ratio&&!old)return '직전 0';
 const size=ratio?Math.abs(diff*100).toFixed(2)+'%p':pct(Math.abs(diff/old),Math.abs(diff/old)<0.001?2:1);
 return `<b class="${diff>0===lower?'bad':'good'}">${diff>0?'+':'−'}${size}</b>`;
}
const dims=[['지출','spend',won],['구매','purchases',num],['구매금액','revenue',won],['ROAS','roas',pct,1],['CPA','cpa',won,0,true],['객단가','aov',won],['CPM','cpm',won,0,true],['링크 CTR','ctr',v=>pct(v,2),1],['링크 CPC','cpc',won,0,true],['구매 / 클릭','cvr',v=>pct(v,2),1],['담기 / LPV','atc',pct,1],['3초 / 영상 노출','hook',pct,1]];
const mini=(k,v,extra='')=>`<div><span>${esc(k)}</span><strong>${v}</strong>${extra?`<small>${extra}</small>`:''}</div>`;
const report=(r,prev)=>dims.map(([label,key,f,ratio,lower])=>mini(label,f(r[key])+(key==='revenue'&&r.computed?'*':''),prev?`직전 ${f(prev[key])} · ${key==='spend'&&r[key]!=null&&prev[key]!=null?(r[key]>prev[key]?'+':'')+won(r[key]-prev[key]):change(r[key],prev[key],ratio,lower)}`:'')).join('');


function funnel(r,b){
 const stages=[['노출','impressions'],['링크 클릭','clicks'],['랜딩 조회','lpv'],['장바구니','cart'],['결제 시작','checkout'],['구매','purchases']];
 const lines=(list,video=false)=>list.map(([label,key],i)=>{
  const den=list[i-1]?.[1], frac=div(r[key],r[den]),prev=b&&div(b[key],b[den]);
  const note=video?(i===0?'영상 소재만':i===1?'노출 대비 재생':i===2?'재생 대비 3초':'재생 대비 도달'):(i===0?'선택 소재 전체':list[i-1][0]+' 대비');
  const rate=video&&i>2?div(r[key],r.vplay):frac;
  const before=video&&i>2&&b?div(b[key],b.vplay):prev;
  return `<div class="step"><div>${label}<strong>${num(r[key])}</strong></div><div class="rail"><i style="width:${i===0&&r[key]?100:Math.min(100,(rate||0)*100)}%"></i></div><small>${note} ${i?pct(rate):''}</small>${b?`<small>직전 ${num(b[key])}${i?' · '+pct(before):''}</small>`:''}</div>`;
 }).join('');
 const phase=[['랜딩 미도달',r.arrival],['조회 후 미담기',r.atc],['담기 후 미결제 시작',div(r.checkout,r.cart)],['결제 시작 후 미구매',r.pay]];
 const gap=phase.map(([k,v])=>`${k} <b>${v==null||v>1?'—':pct(1-v)}</b>`).join('　');
 $('flow').innerHTML=`<div class="flow">${lines(stages)}</div><div class="gapline">${gap}</div>
 <p class="hint">행동 횟수 기준이라 중복 집계로 비율이 100%를 넘으면 이탈률을 생략합니다.</p>
 <h3>영상 시청 유지율</h3>
 ${r.vplay==null?blank('선택 소재에 영상 재생 데이터가 없습니다.'):`<div class="flow video">${lines([['영상 노출','videoImp'],['재생','vplay'],['3초','v3'],['25%','v25'],['50%','v50'],['75%','v75'],['95%','v95'],['완주','v100']],true)}</div>
 <p class="hint">3초 시청 / 영상 노출 ${pct(r.hook)} · 재생 대비 3초 미도달 ${r.vplay>0&&r.v3!=null&&r.v3<=r.vplay?pct(1-r.v3/r.vplay):'—'} · 재생 지표가 있는 영상만 집계</p>`}`;
}
const manwon=v=>v==null?'—':v===0?'0':v<1000?'<0.1':(v/10000).toFixed(1);
function trend(ads){
 const days=Array.from({length:14},(_,i)=>offset(data.today,i-14));
 const samples=days.map(d=>totals(ads,[d,d]));
 const high=Math.max(1,...samples.flatMap(r=>[r.spend,r.revenue]));
 $('trend').innerHTML=`<div class="plot">${samples.map((r,i)=>{
  const desc=`${md(days[i])} · 광고비 ${won(r.spend)} · 매출 ${won(r.revenue)} · 구매 ${orders(r.purchases)} · 1일 ROAS ${pct(r.roas)} · 기본 ${pct(r.attrib.meta.roas)} · 7일 ${pct(r.attrib['7d_click'].roas)}`;
  return `<button class="${inside(days[i],period)?'lit':''}" title="${desc}" aria-label="${desc}" data-day="${days[i]}"><span>${esc(manwon(r.revenue))}</span><div><i style="height:${100*r.spend/high}%"></i><em style="height:${100*r.revenue/high}%"></em></div><small>${md(days[i])}</small></button>`;
 }).join('')}</div><p id="plot-note" class="hint" aria-live="polite">날짜를 누르면 광고비와 매출, 구매 건수를 볼 수 있습니다.</p>`+
 disclosure('day-list','14일간 일별 수치',table(['날짜','지출','1일 구매','1일 매출','1일 ROAS','기본 ROAS','7일 ROAS','CPM','링크 CTR','CPC','LPV','담기','결제 시작','CPA'],samples.map((r,i)=>[md(days[i]),won(r.spend),num(r.purchases),won(r.revenue),pct(r.roas),pct(r.attrib.meta.roas),pct(r.attrib['7d_click'].roas),won(r.cpm),pct(r.ctr,2),won(r.cpc),num(r.lpv),num(r.cart),num(r.checkout),won(r.cpa)]).reverse(),'일별 성과'));
}
const detailCols=['지출','1일 ROAS','1일 구매','구매금액','CPA','기본 ROAS','7일 ROAS','링크 CTR','CPC','CPM','노출','링크 클릭','LPV','담기','담기 / LPV','결제 시작','구매 / 클릭','객단가','영상 3초율','완주 / 재생'];
const values=r=>[won(r.spend),r.roas>=1.5?'<strong class="goal-met">'+pct(r.roas)+'</strong>':pct(r.roas),num(r.purchases),won(r.revenue),won(r.cpa),pct(r.attrib.meta.roas),pct(r.attrib['7d_click'].roas),pct(r.ctr,2),won(r.cpc),won(r.cpm),num(r.impressions),num(r.clicks),num(r.lpv),num(r.cart),pct(r.atc),num(r.checkout),pct(r.cvr,2),won(r.aov),pct(r.hook),pct(div(r.v100,r.vplay))];
$('ads').addEventListener('click',event=>{
 const button=event.target.closest('.cc-toggle');
 if(!button)return;
 const expanded=button.getAttribute('aria-expanded')!=='true';
 button.setAttribute('aria-expanded',String(expanded));
 button.textContent=expanded?'접기':'상세';
 button.nextElementSibling.hidden=!expanded;
 button.closest('tr').classList.toggle('cc-expanded',expanded);
});
function creatives(ads,r){
 const themes=ranked(ads,theme,period);
 const buyer=themes.filter(x=>x.purchases&&x.roas>=1.5).sort((a,b)=>b.purchases-a.purchases||b.revenue-a.revenue)[0];
 const miss=themes.find(x=>x.purchases===0);
 const line=(x,title)=>`<div><small>${title}</small><strong>${esc(x.key)}</strong>${won(x.spend)} · 클릭 ${num(x.clicks)} · 담기 ${num(x.cart)} · 구매 ${num(x.purchases)} · ROAS ${pct(x.roas)}</div>`;
 $('focus').innerHTML=(buyer?line(buyer,'목표 달성 소구 · 구매 1위'):'')+(miss?line(miss,'무구매 중 지출 1위'):'');
 const rows=themes.map(x=>[`<button class="pick" data-pick="${esc(x.key)}">${esc(x.key)}</button> <small>${x.items.length}개</small>`,...values(x)]);
 $('groups').innerHTML=!rows.length?blank('선택 기간에 지출이 확인된 소재가 없습니다.'):table(['소구별 합계',...detailCols],rows,'소구별 성과');
 const list=ads.map(a=>({...a,...totals([a],period)})).filter(a=>a.active||a.spend!=null).sort((a,b)=>b.spend-a.spend);
 $('ads-count').textContent=`소재별 성과 · ${list.length}개`;
 $('ad-head').innerHTML=['소재 / 계정','형식 · 길이','현재 상태',...detailCols].map(v=>`<th>${v}</th>`).join('');
 $('ads').innerHTML=list.map(a=>{
  const title=esc(theme(a))+' · '+esc(a.label);
  const info=[a.adset_name||'세트 미확인',a.name,'현재 랜딩 '+(productName[a.current_product_no]||'미확인')];
  return `<tr data-ad-id="${esc(a.id)}"><td class="name-cell"><div class="cc-source"><b>${title}</b></div>
   <button type="button" class="cc-toggle" aria-expanded="false" aria-label="${title} 상세">상세</button><div class="cc-info" hidden>${info.map(x=>`<small>${esc(x)}</small>`).join('')}</div></td>
   <td class="cc-format">${adFormat(a)}</td><td class="cc-state">${tags(a.active?'활성':'비활성',a.active?'on':'')}</td>
   ${values(a).map((v,i)=>`<td data-label="${esc(detailCols[i])}" class="${i<3?'cc-main':'cc-extra'}">${v}</td>`).join('')}</tr>`;
 }).join('')||`<tr><td colspan="${detailCols.length+3}">해당 소재가 없습니다.</td></tr>`;
 window.CCFMMedia?.decorate();
}
function deliveries(ads){
 const records=Object.entries(states||{}).sort(([a],[b])=>a.localeCompare(b)).filter(([k])=>k<=data.collected_at);
 const deltas=[];
 for(let i=1;i<records.length;i++){
  const [stamp,current]=records[i], [last,before]=records[i-1];
  if(!inside(stamp.slice(0,10),period))continue;
  for(const a of ads){
   if(current[a.id]===true&&before[a.id]!==true||current[a.id]===false&&before[a.id]===true){
    const on=current[a.id], kind=on?before[a.id]===false?'재활성':'신규 관측':'비활성 전환';
    const spent=a.daily.filter(x=>x.spend>0).map(x=>x.date).sort();
    const total=totals([a],period);
    deltas.push([`${md(last)} ${last.slice(11,16)} → ${md(stamp)} ${stamp.slice(11,16)}`,tags(kind,on?'on':''),esc(theme(a))+' · '+esc(a.id.slice(-6)),md(spent[0]),md(spent.at(-1)),won(total.spend),num(total.purchases)]);
   }
  }
 }
 const active=ads.filter(a=>a.active);
 const latest=records.at(-1)?.[0];
 $('moves').innerHTML=`<p>현재 활성 <b>${active.length}개</b> · 이 중 기간 내 지출 확인 <b>${active.filter(a=>totals([a],period).spend>0).length}개</b> · 상태 변경 관측 <b>${deltas.length}건</b></p>`+
 (latest!==data.collected_at?blank('광고 상태 이력과 최근 수집 시각이 다릅니다. 최신 이력 확인이 필요합니다.'):'')+
 (deltas.length?disclosure('move-rows','변경 소재와 관측 구간',table(['두 수집 시각','상태','소구 · ID 끝 6자리','첫 지출','마지막 지출','기간 지출','구매'],deltas.reverse(),'게재 상태 변경')):'')+
 blank('변경일은 두 수집 시점 사이의 차이를 확인한 날짜로 실제 변경 시각과 다를 수 있습니다.');
}


function journal(){
 const events=Array.isArray(ops?.events)?ops.events:[];
 const end=ops?.today||data.today;
 const spans={today:[end,end],yesterday:[offset(end,-1),offset(end,-1)],week:[offset(end,-6),end],two:[offset(end,-13),end]};
 const key=$('product').value, label={'34':'레티날','17':'멜라','28':'클렌저'}[key];
 const chosen=events.filter(e=>inside(e.date,spans[slackMode])&&(key==='all'||e.product===label||['공통','복수'].includes(e.product)));
 const pending=chosen.filter(e=>e.pending);
 const directives=chosen.filter(e=>e.side==='우리'&&['지시','보류'].includes(e.kind));
 const counts=new Map();
 for(const e of chosen){
  if(['지시','보류','제안','승인'].includes(e.kind)){
   const key=e.topic;
   counts.set(key,(counts.get(key)||0)+1);
  }
 }
 const topics=[...counts].sort((a,b)=>b[1]-a[1]).slice(0,4).map(([key,n])=>`${esc(key)} ${n}건`).join(' · ');
 $('slack-date').textContent=ops?.generated_at?`Slack ${when(ops.generated_at)} KST${end<kst()?' · 이전 수집분':''}`:'Slack 수집 미확인';
 for(const tab of document.querySelectorAll('[data-ops]'))tab.setAttribute('aria-pressed',tab.dataset.ops===slackMode);
 const row=(e)=>`<div class="event"><time>${esc(md(e.date))} ${esc(e.time)}</time><div>${tags(e.side+' · '+e.kind,e.side==='우리'?'on':'')} <b>${esc(e.product)} · ${esc(e.topic)}</b><p>${esc(e.summary)}</p></div><div>${link(e.url,'원문')} ${e.reply_url?link(e.reply_url,md(e.reply_date)+' 답글'):e.pending?tags('회신 확인 필요','alert'):''}</div></div>`;
 $('threads').innerHTML=!ops?blank('협업 기록을 불러오지 못했습니다. 아래 검토 기록의 날짜를 확인하세요.'):
 `<div class="opstats"><b>${span(spans[slackMode])}</b>　${esc($('product').selectedOptions[0].text)} · 공통 및 복수 제품 포함　우리 요청·보류 <strong>${directives.length}</strong>　회신 미확인 <strong>${pending.length}</strong>　조치 보고 <strong>${chosen.filter(e=>e.kind==='조치보고'&&e.side==='CCFM').length}</strong>　소재 전달 <strong>${chosen.filter(e=>e.kind==='소재전달').length}</strong></div>
 ${topics?`<p class="hint">주요 논의　${topics}</p>`:''}
 ${chosen.slice(0,3).map(row).join('')||blank('이 기간에 분류된 협업 기록이 없습니다.')}
 ${chosen.length>3?disclosure('all-events',`협업 기록 ${chosen.length-3}건 더 보기`,chosen.slice(3).map(row).join('')):''}
 ${pending.length?disclosure('unanswered',`회신 확인이 필요한 요청 ${pending.length}건`,pending.map(row).join('')):''}
 ${blank('키워드로 자동 분류한 요청이므로 이행 여부는 집행 기록에서 확인하세요.')}`;
}
function review(){
 const key=$('product').value, isAll=key==='all';
 $('review-label').textContent=$('product').selectedOptions[0].text+' 주간 점검';
 const scoped=all.filter(a=>isAll||product(a)===key),end=offset(data.today,-1);
 const window14=[offset(end,-13),end];
 const recent=[offset(end,-6),end];
 const currently=ranked(scoped,theme,recent);
 const leads=currently.filter(x=>x.purchases>0).sort((a,b)=>b.purchases-a.purchases||b.revenue-a.revenue);
 const risks=currently.filter(x=>x.purchases===0);
 const lead=leads[0],risk=risks[0];
 $('week-focus').innerHTML=`<b>전 계정 · 클릭 후 1일 · ${span(recent)}</b>${lead?`<p>구매가 가장 많았던 <strong>${esc(lead.key)}</strong>　${won(lead.spend)} · 구매 ${num(lead.purchases)}건 · CPA ${won(lead.cpa)} · ROAS ${pct(lead.roas)}</p>`:currently.some(x=>x.purchases==null)?'<p>클릭 후 1일 구매 집계가 불완전합니다.</p>':'<p>주간 구매 기록이 없습니다.</p>'}${risk?`<p>구매 없이 지출이 가장 컸던 <strong>${esc(risk.key)}</strong>　${won(risk.spend)} · 클릭 ${num(risk.clicks)} · 담기 ${num(risk.cart)} · 현재 활성 ${risk.items.filter(a=>a.active).length}개</p>`:''}`;
 if(!['34','all'].includes(key)){
  $('cases').replaceChildren();$('discrepancy').replaceChildren();return;
 }
 const ads=scoped.filter(a=>product(a)==='34'),latest=ads.filter(a=>a.active);
 const suggest=(txt,status,body,refs)=>`<article><h3>${txt}</h3><div>${status}</div><div>${body}<p class="refs">${refs}</p></div></article>`;
 const short=(items,dates=window14)=>{const r=totals(items,dates);return r.spend!=null?`${won(r.spend)} · LPV ${num(r.lpv)} · 담기 ${num(r.cart)} · 구매 ${num(r.purchases)} · ROAS ${pct(r.roas)}`:'해당 기간 집행 수치 미확인'};
 const live=items=>items.filter(a=>a.active).length;
 const lines=regex=>ads.filter(a=>regex.test(theme(a)));
 const p=lines(/팔자/),t=lines(/시술통증/);
 const nine=['해외실크림','시술후관리','아내눈밑','해외눈밑지','팔자돋보기','살까실크림','눈밑악당','한줄얹기','노란실'];
 const matched=ads.filter(a=>nine.includes(theme(a)));
 const matchCount=new Set(matched.map(a=>theme(a))).size;
 const account=group(latest,a=>a.label).map(([k,v])=>`${esc(k)} ${v.length}개`).join(' · ')||'활성 소재 없음';
 const request=link('1796959064.238959','12/11 지시')+'　'+link('1796964012.783689','대행사 회신');
 const note=topic=>{const items=lines(topic);return `${tags('활성 '+live(items)+'개',live(items)?'on':'')} ${short(items)}`};
 const action=[
  suggest('팔자 보류 범위',tags(live(p)?`활성 ${live(p)}개 · 확인 필요`:'활성 미관측',live(p)?'alert':''),`팔자를 잠시 빼고 눈밑 강화·중안부 테스트 요청. 대행사는 순차 제작과 테스트를 회신했습니다.<br><b>광고명에 팔자 포함</b>　${short(p)}<br>수집일 ${md(data.today)} 지출 ${won(totals(p,[data.today,data.today]).spend)} · 복합 소구 포함. 해당 광고 ID가 보류 대상인지 확인이 필요합니다.`,request),
  suggest('계정 분리 제안',tags('현재 계정 대조'),`레티날 1계정·기미 2계정 분리 제안 후 12/15 내부에서 진행 방법을 문의했습니다.<br><b>레티날 현재 활성</b>　${account}`,link('1796966190.322729','12/11 제안')+'　'+link('1797302190.237969','12/15 후속 문의')),
  suggest('신규 영상 9편',tags('동일 소구명 '+matchCount+'/9'),`12/11 전달 후 12/14 내부 1차 검토에서 추가 수정 요청은 없었습니다. 전달 파일명과 수집된 광고 소구명을 대조합니다. 이름이 바뀌었을 수 있어 집행 여부는 광고 ID 확인이 필요합니다.${matched.length?'<br>'+short(matched):''}`,link('1796968412.972189','전달')+'　'+link('1797215857.210579','검토')),
  suggest('제형 영상 재검증',tags('추가 테스트 요청'),`실크림 제형과 1주 변화 장면을 우선 제작하고 두 기존 영상의 추가 테스트를 요청했습니다.<br><b>바르는실</b>　${note(/^바르는실$/)}<br><b>레티놀버림</b>　${note(/^레티놀버림$/)}`,request),
  suggest('시술 통증 변형',tags('OFF 보고 · 활성 '+live(t)+'개'),`클릭 이후 담기율 개선을 요청했습니다. 대행사가 12/14 이미지 중단을 보고했으나 같은 소구 내 변형별 상태는 구분해 봐야 합니다.<br>${short(t)}`,link('1797233776.803169','12/14 보고')+'　'+link('1796959064.238959','개선 요청')),
  suggest('랜딩 변경과 영상 교체',tags('내부 변경 보고'),`12/8 히든 페이지 상품명·썸네일에 실크림을 강조하고 배너를 상단으로 옮겼습니다. 12/9 영상 중단 시 대체 소재를 바로 투입해 달라고 요청했습니다. 전환 개선 원인은 별도 검증이 필요합니다.<br><b>손등실</b>　${note(/^손등실$/)}`,link('1796718044.383249','12/8 랜딩')+'　'+link('1796794097.844129','12/9 영상'))
 ];
 $('cases').innerHTML=`<p class="hint">12/08~15 검토 기록 · 레티날 전 계정 ${span(window14)} 마감 합계 · 클릭 후 1일 · 활성은 ${md(data.today)} 수집 시점</p><div class="cases">${action.slice(0,3).join('')}</div>`+disclosure('more-cases','제형·시술 통증·랜딩 관련 요청 3건',`<div class="cases">${action.slice(3).join('')}</div>`);
 if(data.today>'2026-12-29')$('cases').innerHTML=disclosure('dec-cases','2026년 12월 내부 검토와 최근 집행 대조',$('cases').innerHTML);
 $('discrepancy').innerHTML=disclosure('weekend','12/11 – 13 주말 보고와 Meta 클릭 수치 비교',`<p>레티날 2계정 광고비 312,839원은 일치했습니다. CCFM 보고는 CTR 4.06%·CPC 3,638원, 12/15 Meta 수집은 링크 클릭 95회·CTR 4.49%·CPC 3,293원입니다. 클릭 정의와 집계 시점을 확인하기 전까지 두 값을 따로 봅니다. ${link('1797233776.803169','보고 원문')}</p>`);
}

function brief(r,b){
 const compare=(key,label,fmt)=>b&&b[key]!=null&&r[key]!=null?`${label} ${fmt(b[key])} → <b>${fmt(r[key])}</b>`:'';
 const out=[compare('ctr','링크 CTR',v=>pct(v,2)),compare('atc','랜딩 후 담기율',v=>pct(v,2)),compare('purchases','구매',v=>num(v)+'건')].filter(Boolean);
 const week=out.length===3&&r.ctr<b.ctr&&r.atc>b.atc&&r.purchases>b.purchases;
 const label=week?'클릭률은 하락했고, 담기율과 구매는 올랐습니다.':b?'직전 기간과 비교':'선택 기간의 구매 흐름';
 $('brief').innerHTML=r.spend==null?'':`<strong>${label}</strong><span>${out.length?out.join('　·　'):`링크 클릭 ${num(r.clicks)}　→　랜딩 조회 ${num(r.lpv)}　→　담기 ${num(r.cart)}　→　결제 시작 ${num(r.checkout)}　→　구매 ${num(r.purchases)}`}</span>`;
}

function storeBlock(){
 if(['retinal','ccfm_retinal'].includes(crm?.scope)&&!['34','all'].includes($('product').value)){
  $('store').innerHTML=blank('자사몰 집계는 레티날 자료만 제공됩니다.');return;
 }
 if(!crm?.daily?.length){
  $('store').innerHTML=blank(crm?.reason||'집계 자료를 불러오지 못했습니다. 자사몰 실결제·환불·순매출·신규·재구매·LTV는 미확인입니다.');return;
 }
 const rows=crm.daily.filter(x=>inside(x.date,period)).sort((a,b)=>a.date.localeCompare(b.date));
 const ok=rows.length===rangeDays(period), v=k=>ok?sum(rows,k):null;
 const visits=v('visits'),p=v('paid_orders'),sales=v('gross_sales');
 const first=v('first_orders'),repeat=v('repeat_orders');
 const scope=({retinal:'자사몰 레티날 · 모든 유입',store:'글로우덤 자사몰 전상품 · 모든 유입',ccfm_retinal:'CCFM 레티날 귀속'})[crm.scope]||'집계 범위 미확인';
 const measures=[['방문',num(visits)],['구매 건수',num(p)],['구매 / 방문',pct(div(p,visits),2)],['총매출',won(sales)],['실결제',won(v('paid_amount'))],['환불',won(v('refunds'))],['순매출',won(v('net_sales'))],['첫 구매',num(first)],['재구매',num(repeat)],['90일 LTV',won(crm.ltv_90d)]];
 $('store').innerHTML=`<p><b>${esc(scope)}</b>　${span(period)} · ${rows.length}/${rangeDays(period)}일 수집</p><p class="hint">자사몰은 기간만 적용하며 Meta 매출과 별도로 집계합니다.</p>
 ${!ok?blank('선택 기간 중 일부 일자가 없어 합계를 표시하지 않습니다. 아래 일별 수치를 확인하세요.') : ''}
 <div class="metrics store-numbers">${measures.map(([l,value])=>mini(l,value==='—'?'<small>미수집</small>':value)).join('')}</div>
 ${disclosure('store-days','자사몰 일별 집계',table(['날짜','방문','구매 건수','구매자','구매 / 방문','총매출','환불','순매출'],[...crm.daily].sort((a,b)=>b.date.localeCompare(a.date)).map(x=>[esc(md(x.date)),num(x.visits),num(x.paid_orders),num(x.buyers),pct(div(x.paid_orders,x.visits),2),won(x.gross_sales),won(x.refunds),won(x.net_sales)]),'자사몰 일별 지표'))}
 <p class="hint">${esc(crm.source)} · 조회 ${esc(when(crm.generated_at))} KST ${crm.status==='stale'||crm.generated_at?.slice(0,10)<kst()?'· 이전 수집분':''} ${esc(crm.reason||'')} ${crm.ltv_as_of?'· LTV 기준 '+esc(crm.ltv_as_of):''}<br>구매자는 일 단위로만 봅니다. 원가·수수료·배송비가 확인되지 않아 이익과 손익분기 ROAS는 계산하지 않습니다.</p>`;
}
function health(){
 const date=kst(),now=Date.now();let due=Date.parse(date+'T09:35:00+09:00');
 if(now<due)due-=86400000;
 const stale=Date.parse(data.collected_at)<due&&now>due+90*60000;
 $('health').className=stale||failed?'delayed':'';
 $('health').textContent=`${failed?'최근 조회 실패 · 마지막 정상값':stale?'갱신 지연':'Meta 수집'}　${when(data.collected_at)} KST`;
}
// Compare peers under the same non-product filters. Only verified active destinations get links.
function productCards(pool){
 const selected=$('product').value;
 const groups=[...$('product').options].filter(o=>['34','17','all',selected].includes(o.value)||all.some(a=>product(a)===o.value));
 const cards=groups.map(o=>{
  const key=o.value, rows=pool.filter(a=>key==='all'||product(a)===key);
  const active=rows.filter(a=>a.active), matched=active.filter(a=>String(a.current_product_no)===key);
  const r=totals(rows,period);
  const dest=matched.length&&['17','34'].includes(key)
   ? `<a href="https://glowderm.co.kr/product/detail.html?product_no=${key}" target="_blank" rel="noopener noreferrer">${esc(o.text)} 랜딩 ↗</a><small>활성 ${matched.length}/${active.length}개 연결</small>`
   : `<small>현재 활성 ${active.length}개</small>`;
  return `<div><button data-product="${key}" aria-pressed="${key===selected}"><b>${esc(o.text)}</b><strong>${pct(r.roas)}</strong><span>지출 ${won(r.spend)}</span><span>구매 ${orders(r.purchases)} · 매출 ${won(r.revenue)}</span></button><div>${dest}</div></div>`;
 });
 $('product-period').textContent=`${span(period)}${['today','four'].includes($('period').value)?' 부분 집계':''} · 클릭 후 1일 ROAS · 아래 필터 적용`;
 const focus=document.activeElement?.dataset.product;
 $('products').innerHTML=cards.join('');
 if(focus)$('products').querySelector('[data-product="'+focus+'"]')?.focus({preventScroll:true});
}
function render(){
 if(!data)return;
 const open=[...document.querySelectorAll('details[open]')].map(x=>x.id);
 const scroll=[...document.querySelectorAll('.scrollbox')].map(el=>el.scrollLeft);
 const end=offset(data.today,-1),week=[offset(end,-6),end];
 const mode=$('period').value;
 period=({four:[offset(data.today,-3),data.today],today:[data.today,data.today],yesterday:[end,end],week,twoweeks:[offset(end,-13),end]})[mode];
 const prior=mode==='week'?[offset(end,-13),offset(end,-7)]:mode==='yesterday'?[offset(end,-1),offset(end,-1)]:null;
 const fmt=$('format').value;
 const pool=all.filter(a=>(fmt==='all'||format(a)===fmt||lengthGroup(a)===fmt)&&($('account').value==='all'||a.account===$('account').value)&&($('status').value==='all'||a.active===($('status').value==='active'))&&($('landing').value==='all'||(productName[a.current_product_no]?String(a.current_product_no):'unknown')===$('landing').value)&&[a.name,a.adset_name].join(' ').toLowerCase().includes($('search').value.trim().toLowerCase()));
 productCards(pool);
 const ads=pool.filter(a=>$('product').value==='all'||product(a)===$('product').value);
 const r=totals(ads,period),prev=prior&&totals(ads,prior);
 const productLabel=$('product').selectedOptions[0].text;
 const url=new URL(location.href);
 if(url.searchParams.get('product')!==$('product').value){
  url.searchParams.set('product',$('product').value);history.replaceState(null,'',url);
 }
 $('scope').textContent=`${productLabel} · ${span(period)}${['today','four'].includes(mode)?' 부분 집계':''}`;
 $('comparison').textContent=prior?`직전 ${span(prior)} 대비`:['today','four'].includes(mode)?'수집 시점까지 · 종일 수치와 비교 제외':'마감 14일 합산';
 if(r.spend!=null)$('comparison').textContent='지출 '+won(r.spend)+' · '+$('comparison').textContent;
 attribution(ads,r);formats(ads);
 $('metrics').innerHTML=report(r,prev);
 $('note').textContent=!ads.length?'조건에 맞는 소재가 없습니다.':r.spend==null?'선택 기간에 보고된 지출 행이 없습니다.':`기간 내 집행 ${ads.filter(a=>totals([a],period).spend>0).length}개 · — 는 자료가 없거나 분모가 0인 항목입니다.`;
 const y=totals(ads,[end,end]),t=totals(ads,[data.today,data.today]);
 $('quick').innerHTML=[[`어제 마감 ${md(end)}`,y,'yesterday'],[`오늘 ${md(data.today)} ${data.collected_at.slice(11,16)}까지`,t,'today'],['최근 7일 마감',totals(ads,week),'week']].map(([k,x,m])=>`<button data-period="${m}" aria-pressed="${m===mode}"><b>${esc(k)}</b><span>${won(x.spend)} · 1일 구매 ${orders(x.purchases)} · ROAS ${pct(x.roas)}</span></button>`).join('');
 $('cards').innerHTML=data.accounts.filter(a=>$('account').value==='all'||a.id===$('account').value).map(account=>{
  const a={...account,ads:ads.filter(x=>x.account===account.id)};
  const active=a.ads.filter(x=>x.active),total=totals(a.ads,period);
  return `<div><b>${esc(acct(a))}</b>　현재 활성 ${active.length}개<p>${a.ads.length?`지출 ${won(total.spend)} · 구매 ${num(total.purchases)} · 매출 ${won(total.revenue)} · 1일 ROAS ${pct(total.roas)} · 기본 ${pct(total.attrib.meta.roas)} · 7일 ${pct(total.attrib['7d_click'].roas)}`:'선택 조건에 해당하는 소재 없음'}</p><small>현재 활성 소재 지출 ${won(totals(active,period).spend)} · 비활성 ${won(totals(a.ads.filter(x=>!x.active),period).spend)}</small></div>`;
 }).join('');
 health();brief(r,prev);trend(ads);funnel(r,prev);creatives(ads,r);deliveries(ads);storeBlock();journal();review();
 for(const id of open)if(id&&$(id))$(id).open=true;
 [...document.querySelectorAll('.scrollbox')].forEach((el,i)=>{if(scroll[i])el.scrollLeft=scroll[i]});
}
async function get(name){
 const res=await fetch(`ccfm${name}.json?t=${Date.now()}`,{cache:'no-store',signal:AbortSignal.timeout(18000)});
 if(!res.ok)throw Error('fetch');return res.json();
}
async function refresh(){
 if($('refresh').disabled)return;
 $('refresh').disabled=true;
 try{
  const [next,meta,log,shop,hist]=await Promise.all([get(''),...['_status','_ops','_crm','_states'].map(name=>get(name).catch(()=>null)),window.CCFMMedia?.refresh()]);
  if(!Array.isArray(next.accounts)||!next.collected_at||!next.today)throw Error('data');
  const changed=!data||next.collected_at!==data.collected_at||ops?.generated_at!==log?.generated_at||crm?.generated_at!==shop?.generated_at||(hist==null)!==(states==null);
  data=next;ops=log;crm=shop;states=hist;failed=!meta||meta.status==='failed';
  all=data.accounts.flatMap(a=>a.ads.map(ad=>({...ad,label:acct(a),account:a.id})));
  for(const a of data.accounts)if(![...$('account').options].some(o=>o.value===a.id))$('account').add(new Option(acct(a),a.id));
  if(changed)render();else health();
 }catch(err){
  failed=true;
  if(data)health();else $('health').textContent='수집 결과를 불러오지 못했습니다. 최신 배포 확인을 눌러 주세요.';
  console.error('CCFM',err);
 }finally{$('refresh').disabled=false}
}
const requested=new URLSearchParams(location.search).get('product');
if([...$('product').options].some(o=>o.value===requested))$('product').value=requested;
for(const id of ['period','product','account','landing','status','format','search'])$(id).addEventListener('input',render);
$('refresh').onclick=refresh;
$('reset').onclick=()=>{for(const id of ['account','landing','status','format'])$(id).value='all';$('product').value='all';$('period').value='four';$('search').value='';render()};
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 const {ops,period,pick,day,product:key}=btn.dataset;
 if(key){$('product').value=key;render()}
 if(ops&&data){slackMode=ops;journal()}
 if(period){$('period').value=period;render()}
 if(day){
  $('plot-note').textContent=btn.title;
  for(const el of document.querySelectorAll('#trend [data-day]'))el.setAttribute('aria-pressed',String(el===btn));
 }
 if(pick){$('search').value=pick;render();$('performance').scrollIntoView()}
});
refresh();setInterval(refresh,60000);
})();
