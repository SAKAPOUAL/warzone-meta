// Exécuter dans une copie locale du dépôt avant publication.
const fs=require('node:fs'),guard=require('./app.js'),assert=require('node:assert/strict');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const m=read('meta.json'),p=read('patchnotes.json');
const old=read('secours/meta.json'),notes=read('secours/patchnotes.json');
guard.prepare(old,notes);
const write=process.argv.includes('--prepare');
const day=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Paris'});
for(const e of p.entries){
 e.id||= [e.date,e.mode,e.weapon||e.title].join('|').toLowerCase();
 assert(e.checkedDate<=day,'Date future');
}
assert.equal(new Set(p.entries.map(e=>[e.date,e.mode,e.weapon||e.title].join('|').toLowerCase())).size,p.entries.length,'Doublon');
for(const e of notes.entries)assert(p.entries.some(v=>v.id===e.id),'Historique supprimé '+e.id);
for(const k of guard.modes){
 const x=guard.data(m,k),before=guard.data(old,k);
 assert(x.rankingCheckedDate>=before.rankingCheckedDate&&x.rankingCheckedDate<=day,'Date du classement '+k);
 assert(x.profileSet.checkedDate>=before.profileSet.checkedDate&&x.profileSet.checkedDate<=day,'Date des profils');
 if(k==='multiplayer')for(const [,,,items] of before.groups)for(const [name] of items)assert(x.groups.some(g=>g[3].some(a=>a[0]===name)),'Arme manquante '+name);
 for(const id of before.reviewedPatchIds)assert(x.reviewedPatchIds.includes(id),'Validation perdue');
 for(const id of x.reviewedPatchIds)assert(p.entries.some(e=>e.id===id&&guard.applies(e,k)&&e.date<=x.rankingCheckedDate),'Patch non applicable '+id);
 if(k!=='multiplayer')assert(x.modeStats.checkedDate>=before.modeStats.checkedDate&&x.modeStats.checkedDate<=day,'Date statistiques');
}
guard.prepare(m,p,write);
if(write)for(const [file,data] of [['meta.json',m],['patchnotes.json',p]])fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
console.log('Données valides',p.entries.length,'notes',guard.modes.map(k=>[k,guard.data(m,k).builds.length,guard.pending(guard.data(m,k),p,k).length]));
