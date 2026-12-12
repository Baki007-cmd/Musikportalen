import {test} from 'node:test';
import assert from 'node:assert/strict';
import {parseAmount,sums,memberState,budgetRows,monthRows,claimPaid,safeExcel,csv,validateCalendarYear} from '../domain.mjs';
test('Swedish amounts, missing input and a valid zero stay distinct',()=>{
 assert.equal(parseAmount('1 234,50'),1234.5);assert.equal(parseAmount('',{optional:true}),null);assert.equal(parseAmount('0'),0);
 for(const v of ['-2','1.999','1e3','1,2,3','NaN'])assert.throws(()=>parseAmount(v));
});
test('integer cents prevent cumulative rounding errors',()=>assert.deepEqual(sums([{direction:'in',amount:.1},{direction:'in',amount:.2},{direction:'out',amount:.1}]),{incoming:.3,outgoing:.1,net:.2}));
test('fees support undecided, partial payment, zero override and reversal',()=>{
 const member={id:'m'},p={fee_override:null},y={default_fee:null};
 const entries=[{member_id:'m',category:'Medlemsavgifter',direction:'in',amount:500}];
 assert.equal(memberState(member,p,y,entries).status,'Avgift ej beslutad');
 assert.equal(memberState(member,p,{default_fee:600},entries).due,100);
 assert.equal(memberState(member,{fee_override:0},{default_fee:600},entries).over,500);
 assert.equal(memberState(member,p,{default_fee:500},entries).status,'Betald');
 entries.push({member_id:'m',category:'Medlemsavgifter',direction:'out',amount:500});
 assert.equal(memberState(member,p,{default_fee:500},entries).paid,0);
});
test('budget comparisons net corrections and retain missing budgets',()=>{
 const entries=[{category:'Material',direction:'out',amount:400},{category:'Material',direction:'in',amount:100}];
 const r=budgetRows([{category:'Material',amount:500}],entries).find(r=>r.category==='Material');
 assert.equal(r.actual,300);assert.equal(r.variance,200);assert.equal(budgetRows([],[])[0].planned,null);
});
test('monthly report covers a longer first fiscal year and both period boundaries',()=>{
 const y={start_date:'2026-07-01',end_date:'2027-12-31'};
 const rows=monthRows(y,[{paid_on:'2026-06-30',direction:'in',amount:99},{paid_on:'2026-07-01',direction:'in',amount:100},{paid_on:'2027-12-31',direction:'out',amount:30},{paid_on:'2028-01-01',direction:'in',amount:99}]);
 assert.equal(rows.length,18);assert.equal(rows[0].incoming,100);assert.equal(rows.at(-1).outgoing,30);
});
test('a reversed claim payment becomes outstanding',()=>{
 assert.equal(claimPaid({paid_entry_id:'a'},[]),true);assert.equal(claimPaid({paid_entry_id:'a'},[{correction_of:'a'}]),false);
});
test('Excel and CSV treat formula-like user input as text',()=>{
 for(const s of ['=1+1','+SUM(A1)','@SUM(A1)','  -1+1','\t=1'])assert.equal(safeExcel(s),"'"+s);
 assert.equal(safeExcel(42),42);assert.match(csv([['Årsavgift','a"b']]),/^\uFEFF"Årsavgift";"a""b"$/);
});

test('Okarina uses a calendar year under § 10, including leap years',()=>{
 for(const year of ['2024','2026','2027'])assert.doesNotThrow(()=>validateCalendarYear(year+'-01-01',year+'-12-31'));
 for(const dates of [['2026-07-01','2027-12-31'],['2026-01-01','2027-12-31'],['2026-01-01','2026-06-30'],['2026-1-1','2026-12-31']])assert.throws(()=>validateCalendarYear(...dates),/§ 10/);
});
