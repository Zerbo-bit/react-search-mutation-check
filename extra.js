// Post-hoc stress test. All three requests have started before any settles.
for (const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]) {
 for (let mask=0;mask<8;mask++) {
  tests.push(['order='+order.join('')+',failMask='+mask,async s=>{
   await s.start(A); await s.start(B); await s.start(A)
   s.calls([A,B,A])
   let settled=false
   for(const id of order) {
    if(mask & (1<<id))await s.fail(id,'error '+id)
    else await s.done(id,'result '+id)
    if(id===2) settled=true
    if(!settled)s.state(null,null,true)
    else if(mask&4)s.state(null,'error 2')
    else s.state('result 2')
   }
  }])
 }
}
