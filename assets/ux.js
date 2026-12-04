/* Shared navigation, reading progress, and preference synchronization. */
(function(){
 'use strict';
 const root=document.documentElement;
 const header=document.querySelector('header');
 const nav=document.querySelector('nav');
 const menu=document.getElementById('nav-menu');
 const links=document.getElementById('home-nav-links');
 const theme=document.getElementById('theme');
 const progress=document.querySelector('.progress');
 const mobile=matchMedia('(max-width:1050px)');
 const candidates=[...document.querySelectorAll('.home-nav .navlinks a[href^="#"], .story-index a[href^="#"]')].map(a=>({a,target:document.getElementById(a.getAttribute('href').slice(1))})).filter(x=>x.target);
 let scheduled=false, lastOffset=null;
 function updateOffset(){
  const sticky=header&&getComputedStyle(header).position==='sticky';
  const offset=sticky?Math.ceil(header.getBoundingClientRect().height):0;
  if(offset!==lastOffset){root.style.setProperty('--header-offset',offset+'px');lastOffset=offset;}
  return offset;
 }
 function localizeControls(){
  const vi=root.lang==='vi';
  const dark=root.dataset.theme==='dark';
  if(menu){const expanded=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-label',vi?(expanded?'Đóng menu':'Mở menu'):(expanded?'Close menu':'Open menu'));}
  if(theme){theme.setAttribute('aria-pressed',String(dark));theme.setAttribute('title',vi?(dark?'Đổi sang giao diện sáng':'Đổi sang giao diện tối'):(dark?'Switch to light mode':'Switch to dark mode'));}
  const brand=document.querySelector('.brand');if(brand)brand.setAttribute('aria-label',vi?'Trang chủ':'Home');
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=dark?'#151515':'#f7f7f7';
 }
 function refresh(){
  scheduled=false;
  const offset=updateOffset();
  const total=root.scrollHeight-innerHeight;
  if(progress)progress.style.transform='scaleX('+(total>0?Math.min(1,Math.max(0,scrollY/total)):0)+')';
  let current=null;
  for(const item of candidates){if(item.target.getBoundingClientRect().top<=offset+Math.min(innerHeight*.24,170))current=item;}
  if(total>0&&scrollY>=total-4&&candidates.length)current=candidates[candidates.length-1];
  for(const item of candidates){if(item===current){item.a.setAttribute('aria-current','location');item.a.classList.add('active');}else{item.a.removeAttribute('aria-current');item.a.classList.remove('active');}}
 }
 function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(refresh);}}
 function setMenu(open,restoreFocus=false){
  if(!menu||!links)return;
  const active=Boolean(open&&mobile.matches);
  nav.classList.toggle('menu-open',active);menu.setAttribute('aria-expanded',String(active));
  localizeControls();updateOffset();queue();
  if(restoreFocus)menu.focus({preventScroll:true});
 }
 if(menu&&links){
  menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')!=='true';setMenu(open);if(open){const first=links.querySelector('a');if(first)first.focus({preventScroll:true});}});
  links.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a)return;const target=document.getElementById(a.getAttribute('href').slice(1));const wasOpen=menu.getAttribute('aria-expanded')==='true';setMenu(false);if(wasOpen&&target){if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');target.focus({preventScroll:true});}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){e.preventDefault();setMenu(false,true);}});
  document.addEventListener('pointerdown',e=>{if(menu.getAttribute('aria-expanded')==='true'&&!nav.contains(e.target))setMenu(false);});
  const reset=()=>setMenu(false);if(mobile.addEventListener)mobile.addEventListener('change',reset);else mobile.addListener(reset);
  nav.classList.add('nav-enhanced');setMenu(false);
 }
 // Re-sync persisted preferences when navigating back from another story.
 addEventListener('pageshow',event=>{
  if(event.persisted){
   try{
    const lang=localStorage.getItem('portfolio-language')||'en';
    if(lang!==root.lang){const button=[...document.querySelectorAll('[data-language]')].find(b=>b.dataset.language===lang);if(button)button.click();}
    const saved=localStorage.getItem('portfolio-theme');if(saved==='light'||saved==='dark')root.dataset.theme=saved;
   }catch(e){}
  }
  setMenu(false);localizeControls();queue();
 });
 if('ResizeObserver' in window){const resize=new ResizeObserver(queue);if(header)resize.observe(header);if(document.body)resize.observe(document.body);}
 if('MutationObserver' in window){new MutationObserver(()=>{localizeControls();queue();}).observe(root,{attributes:true,attributeFilter:['lang','data-theme']});}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(queue).catch(()=>{});
 localizeControls();queue();
})();
/* Ball motion and decorative project marks. Continuous decorative pointer on mouse devices. */
(function(){
 'use strict';
 const root=document.documentElement;
 const fine=matchMedia('(hover: hover) and (pointer: fine)');
 const forced=matchMedia('(forced-colors: active)');
 const layer=document.createElement('div');layer.className='ball-pointer-layer';layer.setAttribute('aria-hidden','true');layer.innerHTML='<span></span>';
 document.body.appendChild(layer);
 let last=null,frame=0,assetReady=false;
 const asset=new Image();
 asset.onload=()=>{assetReady=true;queue();};
 asset.onerror=()=>{assetReady=false;hide();};
 asset.src=new URL('volleyball.svg?v=20',document.currentScript.src).href;
 function hide(){root.classList.remove('ball-pointer-active');}
 function render(){
  frame=0;
  if(!assetReady||!last||!fine.matches||forced.matches||document.hidden){hide();return;}
  if(last.x<0||last.y<0||last.x>=innerWidth||last.y>=innerHeight){hide();return;}
  const target=document.elementFromPoint(last.x,last.y);
  if(!target){hide();return;}
  layer.style.transform='translate3d('+(last.x-14)+'px,'+(last.y-14)+'px,0)';
  root.classList.add('ball-pointer-active');
 }
 function queue(){if(!frame)frame=requestAnimationFrame(render);}
 function track(e){
  if(e.pointerType!=='mouse'){last=null;hide();return;}
  last={x:e.clientX,y:e.clientY};queue();
 }
 for(const type of ['pointermove','pointerover','pointerdown','pointerup']){
  document.addEventListener(type,track,{passive:true,capture:true});
 }
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget){last=null;hide();}});
 document.addEventListener('pointercancel',()=>{last=null;hide();});
 document.addEventListener('selectionchange',queue);
 addEventListener('blur',()=>{last=null;hide();});
 addEventListener('scroll',queue,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){last=null;hide();}else queue();});
 function watch(query,fn){if(query.addEventListener)query.addEventListener('change',fn);else query.addListener(fn);}
 watch(fine,queue);watch(forced,queue);
 document.querySelectorAll('.project-logo-image').forEach(img=>{
  const show=()=>{if(img.naturalWidth>=24)img.classList.add('loaded');};
  img.addEventListener('load',show);img.addEventListener('error',()=>img.classList.remove('loaded'));if(img.complete)show();
 });
})();

/* Visible activation feedback. Native links and buttons keep their default behavior. */
(function(){
 'use strict';
 let active=null, activeTimer=0, pulse=null, pulseTimer=0, pulseControl=null;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const forced=matchMedia('(forced-colors: active)');
 function clearActive(){
  if(activeTimer){clearTimeout(activeTimer);activeTimer=0;}
  if(active){active.classList.remove('is-activated');active=null;}
 }
 function clearPulse(){
  if(pulseTimer){clearTimeout(pulseTimer);pulseTimer=0;}
  if(pulse){pulse.remove();pulse=null;}
  pulseControl=null;
 }
 function clear(){clearActive();clearPulse();}
 function getControl(event){
  if(!event.isTrusted||event.button!==0||!(event.target instanceof Element))return null;
  const control=event.target.closest('a[href],button');
  return control&&!control.matches(':disabled,[aria-disabled="true"]')?control:null;
 }
 function showPulse(control,x,y){
  if(reduced.matches||forced.matches)return;
  clearPulse();
  const node=document.createElement('span');
  node.className='click-pulse';node.setAttribute('aria-hidden','true');
  node.style.left=x+'px';node.style.top=y+'px';
  document.body.appendChild(node);pulse=node;pulseControl=control;
  pulseTimer=setTimeout(clearPulse,480);
 }
 // Mouse-down starts feedback before a fast same-tab navigation.
 document.addEventListener('pointerdown',event=>{
  const control=getControl(event);
  if(control&&event.pointerType==='mouse')showPulse(control,event.clientX,event.clientY);
 },{capture:true,passive:true});
 document.addEventListener('click',event=>{
  const control=getControl(event);if(!control)return;
  clearActive();active=control;active.classList.add('is-activated');
  activeTimer=setTimeout(clearActive,280);
  if(event.detail===0){
   const rect=control.getBoundingClientRect();
   showPulse(control,rect.left+rect.width/2,rect.top+rect.height/2);
  }else if(pulseControl!==control||!pulse){
   showPulse(control,event.clientX,event.clientY);
  }
 },{capture:true,passive:true});
 addEventListener('pagehide',clear);
 addEventListener('pageshow',clear);
})();
