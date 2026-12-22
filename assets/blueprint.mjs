// Fine architectural outlines and separate equipment layers share model coordinates.
import {boards,alarm,callPoint,callWall,meter,inverter,lamps,detectors} from './routes.mjs';
export function floorLines(n,system=-1){
 const strokes=[];
 function run(...pts){strokes.push(pts)}
 function rect(x,z,y,w,d){
  run([x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d],[x,y,z]);
 }
 function box(x,z,y,w,d,h){
  rect(x,z,y,w,d);rect(x,z,y+h,w,d);
  for(const a of [x,x+w])for(const b of [z,z+d])run([a,y,b],[a,y+h,b]);
 }
 function equipment([x,y,z],w,h,d){box(x-w/2,z-d/2,y-h/2,w,d,h)}
 function circle(x,y,z,r){
  run(...Array.from({length:33},(_,i)=>[x+r*Math.cos(i*Math.PI/16),y,z+r*Math.sin(i*Math.PI/16)]));
 }
 if(system===0&&n<3){
  const [x,y,z]=boards[n],front=n?z+.43:1.92;
  if(!n)box(x-.66,.534,.1,1.32,1.06,2.2);
  box(x-.645,front-.66,y-.81,1.29,.66,1.62);
  for(const dy of [-.41,0,.41]){
   for(const sy of [-.15,.15])run([x-.5,y+dy+sy,front],[x+.5,y+dy+sy,front]);
   for(let j=-3;j<=3;j++)run([x+j/6,y+dy-.15,front],[x+j/6,y+dy+.15,front]);
  }
  for(const a of lamps)box(a-1.74,1.358,2.286,3.48,.18,.15);
 }
 if(system===1){
  if(n<3){
   for(const x of lamps)equipment([x,2.42,-.01],.94,.08,.68);
  }else for(const z of [-1.98,.32]){
   box(.86,z-.93,.32,4.28,1.86,1.14);
   for(const x of [1.69,3,4.31]){
    circle(x,1.57,z,.57);circle(x,1.57,z,.16);
    run([x-.56,1.57,z],[x+.56,1.57,z]);run([x,1.57,z-.56],[x,1.57,z+.56]);
   }
   for(let j=0;j<6;j++)run([1,.56+j*.135,z+.956],[3.58,.56+j*.135,z+.956]);
  }
 }
 if(system===2){
  if(!n)equipment(meter,.86,.69,.12);
  if(n===3){
   equipment(inverter,.87,1.43,.52);
   for(let a=0;a<3;a++)for(let b=0;b<3;b++){
    const x=-4.69+a*1.98,z=-2.16+b*2.13;
    const panel=(u,v)=>[x+u,.647-Math.sin(.29)*v,z+Math.cos(.29)*v];
    for(let i=-2;i<=2;i++){
     run(panel(i*.46,-.937),panel(i*.46,.937));
     run(panel(-.92,i*.465),panel(.92,i*.465));
    }
   }
  }
 }
 if(system===3&&n<3){
  if(!n){
   equipment(alarm,1.13,1.23,.38);
   equipment([-5.53,1.55,2.202],.92,.54,.04);
  }
  equipment(callPoint.centre,...callPoint.size);
  for(const x of detectors)circle(x,2.39,.16,.165);
 }
 if(system!==-1)return strokes;
 box(-6.25,-3.8,-.32,12.5,7.6,.39);
 if(n===3){
  box(-6.15,-3.68,.07,12.3,7.36,.3);
  return strokes;
 }
 equipment(callWall.centre,...callWall.size);
 for(const x of [-5.94,-.38,5.94])for(const z of [-3.5,3.5])box(x-.08,z-.08,.07,.16,.16,3.28);
 for(let i=-5;i<=5;i++)run([i,.08,-3.55],[i,3.35,-3.55]);
 for(let z=-2.5;z<=3;z++)run([-6,.08,z],[-6,3.35,z]);
 for(const y of [.21,2.77,3.26])run([-6,y,3.5],[-6,y,-3.55],[6,y,-3.55]);
 box(-.18,-3.4,.1,3.3,2.25,2.8);
 box(.72,-1.13,.1,1.58,.06,2.2);
 if(n===0){
  box(-4.82,0,.1,3.84,1.02,.975);
  for(const x of [1.4,2.8])box(x-.66,.535,.1,1.32,1.05,2.2);
  for(let j=0;j<4;j++)rect(-4.47,3.735+j*.29,.034-j*.154,3.82,.41);
 }else if(n===1){
  for(const x of [-4.9,-2.52])box(x,.04,.21,.92,1.92,.56);
  circle(-3.25,.56,1,.55);
  box(.89,.62,.75,3.93,1.26,.08);
  box(.24,3.08,.08,4.38,.016,3.21);
  for(const z of [.13,2.37])for(let j=0;j<4;j++)rect(1.17+j,z-.24,.54,.48,.48);
 }else{
  for(const [x,z] of [[-3.46,1.27],[-3.46,-1.84],[2.48,1.4]]){
   box(x-1.43,z-.615,.76,2.86,1.23,.08);
   for(const a of [-1,1])for(const b of [-1,1]){
    run([x+1.28*a,.08,z+.49*b],[x+1.28*a,.76,z+.49*b]);
    rect(x+.7*a-.24,z+b-.24,.53,.48,.48);
    rect(x+.7*a-.385,z+.18*b,1.26,.77,.05);
   }
  }
 }
 return strokes;
}

export function linework(T,floors,palette){
 const layers=[];
 for(let k=-1;k<4;k++){
  floors.forEach((floor,n)=>{
   const ink=new T.LineBasicMaterial({color:k<0?0xacc3d4:palette[k],transparent:true,depthWrite:false});
   const points=[];
   for(const line of floorLines(n,k))line.slice(1).forEach((p,i)=>points.push(...line[i],...p));
   if(!points.length)return;
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
   const lines=new T.LineSegments(geo,ink);
   lines.visible=false;lines.renderOrder=1;
   floor.add(lines);layers.push({lines,n,k});
  });
 }
 return (mode,choice)=>{
  const solid=mode==='solid';
  for(const {lines,n,k} of layers){
   const active=k===choice||choice===4||(choice===5&&n===2&&k>=0&&k!==2);
   lines.visible=!solid||choice!==4&&active;
   if(!lines.visible)continue;
   lines.material.opacity=solid?.68:k>=0&&active?.95:.46;
  }
 };
}
