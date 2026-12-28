const assert=require('node:assert/strict');
const {Game, rng, CAP, GROUND, DURATION, POT}=require('../docs/games/white-christmas-wager/game.js');
const g=new Game(960,rng(42));g.spawn=1e9;g.flakes=[{x:g.x,y:CAP-7,vy:160,r:7,phase:0,drift:0}];g.tick(.04);assert.equal(g.caught,1);assert.equal(g.cash,POT);
g.flakes=[{x:50,y:GROUND-6,vy:100,r:7,phase:0,drift:0,heavy:true}];g.tick(.04);assert.equal(g.missed,1);assert.equal(g.cash,980);assert.equal(g.combo,0);assert.equal(g.snow.length,1);
g.target=900;g.tick(.1);assert.equal(g.x,552);g.resize(480);assert.equal(g.x,276);g.cash=10;g.flakes=[{x:25,y:GROUND-6,vy:150,r:6,phase:0,drift:0}];g.tick(.04);assert.equal(g.status,'over');assert.equal(g.finished,false);
let bot=new Game(960,rng(42));for(let i=0;i<5000&&bot.status==='playing';i++){let f=bot.flakes.filter(f=>f.y<CAP).sort((a,b)=>(CAP-a.y)/a.vy-(CAP-b.y)/b.vy)[0];if(f)bot.target=Math.max(55,Math.min(bot.w-55,f.x+(bot.wind+f.drift)*(CAP-f.y)/f.vy));bot.tick(1/60)}
assert(bot.finished);assert(bot.caught>50);assert(bot.cash>0);console.log('PASS: catch, payout, streak, movement, resize, game over, successful full run:',bot.cash,bot.caught,bot.missed);
const runner=new Game(960,rng(9));runner.target=800;runner.tick(.04);assert.equal(runner.facing,1);assert(runner.stride>0);runner.target=100;runner.tick(.04);assert.equal(runner.facing,-1);assert(runner.skid>0);console.log('PASS: mirrored direction, run cycle and skid transition');
