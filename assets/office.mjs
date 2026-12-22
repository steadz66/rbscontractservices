import {flows} from './flows.mjs';
import {floorY} from './routes.mjs';
import {architectureParts} from './architecture.mjs';
import {finish} from './finish.mjs';
import {linework} from './blueprint.mjs';
import * as T from './three.min.mjs';

// Metre-scale illustrative office. Each floor is batched separately so it can
// slide away from the others without rebuilding the geometry.
export function office(stage,choose,initial,atlas) {
 const canvas=stage.querySelector('canvas'), pins=[...stage.querySelectorAll('.pin')];
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
 const scene=new T.Scene(), camera=new T.OrthographicCamera(-10,10,10,-10,.1,120);
 const building=new T.Group();scene.add(building);
 const light=new T.DirectionalLight(0xfff2db,1.95); light.position.set(5,14,8);
 const rim=new T.DirectionalLight(0xcee4ff,1.15);rim.position.set(-10,7,-6);
 scene.add(new T.HemisphereLight(0xe2efff,0xc3bbc0,1.28),light,rim);
 const {parts,basic,lit,glass,screen,plates,floors,systems,fans,risers,palette,metals}=architectureParts(building);
 const surface=finish(floors,parts,atlas);
 const animateRoutes=flows(scene,palette);
 const draw=linework(T,floors,palette);
 const modeBar=stage.previousElementSibling;
 const architecture=[basic,surface,lit,glass,screen];
 const original=architecture.map(m=>({transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite}));
 let mode='solid';
 function view(next,route=active){
   mode=next;
   for(const sign of plates)sign.visible=mode==='solid';
   stage.dataset.view=mode;
   modeBar.querySelectorAll('[data-mode]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode)));
   architecture.forEach((m,i)=>{
    const restore=original[i];
    m.opacity=mode==='xray' ? (m===glass?.03:.092) : restore.opacity;
    m.transparent=mode==='xray'||restore.transparent;
    m.depthWrite=mode!=='xray'&&restore.depthWrite;
    m.needsUpdate=true;
   });
   select(route);start()
 }
 modeBar.querySelectorAll('[data-mode]').forEach(b=>{
   b.hidden=false;
   b.onclick=()=>view(b.dataset.mode);
 });
 const anchors=[[0,7.66,1.15,1.35],[3,5.9,2.25,-1.93],[3,-5.93,1.5,-1.02],
  [0,-7.45,1.2,2.9],[1,7.96,1.62,-2.31],[2,-7.33,1.55,3.28]];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let lost=false,yaw=.558,pitch=.241,lift=0,expand=false,active=initial,visible=false,frame=0,prior=0,clock=0;
 const controls=stage.nextElementSibling;
 function moving(){return !reduce.matches&&!document.body.classList.contains('paused')}
 function paint(){
   if(lost)return;
   const w=stage.clientWidth,h=stage.clientHeight;
   const angle=pitch*(1-.26*lift);
   // Include the plinth, parapet and roof units in the orthographic frame.
   const depth=Math.abs(Math.sin(yaw))*6.83+Math.abs(Math.cos(yaw))*4.35;
   const high=Math.max(15.6,2*((7.03+lift*1.695)*Math.cos(angle)+depth*Math.sin(angle)));
   camera.top=high/2;camera.bottom=-high/2;camera.right=high*w/h/2;camera.left=-camera.right;
   camera.updateProjectionMatrix();
   camera.position.set(35*Math.sin(yaw)*Math.cos(angle),35*Math.sin(angle),35*Math.cos(yaw)*Math.cos(angle));
   camera.lookAt(0,0,0);
   floors.forEach((f,i)=>{f.position.y=floorY(i,lift)});
   for(const rotor of fans)rotor.rotation.y=clock*1.4;
   draw(mode,active);
   for(const {shaft,x,z,from,to,r} of risers){
    const bottom=floors[from[0]].position.y+from[1],top=floors[to[0]].position.y+to[1];
    shaft.position.set(x,(top+bottom)/2,z);shaft.scale.set(r,top-bottom,r);
   }
   animateRoutes(active,lift,clock,moving(),mode);
   renderer.render(scene,camera);
   const used=[];
   pins.forEach((p,i)=>{
     const [level,x,y,z]=anchors[i];
     const pt=new T.Vector3(x,floors[level].position.y+y,z).project(camera);
     const px=Math.max(22,Math.min(w-22,(pt.x+1)*w/2));
     let py=Math.max(22,Math.min(h-22,(1-pt.y)*h/2));
     for(const [a,b] of used)if(Math.hypot(px-a,py-b)<44)py=b+45<h-18 ? b+45 : b-45;
     used.push([px,py]);p.style.transform='translate('+px+'px,'+py+'px)';
   });
 }
 function select(i){
  active=i;systems.forEach((f,n)=>f.forEach((m,k)=>{
   const highlight=k===active||active===4||(active===5&&n===2&&k!==2);
   const solid=mode==='solid';
   const focused=highlight&&active!==4;
   m.color.setHex(metals[k]);
   if(focused||!solid)m.color.lerp(new T.Color(palette[k]),solid?.81:.76);
   m.emissiveIntensity=solid?(focused?.21:0):.19;
   m.visible=solid||highlight;
  }));
  pins.forEach((p,k)=>p.setAttribute('aria-pressed',String(i===k)));
  paint();
 }
 function tick(t){
   frame=0;if(lost||!visible||document.hidden)return;
   const motion=moving();
   const dt=Math.min(.08,(t-prior)/1000);
   const transitioning=lift!==Number(expand);
   if(dt>=(transitioning?.015:.031)||!motion){
    prior=t;if(motion)clock+=dt;
    lift=motion?lift+(Number(expand)-lift)*Math.min(1,dt*9):Number(expand);
    if(Math.abs(Number(expand)-lift)<.001)lift=Number(expand);
    paint();
   }
   if(motion)frame=requestAnimationFrame(tick);
 }
 function start(){if(!lost&&!frame&&visible)frame=requestAnimationFrame(tick)}
 function size(){
   const w=stage.clientWidth,h=stage.clientHeight;
   if(!w||!h)return;
   // Supersample fine cables on desktop. Limit the drawing buffer on high-DPI displays.
   const ratio=Math.min(Math.max(2.15,devicePixelRatio),3,Math.sqrt(2300000/(w*h)));
   renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);paint()
 }
 function turn(dx,dy=0){yaw+=dx;pitch=Math.max(.07,Math.min(.68,pitch+dy));paint()}
 function tool(key){
   if(key==='left'||key==='right')turn(key==='left'?-.35:.35);
   if(key==='reset'){yaw=.558;pitch=.241;expand=false;view('solid')}
   if(key==='lift')expand=!expand;
   controls.querySelector('[data-tool=lift]').setAttribute('aria-pressed',String(expand));
   controls.querySelector('[data-tool=lift] span').textContent=expand?'Join floors':'Separate floors';
   paint();start();
 }
 canvas.onkeydown=e=>{
  const key={ArrowLeft:'left',ArrowRight:'right',Home:'reset'}[e.key];
  if(key)tool(key);else if(['ArrowUp','ArrowDown'].includes(e.key))turn(0,e.key==='ArrowUp'?.075:-.075);else return;
  e.preventDefault()
 };
 let drag;
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
 canvas.onpointermove=e=>{if(!drag)return;turn((drag[0]-e.clientX)*.009,(e.clientY-drag[1])*.004);drag=[e.clientX,e.clientY]};
 canvas.onlostpointercapture=()=>drag=null;
 controls.querySelectorAll('button').forEach(b=>b.onclick=()=>tool(b.dataset.tool));
 pins.forEach((p,i)=>{p.onclick=()=>choose(i);p.hidden=false});
 new ResizeObserver(size).observe(stage);
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;start()}).observe(stage);
 document.addEventListener('visibilitychange',start);
 reduce.addEventListener('change',start);
 new MutationObserver(start).observe(document.body,{attributes:true,attributeFilter:['class']});
 modeBar.hidden=false;canvas.hidden=false;controls.hidden=false;size();select(initial);
 stage.querySelector('.poster').hidden=true;
 canvas.addEventListener('webglcontextlost',()=>{lost=true;visible=false;modeBar.hidden=canvas.hidden=controls.hidden=true;delete stage.dataset.view;stage.querySelector('.poster').hidden=false;pins.forEach(p=>p.hidden=true)});
 return {select,view};
}

export function loadFinish(){
 return new T.TextureLoader().loadAsync(new URL('./office-light.webp',import.meta.url).href);
}
