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
console.log(count+' Bernio main editor, math and memory checks passed');
