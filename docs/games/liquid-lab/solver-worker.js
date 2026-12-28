importScripts('logic.js');
self.onmessage=e=>{const {id,state}=e.data;const result=LabLogic.solve(state,{maxNodes:150000,maxMs:1500});self.postMessage({id,result})};
