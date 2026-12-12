import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createApi} from '../api.mjs';
function clientFixture(allowed=true,years=[{id:'y',start_date:'2026-01-01',end_date:'2026-12-31'}]){
 const reads=[],requests=[];
 const c={auth:{getUser:async()=>({data:{user:{id:'owner'}}})},rpc:async(name,p)=>{requests.push([name,p]);return {data:allowed};},
 from(table){reads.push(table);return {select(){return this;},single:async()=>({data:{organization_name:'Test'}}),eq(){return this;},order(){return this;},range:async(a,b)=>({data:table==='okarina_years'?years.slice(a,b+1):table==='okarina_entries'?Array.from({length:1001},(_,id)=>({id})).slice(a,b+1):[]})};}};
 return {c,reads,requests};
}
test('denied access cannot fetch financial tables',async()=>{const {c,reads}=clientFixture(false);await assert.rejects(createApi(c).load(),/inte aktiverad/);assert.equal(reads.length,0);});
test('pagination includes the 1001st payment',async()=>{const {c}=clientFixture();const s=await createApi(c).load();assert.equal(s.entries.length,1001);});
test('no fiscal year needs no payment or receipt reads',async()=>{const {c,reads}=clientFixture(true,[]);const s=await createApi(c).load();assert.equal(s.year,null);assert.ok(!reads.includes('okarina_entries'));});
test('an uncertain retry keeps its request identifier',async()=>{
 const {c}=clientFixture();const calls=[];let fail=true;
 c.rpc=async(name,p)=>{calls.push(p);return fail?(fail=false,{error:new Error('Network failed')}):{data:{id:'saved'}};};
 const api=createApi(c);await assert.rejects(api.mutate('entry',{amount:100}));await api.mutate('entry',{amount:100});
 assert.equal(calls[0].payload.request_id,calls[1].payload.request_id);
});
