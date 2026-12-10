(() => {
  const $ = (selector) => document.querySelector(selector);
  const buttons = [...document.querySelectorAll('.choice')];
  const categories = [
    {name:'Гардеробная система',price:206000,height:2400,depth:600},
    {name:'Шкаф в спальню или детскую',price:82000,height:2400,depth:600},
    {name:'Рабочая зона или ТВ-тумба',price:21500,height:750,depth:600},
    {name:'Кухня с профилем Gola',price:173300,height:2200,depth:600}
  ];
  const fields = {width:$('#calc-width'),height:$('#calc-height'),depth:$('#calc-depth')};
  const format = new Intl.NumberFormat('ru-RU');
  const motion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const slider = $('#width'), type = $('#calc-kind'), hardware = $('#hardware'), lighting = $('#lighting');
  let heroKind=0;
  let lastScene='';
  function dimensions() {
    return Object.fromEntries(Object.entries(fields).map(([name,field])=>{
      const value = field.valueAsNumber;
      const fallback = {width:1200,...categories[Number(type.value)]}[name];
      return [name,Number.isFinite(value)?Math.max(Number(field.min),Math.min(Number(field.max),value)):fallback];
    }));
  }
  const money = n => 'от '+format.format(n)+' ₽';
  const round = n => Math.round(n/100)*100;
  function quote(kind, dims, premium, lit) {
    const model = categories[kind], widthFactor = dims.width/1200;
    const shapeFactor = .52+.31*dims.height/model.height+.17*dims.depth/model.depth;
    return round(model.price*widthFactor*shapeFactor*(premium?1.18:1)+(lit?widthFactor*8400:0));
  }
  function pick(kind) {
    const prev = Number(type.value);
    type.value=String(kind);
    if(prev!==kind){
      fields.height.value=categories[kind].height;
      fields.depth.value=categories[kind].depth;
    }
    if(kind<3) heroKind=kind;
    sync();
  }
  window.furnitureSelection = () => ({category:heroKind,width:dimensions().width});
  function sync() {
    const kind=Number(type.value), model=categories[kind], dims=dimensions();
    const widthLabel=format.format(dims.width)+' мм', premium=hardware.value==='premium';
    const budget=money(quote(kind,dims,premium,lighting.checked));
    const fittedHero=kind===heroKind;
    const headline=fittedHero?budget:money(quote(heroKind,{...categories[heroKind],width:dims.width},false,false));
    buttons.forEach((button,index)=>button.setAttribute('aria-pressed',String(index===heroKind)));
    slider.value=String(dims.width);
    $('#size').textContent=widthLabel;
    $('#price').textContent=headline;
    $('#calc-price').textContent=budget;
    $('#calc-name').textContent=model.name;
    $('#calc-dimensions').textContent=[dims.width,dims.height,dims.depth].map(n=>format.format(n)).join(' × ')+' мм';
    $('#light-cost').textContent='+'+format.format(round(dims.width/1200*8400))+' ₽';
    $('#request-kind').textContent=model.name;
    $('#request-width').textContent=widthLabel;
    $('#request-price').textContent=budget;
    const sceneState=heroKind+'|'+dims.width;
    if (sceneState!==lastScene) {
      lastScene=sceneState;
      $('.scene').setAttribute('aria-label',categories[heroKind].name+', '+widthLabel);
      document.dispatchEvent(new CustomEvent('furniturechange',{detail:window.furnitureSelection()}));
    }
  }
  buttons.forEach((button,index)=>button.addEventListener('click',()=>pick(index)));
  type.addEventListener('change',()=> {
    const kind=Number(type.value);
    fields.height.value=categories[kind].height;
    fields.depth.value=categories[kind].depth;
    if(kind<3)heroKind=kind;
    sync();
  });
  slider.addEventListener('input',()=> {
    fields.width.value=slider.value;
    pick(heroKind);
  });
  Object.entries(fields).forEach(([name,field])=>{
    field.addEventListener('input',sync);
    field.addEventListener('change',()=>{field.value=dimensions()[name];sync();});
  });
  hardware.addEventListener('change',sync);
  lighting.addEventListener('change',sync);
  $('#order').addEventListener('click',()=>pick(heroKind));
  document.querySelectorAll('[data-pick]').forEach(link=>link.addEventListener('click',()=>pick(Number(link.dataset.pick))));
  document.querySelectorAll('.product').forEach(card=>{
    const buttons=[...card.querySelectorAll('[data-diagram]')];
    const art=card.querySelector('.product-art');
    buttons.forEach(button=>button.addEventListener('click',()=>{
      art.toggleAttribute('data-inside',button.dataset.diagram==='inside');
      buttons.forEach(tab=>tab.setAttribute('aria-pressed',String(tab===button)));
    }));
  });
  const form=$('#request'), telephone=$('#telephone');
  telephone.addEventListener('input',()=>telephone.setCustomValidity(''));
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    const digits=telephone.value.replace(/\D/g,'');
    telephone.setCustomValidity(digits.length<10||digits.length>15?'Укажите номер с кодом города или оператора.':'');
    if(!form.reportValidity())return;
    const name=$('#customer').value.trim(), district=$('#district').value.trim();
    const message=['Здравствуйте! Хочу заказать бесплатный 3D-проект.', '', 'Имя: '+name,'Телефон: '+telephone.value.trim(),'Район: '+district,'Мебель: '+$('#request-kind').textContent,'Габариты (Ш × В × Г): '+$('#calc-dimensions').textContent,'Фурнитура: '+(hardware.value==='premium'?'Blum Премиум':'Стандарт'),'Подсветка: '+(lighting.checked?'да':'нет'),'Ориентировочный бюджет: '+$('#request-price').textContent].join('\n');
    $('#request-text').value=message;
    $('#request-send').hidden=false;
    try {
      await navigator.clipboard.writeText(message);
      $('#request-status').textContent='Заявка скопирована. Вставьте её в сообщения фабрики.';
    } catch {
      $('#request-status').textContent='Заявка готова. Скопируйте текст и отправьте его в ВК.';
      $('#request-text').select();
    }
  });
  sync();
  window.lucide?.createIcons();
  if(matchMedia('(hover:hover) and (pointer:fine)').matches){
    document.querySelectorAll('[data-light]').forEach(panel=>{
      panel.addEventListener('pointermove',event=>{
        const rect=panel.getBoundingClientRect();
        const x=(event.clientX-rect.left)/rect.width,y=(event.clientY-rect.top)/rect.height;
        panel.style.setProperty('--mouse-x',x*100+'%');
        panel.style.setProperty('--mouse-y',y*100+'%');
        if(!motion&&panel.classList.contains('material')){
          panel.style.setProperty('--rx',(0.5-y)*5+'deg');
          panel.style.setProperty('--ry',(x-0.5)*5+'deg');
        }
      });
      panel.addEventListener('pointerleave',()=>{panel.style.removeProperty('--rx');panel.style.removeProperty('--ry');});
    });
  }
  if(!window.gsap||motion)return;
  const title=$('h1'), split=window.SplitType?new SplitType(title,{types:'chars',tagName:'span'}):null;
  gsap.timeline().from(split?.chars||title,{opacity:0,y:15,duration:.65,stagger:.016,onComplete:()=>split?.revert()})
    .from('.copy>p:last-child',{opacity:0,y:10,duration:.55},.25).from('.config',{opacity:0,y:16,duration:.7},.32);
  const cta=$('#order');
  cta.addEventListener('pointermove',event=>{
    if(event.pointerType!=='mouse')return;
    const rect=cta.getBoundingClientRect();
    gsap.to(cta,{x:(event.clientX-rect.left-rect.width/2)*.09,y:(event.clientY-rect.top-rect.height/2)*.15,duration:.25,overwrite:true});
  });
  cta.addEventListener('pointerleave',()=>gsap.to(cta,{x:0,y:0,duration:.4,overwrite:true}));
  if(window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    document.querySelectorAll('[data-reveal]').forEach(item=>{
      gsap.fromTo(item,{opacity:.35,y:16},{opacity:1,y:0,duration:.65,clearProps:'opacity,transform',
        scrollTrigger:{trigger:item,start:'top 94%',once:true}});
    });
  }
})();
