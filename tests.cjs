// Production editor, arithmetic and memory regression suite. node tests.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8').replace(/\r\n/g,'\n');
const part=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert.ok(i>=0&&j>i,a);return html.slice(i,j);};
const state={raw:'',cursor:0,decSep:'.',drg:'DEG',ans:0,memVars:{M:0,X:0,Y:0},resultShown:false,editAfterResult:false,lastRes:null};
const f=new Function('state','SUPMARK','saveVars','render','updateResultView',[
 part('function prettySegments','function scrollToCaret'),part('function findFractionSpanAroundCursor','function toggleFractionAtCursor'),part('function normalizeInput','/* === NOVÉ: helper pro aplikaci'),part('function addIndependentMemory','function handleAlphaVar'),part('function dmsToDeg','// ===== MĚŘENÍ'),
 'return {prettySegments,bernioCursorStep,bernioDeleteStep,toggleFractionText,findFractionSpanAroundCursor,quickEvalToNumber,addIndependentMemory,clearAllMemory};'
].join('\n'))(state,'\u2060',()=>{},()=>{},()=>{state.resultShown=true;});
let count=0;const check=(label,fn)=>{try{fn();count++;}catch(e){throw Error(label+': '+e.message);}};
for(const [raw,cursor,expected,pos] of [
 ['8\u2060^(2)',6,'8',1],['8',1,'',0],['8\u2060^(-1)',7,'8',1],['log(',4,'',0],['asin ',5,'',0],['asinh ',6,'',0],['12ʟ3',4,'12ʟ',3],['5° ',3,'5',1],['root(3,',7,'3',1],['2log(',5,'2',1],['2+Ans',5,'2+',2],['Rnd(',4,'',0],['2^(3)',5,'2^(3',4],['8\u2060',2,'',0],['12 + 3',5,'12 3',3],['2log(4)',5,'24)',1]
])check('DEL '+raw,()=>assert.deepEqual(f.bernioDeleteStep(raw,cursor),{raw:expected,cursor:pos}));
for(const [raw,cursor,dir,expected] of [
 ['log(12)',0,1,4],['log(12)',4,-1,0],['8\u2060^(2)',6,-1,1],['8\u2060^(2)',1,1,6],['5° ',1,1,3],['asinh 2',6,-1,0],['2+Ans',2,1,5],['2^(3)',5,-1,4],['2log(',1,1,5],['2log(',5,-1,1],['7ʟ3',1,1,2],['7ʟ3',2,-1,1]
])check('arrow '+raw,()=>assert.equal(f.bernioCursorStep(raw,cursor,dir),expected));
for(const [raw,expected] of [['−2ʟ1ʟ3','-7ʟ3'],['7ʟ3','2ʟ1ʟ3'],['−0ʟ1ʟ3','-1ʟ3'],['6ʟ3','2']])check('d/c '+raw,()=>assert.equal(f.toggleFractionText(raw),expected));
for(const raw of ['12+log(4)','8\u2060^(2)','2+asinh 5','12 ° 30′ ','2ʟ3','root(3,8)']){
 check('round trip arrows '+raw,()=>{let p=0,steps=[0];for(let i=0;i<raw.length+1&&p<raw.length;i++){const q=f.bernioCursorStep(raw,p,1);assert.ok(q>p);steps.push(q);p=q;}assert.equal(p,raw.length);for(let i=steps.length-2;i>=0;i--){p=f.bernioCursorStep(raw,p,-1);assert.equal(p,steps[i]);}});
}
for(const [raw,w] of [['2+3×4',14],['sin −30',-.5],['−2ʟ1ʟ3',-7/3],['7∟3',7/3],['root(3,-8)',-2],['e',Math.E],['2.5!',NaN],['tan 90',NaN],['root(0,9)',NaN],['5C2',10],['5P2',20],['2\u2060^(3)',8],['sqrt(81)',9],['log(100)',2],['ln(1)',0],['cbrt(-27)',-3],['2E3',2000],['1÷0',Infinity],['0ʟ1ʟ3',1/3],['−0°30′',-.5]]){
 check('math '+raw,()=>{const got=f.quickEvalToNumber(raw);if(Number.isNaN(w))assert.ok(Number.isNaN(got));else if(!Number.isFinite(w))assert.equal(got,w);else assert.ok(Number.isFinite(got)&&Math.abs(got-w)<1e-10,got+' != '+w);});
}
check('M+ value',()=>{state.raw='7';assert.equal(f.addIndependentMemory(),true);assert.equal(state.memVars.M,7);});
check('M+ expression',()=>{state.raw='2+3';state.resultShown=false;assert.equal(f.addIndependentMemory(),true);assert.equal(state.memVars.M,12);});
check('M− expression',()=>{state.raw='3';state.resultShown=false;assert.equal(f.addIndependentMemory(-1),true);assert.equal(state.memVars.M,9);});
check('M clear',()=>{f.clearAllMemory();assert.equal(state.memVars.M,0);});
check('production scripts parse',()=>{for(const [,sc] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(sc);});

const statHandler=part("function statWeight","onPDAll('[data-fn]'");
const stats=part('function statClear','function statSumsREG');
Object.assign(state,{calcMode:'SD',shift:false,alpha:false,statX:[],statY:[],statFreq:[],statLastEntry:null,sdBrowsePos:null});
let tap;new Function('state','quickEvalToNumber','updateResultView','render','onPD','qs','wantsAlphaCapture','handleAlphaVar','addIndependentMemory',statHandler)(state,f.quickEvalToNumber,()=>{state.resultShown=true;},()=>{},(_,handler)=>{tap=handler;},x=>x,()=>false,()=>{},f.addIndependentMemory);
function dt(raw,shift=false){state.raw=raw;state.shift=shift;tap();}
check('SD actual handler and repeated DT',()=>{dt('55');dt('');dt('54');dt('51');assert.deepEqual(state.statX,[55,55,54,51]);});
check('SD CL deletes one data point',()=>{dt('55',true);assert.deepEqual(state.statX,[55,54,51]);});
check('SD textbook sums and standard deviation',()=>{state.statX=[55,54,51,55,53,53,54,52];state.statFreq=[];const f2=new Function('state',stats+'\nreturn {statSumsSD,statVarsSD};')(state);assert.deepEqual(f2.statSumsSD(),{n:8,sx:427,sx2:22805});const r=f2.statVarsSD();assert.ok(Math.abs(r.xbar-53.375)<1e-10);assert.ok(Math.abs(r.sig-1.316956719)<1e-9);assert.ok(Math.abs(r.s-1.407885953)<1e-9);});
check('REG actual handler and repeated DT',()=>{Object.assign(state,{calcMode:'REG',statX:[],statY:[],statFreq:[],statLastEntry:null});dt('2,5');dt('');dt('3,7');assert.deepEqual(state.statX,[2,2,3]);assert.deepEqual(state.statY,[5,5,7]);});
check('REG CL deletes pair',()=>{dt('2,5',true);assert.deepEqual(state.statX,[2,3]);assert.deepEqual(state.statY,[5,7]);});
check('REG bad input shows error',()=>{dt('3');assert.equal(state.resultStr,'Error');assert.deepEqual(state.statX,[2,3]);});


for(const [raw,w] of [['-2^4',-16],['(-2)^4',16],['2^-3',.125],['2^3^2',64],['2^3\u2060^(2)',512],['-2\u2060^(2)',-4],['2(3+4)',14],['(2+3)(4+1)',25],['2π',2*Math.PI],['3e',3*Math.E],['2sqrt(9)',6],['(2+3',5],['2*(3+4',14],['1÷2π',1/(2*Math.PI)],['2+3\u2060^(2)',11]]){
 check('MS precedence '+raw,()=>{const got=f.quickEvalToNumber(raw);assert.ok(Number.isFinite(got)&&Math.abs(got-w)<1e-10,got+' != '+w);});
}
check('Rnd Fix 3',()=>{state.fix=3;assert.ok(Math.abs(f.quickEvalToNumber('Rnd(10/3)*3')-9.999)<1e-10);state.fix=null;});


const replay=part('function clearReplay','/* init */');
const replayState={raw:'',cursor:0,decSep:'.',drg:'DEG',ans:0,memVars:{},calcMode:'COMP',history:[],historyPos:null,historyDraft:null,multiQueue:[],resultShown:false,editAfterResult:false,lastRes:null,frac:false,dmsDisplay:false};
const engine=new Function('state','SUPMARK','saveVars','render','updateResultView',[
 part('function prettySegments','function scrollToCaret'),part('function normalizeInput','/* === NOVÉ: helper pro aplikaci'),part('function captureRepeat','/* ===== parser ===== */'),part('function dmsToDeg','// ===== MĚŘENÍ'),replay,part('function engineeringKey','onPD(qs(\'#btnENG\')'),
 'return {evaluate,clearReplay,replayBrowse,splitStatements,engineeringKey};'
].join('\n'))(replayState,'\u2060',()=>{},()=>{},()=>{replayState.resultShown=true;replayState.resultStr=String(replayState.lastRes?.v);});
function calc(raw){replayState.raw=raw;engine.evaluate();return replayState.lastRes?.v;}
check('history from manual',()=>{assert.equal(calc('1+1'),2);assert.equal(calc('2+2'),4);assert.equal(calc('3+3'),6);engine.replayBrowse(-1);assert.equal(replayState.lastRes.v,4);engine.replayBrowse(-1);assert.equal(replayState.lastRes.v,2);engine.replayBrowse(1);assert.equal(replayState.lastRes.v,4);engine.replayBrowse(1);assert.equal(replayState.lastRes.v,6);assert.equal(replayState.ans,6);});
check('history cleared',()=>{engine.clearReplay();assert.equal(replayState.history.length,0);});
check('multi-statement from manual',()=>{assert.equal(calc('2+3:Ans×4'),5);assert.deepEqual(replayState.multiQueue,['Ans×4']);replayState.raw=replayState.multiQueue.shift();engine.evaluate(true);assert.equal(replayState.lastRes.v,20);assert.equal(replayState.multiQueue.length,0);});
check('bad multi-statement',()=>{calc('2::3');assert.equal(replayState.resultStr,'Error');assert.deepEqual(replayState.multiQueue,[]);});
check('engineering forward and reverse',()=>{calc('1234');engine.engineeringKey();assert.equal(replayState.engExponent,3);engine.engineeringKey();assert.equal(replayState.engExponent,0);calc('123');replayState.shift=true;engine.engineeringKey();assert.equal(replayState.engExponent,3);replayState.shift=true;engine.engineeringKey();assert.equal(replayState.engExponent,6);});

console.log(count+' Bernio main editor, math and memory checks passed');
