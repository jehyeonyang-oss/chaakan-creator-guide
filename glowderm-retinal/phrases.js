(()=>{'use strict';const data=JSON.parse(document.querySelector('#phrase-data').textContent).rows;
const cards=[...document.querySelectorAll('.phrase')],groups=[...document.querySelectorAll('.group')];
let category='all';const q=document.querySelector('#search'),origin=document.querySelector('#origin'),ingredient=document.querySelector('#ingredient');
const keywords=['꺼진 팔자','볼륨 UP','올라붙는','채우고','삭제','압도적 리프팅','바르는','9만 샷','피부과급','다음 날 아침','즉각 개선','고민 종결','초강력','침투','고강도','전달력','나노 레티날','황금 배합'];
const wordHost=document.querySelector('#words');keywords.forEach(w=>{if(!data.some(r=>r.phrase.includes(w)))return;const s=document.createElement('span');s.textContent=w;wordHost.append(s)});
function render(){const term=q.value.trim().toLocaleLowerCase();const visible=data.filter(r=>(category==='all'||r.category===category)&&(origin.value==='all'||(origin.value==='new')===r.fresh)&&(ingredient.value==='all'||ingredient.value===r.ingredient)&&[r.phrase,r.brand,r.product].join(' ').toLocaleLowerCase().includes(term));const ids=new Set(visible.map(r=>r.id));cards.forEach(c=>c.hidden=!ids.has(c.dataset.id));groups.forEach(g=>g.hidden=!g.querySelector('.phrase:not([hidden])'));
document.querySelector('#count').textContent='광고 '+groups.filter(g=>!g.hidden).length+'개 · 표현 '+visible.length+'개';document.querySelector('#empty').hidden=!!visible.length}
document.querySelectorAll('[data-category]').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.category;document.querySelectorAll('[data-category]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render()}));q.addEventListener('input',render);origin.addEventListener('change',render);ingredient.addEventListener('change',render);
const viewer=document.querySelector('#viewer'),vimg=viewer.querySelector('img');
document.querySelectorAll('.thumb[data-full]').forEach(b=>b.addEventListener('click',()=>{vimg.src=b.dataset.full;vimg.alt=b.dataset.alt;viewer.showModal()}));
viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});document.querySelector('#close-viewer').addEventListener('click',()=>viewer.close());render();})();
