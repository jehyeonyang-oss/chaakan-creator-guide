const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const storageKey='glowderm-retinal-human-pa-20261211-checks';
let saved={};try{saved=JSON.parse(localStorage.getItem(storageKey)||'{}')}catch{}
$$('[data-check]').forEach(c=>{c.checked=!!saved[c.dataset.check];c.addEventListener('change',()=>{saved[c.dataset.check]=c.checked;try{localStorage.setItem(storageKey,JSON.stringify(saved))}catch{}})});
$('#resetChecks').addEventListener('click',()=>{$$('[data-check]').forEach(c=>c.checked=false);saved={};try{localStorage.removeItem(storageKey)}catch{}});
$$('[data-filter]').forEach(b=>b.addEventListener('click',()=>{$$('[data-filter]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));let n=0;$$('.ref').forEach(c=>{c.hidden=b.dataset.filter!=='all'&&c.dataset.kind!==b.dataset.filter;if(!c.hidden)n++});$('#refCount').textContent=n+'건 표시'}));
const dialog=$('#videoDialog'),player=$('#player');
$$('[data-video]').forEach(b=>b.addEventListener('click',()=>{$('#videoError').hidden=true;player.src=b.dataset.video;dialog.showModal();player.play().catch(()=>{})}));
player.addEventListener('error',()=>{$('#videoError').hidden=false});
$('#closeVideo').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
dialog.addEventListener('close',()=>{player.pause();player.removeAttribute('src');player.load()});
function calc(){const daily=Math.max(0,Number($('#daily').value)||0),days=Math.min(60,Math.max(1,Number($('#days').value)||1)),cpa=Math.max(1,Number($('#cpa').value)||1);$('#phaseCost').textContent=(daily*days*2).toLocaleString('ko-KR')+'원';$('#totalCost').textContent=(daily*days*4).toLocaleString('ko-KR')+'원';$('#orders').textContent=(daily*days/cpa).toFixed(1)+'건'}
['daily','days','cpa'].forEach(k=>$('#'+k).addEventListener('input',calc));calc();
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
$('#copyPlan').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(checklist);$('#copyStatus').textContent='복사했습니다'}catch{$('#copyFallback textarea').value=checklist;$('#copyFallback').showModal();$('#copyFallback textarea').select();$('#copyStatus').textContent='내용을 선택해 복사하세요'}});
$('#closeCopy').addEventListener('click',()=>$('#copyFallback').close());
const io=new IntersectionObserver(entries=>{for(const x of entries)if(x.isIntersecting){$$('nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+x.target.id))}},{rootMargin:'-10% 0px -75% 0px'});$$('main>section').forEach(s=>io.observe(s));
