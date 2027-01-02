'use strict';
// Black-box review of synthetic Ladder programs. No bridge, no live commands.
const path = require('node:path');
const cwd = path.resolve(process.argv[2] || path.join(__dirname, '../..'));
const root = path.join(cwd,'server/ladder');
const {runProject, parseManifest} = require(path.join(root, 'project'));
const {createBlockXml} = require(path.join(root, 'block'));
const {callEntryFromInterface} = require(path.join(root, 'learn'));
const suiteFile = path.resolve(__dirname,'review.json');
const block = (name, config, networks, type = 'FB') => ({name,type,interface:Object.fromEntries(
  Object.entries(config).map(([section,members])=>[section,Object.entries(members).map(([name,type])=>({name,type}))])
),networks:networks.map(dsl=>({dsl}))});
function fixture(...defs) {
  const callCatalog = Object.fromEntries(defs.map(d=>[d.name,callEntryFromInterface(d.type,d.interface)]));
  return {entry:defs[0].name,documents:defs.map(d=>({name:d.name+'.xml',xml:createBlockXml(d,{callCatalog}).xml}))};
}
const tests = [];
function check(title,expect,program,steps,{init,watch,scanMs=10,trace=true,strictSymbols=true,entry}={}) {
  const m={entry:entry||program.entry,strictSymbols,cases:[{name:title,init,watch,steps,scanMs}]};
  const [mode,n] = expect.split(':');
  let actual,status,extra,msg;
  try {
    const report=runProject(suiteFile,{manifest:parseManifest(JSON.stringify(m)),candidate:{documents:program.documents},trace});
    const c=report.cases[0];
    actual=c.status;status=report.ok;
    extra=c.result?.scans; msg=c.message||c.result?.expects.find(e=>!e.ok)?.note;
    if (status!== (actual==='passed')) msg='report.ok='+status+' '+(msg||'');
  } catch(e) {actual='error';msg=e.message;status=false;}
  const ok=(mode==='reject'? !status : mode===actual && (mode==='passed')===status) && (!n || Number(n)===extra);
  tests.push({ok,title,expect,actual,extra,msg});
}

// Ordering and deadlines.
const permit = fixture(block('Permit',{Input:{Req:'Bool'},Output:{On:'Bool'}},['NO(#Req) => COIL(#On)']));
const old={set:{'#Req':false},run:1}, stale={set:{'#Req':true},until:{'#On':false},timeout:'20ms'};
check('changed input, zero initial scans','reject',permit,[stale]);
check('changed input, after a valid scan','reject',permit,[old,stale]);
check('set after one scan, run zero then until next step','reject',permit,[old,{set:{'#Req':true},run:0},{until:{'#On':false},timeout:'10ms'}]);
check('set after one scan, run zero then expect next step','reject',permit,[old,{set:{'#Req':true},run:0},{expect:{'#On':false}}]);
check('set after one scan, run zero and expect','reject',permit,[old,{set:{'#Req':true},run:0,expect:{'#On':false}}]);
check('set+until target valid at deadline','passed:1',permit,[{set:{'#Req':true},until:{'#On':true},timeout:'10ms'}]);
check('set+until target initially false and remains false','passed:1',permit,[{set:{'#Req':false},until:{'#On':false},timeout:'10ms'}]);
check('set+until timeout below one scan','reject',permit,[{set:{'#Req':false},until:{'#On':false},timeout:'9ms'}]);
check('set+run+until deadline after explicit execution','passed:1',permit,[{set:{'#Req':true},run:1,until:{'#On':true},timeout:0}]);
check('unchanged inputs, valid observation','passed:1',permit,[old,{until:{'#On':false},timeout:0}]);
check('zero execution, own output assignment','reject',permit,[{set:{'#On':true},run:0,expect:{'#On':true}}]);
check('zero execution, uninitialized false expect','reject',permit,[{expect:{'#On':false}}]);
check('initial input changed via init only','reject',permit,[{until:{'#On':false},timeout:10}],{init:{'#Req':true}});

// Index resolution in the caller, callee and observers.
const bank = (type='Array[-1..1] of Bool')=>fixture(block('Bank',{Input:{Index:'Int',Values:type}, Output:{Q:'Bool'}},['NO(#Values[#Index]) => COIL(#Q)']));
const b=bank();
for(const i of [-2,-1,0,1,2]) {
  const inRange=i>=-1&&i<=1;
  check('local dynamic read '+i,inRange?'passed:1':'error',b,[{set:{'#Index':i,...(inRange?{['#Values['+i+']']:true}:{})},run:1,expectEachScan:{'#Q':inRange}}]);
}
const opt={init:{'#Index':2}};
const arr='Array[-1..1] of Bool';
const nested=fixture(block('Wrapper',{Input:{Index:'Int'},Output:{Q:'Bool'},Static:{Values:'Array[0..5] of Bool'}},['CALL("Click", Index=#Index, Q=#Q)']),
  block('Click',{Input:{Index:'Int'},Output:{Q:'Bool'},Temp:{Values:arr}},['TRUE => COIL(#Values[#Index])','NO(#Values[#Index]) => COIL(#Q)'],'FC'));
const fb=fixture(block('Wrapper',{Input:{Index:'Int'},Output:{Q:'Bool'},Static:{Values:'Array[0..5] of Bool'}},['CALL("Click", inst="DB_Click", Index=#Index, Q=#Q)']),
  block('Click',{Input:{Index:'Int'},Output:{Q:'Bool'},Static:{Values:arr}},['TRUE => COIL(#Values[#Index])','NO(#Values[#Index]) => COIL(#Q)']));
for(const [kind,program] of [['FC',nested],['FB',fb]]) {
  for(const i of [-1,2]) check(kind+' using callee bounds '+i,i<0?'passed:1':'error',program,[{set:{'#Index':i},run:1,expect:{'#Q':true}}]);
}
const copyback=fixture(block('Writer',{Input:{Index:'Int'},Output:{Values:arr}},['CALL("One", Q=#Values[#Index])']),block('One',{Output:{Q:'Bool'}},['TRUE => COIL(#Q)'],'FC'));
for(const i of [-1,2]) check('output copy to caller index '+i,i<0?'passed:1':'error',copyback,[{set:{'#Index':i},run:1,expect:{'#Values[#Index]':true}}]);
const storage=fixture(block('Storage',{Input:{Index:'Int',Values:arr},Output:{Q:'Bool'}},['TRUE => COIL(#Q)']));
const positive={run:1,expect:{'#Q':true}};
for(const field of ['init','set','expect','until','watch']) {
  const values={'#Values[#Index]':true};
  const e={...opt}; const step={...positive};
  if(field==='init')e.init={...opt.init,...values};
  if(field==='watch')e.watch=Object.keys(values);
  if(field==='set')step.set=values;
  if(field==='expect')step.expect={'#Values[#Index]':false};
  if(field==='until')Object.assign(step,{until:{'#Values[#Index]':false},timeout:0});
  check('out-of-bounds '+field,'error',storage,[step],e);
}
const watch=['#Values[#Index]'];
const temporary=[{set:{'#Index':2},run:1},{set:{'#Index':1},run:1,expect:{'#Q':true}}];
for(const trace of [true,false])check('invalid transient watch trace='+trace,'error',storage,temporary,{trace,watch});

// Typed DB, multiple dimensions, changing bounds and unsupported transfers.
const globals = fixture(block('Global',{Input:{Index:'Int'},Output:{Q:'Int'}},['MOVE("DB_Settings".Samples[#Index], #Q)']));
for(const name of ['DB_Settings.xml','UDT_Inspection.xml'])globals.documents.push({name,file:path.join(cwd,'examples/typed-inspection/blocks',name)});
for(const i of [-1,1,2]) check('global DB bound '+i,i<=1?'passed:1':'error',globals,[{set:{'#Index':i,...(i<=1?{['"db_settings".samples['+i+']']:4}:{})},run:1,expect:{'#Q':i<=1?4:0}}]);
const mat=fixture(block('Matrix',{Input:{Row:'Int',Col:'Int',Values:'Array[-1..1, 5..6] of Bool'},Output:{Q:'Bool'}},['NO(#Values[#Row, #Col]) => COIL(#Q)']));
for(const [r,c] of [[-1,5],[1,6],[-1,7],[2,5]]) {
  const valid=r<=1&&c<=6;
  check('matrix '+r+','+c,valid?'passed:1':'error',mat,[{set:{'#Row':r,'#Col':c,...(valid?{['#Values['+r+','+c+']']:true}:{})},run:1,expect:{'#Q':valid}}]);
}
const dynamic=fixture(block('Advance',{Input:{Index:'Int',Values:arr},Output:{Q:'Bool'}},['ADD(#Index, 1, #Index, Int)','NO(#Values[#Index]) => COIL(#Q)']));
for(const n of [1,2])check('bounds reevaluated across '+n+' scan(s)',n===1?'passed:1':'error',dynamic,[{set:{'#Index':0},run:n,expectEachScan:{'#Q':false}}]);
const frac=fixture(block('Fraction',{Input:{Index:'Int',Values:arr},Output:{Q:'Bool'}},['MOVE(0.5, #Index)','NO(#Values[#Index]) => COIL(#Q)']));
check('fractional index via MOVE','error',frac,[{run:1,expectEachScan:{'#Q':false}}]);
for(const d of ['1..0','Lo..Hi']) {
  const bad=bank('Array['+d+'] of Bool');
  check('unsupported bounds '+d,'error',bad,[{set:{'#Index':2},run:1,expectEachScan:{'#Q':false}}]);
}
const aggregate=fixture(block('WithArray',{Input:{Index:'Int',Values:arr},Output:{Q:'Bool'}},['CALL("ReadBit", Values=#Values, Index=#Index, Q=#Q)']),block('ReadBit',{Input:{Index:'Int',Values:arr},Output:{Q:'Bool'}},['NO(#Values[#Index]) => COIL(#Q)'],'FC'));
check('passing aggregate input cannot produce wrong PASS','reject',aggregate,[{set:{'#Index':0,'#Values[0]':true},run:1,expectEachScan:{'#Q':false}}]);
const skipped=fixture(block('WhenEnabled',{Input:{Enabled:'Bool',Index:'Int'},Output:{Q:'Bool'}},['FALSE => COIL(#Q)','NO(#Enabled) => CALL("ReadBit", Index=#Index, Q=#Q)']),block('ReadBit',{Input:{Index:'Int'},Temp:{Values:arr},Output:{Q:'Bool'}},['NO(#Values[#Index]) => COIL(#Q)'],'FC'));
check('disabled callee never accesses invalid index','passed:1',skipped,[{set:{'#Index':2,'#Enabled':false},run:1,expectEachScan:{'#Q':false}}]);
for (const t of tests) if(!t.ok || process.env.VERBOSE) console.log(t.ok?'OK':'BAD',t.title,'=>',t.actual,t.extra??'-','wanted',t.expect,t.msg||'');
console.log(tests.filter(t=>t.ok).length+'/'+tests.length+' checks conform to independent review expectations');
if(tests.some(t=>!t.ok))process.exitCode=1;
