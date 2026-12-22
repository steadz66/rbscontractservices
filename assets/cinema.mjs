// All videos are silent, locally hosted and optional. Keep the original stills
// in place until the browser successfully presents a frame.
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const fine=matchMedia('(pointer:fine)');
const saveData=navigator.connection?.saveData;
const paused=()=>reduced.matches||document.body.classList.contains('paused');
const inactive=()=>paused()||document.hidden;
const hero=document.querySelector('.hero');
const sky=hero?.querySelector('video');
const cards=[...document.querySelectorAll('.service-film')];
const visible=new Set();
let frame=0,selected,autoTimer,hovered;
const clamp=x=>Math.max(0,Math.min(1,x));
if(!hero){
 try{document.body.classList.toggle('paused',localStorage.getItem('rbs-paused')==='true')}catch{}
}

let skylineURL,loadingSky=false,origin;
async function skyline(){
 if(!skylineURL){
  if(loadingSky)return;
  loadingSky=true;
  try{
   // Render the matching still first. Keep the blob for seeking on hosts
   // that serve the entire MP4 even when Safari asks for a byte range.
   const cover=hero.querySelector('picture img');
   try{await cover.decode()}catch{} // Let the film recover a broken poster.
   if(!visible.has(sky)||inactive()||saveData)return;
   if(cover.currentSrc&&cover.naturalWidth)sky.poster=cover.currentSrc;
   const name=matchMedia('(max-width:670px)').matches?'london-mobile':'london';
   const response=await fetch('/assets/films/'+name+'.mp4',{priority:'low'});
   if(!response.ok)throw new Error('Film unavailable');
   skylineURL=URL.createObjectURL(await response.blob());
  }catch{return}
  finally{loadingSky=false}
 }
 if(!visible.has(sky)||inactive())return;
 openFilm(sky,skylineURL);
 sky.playbackRate=.72;
 requestScene();
}
function openFilm(video,name){
 if(!video.src){
  video.muted=true;
  video.src=video===sky?name:'/assets/films/'+name+'.mp4';
  video.addEventListener('playing',()=>video.classList.add('ready'));
  video.addEventListener('error',()=>{video.classList.remove('ready');video.removeAttribute('poster')});
 }
 if(video.paused)video.play().catch(()=>video.classList.remove('ready'));
}
function closeFilm(video){
 video.pause();
 video.classList.remove('ready');
}
function preview(video){
 if(selected===video)return;
 if(selected)closeFilm(selected);
 selected=video;
 if(!video)return;
 if(video.readyState>0)video.currentTime=0;
 video.dataset.previewed='true';
 openFilm(video,video.dataset.film);
}
function autoPreview(){
 clearTimeout(autoTimer);
 if(inactive()||saveData||hovered||selected)return;
 const candidates=cards.filter(v=>visible.has(v)&&!v.dataset.previewed);
 if(!candidates.length)return;
 const dist=v=>Math.abs(v.getBoundingClientRect().top+v.clientHeight/2-innerHeight/2);
 candidates.sort((a,b)=>dist(a)-dist(b));
 autoTimer=setTimeout(()=>{
  const v=candidates[0];
  if(visible.has(v)&&!inactive()&&!selected&&!hovered)preview(v);
 },800);
}
for(const video of cards){
 const card=video.closest('.card');
 function focus(){
  if(inactive()||saveData)return;
  hovered=video;
  clearTimeout(autoTimer);
  autoTimer=setTimeout(()=>{if(hovered===video&&!inactive())preview(video)},260);
 }
 function leave(){
  if(hovered===video)hovered=null;
  if(selected===video)preview(null);
  autoPreview();
 }
 card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')focus()});
 card.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')leave()});
 card.addEventListener('focus',()=>{if(card.matches(':focus-visible'))focus()});
 card.addEventListener('blur',leave);
 video.addEventListener('ended',()=>{if(selected===video){preview(null);autoPreview()}});
 video.addEventListener('error',()=>{if(selected===video){preview(null);autoPreview()}});
}

function scrollScene(){
 frame=0;
 if(!hero||inactive()||!visible.has(sky))return;
 const t=clamp(-hero.getBoundingClientRect().top/(hero.clientHeight*.65));
 const k=t*t*(3-2*t);
 hero.style.setProperty('--night',k.toFixed(3));
 hero.style.setProperty('--exposure',(1.18-.32*k).toFixed(3));
 // Advance the actual skyline film towards its night frame as the visitor
 // scrolls. At the top the two halves play as a continuous, seamless loop.
 if(sky.readyState>=2&&!sky.seeking){
  const night=sky.duration*.5;
  if(t>.02){
   origin??=sky.currentTime;
   sky.pause();
   const seek=origin+(night-origin)*k;
   if(Math.abs(sky.currentTime-seek)>.085)sky.currentTime=seek;
  }else{
   if(origin!==undefined){
    sky.currentTime=origin;
    origin=undefined;
   }
   if(sky.paused&&!saveData)sky.play().catch(()=>{});
  }
 }
}
function requestScene(){if(!frame)frame=requestAnimationFrame(scrollScene)}
function refresh(){
 if(sky){
  if(!visible.has(sky)||inactive()||saveData){
   sky.pause();
   if(reduced.matches){
    sky.classList.remove('ready');
    hero.style.removeProperty('--night');
   }
  }else{
   skyline();
  }
 }
 if(inactive()||saveData){
  clearTimeout(autoTimer);hovered=null;preview(null);
  document.querySelectorAll('.lit').forEach(x=>x.classList.remove('lit'));
 }else autoPreview();
}
if(hero){
 window.addEventListener('scroll',requestScene,{passive:true});
 window.addEventListener('resize',requestScene);
 sky.addEventListener('loadeddata',requestScene);
 sky.addEventListener('seeked',requestScene);
}
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries){
   const v=e.target;
   const inside=e.isIntersecting&&(v===sky||e.intersectionRatio>=.45);
   if(inside)visible.add(v);
   else{
    visible.delete(v);
    if(v===hovered)hovered=null;
    if(v===selected)preview(null);
   }
  }
  refresh();
 },{threshold:[0,.45]});
 if(sky)observer.observe(sky);
 cards.forEach(v=>observer.observe(v));
}
reduced.addEventListener('change',refresh);
document.addEventListener('visibilitychange',refresh);
new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['class']});

for(const surface of document.querySelectorAll('.hero,.inside .model,.card .photo,.brand')){
 const logo=surface.querySelector('.monogram');
 surface.addEventListener('pointermove',e=>{
  if(!fine.matches||inactive()||e.pointerType!=='mouse')return;
  const bounds=surface.getBoundingClientRect();
  const x=e.clientX-bounds.left,y=e.clientY-bounds.top;
  if(logo){
   logo.style.transform='rotateY('+(x/bounds.width-.5)*38+'deg) rotateX('+(y/bounds.height-.5)*-24+'deg)';
  }else{
   surface.style.setProperty('--beam-x',x+'px');
   surface.style.setProperty('--beam-y',y+'px');
   surface.classList.add('lit');
  }
 });
 surface.addEventListener('pointerleave',()=>{
  surface.classList.remove('lit');
  if(logo)logo.style.transform='';
 });
}
