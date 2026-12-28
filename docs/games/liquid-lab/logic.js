/* Liquid Lab — original water-sort rules and bounded solution search. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LabLogic=api})(typeof globalThis!=='undefined'?globalThis:this,()=> {
  const CAP=4;
  const copy=state=>state.map(t=>t.slice());
  const top=t=>t[t.length-1];
  const run=t=>{if(!t.length)return 0;let k=1;while(k<t.length&&t[t.length-1-k]===top(t))k++;return k};
  const complete=t=>t.length===CAP&&run(t)===CAP;
  const solved=state=>state.every(t=>!t.length||complete(t));
  function legal(state,from,to){
    if(from===to||!state[from]||!state[to])return 0;
    const a=state[from],b=state[to];if(!a.length||b.length===CAP||(b.length&&top(a)!==top(b)))return 0;
    return Math.min(run(a),CAP-b.length);
  }
  function pour(state,from,to){const n=legal(state,from,to);if(!n)return null;const result=copy(state);result[to].push(...result[from].splice(-n));return result}
  function key(state){return state.map(t=>t.join(',')).sort().join('|')}
  function segments(t){return t.reduce((n,c,i)=>n+(i===0||c!==t[i-1]?1:0),0)}
  function lowerBound(state){const colors=new Set(state.flat());return state.reduce((n,t)=>n+segments(t),0)-colors.size}
  function moves(state){const result=[],src=new Set();
    for(let i=0;i<state.length;i++){
      const a=state[i];if(!a.length||complete(a))continue;
      const ak=a.join(',');if(src.has(ak))continue;src.add(ak);
      const dst=new Set();
      for(let j=0;j<state.length;j++){
        const b=state[j],k=legal(state,i,j);if(!k)continue;
        if(!b.length&&run(a)===a.length)continue;
        const bk=b.join(',');if(dst.has(bk))continue;dst.add(bk);
        let score=(b.length?10:0)+(b.length+k===CAP?6:0)+(k===a.length?5:0)+(k===run(a)?3:0);
        if(b.length+k===CAP&&run(b)===b.length)score+=12;
        result.push({from:i,to:j,amount:k,score});
      }
    }
    return result.sort((a,b)=>b.score-a.score||b.amount-a.amount);
  }
  function solve(state,{maxNodes=100000,maxMs=900,maxExtra=38}={}){
    const start=Date.now(),seen=new Map();let nodes=0,aborted=false;
    const path=[];
    function dfs(s,left){
      if(solved(s))return true;
      if(left<=0||lowerBound(s)>left)return false;
      if(++nodes>maxNodes||(nodes%128===0&&Date.now()-start>maxMs)){aborted=true;return false}
      const k=key(s),previous=seen.get(k);if(previous!==undefined&&previous>=left)return false;seen.set(k,left);
      for(const m of moves(s)){
        const next=pour(s,m.from,m.to);path.push({from:m.from,to:m.to,amount:m.amount});
        if(dfs(next,left-1))return true;path.pop();if(aborted)return false;
      }
      return false;
    }
    if(solved(state))return {status:'solved',path:[],nodes:0};
    let min=lowerBound(state);
    for(let d=min;d<=min+maxExtra;d++){
      seen.clear();if(dfs(state,d))return {status:'solved',path:path.slice(),nodes};
      if(aborted)return {status:'limited',path:null,nodes};
    }
    return {status:'unsolved',path:null,nodes};
  }
  function random(seed){let n=seed>>>0;return()=>{n+=0x6D2B79F5;let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
  function shuffled(colors,seed){const rand=random(seed),items=[];for(let c=0;c<colors;c++)for(let i=0;i<CAP;i++)items.push(c);for(let i=items.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[items[i],items[j]]=[items[j],items[i]]}return Array.from({length:colors},(_,i)=>items.slice(i*CAP,(i+1)*CAP)).concat([[],[]])}
  return {CAP,copy,top,run,complete,solved,legal,pour,key,lowerBound,moves,solve,shuffled};
});
