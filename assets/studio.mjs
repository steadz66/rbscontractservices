// The browser's native lazy loading can pull several screens of media on
// cellular connections. Only allow the nearest pictures to start loading.
const deferred=document.querySelectorAll('.home .photo,.home .stage,.home .cta');
if(deferred.length&&'IntersectionObserver' in window){
 const images=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   target.classList.add('nearby');
   images.unobserve(target);
  }
 },{rootMargin:'280px 0px'});
 deferred.forEach(box=>images.observe(box));
}else deferred.forEach(box=>box.classList.add('nearby'));

const stage=document.querySelector('.stage');
if(stage){
 let current=4,model;
 const section=document.getElementById('building');
 const picker=document.getElementById('problem-picker');
 const match=document.getElementById('problem-match');
 const needs=section.querySelector('.needs');
 const modes=section.querySelector('.modes');
 modes.hidden=false;
 const buttons=[...document.querySelectorAll('.sys')];
 const pins=[...stage.querySelectorAll('.pin')];
 const solutions=document.querySelector('.solutions');
 // On phones the floating launcher otherwise sits over the right-hand buttons.
 const launcher=document.getElementById('ask-rbs');
 if(launcher)new IntersectionObserver(([entry])=>{
  launcher.classList.toggle('beside-model',entry.isIntersecting);
 }).observe(document.getElementById('building'));
 function select(i,interacted=false,problem=null){
  const wasProblem=!match.hidden;
  needs.hidden=!!problem;
  match.hidden=!problem;
  section.classList.toggle('has-problem',!!problem);
  for(const result of match.querySelectorAll('article'))result.hidden=result!==problem;
  current=i;
  buttons.forEach(el=>{
   const active=Number(el.dataset.route)===i;
   el.setAttribute('aria-pressed',String(active));
   document.getElementById(el.getAttribute('aria-controls')).hidden=!!problem||!active;
  });
  pins.forEach((p,k)=>p.setAttribute('aria-pressed',String(i===k)));
  if(stage.classList.contains('static-model')){
   const src='/assets/building'+(i===4?'':'-'+i)+'.webp';
   const poster=stage.querySelector('.poster');
   if(poster.getAttribute('src')!==src)poster.src=src;
   const style=getComputedStyle(pins[i]);
   for(const key of ['--x','--y','--accent'])stage.style.setProperty(key,style.getPropertyValue(key));
  }else if(model){
   if(problem)model.view('xray',i);
   else if(wasProblem)model.view('solid',i);
   else model.select(i);
  }
  if(problem&&interacted)problem.querySelector('h3').focus({preventScroll:true});
  if(interacted){
   const mobile=matchMedia('(max-width:800px)').matches;
   if(mobile||problem)solutions.scrollIntoView({block:'nearest'});
  }
 }
 for(const button of section.querySelectorAll('[data-identify]')){
  button.onclick=()=>{
   picker.showModal();
   picker.scrollTop=0;
  };
 }
 picker.querySelector('.picker-close').onclick=()=>picker.close();
 picker.onclick=e=>{if(e.target===picker)picker.close()};
 for(const option of picker.querySelectorAll('[data-problem]')){
  option.onclick=()=>{
   picker.close();
   select(Number(option.dataset.route),true,document.getElementById('problem-'+option.dataset.problem));
  };
 }
 document.getElementById('all-services').onclick=()=>{
  select(current);
  buttons.find(b=>Number(b.dataset.route)===current).focus({preventScroll:true});
  needs.scrollIntoView({block:'nearest'});
 };
 function fallback(){
  stage.classList.add('static-model');
  stage.querySelector('.poster').hidden=false;
  stage.querySelector('canvas').hidden=true;
  model=null;
  modes.hidden=false;
  for(const button of modes.querySelectorAll('[data-mode]'))button.hidden=true;
  stage.nextElementSibling.hidden=true;
  delete stage.dataset.view;
  pins.forEach((p,i)=>{p.hidden=false;p.onclick=()=>select(i,true)});
  select(current,false,match.querySelector('article:not([hidden])'));
 }
 buttons.forEach(el=>el.onclick=()=>select(Number(el.dataset.route),true));
 select(current);
 // On a tall tablet the roof can already peek into view on first load.
 // Leave the poster there until enough of the building is on screen.
 const touch=matchMedia('(pointer:coarse)').matches;
 const threshold=touch ? .42 : 0;
 const observer=new IntersectionObserver(async([entry])=>{
  if(!entry.isIntersecting||entry.intersectionRatio<threshold)return;
  observer.disconnect();
  try{
   const {office,loadFinish}=await import('./office.mjs');
   const atlas=await loadFinish();
   model=office(stage,i=>select(i,true),current,atlas);
   if(!match.hidden)model.view('xray');
   stage.querySelector('canvas').addEventListener('webglcontextlost',fallback);
  }catch{fallback()}
 },{threshold,rootMargin:touch?'0px':'180px 0px'});
 observer.observe(stage);
}

// One short demonstration when each card first enters the viewport. Hover
// and focus replay it without keeping six perpetual animations running.
if('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches){
 const reveal=new IntersectionObserver(entries=>{
  for(const {isIntersecting,target} of entries){
   if(!isIntersecting)continue;
   reveal.unobserve(target);
   if(document.body.classList.contains('paused'))continue;
   if(target.classList.contains('blueprint'))target.classList.add('draw');
   else {
    target.classList.add('demonstrate');
    setTimeout(()=>target.classList.remove('demonstrate'),2450);
   }
  }
 },{threshold:.24});
 document.querySelectorAll('.card,.blueprint').forEach(e=>reveal.observe(e));
}
