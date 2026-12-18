import React, {act} from 'react'
import {createRoot} from 'react-dom/client'
import {useSearch} from './candidate.js'
globalThis.IS_REACT_ACT_ENVIRONMENT=true
const A='мо', B='москва'
const tests = [
 ['success',async s=>{await s.edit(A);await s.tick(249);s.calls([]);await s.tick(1);s.calls([A]);await s.done(0,'first');s.state('first')}],
 ['debounce',async s=>{await s.edit(A);await s.tick(230);await s.edit(B);await s.tick(249);s.calls([]);await s.tick(1);s.calls([B]);await s.done(0,'new');s.state('new')}],
 ['trim',async s=>{await s.edit('   ');await s.tick();s.calls([]);await s.start(' '+A);await s.edit(A+' ');await s.tick();s.calls([A]);await s.done(0,'same');s.state('same')}],
 ['active failure',async s=>{await s.start(A);await s.fail(0,'timeout');s.state(null,'timeout')}],
 ['late success',async s=>{await s.start(A);await s.start(B);await s.done(1,'new');await s.done(0,'stale');s.state('new')}],
 ['late failure',async s=>{await s.start(A);await s.start(B);await s.done(1,'new');await s.fail(0,'old error');s.state('new')}],
 ['success in debounce gap',async s=>{await s.start(A);await s.edit(B);await s.tick(150);await s.done(0,'stale');s.calls([A]);s.state(null,null,true)}],
 ['loading while second pending',async s=>{await s.start(A);await s.start(B);await s.done(0,'stale');s.state(null,null,true);await s.done(1,'new');s.state('new')}],
 ['clear pending',async s=>{await s.start(A);await s.edit('  ');s.state();await s.done(0,'stale');await s.tick();s.calls([A]);s.state()}],
 ['A-B-A issued',async s=>{await s.start(A);await s.start(B);await s.start(A);s.calls([A,B,A]);await s.done(2,'second A');await s.done(1,'B');await s.done(0,'first A');s.state('second A')}],
 ['A-B-A within debounce',async s=>{await s.start(A);await s.edit(B);await s.tick(100);await s.edit(A);await s.tick();s.calls([A,A]);await s.done(1,'second A');await s.done(0,'first A');s.state('second A')}],
 ['clear error on edit',async s=>{await s.start(A);await s.fail(0,'timeout');await s.edit(B);s.state(null,null,true)}],
 ['unmount',async s=>{await s.edit(A);await s.tick(249);await s.stop();await s.tick();s.calls([])}],
 ['isolation',async s=>{await s.edit(A,B);await s.tick();s.calls([A,B]);await s.done(1,'second');await s.done(0,'first');s.state('first');s.state('second',null,false,1)}],
 ['StrictMode',async s=>{await s.edit(A);await s.tick(500);s.calls([A]);await s.done(0,'first');s.state('first')}],
 ['stale after current error',async s=>{await s.start(A);await s.start(B);await s.fail(1,'timeout');await s.done(0,'stale');s.state(null,'timeout')}]
]
async function run([name,test]){
 const real=[globalThis.setTimeout,globalThis.clearTimeout]
 let now=0,n=0,stopped=false
 const timers=new Map(), hits=[],states=[],trace=[]
 globalThis.setTimeout=(fn,delay=0,...args)=>{timers.set(++n,{time:now+delay,fn:()=>fn(...args)});return n}
 globalThis.clearTimeout=id=>timers.delete(id)
 const root=createRoot(document.createElement('div'))
 const lookup=key=>new Promise((resolve,reject)=>{hits.push({key,resolve,reject});trace.push([now,'request',key])})
 function Probe({id,q}){states[id]=useSearch(q,lookup);return null}
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('got '+JSON.stringify(a)+' expected '+JSON.stringify(b))}
 const s={
 async edit(...qs){trace.push([now,'edit',...qs]);await act(async()=>{
   const nodes=qs.map((q,id)=>React.createElement(Probe,{q,key:id,id}))
   root.render(name==='StrictMode'?React.createElement(React.StrictMode,null,nodes):nodes)
 })},
 async tick(ms=250){const end=now+ms
   for(let i=0;i<100;i++){const first=[...timers].sort((a,b)=>a[1].time-b[1].time)[0]
    if(!first||first[1].time>end){now=end;return}
    timers.delete(first[0]);now=first[1].time;await act(async()=>{first[1].fn()})}
   throw Error('timer loop')},
 async start(q){await s.edit(q);await s.tick()},
 async stop(){if(!stopped){stopped=true;await act(async()=>root.unmount())}},
 async done(i,v){trace.push([now,'resolve',i,v]);await act(async()=>{hits[i].resolve([v])})},
 async fail(i,v){trace.push([now,'reject',i,v]);await act(async()=>{hits[i].reject(new Error(v))})},
 calls(keys){eq(hits.map(x=>x.key),keys)},
 state(row=null,err=null,loading=false,i=0){let {rows,error,loading:busy}=states[i];trace.push([now,'state',rows,error,busy]);eq([rows,error,busy],[row===null?[]:[row],err,loading])}
 }
 try{await test(s);return {name,ok:true,trace}}
 catch(e){return {name,ok:false,why:e.message,trace}}
 finally{await s.stop();[globalThis.setTimeout,globalThis.clearTimeout]=real}
}
window.suite=async()=>{const results=[]; for(const t of tests) results.push(await run(t));return results}
