const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),g=require('./app.js'),m=require('./meta.json'),p=require('./patchnotes.json');
const code=fs.readFileSync('app.js','utf8');
async function render(route,style=0,broken=[],storage={},data=m,notes=p){
 const nodes={},notices=[];
 function el(id){return nodes[id]??={childElementCount:1,dataset:{},innerHTML:'',classList:{toggle(){}},querySelector:el,querySelectorAll:()=>[],addEventListener(){},setAttribute(){},toggleAttribute(){},removeAttribute(){},after(x){notices.push(x.textContent)}}}
 const document={currentScript:{src:'https://wzmetafr.fr/app.js'},body:el('body'),querySelector:el,querySelectorAll:()=>[],createElement:el,getElementById:el};
 const localStorage={getItem:k=>k==='wz-playstyle'?style:storage[k],setItem:(k,v)=>storage[k]=v};
 await vm.runInNewContext(code,{document,localStorage,window:{addEventListener(){},scrollTo(){}},location:{pathname:'/'+route+'/'},history:{},console:{error(e){throw e}},URL,AbortController,setTimeout,clearTimeout,fetch:async u=>({ok:!broken.includes(u.pathname),json:async()=>u.pathname.includes('patchnotes')?notes:u.pathname.includes('secours')?m:data})});
 return {nodes,notices}
}
(async()=>{
 g.prepare(m,p);
 for(const [route,n] of [['br',13],['resurgence',13],['multijoueur',m.multiplayer.groups.flatMap(a=>a[3]).length]])for(let i=0;i<3;i++){
  const {nodes}=await render(route,i);
  assert.equal((nodes.ranking.innerHTML.match(/class="rankrow"/g)||[]).length,n);
  assert(nodes.fullclass.innerHTML.includes(['Polyvalent','Agressif','En retrait'][i]));
  assert(nodes.fullclass.innerHTML.includes('fc-streaks'));
  assert(!nodes.fullclass.innerHTML.includes('undefined'));
 }
 let storage={};await render('br',0,[],storage);
 for(const f of ['meta','patchnotes']){
  const files=['/'+f+'.json','/secours/'+f+'.json'];
  for(const [bad,cache] of [[files,storage],[files.slice(0,1),{}],[files,{}]]){
   const {nodes,notices}=await render('br',0,bad,cache);
   assert(notices.length);
   if(f==='meta'||cache===storage||bad.length===1)assert(nodes.patchlist.innerHTML.includes('pn-grid'));
   if(f==='patchnotes'||cache===storage||bad.length===1)assert(nodes.fullclass.innerHTML.includes('fc-weapon-tab'));
  }
 }
 const bad=structuredClone(m);bad.multiplayer.profileSet.items.pop();
 assert.throws(()=>g.prepare(bad,p));assert((await render('br',0,[],{},bad)).notices.length);
 const notes=structuredClone(p),copy=structuredClone(m);
 for(const k of g.modes){const x=g.data(copy,k);x.reviewedPatchIds=notes.entries.filter(e=>g.applies(e,k)).map(e=>e.id);delete x.pendingMetaPatch}
 notes.entries.unshift({...p.entries[0],affectsMeta:true,type:'nerf',mode:'Warzone',date:m.rankingCheckedDate,checkedDate:m.rankingCheckedDate,id:'test',weapon:'Axion'});
 assert.throws(()=>g.prepare(copy,notes));g.prepare(copy,notes,true);g.prepare(copy,notes);
 assert(copy.pendingMetaPatch&&copy.resurgence.pendingMetaPatch&&!copy.multiplayer.pendingMetaPatch);
 assert.equal((await render('br',0,[],{},m,notes)).nodes.modestatus.hidden,false);
 copy.reviewedPatchIds.push('test');g.prepare(copy,notes,true);assert(!copy.pendingMetaPatch&&copy.resurgence.pendingMetaPatch);
 notes.entries.push(notes.entries[0]);assert.throws(()=>g.prepare(copy,notes));
 const changed=structuredClone(m);changed.multiplayer.profileSet.items[0].tac=['Essai local'];assert((await render('multijoueur',0,[],{},changed)).nodes.fullclass.innerHTML.includes('Essai local'));
 console.log('OK neuf profils, panne simple et double, cache et secours, alerte même jour, validation par mode, doublon, équipement dynamique');
})().catch(e=>{console.error(e);process.exitCode=1});
