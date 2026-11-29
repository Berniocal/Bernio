// Run from this directory: node tests.cjs
// No browser dependencies: tests use only the actual parser and calculation functions.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
for(const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(script);
const code=html.slice(html.indexOf('function cePrimeFactors'),html.indexOf('  function toEngineering('));
const state={drg:'DEG',ans:0,memVars:{}};
const run=new Function('state',code+`
return raw=>{const rpn=toRPN(substituteVars(tokenize(normalizeInput(raw))));const numeric=evalRPN(rpn),exact=ceExactRPN(rpn);state.ans=numeric;state.ceAnsTerms=exact?.terms;return {numeric,exact};};`)(state);
let passed=0;
function check(name,fn){fn();passed++;console.log('PASS '+name);}
function calc(raw,expected,n,d){check(raw,()=>{const {numeric,exact}=run(raw);assert.ok(Math.abs(numeric-expected)<1e-9);if(n!==undefined){assert.equal(exact?.numerator,n);assert.equal(exact?.denominator,d);}});}
calc('«1¦3»+«1¦6»',.5,'1','2');
calc('«3⟨3⟩¦2»+«⟨2⟩¦3»',3*Math.sqrt(3)/2+Math.sqrt(2)/3,'9√3+2√2','6');
calc('⟦2¦1¦3⟧',7/3,'7','3');
calc('⟨«9¦16»⟩',.75,'3','4');
calc('⟪−27⟫',-3);
calc('⟬2¦8⟭',3);
calc('⟮4¦81⟯',3);
calc('2⟰−3⟱',.125,'1','8');
calc('⟲−7⟳',7,'7','1');
calc('-2^2',-4,'−4','1');
calc('2^-2',.25,'1','4');
calc('2(3+4)',14,'14','1');
calc('5C2',10);
calc('π/2',Math.PI/2,'π','2');
calc('Ans×2',Math.PI,'π','1');
calc('2π',2*Math.PI,'2π','1');
calc('sin(30)',.5,'1','2');
calc('cos(45)',Math.SQRT1_2,'√2','2');
calc('tan(60)',Math.sqrt(3),'√3','1');
calc('1/(1+sqrt(2))',Math.sqrt(2)-1,'√2−1','1');
state.drg='RAD';calc('sin(π/3)',Math.sqrt(3)/2,'√3','2');state.drg='DEG';
check('empty fraction rejected',()=>assert.throws(()=>run('«¦2»')));
check('RanInt evaluation',()=>{for(let i=0;i<20;i++){const {numeric}=run('RanInt(1,6)');assert.ok(Number.isInteger(numeric)&&numeric>=1&&numeric<=6);}});
const f=new Function(code+'\nreturn {cePrimeFactors,ceRanInt,ceEngineeringExponent};')();
check('FACT 1014',()=>assert.equal(f.cePrimeFactors(1014),'2×3×13<sup>2</sup>'));
check('FACT 36',()=>assert.equal(f.cePrimeFactors(36),'2<sup>2</sup>×3<sup>2</sup>'));
check('RanInt min',()=>assert.equal(f.ceRanInt(-3,6,()=>0),-3));
check('RanInt max',()=>assert.equal(f.ceRanInt(-3,6,()=>.999999),6));
check('RanInt invalid',()=>assert.throws(()=>f.ceRanInt(3,2)));
check('ENG 1234 sequence',()=>{let e=null;const out=[];for(const rev of [false,false,true,true]){e=f.ceEngineeringExponent(1234,e,rev);out.push(e);}assert.deepEqual(out,[3,0,3,6]);});
const history=html.slice(html.indexOf('const ceHistory=[]'),html.indexOf('function clearForNewEntry'));
check('Undo and replay',()=>{const st={raw:'',cursor:0,ans:0,calcMode:'COMP',resultShown:false};const r=new Function('state','render',history+`
ceRemember();state.raw='123';state.cursor=3;ceRemember();state.raw='124';ceUndoEdit();
const r=[state.raw==='123'&&state.cursor===3];
state.raw='2+2';state.resultShown=true;state.resultStr='4';state.lastRes={type:'num',v:4};ceSaveHistory();
state.raw='3+4';state.resultStr='7';state.lastRes={type:'num',v:7};ceSaveHistory();
r.push(ceBrowseHistory(-1)&&state.raw==='3+4');r.push(ceBrowseHistory(-1)&&state.raw==='2+2');r.push(ceReplayCursor(-1)&&state.cursor===3&&!state.resultShown);return r;`)(st,()=>{});assert.ok(r.every(Boolean));});
console.log(passed+' regression checks passed; no browser test performed.');
