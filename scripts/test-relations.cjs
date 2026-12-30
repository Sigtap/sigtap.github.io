const fs=require('fs'),vm=require('vm'),assert=require('assert');
const source=fs.readFileSync('app.js','utf8');
const index=JSON.parse(fs.readFileSync('data/relations-index.json'));
const cat=JSON.parse(fs.readFileSync('data/catalog.json'));
const procedures=fs.readdirSync('data').filter(f=>/^group-/.test(f)).flatMap(f=>Object.values(JSON.parse(fs.readFileSync('data/'+f))));
// Trechos do app.js por marcador (com ou sem espaço antes do "="); falha clara se um marcador sumir.
const slice=(from,to)=>{const a=source.search(from);assert.ok(a>=0,'marcador não encontrado em app.js: '+from);const rest=source.slice(a),b=rest.search(to);assert.ok(b>=0,'marcador não encontrado em app.js: '+to);return rest.slice(0,b)};
const context=vm.createContext({relationIndex:index,state:{relationIndex:index},Set});
vm.runInContext(slice(/const norm\s*=/,/\n/)+'\n'+slice(/const relationCode\s*=/,/function relationSuggestions/),context);
for(const kind of ['CID','CBO']){
 const expected=new Map();
 for(const p of procedures)for(const id of p.relations[kind]||[]){const code=cat[id][0];if(!expected.has(code))expected.set(code,new Set());expected.get(code).add(p.codigo)}
 for(const [code,name,codes] of index[kind]){
  assert.deepStrictEqual(new Set(codes),expected.get(code));
  // código exato = sugestão escolhida ("C17 — nome"); o código só digitado também traz os subcódigos
  context.kind=kind;context.query=`${code} — ${name}`;
  assert.deepStrictEqual([...vm.runInContext('relationMatches(kind,query)',context)].sort(),codes);
 }
}
for(const [kind,query] of [['CID','A00.0'],['CBO','2251-25'],['CBO','medico'],['CID','zzinvalid'],['CID','']]){
 context.kind=kind;context.query=query;const value=vm.runInContext('relationMatches(kind,query)',context);console.log(kind,query,value?.size??'no filter');
 if(query==='zzinvalid')assert.equal(value.size,0);
 if(query==='')assert.equal(value,null);
}
assert.equal(procedures.length,JSON.parse(fs.readFileSync('data/index.json')).total);
console.log('All CID/CBO reverse mappings match source relationships; exact-code search verified.');
