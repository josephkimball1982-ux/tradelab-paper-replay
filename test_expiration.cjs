const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');const js=fs.readFileSync(path.join(__dirname,'engine.js'),'utf8');
vm.runInNewContext(js+`
const data=(spot=27,strike=25)=>({symbol:'TEST',source:'Synthetic expiration test',interval:'day',rows:['2026-02-19','2026-02-20','2026-02-23'].map((time,i)=>{let close=i?spot:25;return {time,stock:{open:close,high:close,low:close,close,volume:100},options:i?[]:[{id:'C',type:'call',strike,expiry:'2026-02-20',bid:.4,ask:.5},{id:'P',type:'put',strike,expiry:'2026-02-20',bid:.4,ask:.5}]};})});
const stock=(s,side,qty=100)=>stCommand(s,{op:'stock',side,qty}),open=(s,strategy,id1='C',id2='P',n=1)=>stCommand(s,{op:'open',strategy,n,id1,id2}),step=s=>stCommand(s,{op:'step'}),dne=(s,value=true)=>stCommand(s,{op:'dne',key:s.groups[0].key,value});
// Funded long call exercises, shares are received at strike; option premium separately realized.
let s=step(open(stNew(data(),300000),'call'));assert.equal(s.cash,45000);assert.equal(s.stock.qty,100);assert.equal(s.stock.cost,250000);assert.equal(s.groups.length,0);assert.equal(stEquity(s),315000);assert.equal(s.log.reduce((a,l)=>a+l.pnl,0),-5000);assert.equal(stRestore(stBundle(s)).cash,s.cash);
// No settlement-day option quotes needed; covered call assigned and proceeds settle on next observed date.
let cc=stock(stNew(data(),300000),'buy');cc=open(cc,'covered_call');assert.throws(()=>dne(cc),/only/);cc=step(cc);assert.equal(cc.cash,304000);assert.equal(cc.stock.qty,0);assert.equal(stLocked(cc),0);assert.equal(stUnsettled(cc),250000);assert.equal(stAvailable(cc),54000);cc=step(cc);assert.equal(stUnsettled(cc),0);assert.equal(stAvailable(cc),304000);
let cp=open(stNew(data(23),250000),'cash_secured_put','P');cp=step(cp);assert.equal(cp.stock.qty,100);assert.equal(cp.stock.cost,250000);assert.equal(cp.cash,4000);assert.equal(stCollateral(cp),0);assert.equal(stEquity(cp),234000);
let p=stock(stNew(data(23),300000),'buy');p=open(p,'protective_put','P');p=step(p);assert.equal(p.stock.qty,0);assert.equal(p.cash,295000);assert.equal(p.log.reduce((a,l)=>a+l.pnl,0),-5000);
let short=stock(stNew(data(27),300000,0,'margin'),'short');short=open(short,'protective_call');short=step(short);assert.equal(short.short.qty,0);assert.equal(short.cash,295000);assert.equal(stCollateral(short),0);
let sp=stock(stNew(data(23),300000,0,'margin'),'short');sp=open(sp,'covered_put','P');sp=step(sp);assert.equal(sp.short.qty,0);assert.equal(sp.cash,304000);assert.equal(stCollateral(sp),0);
// OTM and exactly ATM expire without delivery; one cent ITM uses exercise.
for(const spot of [24.99,25]){let a=step(open(stNew(data(spot),10000),'call'));assert.equal(a.cash,5000);assert.equal(a.groups.length,0);assert.equal(a.stock.qty,0);}
let a=step(open(stNew(data(25.01),300000),'call'));assert.equal(a.stock.qty,100);
// Insufficient exercise cash and unbacked long put cause atomic failure; explicit DNE can forfeit value.
let tiny=open(stNew(data()),'call');let before=JSON.stringify(stBundle(tiny));assert.throws(()=>step(tiny),/Expiration blocked/);assert.equal(JSON.stringify(stBundle(tiny)),before);assert.equal(tiny.i,0);assert.equal(tiny.cash,5000);tiny=dne(tiny);let off=dne(tiny,false);assert.throws(()=>step(off),/Expiration blocked/);tiny=step(tiny);assert.equal(tiny.cash,5000);assert.equal(tiny.groups.length,0);assert.match(tiny.log.at(-1).label,/do-not-exercise/);
let put=open(stNew(data(23)),'put','P');assert.throws(()=>step(put),/unlocked long shares/);put=step(dne(put));assert.equal(put.cash,5000);
// Other strategy locks cannot be taken for a standalone long put; short assignments remain compulsory even when DNE elected.
let mixed=stock(stNew(data(23),300000),'buy');mixed=open(mixed,'collar','P','C');mixed=dne(mixed);mixed=step(mixed);assert.equal(mixed.stock.qty,100);assert.equal(mixed.groups.length,0);
let up=stock(stNew(data(27),300000),'buy');up=open(up,'collar','P','C');up=step(dne(up));assert.equal(up.stock.qty,0);assert.equal(up.cash,299000);
// Multiple groups: atomic rollback if a later group cannot deliver, even if earlier assignment would succeed.
let multi=stock(stNew(data(27),300000),'buy');multi=open(multi,'covered_call');multi=open(multi,'call'); // assignment proceeds cannot be spent immediately in cash mode
let snap=JSON.stringify(stBundle(multi));assert.throws(()=>step(multi),/Expiration blocked/);assert.equal(JSON.stringify(stBundle(multi)),snap);assert.equal(multi.stock.qty,100);assert.equal(multi.groups.length,2);
// Missing exact expiry date or intraday bars fail closed; do not invent settlement from later prices.
let gap=data();gap.rows.splice(1,1);assert.throws(()=>step(open(stNew(gap),'call')),/exact expiration-date/);
let intr=data();intr.interval='minute';intr.rows.forEach(r=>r.time+='T21:00:00Z');assert.throws(()=>step(open(stNew(intr),'call')),/exact expiration-date/);
// Check full ledger reconciliation and exported replay, including DNE flag.
for(const state of [s,cc,cp,p,short,sp,tiny,put,mixed,up]){stInvariant(state);assert.deepEqual(stBundle(stRestore(stBundle(state))),stBundle(state));}
console.log('PASS: expiration delivery, covered assignments, long hedges, OTM/ATM/one-cent ITM, DNE, atomic failures, missing/intraday expiry guards, settlement and replay restoration.');`,{assert,console,structuredClone,Intl,Date,Math,Map,Set,Number,Array,Object,JSON,String,Error,RegExp});
