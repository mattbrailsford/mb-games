const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const fakeContext = new Proxy({}, {
  get: (_, key) => key === 'createLinearGradient' ? () => ({addColorStop(){}}) : () => {}
});
const el = () => ({getContext:()=>fakeContext,classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},style:{}});
const els = {};
const document = {querySelector:()=>el(),getElementById:id=>els[id]??=el(),createElement:el,addEventListener(){}};
const v = vm.createContext({document,requestAnimationFrame(){},localStorage:{getItem(){return null},setItem(){}},console});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/games/acorn-assault/game.js'),'utf8'),v);
const run = code => vm.runInContext(code,v);
assert.equal(run('defs.length'),72);
for (let n=0;n<72;n++) {
  const r=run(`(()=>{reset(${n});const targets=bodies.filter(b=>b.type==='target').length;for(let i=0;i<150;i++)physics(1/120);return {score,remaining:bodies.filter(b=>b.type==='target'&&b.alive).length,targets}})()`);
  assert.equal(r.score,0,'Level '+(n+1)+' structures should not collapse on their own');
  assert.equal(r.remaining,r.targets,'Level '+(n+1)+' targets must survive at rest');
}
const daily=run(`(()=>{let a=dailyRecipe('2026-12-28'),b=dailyRecipe('2026-12-28'),c=dailyRecipe('2026-12-29');
const layout=d=>{bodies=[];d.build();return JSON.stringify(bodies.map(b=>[b.type,b.x,b.y,b.w,b.h,b.mat]))};
return {same:a.seed===b.seed&&layout(a)===layout(b),different:a.seed!==c.seed&&layout(a)!==layout(c)}})()`);
assert(daily.same,'Daily challenge must repeat exactly on the same date');
assert(daily.different,'Daily challenge must change on the next date');
const fall=run(`(()=>{reset(0);const beam=bodies.find(b=>b.type==='block'&&b.w>b.h),oldY=beam.y;for(const b of bodies)if(b!==beam)b.alive=false;for(let i=0;i<140;i++)physics(1/120);return {oldY,y:beam.y,alive:beam.alive,phase}})()`);
assert(fall.y>fall.oldY+60 || !fall.alive,'Unsupported beam must fall while phase is ready');
const tip=run(`(()=>{reset(0);let beam=bodies.find(b=>b.type==='block'&&b.w>b.h),leg=bodies.find(b=>b.type==='block'&&b.w<b.h);leg.alive=false;for(let i=0;i<180;i++)physics(1/120);return {angle:beam.angle,alive:beam.alive}})()`);
assert(Math.abs(tip.angle)>.15 || !tip.alive,'A beam must tip when one leg disappears');
const hit=run(`(()=>{reset(0);aim={x:110,y:475};launch();for(let i=0;i<800&&phase==='flying';i++)physics(1/120);return {score,phase}})()`);
assert(hit.score>0,'An aimed acorn should damage a tower or target');
// A ballistic aiming bot clears a representative layout in every biome, plus the finale.
for (const n of [0,12,24,36,48,60,71]) {
  const result=run(`(()=>{reset(${n},'campaign');for(let attempt=0;attempt<stock&&phase!=='ended';attempt++){
    const targets=bodies.filter(b=>b.alive&&b.type==='target').sort((a,b)=>a.x-b.x||a.y-b.y);
    if(!targets.length)break;
    const target=targets[0];let best=null;
    for(let t=.35;t<2.3;t+=.015){let k=9.5*t-1,dx=(target.x-anchor.x)/k,dy=(target.y-anchor.y-.5*gravity*t*t)/k,d=Math.hypot(dx,dy);if(dx>0&&d<119&&(!best||d>best.d))best={dx,dy,d}}
    if(!best)break;
    aim={x:anchor.x-best.dx,y:anchor.y-best.dy};launch();for(let i=0;i<1500&&phase==='flying';i++)physics(1/120);
  }return {remaining:bodies.filter(b=>b.alive&&b.type==='target').length,shots,stock}})()`);
  assert.equal(result.remaining,0,'Representative level '+(n+1)+' should be clearable');
}
const viewport=run('viewport(2400,1080)');
assert.equal(viewport.scale,1080/650);
assert(viewport.x>0,'Wide screens should extend the world without distortion');
console.log('PASS: all 72 levels stable; deterministic daily puzzle; unsupported and one-leg beams fall; aimed shot causes damage; ultrawide view preserves aspect ratio; representative levels clearable.');
