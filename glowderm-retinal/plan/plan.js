
'use strict';
const pick = s => document.querySelector(s);
const nav = [...document.querySelectorAll('nav a')];
const panels = [...document.querySelectorAll('.panel')];
const icon = id => `<svg aria-hidden="true"><use href="#${id}"></use></svg>`;
const statusMessage = pick('.toast');
const fallback = pick('dialog');
let dismiss;

function selectSection(scroll) {
  clearTimeout(dismiss);
  statusMessage.textContent = '';
  const anchor = ['#neck','#first','#pharmacy'].includes(location.hash) ? location.hash : '';
  const current = nav.find(link => link.hash === (anchor ? '#seeding' : location.hash)) || nav[0];
  nav.forEach(link => {
    if (link === current) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  panels.forEach(panel => { panel.hidden = `#${panel.id}` !== current.hash; });
  document.title = `${pick(current.hash + ' h2').textContent} · 글로우덤 레티날 크림`;
  if (anchor) {
    const focusAnchor = () => { if (location.hash === anchor) pick(anchor).scrollIntoView({block:'start'}); };
    focusAnchor();
    document.fonts.ready.then(focusAnchor);
    if (document.readyState !== 'complete') window.addEventListener('load',focusAnchor,{once:true});
  } else if (scroll) window.scrollTo(0, 0);
  if (current.hash === '#ccfm') loadResults();
}

for (const link of document.querySelectorAll('main a')) {
  if (link.getAttribute('href').startsWith('#')) continue;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.insertAdjacentHTML('beforeend', icon('open'));
  if (!link.dataset.out) continue;
  const name = link.dataset.out;
  const button = document.createElement('button');
  button.type = 'button';
  button.innerHTML = icon('copy') + 'URL 복사';
  button.setAttribute('aria-label', `${name} 전달용 URL 복사`);
  button.addEventListener('click', async () => {
    const url = link.href;
    try {
      await navigator.clipboard.writeText(url);
      clearTimeout(dismiss);
      statusMessage.textContent = `${name} 주소를 복사했어요.`;
      dismiss = setTimeout(() => statusMessage.textContent = '',2300);
    } catch {
      const field = fallback.querySelector('input');
      field.value = url;
      pick('#copy-title').textContent = name + ' 주소';
      fallback.showModal();
      field.focus();
      field.select();
    }
  });
  link.after(button);
}

// Match the product, date window and null handling in glowderm-cbo/ccfm-insights.js.
function retinal(ad) {
  if (/레티날/.test(ad.name)) return true;
  if (/기미크림|멜라크림|클렌저/.test(ad.name)) return false;
  return String(ad.current_product_no) === '34';
}
const ratio = (a,b,scale=1) => a != null && b > 0 ? scale*a/b : null;
const num = n => Number.isFinite(n) ? Math.round(n).toLocaleString('ko-KR') : '—';
const won = n => n == null ? '—' : `${num(n)}원`;
const pct = (n,d=1) => n == null ? '—' : `${(100*n).toFixed(d)}%`;
const dayBack = (date,n) => new Date(Date.parse(date+'T00:00:00Z')-n*86400000).toISOString().slice(0,10);
function renderResults(data,health) {
  const start = dayBack(data.today,7);
  const end = dayBack(data.today,1);
  const rows = data.accounts.flatMap(a=>a.ads).filter(retinal)
    .flatMap(a=>a.daily.filter(d=>d.date>=start && d.date<=end));
  if (!rows.length || !data.collected_at) throw Error('No rows');
  const sum = (key,windowKey) => {
    const values = rows.map(d=>windowKey ? d.by_window?.[windowKey]?.[key] : d[key]);
    return values.every(Number.isFinite) ? values.reduce((a,b)=>a+b,0) : null;
  };
  const [cost,imp,click,view] = ['spend','impressions','clicks','lpv'].map(k=>sum(k));
  const [buy,rev,cart,pay] = ['purchases','revenue','cart','checkout'].map(k=>sum(k,'1d_click'));
  const baseROAS = ratio(sum('revenue'),cost), weekROAS = ratio(sum('revenue','7d_click'),cost);
  const entries = [
    ['광고비',won(cost)],['구매',num(buy)+(buy==null?'':'건')],['CPA',won(ratio(cost,buy))],['ROAS',pct(ratio(rev,cost))],
    ['CPM',won(ratio(cost,imp,1000))],['링크 CTR',pct(ratio(click,imp),2)],['링크 CPC',won(ratio(cost,click))],['구매 / 클릭',pct(ratio(buy,click),2)]
  ];
  const dl = document.createElement('dl');
  for (const [title,value] of entries) {
    const item = document.createElement('div');
    const dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = title;
    dd.textContent = value;
    item.append(dt,dd);
    dl.append(item);
  }
  pick('#kpi').replaceChildren(dl);
  const funnel = [['노출',imp],['링크 클릭',click],['랜딩 조회',view],['장바구니',cart],['결제 시작',pay],['구매',buy]];
  pick('#funnel').replaceChildren(...funnel.map(([key,value])=>{
    const part = document.createElement('span');
    part.textContent = `${key} ${num(value)}`;
    return part;
  }));
  const old = Date.now()-Date.parse(data.collected_at)>30*3600*1000;
  const state = health && health.status!=='collected' ? '최근 조회 실패 · ' : old ? '갱신 지연 · ' : '';
  const collected = data.collected_at.slice(0,16).replace('T',' ');
  pick('#period').textContent = `${state}${start.slice(5).replace('-','/')} – ${end.slice(5).replace('-','/')} 마감 7일 · 클릭 후 1일 · 전체 계정 · ${collected} 수집 (한국 시간)`;
  const estimated = rows.some(r=>r.revenue_computed) ? ' · 역산한 매출 포함' : '';
  pick('#source').textContent = `클릭 후 1일 구매금액 ${won(rev)} · Meta 기본 ROAS ${pct(baseROAS)}${estimated} · 클릭 후 7일 ROAS ${pct(weekROAS)}. 노출일 기준이며 지연 전환에 따라 달라질 수 있습니다.`;
}
async function loadResults() {
  const fetchJSON = async name => {
    const res = await fetch(`../../glowderm-cbo/${name}.json`,{cache:'no-cache',signal:AbortSignal.timeout(10000)});
    if (!res.ok) throw Error('No data');
    return res.json();
  };
  try {
    const [data,health] = await Promise.all([fetchJSON('ccfm'),fetchJSON('ccfm_status').catch(()=>null)]);
    renderResults(data,health);
  } catch {
    for (const id of ['#kpi','#funnel','#source']) pick(id).replaceChildren();
    pick('#period').textContent = '최근 수치를 불러오지 못했습니다. CCFM 대시보드에서 수집 시각과 성과를 확인하세요.';
  }
}

nav.forEach(link => link.addEventListener('click',event=>{
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
  event.preventDefault();
  if (location.hash !== link.hash) history.pushState(null,'',link.hash);
  selectSection(true);
}));
window.addEventListener('hashchange',()=>selectSection(true));
const filters = [...document.querySelectorAll('[data-group]')];
for (const button of filters) {
  button.addEventListener('click', () => {
    filters.forEach(item => item.setAttribute('aria-pressed',String(item === button)));
    const group = button.dataset.group;
    for (const entry of document.querySelectorAll('#bank [data-set]')) {
      entry.hidden = group !== 'all' && entry.dataset.set !== group;
    }
  });
}
selectSection(false);
