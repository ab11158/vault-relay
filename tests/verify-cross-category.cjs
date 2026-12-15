const assert=require('node:assert/strict'), P=require('./load-notemix.cjs');
const cat=(id,title,level=1,uncategorized=false)=>({id:'category:'+id,kind:'category',title,level,uncategorized});
const note=(id,title,level,category)=>({id,kind:'note',path:id,title,level,category,order:1});
function base(){return [cat('c1','分类1'),note('n1','n1',2,'分类1'),note('n2','n2',2,'分类1'),cat('c2','分类2'),note('n3','n3',2,'分类2'),cat('u','未分类',1,true),note('n4','n4',2,'')];}
function snapshot(rows){return rows.map(x=>x.kind==='category'?x.title+':':x.id+'['+x.category+']').join('|')}
for(const placement of ['before','after']){
 const rows=base(); assert(P.dropRows(rows,new Set(['n1','n2']),{id:'n3',placement})); P.assignCategories(rows); console.log(placement,snapshot(rows)); assert.deepEqual(rows.filter(x=>x.kind==='note').map(x=>x.id), placement==='before'?['n1','n2','n3','n4']:['n3','n1','n2','n4']); assert(rows.find(x=>x.id==='n1').category==='分类2'); assert(rows.find(x=>x.id==='n2').category==='分类2');
}
{
 const rows=base(); assert(P.dropRows(rows,new Set(['n1']),{id:'category:c2',placement:'inside'})); P.assignCategories(rows); console.log('inside',snapshot(rows)); assert.equal(rows.find(x=>x.id==='n1').category,'分类2');
}
{
 const rows=base(); assert(P.dropRows(rows,new Set(['n1']),{id:'category:u',placement:'inside'})); P.assignCategories(rows); console.log('uncat',snapshot(rows)); assert.equal(rows.find(x=>x.id==='n1').category,'');
}
console.log('PASS');


{
 const rows=[cat('p','父'),cat('a','子甲',2),note('a','A',3,'父/子甲'),cat('q','另一父'),cat('b','子乙',2),note('b','B',3,'另一父/子乙'),cat('u','未分类',1,true)];
 assert(P.dropRows(rows,new Set(['a']),{id:'b',placement:'after'},'before',true));
 assert.equal(rows.find(r=>r.id==='a').category,'另一父/子乙');
 assert.equal(rows.find(r=>r.id==='a').level,3);
 assert(P.dropRows(rows,new Set(['category:a']),{id:'category:q',placement:'after'},'before',true));
 assert.equal(rows.find(r=>r.id==='category:a').level,1);
 assert.equal(rows.at(-2).id,'category:a');
 assert.equal(rows.at(-1).id,'category:u');
}
{
 const rows=[cat('p','父'),cat('a','子甲',2),note('a','A',3,'父/子甲'),cat('q','另一父'),note('b','B',2,'另一父'),cat('u','未分类',1,true)];
 assert(P.dropRows(rows,new Set(['category:a']),{id:'b',placement:'after'},'before',true));
 assert.equal(rows.find(r=>r.id==='category:a').level,2);
 assert.equal(rows.find(r=>r.id==='a').level,3);
 assert.equal(rows.find(r=>r.id==='a').category,'另一父/子甲');
 const before=JSON.stringify(rows);
 assert.equal(P.dropRows(rows,new Set(['category:a']),{id:'a',placement:'after'},'before',true),false);
 assert.equal(P.dropRows(rows,new Set(['category:u']),{id:'b',placement:'before'},'before',true),false);
 assert.equal(JSON.stringify(rows),before);
}
{
 const rows=[cat('a','甲'),cat('a2','甲子',2),note('a','A',3,'甲/甲子'),cat('b','乙'),cat('b2','乙子',2),note('b','B',3,'乙/乙子'),cat('u','未分类',1,true)];
 assert(P.dropRows(rows,new Set(['category:a','b']),{id:'category:b2',placement:'inside'},'before',true));
 assert.equal(rows.find(r=>r.id==='a').category,'乙/乙子/甲/甲子');
 assert.equal(rows.find(r=>r.id==='b').category,'乙/乙子');
}
{
 const rows=[cat('a','甲'),cat('a2','甲子',2),note('a','A',3,'甲/甲子'),...Array.from({length:6},(_,i)=>cat('p'+i,'层'+i,i+1)),note('b','B',7,'层0/层1/层2/层3/层4/层5')];
 const before=JSON.stringify(rows);
 assert.equal(P.dropRows(rows,new Set(['category:a']),{id:'b',placement:'after'},'before',true),false);
 assert.equal(JSON.stringify(rows),before,'depth rejection is atomic');
}
console.log('PASS nested cross-category, subtree depth, mixed selection, self/uncategorized/depth guards');
// Catalog up/down traverses categories and compresses non-contiguous selections.
{
 const rows=base();P.moveRows(rows,new Set(['n3']),'up',true);P.assignCategories(rows);
 assert.equal(rows.find(x=>x.id==='n3').category,'分类1');
 assert.equal(rows[rows.findIndex(x=>x.id==='n2')+1].id,'n3');
 P.moveRows(rows,new Set(['n3']),'down',true);P.assignCategories(rows);
 assert.equal(rows.find(x=>x.id==='n3').category,'分类2');
}
{
 const rows=[cat('a','甲'),...Array.from({length:6},(_,i)=>note('a'+i,'A'+i,2,'甲')),cat('b','乙'),note('b','B',2,'乙'),cat('u','未分类',1,true)];
 const selected=new Set(['a0','a2','a4']);
 for(let i=0;i<8;i++)P.moveRows(rows,selected,'up',true);
 assert.deepEqual(rows.filter(x=>x.kind==='note').slice(0,3).map(x=>x.id),['a0','a2','a4']);
 for(let i=0;i<20;i++)P.moveRows(rows,selected,'down',true);
 assert.deepEqual(rows.filter(x=>x.kind==='note').slice(-3).map(x=>x.id),['a0','a2','a4']);
 assert(rows.filter(x=>selected.has(x.id)).every(x=>x.category===''));
}
{
 const rows=[cat('p','父'),cat('a','子',2),note('a','A',3,'父/子'),cat('q','另一父'),note('b','B',2,'另一父'),cat('u','未分类',1,true)];
 P.moveRows(rows,new Set(['b']),'up',true);
 assert.equal(rows.find(x=>x.id==='b').category,'父/子');assert.equal(rows.find(x=>x.id==='b').level,3);
 P.moveRows(rows,new Set(['a','b']),'down',true);
 assert.deepEqual(rows.filter(x=>x.category==='另一父').map(x=>x.id),['a','b']);
}
console.log('PASS catalog cross-category up/down, nested destination and boundary compression');
