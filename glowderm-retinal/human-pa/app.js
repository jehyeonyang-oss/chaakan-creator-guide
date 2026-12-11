// 기획안(index.html)·인수인계(handoff.html) 공용. 각 기능은 해당 요소가 있을 때만 붙는다.
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];

// 업무 체크: 이 기기 메모로만 저장
const storageKey='glowderm-retinal-human-pa-20261211-checks';
const checks=$$('[data-check]');
if(checks.length){
  let saved={};try{saved=JSON.parse(localStorage.getItem(storageKey)||'{}')||{}}catch{saved={}}
  checks.forEach(c=>{c.checked=!!saved[c.dataset.check];c.addEventListener('change',()=>{saved[c.dataset.check]=c.checked;try{localStorage.setItem(storageKey,JSON.stringify(saved))}catch{}})});
  const reset=$('#resetChecks');
  if(reset)reset.addEventListener('click',e=>{e.preventDefault();checks.forEach(c=>c.checked=false);saved={};try{localStorage.removeItem(storageKey)}catch{}});
}

// 레퍼런스 필터
const refCount=$('#refCount');
$$('[data-filter]').forEach(b=>b.addEventListener('click',()=>{
  $$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
  let n=0;$$('.ref').forEach(c=>{c.hidden=b.dataset.filter!=='all'&&c.dataset.kind!==b.dataset.filter;if(!c.hidden)n++});
  if(refCount)refCount.textContent=n+'건 표시';
}));

// 영상 다이얼로그
const dialog=$('#videoDialog'),player=$('#player'),videoError=$('#videoError');
if(dialog&&player&&typeof dialog.showModal==='function'){
  $$('[data-video]').forEach(b=>b.addEventListener('click',()=>{if(videoError)videoError.hidden=true;player.src=b.dataset.video;dialog.showModal();player.play().catch(()=>{})}));
  player.addEventListener('error',()=>{if(videoError)videoError.hidden=false});
  const close=$('#closeVideo');if(close)close.addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
  dialog.addEventListener('close',()=>{player.pause();player.removeAttribute('src');player.load()});
}

// 예산 계산기
const daily=$('#daily'),days=$('#days'),cpa=$('#cpa'),phaseCost=$('#phaseCost'),totalCost=$('#totalCost'),orders=$('#orders');
if(daily&&days&&cpa&&phaseCost&&totalCost&&orders){
  const calc=()=>{const d=Math.max(0,Number(daily.value)||0),n=Math.min(60,Math.max(1,Number(days.value)||1)),c=Math.max(1,Number(cpa.value)||1);phaseCost.textContent=(d*n*2).toLocaleString('ko-KR')+'원';totalCost.textContent=(d*n*4).toLocaleString('ko-KR')+'원';orders.textContent=(d*n/c).toFixed(1)+'건'};
  [daily,days,cpa].forEach(x=>x.addEventListener('input',calc));calc();
}

// 실행 체크리스트 복사
const checklist=`[글로우덤 레티날 · 국내 무가 시딩 실행 체크리스트]
□ 레티날 옵션 매칭·오출고 회수/CS 처리 완료 확인
□ 히든 랜딩 옵션·배너 할인율과 실제 결제금액 통일
□ CCFM 활성/대기/수정 영상 목록과 다음 투입일 확보
□ 바이럴·SEO 담당과 시작일 정리
□ 최종 제품 사용법·임상 원본·FAQ·Meta 권한 확보
□ 1차 발송 상한 20명, 제품 재고·배송비 확정
□ 릴스1 + 동일편집 클린본1 + 원본6종 + 사용기록 합의
□ 광고 사용권·PA 기간(90일 제안), 재편집 범위 합의
□ 협찬 표시·자동DM·UTM·할인코드 조건 확인
□ 실사/AI 브랜드 광고 A/B 후 동일 영상 PA 비교
□ 구매 CPA·ROAS·확정 순매출·취소환불 대조
□ 예산·손실 한도·필요 표본을 집행 전 확정
모집 수량·기간·예산은 제안. 아직 발송·광고 집행하지 않음.`;
const copyBtn=$('#copyPlan'),copyStatus=$('#copyStatus'),copyFallback=$('#copyFallback');
if(copyBtn){
  const status=t=>{if(copyStatus)copyStatus.textContent=t};
  copyBtn.addEventListener('click',async()=>{
    try{if(!navigator.clipboard)throw Error('no clipboard');await navigator.clipboard.writeText(checklist);status('복사했습니다')}
    catch{const ta=copyFallback&&copyFallback.querySelector('textarea');if(ta&&typeof copyFallback.showModal==='function'){ta.value=checklist;copyFallback.showModal();ta.select();status('내용을 선택해 복사하세요')}else status('복사하지 못했습니다')}
  });
  const closeCopy=$('#closeCopy');if(closeCopy&&copyFallback)closeCopy.addEventListener('click',()=>copyFallback.close());
}

// 섹션 pill 네비 active 표시 (기획안 페이지)
const pills=$$('.pills a'),pillBar=$('.pills-in');
if(pills.length&&'IntersectionObserver' in window){
  const io=new IntersectionObserver(entries=>{for(const x of entries)if(x.isIntersecting){pills.forEach(a=>{const on=a.hash==='#'+x.target.id;a.classList.toggle('active',on);if(on){a.setAttribute('aria-current','true');if(pillBar)pillBar.scrollTo({left:a.offsetLeft-pillBar.clientWidth/2+a.offsetWidth/2,behavior:'smooth'})}else a.removeAttribute('aria-current')})}},{rootMargin:'-30% 0px -60% 0px'});
  $$('main>section[id]').forEach(s=>io.observe(s));
}
