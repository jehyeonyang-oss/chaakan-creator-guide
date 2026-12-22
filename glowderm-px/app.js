'use strict';
const products={mela:{name:'TXA 5% 멜라 크림',cost:2233+7/12,management:8.09},retinal:{name:'레티날 0.1% 크림',cost:2533+7/12,management:8.09},cleanser:{name:'TXA 팩클렌저',cost:2409+1/6,management:6.09}};
const $=id=>document.getElementById(id);
const won=n=>new Intl.NumberFormat('ko-KR',{maximumFractionDigits:0}).format(Math.round(n))+'원';
const count=n=>new Intl.NumberFormat('ko-KR').format(n)+'개';
function calculate(a){
 const revenue=a.price/1.1,vat=a.price-revenue,welfare=a.price*a.welfare/100,management=(a.price-welfare)*a.management/100,card=a.price*a.card/100,logistics=revenue*a.logistics/100,reserve=revenue*a.reserve/100;
 const contribution=revenue-welfare-management-card-a.cost-logistics-reserve;
 return {revenue,vat,welfare,management,card,logistics,reserve,contribution,monthly:contribution*a.quantity-a.fixed,breakEven:contribution>0?Math.ceil(a.fixed/contribution):null};
}
function getValues(){const values={};for(const key of ['price','quantity','cost','welfare','management','card','logistics','reserve','fixed'])values[key]=Number($(key).value);return values;}
function render(){
 const valid=$('calc-form').checkValidity();$('input-error').hidden=valid;
 if(!valid){$('unit-profit').textContent='—';$('profit-status').textContent='정확한 계산을 위해 입력값을 확인해 주세요.';for(const id of ['r-price','r-vat','r-welfare','r-management','r-card','r-cost','r-logistics','r-reserve','monthly-sales','monthly-revenue','monthly-profit','break-even'])$(id).textContent='—';return;}
 const a=getValues(),r=calculate(a);$('calc-context').textContent=products[$('product').value].name+' / 1개 기준';
 $('unit-profit').innerHTML=new Intl.NumberFormat('ko-KR',{maximumFractionDigits:0}).format(Math.round(r.contribution))+'<span>원</span>';
 $('unit-profit').classList.toggle('negative',r.contribution<0);
 $('profit-status').textContent=r.contribution>0?'현재 입력 조건에서는 변동비를 회수합니다.':r.contribution===0?'변동비만 회수하며 추가 고정비를 충당할 이익은 없습니다.':'판매할수록 변동비 손실이 커지는 조건입니다.';
 $('profit-status').classList.toggle('negative',r.contribution<0);
 $('r-price').textContent=won(a.price);$('r-cost').textContent='− '+won(a.cost);
 for(const k of ['vat','welfare','management','card','logistics','reserve'])$('r-'+k).textContent='− '+won(r[k]);
 $('monthly-sales').textContent=won(a.price*a.quantity);$('monthly-revenue').textContent=won(r.revenue*a.quantity);
 $('monthly-profit').textContent=won(r.monthly);$('monthly-profit').classList.toggle('negative',r.monthly<0);
 $('break-even').textContent=r.contribution>0?(a.fixed===0?'고정비 0원 · 0개':count(r.breakEven)):r.contribution===0&&a.fixed===0?'변동비만 회수':'달성 불가 · 개당 이익 없음';
}
function productChanged(){const p=products[$('product').value];$('cost').value=p.cost;$('management').value=p.management;render();}
$('calc-form').addEventListener('input',render);$('calc-form').addEventListener('submit',e=>e.preventDefault());$('product').addEventListener('change',productChanged);
$('reset').addEventListener('click',()=>{HTMLFormElement.prototype.reset.call($('calc-form'));productChanged();});
$('print').addEventListener('click',()=>window.print());
function renderPrice(){const form=$('price-form');if(!form.checkValidity()){$('price-ceiling').textContent='입력값 확인';return;}const price=Number($('market-price').value)*(1-Number($('discount').value)/100)*Number($('weight').value);$('price-ceiling').textContent=won(Math.round(price/10)*10);}
$('price-form').addEventListener('input',renderPrice);$('price-form').addEventListener('submit',e=>e.preventDefault());
for(const price of [7900,9900,12900]){const tr=document.createElement('tr');const th=document.createElement('th');th.scope='row';th.textContent=won(price);tr.append(th);for(const p of Object.values(products)){const td=document.createElement('td');td.textContent=won(calculate({price,quantity:1,cost:p.cost,welfare:7.2,management:p.management,card:2.5,logistics:15,reserve:3,fixed:0}).contribution);tr.append(td);}$('scenario-rows').append(tr);}
render();renderPrice();

// Direct links and browser back always restore the corresponding section.
const panels=[...document.querySelectorAll('[data-panel]')];
const tabs=[...document.querySelectorAll('.nav [role="tab"]')];
function showHash(scroll=true){
 const raw=location.hash.slice(1)||'overview';
 const target=document.getElementById(raw)||document.getElementById('overview');
 const panel=target.closest('[data-panel]')||document.getElementById('overview');
 for(const p of panels)p.hidden=p!==panel;
 for(const tab of tabs){const active=tab.getAttribute('aria-controls')===panel.id;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;}
 if(scroll){if(target===panel||raw==='main'||raw==='decision'){window.scrollTo({top:0,behavior:'instant'});}else target.scrollIntoView({block:'start'});}
}
window.addEventListener('hashchange',()=>showHash());
tabs.forEach((tab,i)=>tab.addEventListener('keydown',e=>{let next;if(e.key==='ArrowRight')next=(i+1)%tabs.length;else if(e.key==='ArrowLeft')next=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')next=0;else if(e.key==='End')next=tabs.length-1;else return;e.preventDefault();tabs[next].focus();location.hash=tabs[next].getAttribute('aria-controls');}));
showHash(false);
let detailStates=[];
window.addEventListener('beforeprint',()=>{detailStates=[...document.querySelectorAll('details')].map(e=>[e,e.open]);for(const [e] of detailStates)e.open=true;});
window.addEventListener('afterprint',()=>{for(const [e,open] of detailStates)e.open=open;showHash(false);});
