(function(){
 const root=document.documentElement, data=JSON.parse(document.getElementById('story-copy').textContent);
 const buttons=document.querySelectorAll('[data-language]');
 function setLanguage(lang){
  if(lang!=='vi')lang='en';
  const i=lang==='vi'?1:0;
  document.querySelectorAll('[data-story-copy]').forEach(el=>{const pair=data.copy[el.dataset.storyCopy];if(pair)el.textContent=pair[i]});
  root.lang=lang;document.title=data.title[i];
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.language===lang)));
  document.querySelector('nav').setAttribute('aria-label',lang==='vi'?'Điều hướng chính':'Main navigation');
  document.getElementById('theme').setAttribute('aria-label',lang==='vi'?'Đổi giao diện sáng tối':'Toggle color theme');
  document.querySelector('.language-switch').setAttribute('aria-label',lang==='vi'?'Ngôn ngữ':'Language');
  try{localStorage.setItem('portfolio-language',lang)}catch(e){}
 }
 let lang='en',theme='light';
 try{lang=localStorage.getItem('portfolio-language')||'en';theme=localStorage.getItem('portfolio-theme')||'light'}catch(e){}
 root.dataset.theme=theme==='dark'?'dark':'light';
 document.getElementById('theme').addEventListener('click',()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem('portfolio-theme',root.dataset.theme)}catch(e){}});
 buttons.forEach(b=>b.addEventListener('click',()=>setLanguage(b.dataset.language)));
 setLanguage(lang);
 const progress=document.querySelector('.progress');
 let scheduled=false;
 function refresh(){const total=document.documentElement.scrollHeight-innerHeight;progress.style.transform='scaleX('+(total>0?Math.min(1,Math.max(0,scrollY/total)):0)+')';scheduled=false}
 function queue(){if(!scheduled){scheduled=true;requestAnimationFrame(refresh)}}
 addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue);queue();
 if('IntersectionObserver' in window){const sections=document.querySelectorAll('.story-chapter,.story-reflection');const anchors=[...document.querySelectorAll('.story-index a')];const observer=new IntersectionObserver(entries=>{for(const e of entries){if(e.isIntersecting){anchors.forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+e.target.id));}}},{rootMargin:'-15% 0px -65% 0px'});sections.forEach(s=>observer.observe(s));}
})();