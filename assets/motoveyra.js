(function(){
  'use strict';
  const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
  const money=n=>n.toFixed(2).replace('.',',')+' €';
  try{const q=new URLSearchParams(location.search);if(q.get('owner')==='1')localStorage.setItem('mv_owner','1');if(q.get('owner')==='0')localStorage.removeItem('mv_owner');}catch(_){}
  const hit=e=>{try{
    if(localStorage.getItem('mv_owner')==='1')return;
    const today=new Date().toISOString().slice(0,10);
    let seen={};try{seen=JSON.parse(localStorage.getItem('mv_seen')||'{}');}catch(_){}
    if(seen.d!==today)seen={d:today,e:[]};
    if(seen.e.includes(e))return;
    seen.e.push(e);localStorage.setItem('mv_seen',JSON.stringify(seen));
    let v=localStorage.getItem('mv_vid');if(!v){v=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('mv_vid',v);}
    fetch('/.netlify/functions/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({e,v}),keepalive:true});
  }catch(_){}};
  hit('view');
  const PROD_IMG='images/helmet-1.jpg', PROD_NAME='MotoVeyra Pro';
  const CART_KEY='mv_cart_v1';

  /* ---------- countdown (announcement bar) ---------- */
  const cd=$('#cd');
  if(cd){
    const end=Date.now()+ (10*3600+44*60+27)*1000; // ~10h 44m
    const pad=n=>String(n).padStart(2,'0');
    const tick=()=>{let s=Math.max(0,Math.floor((end-Date.now())/1000));
      const h=Math.floor(s/3600);s%=3600;const m=Math.floor(s/60);s%=60;
      cd.innerHTML=`<b>${pad(h)}</b>Std <b>${pad(m)}</b>Min <b>${pad(s)}</b>Sek`;};
    tick(); setInterval(tick,1000);
  }

  /* ---------- gallery ---------- */
  const track=$('#gTrack'), dotsBox=$('#gDots');
  const slides=$$('.g-slide',track);
  slides.forEach((_,i)=>{const d=document.createElement('button');d.className='g-dot'+(i===0?' on':'');d.onclick=()=>track.scrollTo({left:track.clientWidth*i,behavior:'smooth'});dotsBox.appendChild(d);});
  const dots=$$('.g-dot',dotsBox);
  let gi=0;
  track.addEventListener('scroll',()=>{const i=Math.round(track.scrollLeft/track.clientWidth);if(i!==gi){gi=i;dots.forEach((d,k)=>d.classList.toggle('on',k===i));}});
  $('#gPrev').onclick=()=>track.scrollTo({left:track.clientWidth*Math.max(0,gi-1),behavior:'smooth'});
  $('#gNext').onclick=()=>track.scrollTo({left:track.clientWidth*Math.min(slides.length-1,gi+1),behavior:'smooth'});

  /* ---------- per-helmet size dropdowns ---------- */
  const VLABELS={S:'Größe S',M:'Größe M',L:'Größe L',XL:'Größe XL',XXL:'Größe XXL'};
  function selTier(){return $('#tiers .tier.sel');}
  function curUnits(){return $$('.vSelect',selTier()).map(s=>({id:s.value,label:VLABELS[s.value]||s.value}));}
  $$('.vSelect').forEach(s=>{
    ['click','mousedown','pointerdown'].forEach(ev=>s.addEventListener(ev,e=>e.stopPropagation()));
    s.addEventListener('change',e=>e.stopPropagation());
  });

  /* ---------- bundle + add-ons (global order bumps) ---------- */
  const tiers=$$('#tiers .tier');
  function orderTotal(){
    let sum=parseFloat(selTier().dataset.price);
    $$('.addon.on').forEach(a=>sum+=parseFloat(a.dataset.addon));
    return sum;
  }
  function render(){
    const t=selTier();
    $$('#atcMain, #atcSticky').forEach(b=>b.textContent='IN DEN WARENKORB · '+money(orderTotal()));
    $('#stickyPrice').textContent=money(parseFloat(t.dataset.price));
    const cc=$('.sticky .cc'); if(cc) cc.textContent=money(parseFloat(t.dataset.compare));
  }
  tiers.forEach(t=>t.querySelector('.tier-main').onclick=()=>{tiers.forEach(x=>x.classList.remove('sel'));t.classList.add('sel');render();});
  function bindAddon(el){if(el)el.onclick=e=>{e.preventDefault();el.classList.toggle('on');render();};}
  $$('.addon').forEach(bindAddon);

  /* ---------- accordions ---------- */
  $$('.acc-q').forEach(q=>q.onclick=()=>{
    const it=q.parentElement, a=q.nextElementSibling, open=it.classList.contains('open');
    it.classList.toggle('open');a.style.maxHeight=open?null:a.scrollHeight+'px';
  });

  /* ---------- cart ---------- */
  const read=()=>{try{return JSON.parse(localStorage.getItem(CART_KEY))||[];}catch(e){return [];}};
  const write=c=>{try{localStorage.setItem(CART_KEY,JSON.stringify(c));}catch(e){}};
  function bubble(){const c=read();const n=c.reduce((s,l)=>s+l.qty,0);const b=$('#cartBubble');if(n>0){b.hidden=false;b.textContent=n;}else b.hidden=true;}
  function cartTotal(){return read().reduce((s,l)=>s+l.price*l.qty,0);}
  function renderCart(){
    const body=$('#cartBody'), c=read();
    if(!c.length){body.innerHTML='<div class="cart-empty">Dein Warenkorb ist leer.<br>Fahr diese Saison smarter 🏍️</div>';}
    else body.innerHTML=c.map((l,i)=>`
      <div class="cart-line">
        <img src="${l.img}" alt="">
        <div style="flex:1;min-width:0">
          <div class="cl-name">${l.name}</div>
          <div class="cl-sub">${l.sub}</div>
          <div class="qty"><button data-dec="${i}">–</button><span>${l.qty}</span><button data-inc="${i}">+</button></div>
          <button class="cl-remove" data-rm="${i}">Entfernen</button>
        </div>
        <div class="cl-price">${money(l.price*l.qty)}</div>
      </div>`).join('');
    $('#cartTotal').textContent=money(cartTotal());
    bubble();
    $$('[data-inc]',body).forEach(b=>b.onclick=()=>{const c=read();c[b.dataset.inc].qty++;write(c);renderCart();});
    $$('[data-dec]',body).forEach(b=>b.onclick=()=>{const c=read();if(--c[b.dataset.dec].qty<=0)c.splice(b.dataset.dec,1);write(c);renderCart();});
    $$('[data-rm]',body).forEach(b=>b.onclick=()=>{const c=read();c.splice(b.dataset.rm,1);write(c);renderCart();});
  }
  function openCart(){renderCart();$('#drawer').classList.add('open');$('#scrim').classList.add('open');document.body.style.overflow='hidden';}
  function closeCart(){$('#drawer').classList.remove('open');$('#scrim').classList.remove('open');document.body.style.overflow='';}
  function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(t._t);t._t=setTimeout(()=>t.classList.remove('show'),2200);}

  function addToCart(){
    const t=selTier();
    const addons=[]; $$('.addon.on').forEach(a=>{if(a.dataset.aid)addons.push(a.dataset.aid);});
    const c=read();
    const units=curUnits();
    const sizeTxt=units.length>1?units.map(u=>u.label).join(' + '):units[0].label;
    const extraTxt=addons.length?(' · +'+addons.length+' Extra'+(addons.length>1?'s':'')):'';
    c.push({handle:'motoveyra-pro', tier:t.dataset.tier, qty:1, addons,
      units, variant:units[0].id, variantLabel:units[0].label,
      name:t.dataset.name, sub: sizeTxt+extraTxt,
      price:orderTotal(), img: PROD_IMG});
    write(c); openCart(); toast('In den Warenkorb 🏍️'); hit('atc');
  }
  $('#atcMain').onclick=addToCart;
  $('#atcSticky').onclick=addToCart;
  $('#cartBtn').onclick=openCart;
  const mBtn=$('#menuBtn'), navEl=$('#nav');
  if(mBtn&&navEl){
    mBtn.onclick=e=>{e.stopPropagation();const o=navEl.classList.toggle('open');mBtn.setAttribute('aria-expanded',o);};
    navEl.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{navEl.classList.remove('open');mBtn.setAttribute('aria-expanded','false');}));
    document.addEventListener('click',e=>{if(navEl.classList.contains('open')&&!navEl.contains(e.target)&&e.target!==mBtn){navEl.classList.remove('open');mBtn.setAttribute('aria-expanded','false');}});
  }
  $('#cartClose').onclick=closeCart;
  $('#keepShopping').onclick=closeCart;
  $('#scrim').onclick=closeCart;
  $('#checkoutBtn').onclick=()=>{if(read().length)location.href='checkout.html';else toast('Dein Warenkorb ist leer');};

  /* ---------- misc ---------- */
  $('#toTop').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
  window.addEventListener('scroll',()=>{$('#toTop').style.display=window.scrollY>600?'flex':'none';});
  $('#toTop').style.display='none';

  /* ---------- review carousel ---------- */
  (function(){
    const rt=$('#rvTrack'); if(!rt) return;
    const rs=$$('.rv-slide',rt), rd=$$('#rvDots button');
    const step=()=>rs[0]?rs[0].offsetWidth:rt.clientWidth;
    const cur=()=>Math.round(rt.scrollLeft/step());
    const go=i=>{i=Math.max(0,Math.min(rs.length-1,i));rt.scrollTo({left:i*step(),behavior:'smooth'});};
    const p=$('#rvPrev'),n=$('#rvNext');
    if(p)p.onclick=()=>go(cur()-1); if(n)n.onclick=()=>go(cur()+1);
    rd.forEach((d,i)=>d.onclick=()=>go(i));
    rt.addEventListener('scroll',()=>{const c=cur();rd.forEach((d,i)=>d.classList.toggle('on',i===c));},{passive:true});
  })();

  render(); bubble();
})();
