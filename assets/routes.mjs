// Local coordinates [x, height above slab, z, floor]. Each run has a source
// and a load. Vertical spans stretch between the same ports in exploded view.
export const lamps=[-3.35,2.7];
export const detectors=[-4.45,-.92,1.59,4.46];
export const boards=[4.2,5.505,5.505].map((x,n)=>[x,n?1.43:1.25,1.06,n]);
export const alarm=[-5.53,1.36,1.98,0];
// The riser runs inside a short wall return at the glazed elevation.
// Keep the casing flush to its face in solid, X-ray and separated views.
export const callWall={centre:[-5.6,1.71,.16],size:[.8,3.28,.3]};
const pointDepth=.14;
export const callPoint={
 centre:[alarm[0],alarm[1],callWall.centre[2]+(callWall.size[2]+pointDepth)/2],
 size:[.32,.33,pointDepth],face:[.214,.135,.014]
};
// The panel feeds the riser via its backplate and the low rail along the glass.
// Share the bends between the solid cable and all animated fire routes.
const [panelX,panelY,panelZ]=alarm,back=panelZ-.26,railX=-5.94,railY=.21;
const wallZ=callWall.centre[2];
export const alarmFeed=[
 alarm,[panelX,panelY,back,0],[panelX,railY,back,0],
 [railX,railY,back,0],[railX,railY,wallZ,0],[panelX,railY,wallZ,0]
];
export const inverter=[.48,.81,2.99,3];
export const meter=[2.8,1.78,1.72,0];
export const routes=[];
function run(system,from,to,...points){routes.push({system,from,to,points})}
for(let n=0;n<3;n++){
 const [x,y,z]=boards[n];
 const db='DB'+n;
 const outlet=[x,n?2.24:2.3,z,n];
 if(n)run(0,'DB0',db,[4.2,2.3,z,0],[4.2,2.78,z,0],[6.07,2.78,z,0],[6.07,.38,z,n],[x,.38,z,n],[x,y-.81,z,n]);
 for(const a of lamps){
  run(0,db,'luminaire',outlet,[x,2.78,z,n],[x,2.78,2.98,n],[a,2.78,2.98,n],[a,2.78,1.45,n],[a,2.32,1.45,n]);
  const supply=n===1?-1.98:.32;
  run(1,'roof plant','diffuser',[5.1,.91,supply,3],[5.62,.91,supply,3],[5.62,.91,-2.51,3],
   [5.62,2.61,-2.51,n],[a,2.61,-2.51,n],[a,2.61,-.01,n],[a,2.42,-.01,n]);
 }
 // A break-glass point on every occupied floor is wired to the fire panel.
 run(3,'fire panel','call point',...alarmFeed,[panelX,callPoint.centre[1],wallZ,n],[...callPoint.centre,n]);
 for(const a of detectors)run(3,'fire panel','detector',...alarmFeed,[panelX,2.53,wallZ,n],[a,2.53,wallZ,n],[a,2.35,wallZ,n]);
}
for(let col=0;col<3;col++){
 const x=-4.69+col*1.98;
 run(2,'PV string','inverter',[x,.55,-2.16,3],[x,.55,-.03,3],[x,.55,2.1,3],[x,.55,2.99,3],[.48,.55,2.99,3],inverter);
}
run(2,'inverter','meter',inverter,[.48,.28,2.99,3],[5.74,.28,2.99,3],[5.74,.28,-1.83,3],
 [5.74,2.48,-1.83,0],[2.8,2.48,-1.83,0],[2.8,2.48,1.72,0],meter);
run(2,'meter','DB0',meter,[2.8,1.78,1.06,0],[4.2,1.78,1.06,0],boards[0]);

export function focusRoute(choice,route){
 if(choice===4)return true;
 if(choice===5)return route.system!==2&&route.points.at(-1)[3]===2;
 return route.system===choice;
}
export const floorY=(n,lift)=>(n-1.5)*(3.67+lift*1.13)-.4;
export function positions(route,lift){
 return route.points.map(([x,y,z,n])=>[x,y+floorY(n,lift),z]);
}
