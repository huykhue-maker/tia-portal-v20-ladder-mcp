'use strict';
const assert = require('node:assert/strict');
const {dataset,html} = require('../examples/timer/explore');
function test(){
  const data = dataset();
  const {size, rates, reference, faulty} = data;
  assert.deepEqual(rates,[25,30,50,80,100,125]);
  assert.equal(size,14);
  assert.equal(reference.length,84);
  for(const [idx, trace] of reference.entries()){
    const duration=rates[Math.floor(idx/size)];
    const pulse=idx%size;
    assert.equal(trace.length,size);
    assert.equal(faulty[idx].length,size);
    let run=0;
    const changes=[];
    for(let i=0;i<size;i++){
      run=(i+1===size || i+1===pulse)?0:run+1;
      const on=run>Math.ceil(200/duration);
      assert.equal(trace[i]>=200,on);
      const missing=i+1<size && i>=Math.ceil(200/duration);
      assert.equal(faulty[idx][i]>=200,missing);
      if(on!==missing)changes.push(i+1);
    }
    assert.equal(changes.length>0,pulse!==0);
    if(duration===50&&pulse===3)assert.deepEqual(changes,[5,6,7]);
    if(duration===80&&pulse===3)assert.deepEqual(changes,[4,5,6]);
  }
  assert.ok(html().includes(JSON.stringify(data)));
}
if(require.main===module)test();
module.exports=test;
