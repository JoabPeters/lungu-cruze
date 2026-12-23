/* Lungu Cruze shared collision world.
 * World units are metres. Player position is the capsule foot point.
 * Visual meshes are never implicitly colliders; register collision geometry explicitly.
 */
const EPS=1e-7;
const v=(p)=>({x:Number(p.x)||0,y:Number(p.y)||0,z:Number(p.z)||0});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const overlaps=(a,b)=>a.min.x<=b.max.x&&a.max.x>=b.min.x&&a.min.y<=b.max.y&&a.max.y>=b.min.y&&a.min.z<=b.max.z&&a.max.z>=b.min.z;

function rayAabb(origin,delta,min,max){
 if(origin.x>=min.x-EPS&&origin.x<=max.x+EPS&&origin.y>=min.y-EPS&&origin.y<=max.y+EPS&&origin.z>=min.z-EPS&&origin.z<=max.z+EPS){
  const faces=[['x',origin.x-min.x,-1],['x',max.x-origin.x,1],['y',origin.y-min.y,-1],['y',max.y-origin.y,1],['z',origin.z-min.z,-1],['z',max.z-origin.z,1]].sort((a,b)=>a[1]-b[1]);
  const n={x:0,y:0,z:0};n[faces[0][0]]=faces[0][2];const into=delta.x*n.x+delta.y*n.y+delta.z*n.z;
  return into < -EPS ? {t:0,normal:n} : null;
 }
 let enter=0,exit=1,normal={x:0,y:0,z:0};
 for(const axis of ['x','y','z']){
  const d=delta[axis],o=origin[axis];
  if(Math.abs(d)<EPS){if(o<min[axis]||o>max[axis])return null;continue;}
  let t1=(min[axis]-o)/d,t2=(max[axis]-o)/d,sign=-Math.sign(d);
  if(t1>t2){const q=t1;t1=t2;t2=q;}
  if(t1>=enter-EPS){enter=Math.max(enter,t1);normal={x:0,y:0,z:0};normal[axis]=sign;}
  exit=Math.min(exit,t2);if(enter-exit>EPS)return null;
 }
 if(enter<0||enter>1)return null;
 return {t:enter,normal};
}
function expandedBox(box,rx,down,up){return {min:{x:box.min.x-rx,y:box.min.y-up,z:box.min.z-rx},max:{x:box.max.x+rx,y:box.max.y+down,z:box.max.z+rx}};}

export class CollisionWorld{
 constructor(){this.solids=new Map();this.surfaces=new Map();}
 addBox(id,bounds,options={}){
  if(!id||!bounds?.min||!bounds?.max)throw new TypeError('addBox requires an id and min/max bounds');
  const box={id,min:v(bounds.min),max:v(bounds.max),enabled:options.enabled!==false,layer:options.layer||'world',tag:options.tag||'solid'};
  if(box.min.x>box.max.x||box.min.y>box.max.y||box.min.z>box.max.z)throw new RangeError('Invalid box bounds');
  this.solids.set(id,box);return box;
 }
 updateBox(id,bounds,enabled=true){const b=this.solids.get(id);if(!b)throw new Error('Unknown collider: '+id);b.min=v(bounds.min);b.max=v(bounds.max);b.enabled=enabled;return b;}
 removeBox(id){return this.solids.delete(id);}
 addSurface(s){
  if(!s?.id)throw new TypeError('Surface id required');
  const surface={...s,minX:Number(s.minX),maxX:Number(s.maxX),minZ:Number(s.minZ),maxZ:Number(s.maxZ),y:Number(s.y??s.startY??0)};
  if(surface.minX>surface.maxX||surface.minZ>surface.maxZ)throw new RangeError('Invalid surface footprint');
  if(s.type==='ramp'||s.startY!==undefined){surface.type='ramp';surface.startY=Number(s.startY);surface.endY=Number(s.endY);surface.axis=s.axis==='x'?'x':'z';}
  else surface.type='flat';
  this.surfaces.set(surface.id,surface);return surface;
 }
 addRamp(r){return this.addSurface({...r,type:'ramp'});}
 removeSurface(id){return this.surfaces.delete(id);}
 findSupport(footprint,previousY,maxStepUp=.45,maxDrop=1.0){
  const x=Number(footprint.x),z=Number(footprint.z),r=Math.max(0,Number(footprint.radius)||0);
  const candidates=[];
  for(const s of this.surfaces.values()){
   if(x<s.minX-EPS||x>s.maxX+EPS||z<s.minZ-EPS||z>s.maxZ+EPS)continue;
   let y=s.y;
   if(s.type==='ramp'){const span=s.axis==='x'?s.maxX-s.minX:s.maxZ-s.minZ;const at=s.axis==='x'?x-s.minX:z-s.minZ;y=s.startY+(s.endY-s.startY)*clamp(at/Math.max(EPS,span),0,1);}
   if(y<=previousY+maxStepUp+EPS&&y>=previousY-maxDrop-EPS)candidates.push({id:s.id,y,type:s.type});
  }
  candidates.sort((a,b)=>b.y-a.y);return candidates[0]||null;
 }
 sweepCapsule(capsule,displacement,filter={}){
  const p=v(capsule.position),d=v(displacement),radius=Math.max(.01,Number(capsule.radius)||.35),height=Math.max(radius*2,Number(capsule.height)||1.8);
  let current={...p},remaining={...d},contacts=[];
  const maxIterations=5;
  for(let iter=0;iter<maxIterations;iter++){
   if(Math.hypot(remaining.x,remaining.y,remaining.z)<EPS)break;
   let nearest=null;
   for(const b of this.solids.values()){
    if(!b.enabled||(filter.layer&&b.layer!==filter.layer))continue;
    const expanded=expandedBox(b,radius,0,height);
    const hit=rayAabb(current,remaining,expanded.min,expanded.max);
    if(hit&&(!nearest||hit.t<nearest.t))nearest={...hit,id:b.id};
   }
   if(!nearest){current.x+=remaining.x;current.y+=remaining.y;current.z+=remaining.z;remaining={x:0,y:0,z:0};break;}
   const travel=Math.max(0,nearest.t-1e-4);current.x+=remaining.x*travel;current.y+=remaining.y*travel;current.z+=remaining.z*travel;
   contacts.push({id:nearest.id,normal:nearest.normal});
   const left=1-travel;remaining={x:remaining.x*left,y:remaining.y*left,z:remaining.z*left};
   const into=remaining.x*nearest.normal.x+remaining.y*nearest.normal.y+remaining.z*nearest.normal.z;
   if(into<0){remaining.x-=nearest.normal.x*into;remaining.y-=nearest.normal.y*into;remaining.z-=nearest.normal.z*into;}
   else break;
  }
  return {position:current,contacts,blocked:contacts.length>0};
 }
 sweepSphere(origin,desired,radius=.2,filter={}){
  const start=v(origin),end=v(desired),delta={x:end.x-start.x,y:end.y-start.y,z:end.z-start.z},r=Math.max(.01,Number(radius)||.2);
  let nearest=null;
  for(const b of this.solids.values()){
   if(!b.enabled||(filter.layer&&b.layer!==filter.layer))continue;
   const min={x:b.min.x-r,y:b.min.y-r,z:b.min.z-r},max={x:b.max.x+r,y:b.max.y+r,z:b.max.z+r};
   const hit=rayAabb(start,delta,min,max);if(hit&&(!nearest||hit.t<nearest.t))nearest={...hit,id:b.id};
  }
  if(!nearest)return end;
  const t=Math.max(0,nearest.t-1e-4);
  return {x:start.x+delta.x*t,y:start.y+delta.y*t,z:start.z+delta.z*t,blockedBy:nearest.id};
 }
 overlapCapsule(capsule){
  const p=v(capsule.position),r=Math.max(.01,Number(capsule.radius)||.35),h=Math.max(r*2,Number(capsule.height)||1.8);
  const bounds={min:{x:p.x-r,y:p.y,z:p.z-r},max:{x:p.x+r,y:p.y+h,z:p.z+r}};
  return [...this.solids.values()].filter(b=>b.enabled&&overlaps(bounds,b)).map(b=>b.id);
 }
}
export function canBoardLift({playerFloor,carFloor,landingDoorOpen,carDoorOpen,tolerance=.08}){
 return Number.isFinite(playerFloor)&&Number.isFinite(carFloor)&&Math.abs(playerFloor-carFloor)<=tolerance&&landingDoorOpen===true&&carDoorOpen===true;
}
export function shouldAutoRecentre({forward=0,reverse=0,strafe=0,manualLook=false}={}){
 return !manualLook&&forward>Math.max(0,reverse)+.08&&Math.abs(strafe)<Math.max(.35,forward*1.25);
}
