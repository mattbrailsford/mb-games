const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const fakeContext = new Proxy({}, {
  get: (_, key) => key === 'createLinearGradient' ? () => ({addColorStop(){}}) : () => {}
});
const el = () => ({getContext:()=>fakeContext,classList:{add(){},remove(){}},addEventListener(){},setAttribute(){},style:{}});
const els = {};
const document = {querySelector:()=>el(),getElementById:id=>els[id]??=el(),createElement:el,addEventListener(){}};
const v = vm.createContext({document,requestAnimationFrame(){},localStorage:{getItem(){return null},setItem(){}},console});
vm.runInContext(fs.readFileSync(path.join(__dirname,'../docs/games/acorn-assault/game.js'),'utf8'),v);
const run = code => vm.runInContext(code,v);
for (let n=0;n<6;n++) {
  const r=run(`(()=>{reset(${n});const targets=bodies.filter(b=>b.type==='target').length;for(let i=0;i<240;i++)physics(1/120);return {score,remaining:bodies.filter(b=>b.type==='target'&&b.alive).length,targets}})()`);
  assert.equal(r.score,0,'Structures should not collapse on their own');
  assert.equal(r.remaining,r.targets);
}
const fall=run(`(()=>{reset(0);const beam=bodies.find(b=>b.type==='block'&&b.w>b.h),oldY=beam.y;for(const b of bodies)if(b!==beam)b.alive=false;for(let i=0;i<140;i++)physics(1/120);return {oldY,y:beam.y,alive:beam.alive,phase}})()`);
assert(fall.y>fall.oldY+60 || !fall.alive,'Unsupported beam must fall while phase is ready');
const tip=run(`(()=>{reset(0);let beam=bodies.find(b=>b.type==='block'&&b.w>b.h),leg=bodies.find(b=>b.type==='block'&&b.w<b.h);leg.alive=false;for(let i=0;i<180;i++)physics(1/120);return {angle:beam.angle,alive:beam.alive}})()`);
assert(Math.abs(tip.angle)>.15 || !tip.alive,'A beam must tip when one leg disappears');
const hit=run(`(()=>{reset(0);aim={x:110,y:475};launch();for(let i=0;i<800&&phase==='flying';i++)physics(1/120);return {score,phase}})()`);
assert(hit.score>0,'An aimed acorn should damage a tower or target');
const viewport=run('viewport(2400,1080)');
assert.equal(viewport.scale,1080/650);
assert(viewport.x>0,'Wide screens should extend the world without distortion');
console.log('PASS: all six levels stable; unsupported and one-leg beams fall; aimed shot causes damage; ultrawide view preserves aspect ratio.');
