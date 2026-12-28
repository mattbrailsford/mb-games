const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const folder=path.join(__dirname,'../docs/games/liquid-lab');
const L=require(path.join(folder,'logic.js'));
const env={window:{}};vm.runInNewContext(fs.readFileSync(path.join(folder,'levels.js'),'utf8'),env);
const levels=env.window.LAB_LEVELS;
assert.equal(levels.length,30);
assert.equal(L.legal([[0,1],[0]],0,1),0);
assert.equal(L.legal([[0,1,1],[1,1,1]],0,1),1);
assert.equal(L.legal([[0,1,1],[]],0,1),2);
assert.equal(L.legal([[0],[1,1,1,1]],0,1),0);
assert.deepEqual(L.pour([[0,1,1],[]],0,1),[[0],[1,1]]);
for(const puzzle of levels){
 let state=puzzle.state.map(t=>Array.from(t));
 const counts={};for(const c of state.flat())counts[c]=(counts[c]||0)+1;
 assert(Object.values(counts).every(n=>n===4));
 assert.equal(state.filter(t=>t.length===0).length,2);
 const result=L.solve(state,{maxNodes:120000,maxMs:2500});
 assert.equal(result.status,'solved','Puzzle '+puzzle.id+' must be solvable.');
 for(const m of result.path){assert.equal(L.legal(state,m.from,m.to),m.amount);state=L.pour(state,m.from,m.to)}
 assert(L.solved(state),'Puzzle '+puzzle.id+' must reach a solved state.');
}
console.log('PASS: pour rules and all 30 original puzzles verified.');
