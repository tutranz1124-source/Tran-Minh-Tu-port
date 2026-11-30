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
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=dark?'#1d1d1b':'#f8f7f2';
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
/* Ball motion and decorative project marks. Native pointer remains over controls and text. */
(function(){
 'use strict';
 const root=document.documentElement;
 const toggle=document.getElementById('ball-motion-toggle');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const fine=matchMedia('(hover: hover) and (pointer: fine)');
 const forced=matchMedia('(forced-colors: active)');
 let preference=null;
 try{const saved=localStorage.getItem('portfolio-ball-motion');if(saved==='play'||saved==='pause')preference=saved;}catch(e){}
 const layer=document.createElement('div');layer.className='ball-pointer-layer';layer.setAttribute('aria-hidden','true');layer.innerHTML='<span></span>';
 document.body.appendChild(layer);
 let last=null,frame=0;
 const excluded='a,button,summary,input,textarea,select,label,[role="button"],[contenteditable="true"],iframe,p,h1,h2,h3,h4,li,.intro,.story-limit,.story-lead,.story-scope,.about-text,.hero-intro,.hero-lead,.hero-description,.story-points,.entry,.chip,.tag';
 function motion(){
  const state=preference||(reduced.matches?'pause':'play');
  if(preference)root.dataset.ballMotion=state;else delete root.dataset.ballMotion;
  if(toggle){
   const vi=root.lang==='vi',playing=state==='play';
   toggle.querySelector('.ball-motion-symbol').textContent=playing?'Ⅱ':'▶';
   toggle.querySelector('.ball-motion-label').textContent=vi?(playing?'Dừng bóng':'Xoay bóng'):(playing?'Pause ball':'Spin ball');
   toggle.hidden=false;
  }
 }
 function hide(){root.classList.remove('ball-pointer-active');}
 function render(){
  frame=0;
  if(!last||!fine.matches||forced.matches||document.hidden){hide();return;}
  const target=document.elementFromPoint(last.x,last.y);
  if(!target||target.closest(excluded)||window.getSelection()?.type==='Range'){hide();return;}
  const cursor=getComputedStyle(target).cursor;
  if(cursor!=='auto'&&cursor!=='default'&&cursor!=='none'){hide();return;}
  layer.style.transform='translate3d('+(last.x-14)+'px,'+(last.y-14)+'px,0)';
  root.classList.add('ball-pointer-active');
 }
 function queue(){if(!frame)frame=requestAnimationFrame(render);}
 document.addEventListener('pointermove',e=>{
  if(e.pointerType!=='mouse'){last=null;hide();return;}
  last={x:e.clientX,y:e.clientY};queue();
 },{passive:true});
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget){last=null;hide();}});
 document.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'){last=null;hide();}},{passive:true});
 document.addEventListener('selectionchange',queue);
 document.addEventListener('keydown',()=>{last=null;hide();});
 addEventListener('blur',()=>{last=null;hide();});
 addEventListener('scroll',queue,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){last=null;hide();}else queue();});
 function watch(query,fn){if(query.addEventListener)query.addEventListener('change',fn);else query.addListener(fn);}
 watch(fine,queue);watch(forced,queue);watch(reduced,motion);
 if(toggle)toggle.addEventListener('click',()=>{
  const playing=(preference||(reduced.matches?'pause':'play'))==='play';
  preference=playing?'pause':'play';
  try{localStorage.setItem('portfolio-ball-motion',preference);}catch(e){}
  motion();
 });
 if('MutationObserver' in window)new MutationObserver(motion).observe(root,{attributes:true,attributeFilter:['lang']});
 addEventListener('pageshow',()=>{
  try{const saved=localStorage.getItem('portfolio-ball-motion');preference=saved==='play'||saved==='pause'?saved:null;}catch(e){}
  motion();
 });
 document.querySelectorAll('.project-logo-image').forEach(img=>{
  const show=()=>{if(img.naturalWidth>=24)img.classList.add('loaded');};
  img.addEventListener('load',show);img.addEventListener('error',()=>img.classList.remove('loaded'));if(img.complete)show();
 });
 motion();
})();
