const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const js=fs.readFileSync(path.join(__dirname,'engine.js'),'utf8');
vm.runInNewContext(js+`
let a=validate(demoData()),b=structuredClone(a),t=a.startIndex;
for(let i=t+1;i<b.rows.length;i++){const r=b.rows[i];r.stock={...r.stock,open:r.stock.open*2,high:r.stock.high*2,low:r.stock.low*2,close:r.stock.close*2};r.options=r.options.map(o=>({...o,bid:o.bid*2,ask:o.ask*2}));}
validate(b);
const s1=makeState(a,100000,0),s2=makeState(b,100000,0);
const visible=s=>{const rows=s.d.rows.slice(0,s.i+1),bars=aggregate(rows,s.d.interval,'1');return {bars,indicators:indicators(bars),volumeMetrics:volumeMetrics(rows,s.d.interval),quotes:current(s).options.map(quotes)};};
assert.equal(JSON.stringify(visible(s1)),JSON.stringify(visible(s2)));
const opt=current(s1).options[0],q=quotes(opt);
openTrade(s1,opt.id,q.ask);openTrade(s2,opt.id,q.ask);
assert.equal(s1.cash,s2.cash);assert.equal(JSON.stringify(s1.pos),JSON.stringify(s2.pos));assert.equal(equity(s1),equity(s2));
const low=makeState(a,1,0);assert.throws(()=>openTrade(low,opt.id,q.ask),/Insufficient simulated cash/);assert.equal(low.cash,1);assert.equal(low.pos,null);
const missing=structuredClone(a);missing.rows[t].options=[];const m=makeState(validate(missing),100000,0);assert.throws(()=>openTrade(m,opt.id,q.ask),/No usable quote/);assert.equal(m.cash,100000);
closeTrade(s1,'Practice close');closeTrade(s2,'Practice close');assert.equal(JSON.stringify(s1.log),JSON.stringify(s2.log));assert.equal(s1.cash,s2.cash);
next(s1);next(s2);assert.notEqual(JSON.stringify(visible(s1)),JSON.stringify(visible(s2)));
console.log('PASS: future-bar mutation does not affect revealed series, indicators, quotes, or eligible fill; cash and missing quote guards; deterministic journal; new variation appears only after reveal.');
`,{assert,console,structuredClone,Intl,Date,Math,Map,Set,Number,Array,Object,JSON,String,Error,RegExp});
