
(async()=>{
const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sections=['meta','patch'];
const base=new URL('.',document.currentScript.src);
const routeMeta={"home":{"title":"WZ META FR — Méta Warzone & MW4 : classes et classements","description":"Retrouve en français les classements méta et les classes d’armes de Warzone et MW4 : Battle Royale, Résurgence, Multijoueur, accessoires, déblocages et patch notes.","path":"","canonical":""},"br":{"title":"WZ META FR — Méta Warzone Battle Royale : meilleures classes","description":"Classements méta du Battle Royale Warzone en français : classes longue et courte distance, snipers, accessoires et niveaux de déblocage.","path":"br/","canonical":""},"resurgence":{"title":"WZ META FR — Méta Warzone Résurgence : meilleures classes","description":"Classements et classes d’armes méta pour Warzone Résurgence en français : accessoires, déblocages et statistiques du mode.","path":"resurgence/","canonical":"resurgence/"},"multiplayer":{"title":"WZ META FR — Méta MW4 Multijoueur : armurerie et classes","description":"Armurerie et classement méta du multijoueur MW4 en français : configurations, accessoires, niveaux et catégories d’armes.","path":"multijoueur/","canonical":"multijoueur/"},"patch":{"title":"WZ META FR — Patch notes Warzone et MW4 en français","description":"Retrouve les patch notes Warzone et MW4 en français : équilibrages, buffs, nerfs et changements de méta par mode de jeu.","path":"patch-notes/","canonical":"patch-notes/"}};
const modes=['br','resurgence','multiplayer'];
let lastGame='br';
try{const saved=localStorage.getItem('wz-game-mode');if(modes.includes(saved))lastGame=saved}catch{}
const hrefFor=k=>new URL(routeMeta[k].path,base).href;
function routeFromLocation(){
 const rel=location.pathname.startsWith(base.pathname)?location.pathname.slice(base.pathname.length).replace(/index\.html$/,'').replace(/\/$/,''):'';
 const key=Object.keys(routeMeta).find(k=>routeMeta[k].path.replace(/\/$/,'')===rel)||'home';
 if(location.hash==='#patch'&&key==='home')return 'patch';
 if(location.hash==='#meta'&&key==='home')return lastGame;
 return key;
}
function updateHead(k){const m=routeMeta[k];document.title=m.title;document.querySelector('meta[name="description"]').content=m.description;document.querySelector('link[rel="canonical"]').href='https://wzmetafr.fr/'+m.canonical}
if('scrollRestoration' in history) history.scrollRestoration='manual';
window.addEventListener('pageshow',()=>{requestAnimationFrame(()=>requestAnimationFrame(()=>window.scrollTo(0,0)))});
$('refresh-page')?.addEventListener('click',()=>window.location.reload());
let onPatchOpened=()=>{};
const patchButton=document.querySelector('[data-go="patch"]');
let patchUnread=false;
function syncPatchShortcut(){if(!patchButton)return;const active=document.body.dataset.page==='patch';const label=patchUnread&&!active?'Consulter les Patch notes — nouvelles notes non lues':'Consulter les Patch notes';patchButton.href=hrefFor('patch');patchButton.toggleAttribute('data-unread',!active&&patchUnread);patchButton.setAttribute('aria-label',label);patchButton.title=label}
function syncModeLinks(){ $('game-switch').querySelectorAll('[data-game]').forEach(b=>{if(document.body.dataset.page==='meta'&&b.dataset.game===(document.body.dataset.gameMode||'br'))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')}) }
function show(k){k=sections.includes(k)?k:'meta';document.body.dataset.page=k;sections.forEach(s=>$(s).hidden=s!==k);document.querySelectorAll('[data-go]').forEach(b=>b.dataset.go===k?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));syncModeLinks();if(k==='patch')onPatchOpened();syncPatchShortcut();window.scrollTo(0,0)}
let initialRoute=routeFromLocation();
if(location.hash==='#meta'||location.hash==='#patch')history.replaceState(null,'',hrefFor(initialRoute));
if(initialRoute!=='patch')lastGame=initialRoute==='home'?'br':initialRoute;
document.body.dataset.gameMode=lastGame;updateHead(initialRoute);show(initialRoute==='patch'?'patch':'meta');
try{
const [br,patch]=await Promise.all(['meta.json','patchnotes.json'].map(async p=>{const r=await fetch(new URL(p,base),{cache:'no-cache'});if(!r.ok)throw Error(p);return r.json()}));
if(!Array.isArray(br.groups)||!Array.isArray(br.builds)||!Array.isArray(patch.entries))throw Error('Données invalides');
const colors={long:'#82bdd9',short:'#ef956d',sniper:'#d7bb83'};
const date=d=>/^\d{4}-\d{2}-\d{2}$/.test(d)?d.split('-').reverse().join('/'):d||'Non daté';
const tier=x=>'<span class="tier '+(x==='S+'?'top':x==='S'?'good':'other')+'">'+esc(x)+'</span>';
const level=l=>/^\d/.test(String(l))?'Niv. '+l:l||'À confirmer';
function unlockSummary(provenance,parts){const n=parts.filter(([slot,name])=>provenance?.codFranceUnlocks?.attachments?.some(a=>a.slot===slot&&a.accessory===name)).length;const partner=parts.filter(([slot,name])=>provenance?.unlockCoverage?.fallback?.some(a=>a.slot===slot&&a.accessory===name&&a.source?.includes('codmunity.gg'))).length;const rest=parts.length-n-partner;return !parts.length?'':'Déblocages : '+[[n,'COD-France'],[rest,'Warzone Loadout'],[partner,'CODMunity']].filter(([count])=>count>0).map(([count,label])=>label+(count===parts.length?'':' ('+count+')')).join(' · ');}
function attachmentStatus(provenance,short=false){return provenance?.verifiedAttachments?(short?'Classe concordante':'Accessoires recoupés'):provenance?.selectedByPolicy?(short?'Classe retenue':'Configuration retenue selon nos sources'):(short?'Classe indicative':'Configuration indicative');}
const patchFeed=patch.entries.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date)));
const entries=patchFeed.filter(e=>['buff','nerf','balance','weapon','meta'].includes(String(e.type||'').toLowerCase())||e.affectsMeta===true);
// Memorise only the published content, not crawl dates or source metadata.
const seenPatchKey='wz-patch-seen-v1';
const patchKeys=[...new Set(patchFeed.map(e=>JSON.stringify([e.date||'',e.title||'',e.weapon||'',e.type||'',e.mode||'',e.summary||''])))];
let readPatchKeys=new Set(patchKeys);
try{const stored=JSON.parse(localStorage.getItem(seenPatchKey)||'null');if(Array.isArray(stored))readPatchKeys=new Set(stored);else localStorage.setItem(seenPatchKey,JSON.stringify(patchKeys))}catch{}
function updatePatchBadge(){patchUnread=patchKeys.some(k=>!readPatchKeys.has(k));syncPatchShortcut()}
onPatchOpened=()=>{readPatchKeys=new Set([...readPatchKeys,...patchKeys]);try{localStorage.setItem(seenPatchKey,JSON.stringify([...readPatchKeys]))}catch{}updatePatchBadge()};
if(document.body.dataset.page==='patch')onPatchOpened();else updatePatchBadge();
window.addEventListener('storage',e=>{if(e.key!==seenPatchKey)return;try{const keys=JSON.parse(e.newValue||'null');if(Array.isArray(keys)){readPatchKeys=new Set(keys);updatePatchBadge()}}catch{}});
const source=typeof patch.source==='string'&&patch.source.startsWith('https://www.callofduty.com/')?patch.source:'https://www.callofduty.com/patchnotes';
const safeUrl=url=>typeof url==='string'&&/^https:\/\//.test(url)?esc(url):'';
const norm=v=>String(v??'').trim().toLowerCase();
const patchApplies=(e,mode)=>{const m=norm(e.mode).normalize('NFD').replace(/[\u0300-\u036f]/g,'');return ['tous','all','tous les modes'].includes(m)||(mode==='multiplayer'?['multijoueur','multiplayer','mw4 multiplayer','mw4 multijoueur'].includes(m):['warzone','warzone mw4'].includes(m)||(mode==='br'?['br','battle royale'].includes(m):['resurgence','resu'].includes(m)))};
const tuning=(x,mode)=>entries.find(e=>patchApplies(e,mode)&&norm(e.weapon)===norm(x.name)&&['buff','nerf'].includes(e.type));
const chip=(x,mode)=>{const e=tuning(x,mode);return e?'<span class="chip '+e.type+'" title="'+esc(e.mode)+' · '+esc(date(e.date))+'">'+(e.type==='buff'?'BUFF':'NERF')+'</span>':''};
// Garder le style de duo et la catégorie d’arme sélectionnée lors du changement de mode.
let preferredDuoMode=0;try{const saved=Number(localStorage.getItem('wz-playstyle'));if([0,1,2].includes(saved))preferredDuoMode=saved}catch{}

const fullClassPresets={
  "br": [
    {
      "perks": [
        [
          "Infirmier de terrain",
          "Réanimation accélérée"
        ],
        [
          "Pillard",
          "Butin de ravitaillement"
        ],
        [
          "Trempé",
          "Armure complète en 2 plaques"
        ]
      ],
      "tac": [
        "Grenade fumigène"
      ],
      "lethal": [
        "Grenade collante"
      ],
      "elite": [
        "Art du terrain"
      ],
      "field": [
        "Boîte d’armure"
      ],
      "streaks": [
        [
          "Drone"
        ],
        [
          "Drone amélioré"
        ],
        [
          "Bombardement"
        ]
      ]
    },
    {
      "perks": [
        [
          "Incognito",
          "Détection réduite"
        ],
        [
          "Habileté",
          "Plaques et équipement plus rapides"
        ],
        [
          "Survivant",
          "Récupération et résistance"
        ]
      ],
      "tac": [
        "Grenade fumigène"
      ],
      "lethal": [
        "Charge pénétrante"
      ],
      "elite": [
        "Fantôme"
      ],
      "field": [
        "Boîte multifonction"
      ],
      "streaks": [
        [
          "Drone"
        ],
        [
          "Drone amélioré"
        ],
        [
          "Bombardement"
        ]
      ]
    },
    {
      "perks": [
        [
          "Examinateur",
          "Repérage après élimination"
        ],
        [
          "Adaptation",
          "Mobilité selon l’armure"
        ],
        [
          "Régénération rapide",
          "Santé après élimination ou plaque"
        ]
      ],
      "tac": [
        "Stimulant"
      ],
      "lethal": [
        "Grenade collante"
      ],
      "elite": [
        "Athlétisme"
      ],
      "field": [
        "Boîte d’armure"
      ],
      "streaks": [
        [
          "Drone"
        ],
        [
          "Drone de brouillage"
        ],
        [
          "Bombardement"
        ]
      ]
    }
  ],
  "resurgence": [
    {
      "perks": [
        [
          "Infirmier de terrain",
          "Réanimation accélérée"
        ],
        [
          "Habileté",
          "Plaques plus rapides"
        ],
        [
          "Frère d’armes",
          "Rachat réduit · retour accéléré"
        ]
      ],
      "tac": [
        "Grenade fumigène"
      ],
      "lethal": [
        "Grenade collante"
      ],
      "elite": [
        "Art du terrain"
      ],
      "field": [
        "Boîte d’armure"
      ],
      "streaks": [
        [
          "Drone"
        ],
        [
          "Drone de brouillage"
        ],
        [
          "Drone amélioré"
        ]
      ]
    },
    {
      "perks": [
        [
          "Incognito",
          "Détection réduite"
        ],
        [
          "Habileté",
          "Plaques et équipement plus rapides"
        ],
        [
          "Survivant",
          "Récupération et résistance"
        ]
      ],
      "tac": [
        "Grenade fumigène"
      ],
      "lethal": [
        "Charge pénétrante"
      ],
      "elite": [
        "Fantôme"
      ],
      "field": [
        "Boîte multifonction"
      ],
      "streaks": [
        [
          "Drone"
        ],
        [
          "Drone amélioré"
        ],
        [
          "Bombardement"
        ]
      ]
    },
    {
      "perks": [
        [
          "Examinateur",
          "Repérage après élimination"
        ],
        [
          "Adaptation",
          "Mobilité selon l’armure"
        ],
        [
          "Berserker",
          "Maniement après élimination"
        ]
      ],
      "tac": [
        "Stimulant"
      ],
      "lethal": [
        "Grenade collante"
      ],
      "elite": [
        "Athlétisme"
      ],
      "field": [
        "Boîte de munitions"
      ],
      "streaks": [
        [
          "Drone"
        ],
        [
          "Drone de brouillage"
        ],
        [
          "Bombardement"
        ]
      ]
    }
  ],
  "multiplayer": [
    {
      "perks": [
        [
          "Fantôme",
          "Niv. joueur 24 · discrétion"
        ],
        [
          "Ninja",
          "Niv. joueur 30 · pas silencieux"
        ],
        [
          "Pillard",
          "Niv. joueur 28 · munitions"
        ]
      ],
      "tac": [
        "Stimulant",
        "Niv. joueur 47"
      ],
      "lethal": [
        "Grenade collante",
        "Niv. joueur 4"
      ],
      "field": [
        "Radar portatif",
        "Niv. joueur 4"
      ],
      "streaks": [
        [
          "Drone",
          "5 élim. · niv. 4"
        ],
        [
          "Drone de brouillage",
          "7 élim. · niv. 31"
        ],
        [
          "Wheelson",
          "9 élim. · niv. 16"
        ]
      ]
    },
    {
      "perks": [
        [
          "Régénération rapide",
          "Niv. joueur 4 · récupération"
        ],
        [
          "Ruée sanglante",
          "Niv. joueur 4 · sprint tactique"
        ],
        [
          "Endurci au combat",
          "Niv. joueur 12 · résistance tactique"
        ]
      ],
      "tac": [
        "Stimulant",
        "Niv. joueur 47"
      ],
      "lethal": [
        "Grenade collante",
        "Niv. joueur 4"
      ],
      "field": [
        "Boîte de munitions",
        "Niv. joueur 6"
      ],
      "streaks": [
        [
          "Drone",
          "5 élim. · niv. 4"
        ],
        [
          "Drone de combat",
          "7 élim. · niv. 26"
        ],
        [
          "Wheelson",
          "9 élim. · niv. 16"
        ]
      ]
    },
    {
      "perks": [
        [
          "Fantôme",
          "Niv. joueur 24 · discrétion"
        ],
        [
          "Œil de lynx",
          "Niv. joueur 40 · radar directionnel"
        ],
        [
          "Sang-froid",
          "Niv. joueur 36 · protection ciblage"
        ]
      ],
      "tac": [
        "Grenade fumigène",
        "Niv. joueur 4"
      ],
      "lethal": [
        "Grenade à fragmentation",
        "Niv. joueur 4"
      ],
      "field": [
        "Radar portatif",
        "Niv. joueur 4"
      ],
      "streaks": [
        [
          "Drone",
          "5 élim. · niv. 4"
        ],
        [
          "Drone de brouillage",
          "7 élim. · niv. 31"
        ],
        [
          "Drone amélioré",
          "11 élim. · niv. 40"
        ]
      ]
    }
  ]
};
const fullClassAudit={
  "checkedDate": "2026-12-21",
  "scope": "BR, Résurgence et Multijoueur standard ; hors modes classés et règles événementielles spécifiques.",
  "verifiedInGame": false,
  "profiles": [
    {
      "mode": "br",
      "profile": "Polyvalent",
      "valid": true,
      "slots": 10
    },
    {
      "mode": "br",
      "profile": "En retrait",
      "valid": true,
      "slots": 10
    },
    {
      "mode": "br",
      "profile": "Agressif",
      "valid": true,
      "slots": 10
    },
    {
      "mode": "resurgence",
      "profile": "Polyvalent",
      "valid": true,
      "slots": 10
    },
    {
      "mode": "resurgence",
      "profile": "En retrait",
      "valid": true,
      "slots": 10
    },
    {
      "mode": "resurgence",
      "profile": "Agressif",
      "valid": true,
      "slots": 10
    },
    {
      "mode": "multiplayer",
      "profile": "Polyvalent",
      "valid": true,
      "slots": 10
    },
    {
      "mode": "multiplayer",
      "profile": "Agressif",
      "valid": true,
      "slots": 10
    },
    {
      "mode": "multiplayer",
      "profile": "En retrait",
      "valid": true,
      "slots": 10
    }
  ],
  "checks": [
    "Catégories des atouts",
    "Équipements compatibles avec le mode",
    "Atouts d’élite et butin en partie",
    "Niveaux joueur MULTI",
    "Seuils des séries MULTI après patch",
    "Présence des classes d’armes"
  ],
  "sources": {
    "multiplayer": [
      "https://www.cod-france.com/meta/mw4/deblocages/",
      "https://www.cod-france.com/meta/mw4/atouts/",
      "https://www.callofduty.com/fr/blog/2026/10/call-of-duty-modern-warfare-4-launch-multiplayer-operators-weapons-equipment-create-a-class",
      "https://www.callofduty.com/patchnotes/2026/10/call-of-duty-modern-warfare-4-launch-patch-notes",
      "https://www.callofduty.com/patchnotes/2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes",
      "https://mw4builds.com/mw4-killstreaks"
    ],
    "warzone": [
      "https://www.cod-france.com/meta/warzone/atouts/",
      "https://www.callofduty.com/fr/blog/2026/11/call-of-duty-modern-warfare-4-warzone-season-1",
      "https://www.callofduty.com/patchnotes/2026/12/call-of-duty-mw4-warzone-season-1-reloaded-patch-notes"
    ]
  },
  "note": "Les recommandations sont éditoriales et la disponibilité du butin dépend du mode et de la sélection. Les niveaux de joueur sont distingués des seuils de séries."
};
const wzGearSource='https://www.callofduty.com/fr/blog/2026/11/call-of-duty-modern-warfare-4-warzone-season-1';
const mpGearSource='https://www.callofduty.com/fr/blog/2026/10/call-of-duty-modern-warfare-4-launch-multiplayer-operators-weapons-equipment-create-a-class';
const wzGearPatch='https://www.callofduty.com/patchnotes/2026/12/call-of-duty-mw4-warzone-season-1-reloaded-patch-notes';
const mpGearPatch='https://www.callofduty.com/patchnotes/2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes';

function renderMeta(meta, gameMode, modeInfo=''){
const isMP=gameMode==='multiplayer';
const tune=x=>tuning(x,gameMode);
const catalog=meta.groups.flatMap(([key,label,_,items])=>items.map(([name,level,tier],i)=>({name,key,label,level,tier,rank:i+1,color:isMP?_:colors[key]||'#b4c4cf',build:meta.builds.find(b=>String(b[0]).toLowerCase()===String(name).toLowerCase())})));
function modeStat(x){const v=meta.modeStats?.values?.[x.name];return typeof v==='number'?'<small style="color:var(--muted);font-weight:500;display:block">'+esc(v.toLocaleString('fr-FR',{maximumFractionDigits:1}))+' % des éliminations</small>':''}
const snapshots=(Array.isArray(meta.rankingHistory)?meta.rankingHistory:[]).filter(s=>s.groups&&s.date).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
const latest=snapshots.at(-1),previous=snapshots.at(-2);
const comparable=latest&&previous&&latest.scope===previous.scope&&latest.source&&previous.source&&latest.date!==previous.date&&meta.groups.every(([k,_,c,items])=>JSON.stringify(latest.groups[k]?.map(norm))===JSON.stringify(items.map(x=>norm(x[0]))));
function trend(x){if(!comparable)return '<span class="trend" title="Historique insuffisant">—</span>';let old=previous.groups[x.key]?.map(norm).indexOf(norm(x.name));if(old===undefined)return '<span class="trend">—</span>';if(old<0)return '<span class="trend up" title="Nouvelle entrée">•</span>';let delta=old+1-x.rank;return '<span class="trend '+(delta>0?'up':delta<0?'down':'')+'" title="'+(delta>0?'Monte de '+delta+' place(s)':delta<0?'Descend de '+(-delta)+' place(s)':'Stable')+'">'+(delta>0?'↑'+delta:delta<0?'↓'+(-delta):'＝')+'</span>'}
$('ranktitle').textContent='Classement méta'+(isMP?' · '+catalog.length+' armes':'');
$('duoarea').hidden=false;$('duoarea').querySelector('.sectiontitle').textContent='Choisis ton style de jeu';$('mpsearch').hidden=!isMP;$('ranklegend').hidden=isMP;
if(isMP){const ready=catalog.filter(x=>x.build?.[3]?.length).length;const checked=catalog.filter(x=>meta.buildSources?.[x.name]?.verifiedAttachments).length;const retained=catalog.filter(x=>!meta.buildSources?.[x.name]?.verifiedAttachments&&meta.buildSources?.[x.name]?.selectedByPolicy).length;$('rankdate').innerHTML=ready+' classes · '+checked+' concordantes'+(retained?' · '+retained+' retenues':'')+' · '+catalog.length+' armes. Classement indicatif (S+ = Méta) : <a href="https://ssr.wzstats.gg/mw4/meta" target="_blank" rel="noopener">WZStats</a> / <a href="https://www.cod-france.com/meta/mw4/" target="_blank" rel="noopener">COD-France</a> · '+esc(date(meta.rankingCheckedDate))+'.'}else $('rankdate').textContent=(comparable?'Comparaison du '+date(previous.date)+' au '+date(latest.date)+' · ':'Historique en cours · ')+'Courte distance : mitraillettes. Tiers selon WZStats.'+(meta.modeStats?.checkedDate?' · Part des éliminations : GG Ranked, 24 h, '+date(meta.modeStats.checkedDate)+'.':'');
const modes=isMP?[
 {label:'Polyvalent',sub:'Assaut',names:['Axion','Cronen Osprey'],preset:0,note:'Une classe équilibrée pour la plupart des cartes.'},
 {label:'Agressif',sub:'Rapproché',names:['ISO Nightshade','VEL 46'],preset:1,note:'Favorise la mobilité et les combats rapprochés.'},
 {label:'En retrait',sub:'Distance',names:['KG-7 Vulcan','Mosin-Nagant'],preset:2,note:'Privilégie la précision et la discrétion.'}
]:[
 {label:'Polyvalent',sub:'Longue + courte',keys:['long','short'],preset:0,note:'Couvre les combats à longue et courte distance.'},
 {label:'Agressif',sub:'Courte + sniper',keys:['short','sniper'],preset:2,note:'La mitraillette en priorité, avec une arme de précision en complément.'},
 {label:'En retrait',sub:'Sniper + longue',keys:['sniper','long'],preset:1,note:'Privilégie les combats à distance et la survie.'}
];
let activeMode=preferredDuoMode,duo=[],selectedHome=null,selectedMeta=null,filter='all',activeWeapon=0;
function chooseDuo(){if(isMP){duo=modes[activeMode].names.map(n=>catalog.find(x=>norm(x.name)===norm(n)&&x.build?.[3]?.length)).filter(Boolean);selectedHome=duo[0]||null;return}duo=modes[activeMode].keys.map(k=>catalog.find(x=>x.key===k&&x.rank===1)).filter(Boolean);selectedHome=duo[0]||null}
chooseDuo();
// Le niveau MW4 reste affiché. Signaler seulement les écarts non tranchés en jeu.
function uncertainLevel(weapon,slot,name){
 const item=meta.buildSources?.[weapon]?.codFranceUnlocks?.attachments?.find(a=>a.slot===slot&&a.accessory===name);
 return item&&!item.verifiedInGame&&new Set((item.reportedLevels||[]).map(String)).size>1?item:null;
}
function levelLabel(weapon,slot,name,lvl){
 const label=esc(level(lvl));
 return uncertainLevel(weapon,slot,name)?'<span class="level-pending" aria-label="'+label+' à confirmer en jeu">'+label+'*</span>':label;
}
function levelNote(weapon,parts){
 const refs=new Set();
 for(const [slot,name] of parts){
  const item=uncertainLevel(weapon,slot,name);
  if(!item)continue;
  const url=safeUrl(item.referenceSource),stamp=item.checkedDate?' · '+esc(date(item.checkedDate)):'';
  refs.add((url?'<a href="'+url+'" target="_blank" rel="noopener">COD-France MW4</a>':'MW4')+stamp);
 }
 return refs.size?'<p class="level-note"><b class="level-pending">* À confirmer en jeu</b> · '+[...refs].join(' · ')+'</p>':'';
}
function renderBuild(target,x){
 const el=$(target);if(!x){el.innerHTML='';return}
 const parts=x.build?.[3]||[], provenance=meta.buildSources?.[x.name], t=tune(x);
 const alternatives=parts.map(([slot,part])=>(Array.isArray(meta.alternatives)?meta.alternatives:[]).filter(a=>norm(a.weapon)===norm(x.name)&&norm(a.slot)===norm(slot)&&norm(a.replaces)===norm(part)&&a.name&&a.level&&safeUrl(a.source)));
 const chosen=parts.map(()=>-1);
 const info=attachmentStatus(provenance)+(parts.length?' · '+unlockSummary(provenance,parts):'')+'.';
 const modeLabel=isMP?'Multijoueur':gameMode==='resurgence'?'Résurgence':'BR';
 const buildSource=safeUrl(provenance?.sources?.[0]?.url);
 const mpSources=isMP?(provenance?.sources||[]).filter(s=>safeUrl(s.url)).map(s=>{const label=s.url.includes('wzstats.gg')?'WZStats':s.url.includes('cod-france.com')?'COD-France':s.url.includes('warzoneloadout.games')?'Warzone Loadout':s.url.includes('codmunity.gg')?'CODMunity':'Source';return '<a href="'+safeUrl(s.url)+'" target="_blank" rel="noopener">'+label+'</a>'}).join(' · '):'';
 function row([slot,part,lvl],i){const a=chosen[i]>=0?alternatives[i][chosen[i]]:null,removed=chosen[i]===-2;return '<div class="partrow '+(a||removed?'modified':'')+'"><span class="slot">'+esc(slot)+'</span><span class="part">'+(removed?'Emplacement libre':esc(a?a.name:part))+'<small class="level">'+(removed?'Accessoire retiré':(a?'Alternative · ':'Déblocage : ')+(a?esc(level(a.level)):levelLabel(x.name,slot,part,lvl))+(a&&!a.verifiedUnlockLevel?' (à confirmer)':''))+'</small></span></div>'}
 el.innerHTML='<article class="build"><h2><em>'+esc(x.name)+'</em> — '+(isMP&&!parts.length?'Fiche ': 'Classe ')+modeLabel+'</h2><div class="unlock">'+esc(x.build?.[2]||level(x.level))+'</div>'+(parts.length?'<div class="partrows"></div><details class="progress"><summary>Un accessoire encore verrouillé ?</summary><p class="note">Choisis une alternative de progression ou laisse la case libre. Les performances ne sont pas garanties équivalentes. Les niveaux des alternatives sont à vérifier en jeu.</p><div class="progress-options">'+parts.map(([slot,part],i)=>'<div class="progress-option"><label for="'+target+'-part-'+i+'">'+esc(slot)+' · '+esc(part)+'</label><select id="'+target+'-part-'+i+'" data-i="'+i+'"><option value="-1">Garder la méta</option>'+alternatives[i].map((a,n)=>'<option value="'+n+'">'+esc(a.name)+' — '+esc(level(a.level))+'</option>').join('')+'<option value="-2">Laisser libre</option></select>'+(alternatives[i].length?alternatives[i].map(a=>'<p>'+esc(a.note||'Alternative de progression')+' · <a target="_blank" rel="noopener" href="'+safeUrl(a.source)+'">Source</a></p>').join(''):'<p>Pas de remplacement documenté.</p>')+'</div>').join('')+'</div></details><p class="copy-status" role="status" hidden></p><details class="fc-info"><summary>Infos et sources</summary><p class="note">'+esc(info)+'</p>'+(isMP&&buildSource?'<p class="note">'+attachmentStatus(provenance,true)+' · '+mpSources+' · Relevé '+esc(date(provenance.checkedDate||provenance.sources[0].checkedDate||provenance.sources[0].date))+'</p>'+(provenance?.selectedByPolicy&&provenance.sourceReview?.note?'<p class="note">'+esc(provenance.sourceReview.note)+'</p>':''):provenance?.observedBuild?'<p class="note">'+(provenance.sameAsBR?'Identique à notre classe BR, également observée en Résurgence.':'Variante observée en Résurgence.')+(buildSource?' · <a href="'+buildSource+'" target="_blank" rel="noopener">Source</a>':'')+'</p>':'')+(t?'<div class="tuning">'+chip(x,gameMode)+esc(date(t.date))+' · '+esc(t.summary)+'</div>':'')+(isMP&&parts.some(p=>norm(p[0])==='apex')?'<p class="note">Apex : emplacement séparé, hors limite des 5 accessoires.</p>':'')+(modeStat(x)||'')+'</details>':'<p class="note">Configuration non documentée pour ce mode.'+(isMP?' <a href="https://ssr.wzstats.gg/mw4/meta" target="_blank" rel="noopener">Consulter les configurations MW4 disponibles chez WZStats.</a>':'')+'</p>')+'</article>';
 if(!parts.length)return;
 const rows=el.querySelector('.partrows'),status=el.querySelector('.copy-status');
 function refresh(){rows.innerHTML=parts.map(row).join('')+levelNote(x.name,parts.filter((_,i)=>chosen[i]===-1));const modified=chosen.some(n=>n!==-1);status.textContent=modified?'Classe de progression · non équivalente à la méta.':'';status.hidden=!modified}
 el.querySelectorAll('select').forEach(s=>s.onchange=()=>{chosen[Number(s.dataset.i)]=Number(s.value);refresh()});
 refresh();
}

function renderFullClass(){
 const el=$('fullclass'),p=fullClassPresets[gameMode]?.[modes[activeMode].preset];
 if(!el)return;
 if(!p||!duo.length){el.innerHTML='';return}
 const secondary=isMP?catalog.find(x=>x.name===(modes[activeMode].preset===2?'Sang 9mm':'Krait P68')&&x.build?.[3]?.length):duo[1];
 const guns=isMP?[selectedHome,secondary]:[duo[0],duo[1]];
 const label=isMP?'MULTI':gameMode==='resurgence'?'RÉSU':'BR';
 const tile=(title,item,cls='')=>'<div class="fc-slot '+cls+'"><span class="fc-label">'+esc(title)+'</span><strong>'+esc(item?.[0]||'À confirmer')+'</strong>'+((isMP&&title.startsWith('Série ')&&item?.[1])?'<small>'+esc(item[1].split(' · ')[0])+'</small>':'')+'</div>';
 const weapon=(x,i)=>{
 const title=i===0?'Arme principale':'Arme secondaire';
 return '<button type="button" class="fc-weapon-tab" data-weapon="'+i+'" aria-pressed="'+(i===activeWeapon)+'" aria-controls="fc-accessories" style="--weapon-accent:'+esc(x?.color||'#b4c4cf')+'"><span class="fc-tab-text"><span class="fc-label">'+title+'</span><strong class="fc-weapon-name">'+esc(x?.name||'À confirmer')+'</strong></span>'+(x?tier(x.tier):'')+'</button>';
 };
 const selected=guns[activeWeapon], parts=selected?.build?.[3]||[];
 const shortSlot=slot=>({'Poignée arrière':'Poig. arr.','Accessoire canon':'Acc. canon','Munitions':'Munitions','Appui-joue':'Appui-joue'})[slot]||slot;
 const shortName=(slot,name)=>{
  let v=String(name).replace(/\u00a0/g,' ');
  v=v.replace(/^chargeurs? à tambour de (\d+) cartouches$/i,'Tambour $1 cart.').replace(/^chargeurs? (?:de |à )?(\d+) cartouches$/i,'$1 cartouches').replace(/^munitions haute vitesse /i,'HV ');
  if(/^crosse$/i.test(slot))v=v.replace(/^crosse /i,'');
  if(/^canon$/i.test(slot))v=v.replace(/^canon /i,'');
  if(/^poignée arrière$/i.test(slot))v=v.replace(/^poignée /i,'').replace(/^de verrouillage /i,'Verrouillage ');
  if(/^accessoire canon$/i.test(slot))v=v.replace(/^poignée /i,'');
  return v;
 };
 const partLine=([slot,name,lvl])=>'<div class="fc-part"><span class="fc-part-slot" title="'+esc(slot)+'"><span class="fc-full-label">'+esc(slot)+'</span><span class="fc-short-label" aria-hidden="true">'+esc(shortSlot(slot))+'</span></span><strong title="'+esc(name)+'"><span class="fc-full-label">'+esc(name)+'</span><span class="fc-short-label" aria-hidden="true">'+esc(shortName(slot,name))+'</span></strong><small>'+levelLabel(selected.name,slot,name,lvl)+'</small></div>';

 const accessories=()=>'<div class="fc-accessory-head"><span class="fc-unlock">'+esc(selected?.build?.[2]||level(selected?.level))+'</span>'+
 (isMP&&duo.length>1?'<div class="fc-primary-choice"><label class="fc-select-label" for="fc-primary">Arme principale</label><select id="fc-primary" class="fc-select" '+(activeWeapon!==0?'disabled':'')+'>'+duo.map((g,j)=>'<option value="'+j+'"'+(g===selectedHome?' selected':'')+'>'+esc(g.name)+'</option>').join('')+'</select></div>':'')+'</div>'+
 (parts.length?'<div class="fc-parts">'+parts.map(partLine).join('')+'</div>'+levelNote(selected.name,parts):'<p class="fc-note">Accessoires non documentés pour ce mode.</p>');
 const src=isMP?mpGearSource:wzGearSource,patchSrc=isMP?mpGearPatch:wzGearPatch;
 const auditEntry=fullClassAudit.profiles.find(v=>v.mode===gameMode&&v.profile===modes[activeMode].label);
 const auditNote=auditEntry?.valid?'Catégories et disponibilité documentées le '+date(fullClassAudit.checkedDate)+' · recommandations non testées en jeu.':'';
 const progressionNote=isMP&&p.tac[0]==='Stimulant'?'Avant le niveau 47 : grenade flash (niveau 4).':!isMP&&p.perks[0][0]==='Infirmier de terrain'?'Profil orienté escouade. En solo, Chasseur est une alternative pour l’atout 1.':'';
 el.innerHTML='<article class="fullclass-card"><div class="fc-heading"><h2>Classe complète</h2><p>'+esc(label)+' · '+esc(modes[activeMode].label)+'</p></div>'+
 '<div class="fc-weapon-tabs" aria-label="Choisir une arme">'+guns.map(weapon).join('')+'</div><div id="fc-accessories" class="fc-accessories" aria-live="polite">'+accessories()+'</div>'+
 '<h3>Atouts</h3><div class="fc-grid fc-perks">'+p.perks.map((v,i)=>tile('Atout '+(i+1),v)).join('')+'</div>'+
 '<h3>Équipement</h3><div class="fc-grid">'+tile('Tactique',p.tac)+tile('Mortel',p.lethal)+(isMP?tile('Corps à corps',['FSS Carbon Edge 1095','Niv. joueur 4'])+tile('Amélioration de combat',p.field):'')+'</div>'+
 (isMP?'<h3>Séries d’éliminations</h3><div class="fc-grid fc-streaks">'+p.streaks.map((v,i)=>tile('Série '+(i+1),v)).join('')+'</div>':'<div class="fc-loot"><h3>À récupérer en partie</h3><div class="fc-grid">'+tile('Atout d’élite',p.elite)+tile('Amélioration de combat',p.field)+'</div><h4>Séries à privilégier</h4><div class="fc-grid fc-streaks">'+p.streaks.map((v,i)=>tile('Priorité '+(i+1),v)).join('')+'</div></div>')+
 ' <div class="fc-actions"><details class="fc-info"><summary>Infos et sources</summary><p class="fc-note">'+$('rankdate').innerHTML+'</p><p class="fc-note">'+esc(modes[activeMode].note)+'</p>'+guns.filter(Boolean).map(g=>'<p class="fc-note"><strong>'+esc(g.name)+'</strong> · '+attachmentStatus(meta.buildSources?.[g.name])+' · '+esc(unlockSummary(meta.buildSources?.[g.name],g.build?.[3]||[]))+'</p>').join('')+(modeInfo?'<p class="fc-note">'+esc(modeInfo)+'</p>':'')+(auditNote?'<p class="fc-note">'+esc(auditNote)+'</p>':'')+(progressionNote?'<p class="fc-note">'+esc(progressionNote)+'</p>':'')+guns.filter(g=>g?.build?.[3]?.length).map(g=>'<p class="fc-note"><strong>Accessoires · '+esc(g.name)+'</strong></p><ul class="fc-info-list">'+g.build[3].map(([slot,name,lvl])=>'<li>'+esc(slot)+' : '+esc(name)+' · '+levelLabel(g.name,slot,name,lvl)+'</li>').join('')+'</ul>').join('')+'<ul class="fc-info-list">'+[...p.perks,p.tac,p.lethal,p.field,...(isMP?[['FSS Carbon Edge 1095','Niv. joueur 4']]:[]),...p.streaks].filter(v=>v?.[1]).map(v=>'<li><strong>'+esc(v[0])+'</strong> · '+esc(v[1])+'</li>').join('')+'</ul><p class="fc-note">'+(isMP?'Seuils de base sans Détermination, selon le patch officiel de lancement (+1 élimination par rapport au guide initial). Les objectifs participent aussi à la progression : les seuils sont des équivalents éliminations. Détermination réduit chaque seuil de 1. Spécialiste remplace les séries : atouts bonus à 2, 4 et 6 éliminations, bonus complet à 8. Apex : emplacement séparé, hors limite des 5 accessoires.':'Séries, amélioration et atout d’élite : à récupérer en partie, selon disponibilité. Un seul atout d’élite à la fois.')+'</p><p class="fc-note">Recommandation WZ META FR · <a target="_blank" rel="noopener" href="https://www.cod-france.com/meta/mw4/deblocages/">Déblocages COD-France</a> · Référence prioritaire MW4 ; niveaux absents complétés par Warzone Loadout ou sa fiche partenaire CODMunity. Déblocages non testés en jeu'+(gameMode==='br'?' · <a target="_blank" rel="noopener" href="https://www.cod-france.com/meta/warzone/atouts/">Atouts COD-France</a> · Équipements BR recoupés le 21/12/2026 ; atout d’élite : 6 000 $ si disponible en station.':gameMode==='resurgence'?' · <a target="_blank" rel="noopener" href="https://www.cod-france.com/meta/warzone/atouts/">Atouts COD-France</a> · <a target="_blank" rel="noopener" href="https://wzstats.gg/fr/warzone/meta/resurgence/loadouts">Classes WZStats Résurgence</a> · Équipements RÉSU recoupés le 21/12/2026 ; atout d’élite : 6 000 $ si disponible en station. Frère d’armes : avantages personnels conservés après élimination (patch du 2 décembre). M4, KG-7 Vulcan et Astaroth .57 : variantes observées sur GG Ranked, sans second recoupement complet.':isMP?' · <a target="_blank" rel="noopener" href="https://www.cod-france.com/meta/mw4/atouts/">Atouts COD-France</a> · <a target="_blank" rel="noopener" href="https://ssr.wzstats.gg/fr/mw4/loadouts/full-loadouts">Classes WZStats Multi</a> · <a target="_blank" rel="noopener" href="https://www.callofduty.com/patchnotes/2026/10/call-of-duty-modern-warfare-4-launch-patch-notes">Coût officiel des séries</a> · Équipements Multi recoupés le 21/12/2026 · <a target="_blank" rel="noopener" href="https://mw4builds.com/mw4-killstreaks">Recoupement des seuils</a>.':'')+' · <a target="_blank" rel="noopener" href="'+src+'">Équipements officiels</a> · <a target="_blank" rel="noopener" href="'+patchSrc+'">Patch officiel</a></p></details></div></article>';
 el.querySelectorAll('.fc-weapon-tab').forEach(button=>button.onclick=()=>{const i=Number(button.dataset.weapon);if(i===activeWeapon)return;activeWeapon=i;renderFullClass();el.querySelector('[data-weapon="'+i+'"]')?.focus({preventScroll:true})});
 const primary=el.querySelector('#fc-primary');if(primary)primary.onchange=()=>{selectedHome=duo[Number(primary.value)]||duo[0];renderFullClass();el.querySelector('#fc-primary')?.focus({preventScroll:true})};

}

function renderHome(){
 $('duotypes').innerHTML=[1,0,2].map(i=>{const m=modes[i];return '<button data-mode="'+i+'" aria-pressed="'+(i===activeMode)+'">'+esc(m.label)+'</button>'}).join('');
 $('duotypes').querySelectorAll('button').forEach(b=>b.onclick=()=>{activeMode=Number(b.dataset.mode);preferredDuoMode=activeMode;try{localStorage.setItem('wz-playstyle',String(activeMode))}catch{}chooseDuo();renderHome()});
 $('duonote').textContent=modes[activeMode].note;
 for(const id of ['featured','homebuild']){const el=$(id);if(el){el.hidden=true;el.innerHTML=''}}
 renderFullClass();
}
$('filters').innerHTML=(isMP?[['all','Toutes'],...meta.groups.map(([k,l])=>[k,({ar:'Assaut',smg:'Mitraillettes',shotgun:'Pompes',lmg:'Mitrailleuses',marksman:'Fusils tactiques',sniper:'Snipers',pistol:'Pistolets',launcher:'Lanceurs',melee:'Corps à corps'})[k]||l])]:[['all','Toutes'],['long','Longue'],['short','Courte'],['sniper','Snipers']]).map(([k,l])=>'<button data-filter="'+k+'" aria-pressed="'+(k==='all')+'">'+l+'</button>').join('');
let rankDialog=document.getElementById('rank-dialog');
if(!rankDialog){rankDialog=document.createElement('dialog');rankDialog.id='rank-dialog';rankDialog.className='rank-dialog';rankDialog.setAttribute('aria-label','Détail de la classe');rankDialog.innerHTML='<div class="rank-dialog-head"><span>Configuration de l’arme</span><button type="button" class="rank-dialog-close" aria-label="Fermer">×</button></div><div id="rank-detail" class="rank-detail buildwrap"></div>';document.body.append(rankDialog)}
if(rankDialog.open)rankDialog.close();
rankDialog.querySelector('.rank-dialog-close').onclick=()=>rankDialog.close();
rankDialog.onclick=e=>{if(e.target===rankDialog)rankDialog.close()};
rankDialog.onclose=()=>{selectedMeta=null;$('ranking').querySelectorAll('[data-rank]').forEach(row=>row.setAttribute('aria-expanded','false'))};
function renderRank(){const keys=filter==='all'?meta.groups.map(g=>g[0]):[filter];$('ranking').classList.toggle('single',keys.length===1);$('ranking').innerHTML=keys.map(key=>{const all=catalog.filter(x=>x.key===key&&(!isMP||norm(x.name).includes(norm($('weapon-search').value))));const items=isMP?all:all.slice(0,key==='sniper'?3:5);if(!items.length)return '';return '<article class="rankgroup" style="--accent:'+items[0].color+'"><h2>'+(isMP?esc(items[0].label)+' · '+items.length:'Top '+items.length+' · '+esc(items[0].label))+'</h2>'+items.map(x=>'<button class="rankrow" data-rank="'+catalog.indexOf(x)+'" aria-haspopup="dialog" aria-expanded="false"><span class="rank">#'+x.rank+'</span><span class="name">'+esc(x.name) +(isMP?'':tune(x)?'<small class="'+tune(x).type+'">'+tune(x).type.toUpperCase()+' · '+esc(date(tune(x).date).slice(0,5))+'</small>':'')+'</span>'+(isMP?'':trend(x))+tier(x.tier)+'</button>').join('')+'</article>'}).join('');
 if(isMP&&!$('ranking').childElementCount){
  $('ranking').innerHTML='<div class="rank-empty"><p role="status">Aucune arme trouvée avec ces filtres.</p><button type="button">Effacer les filtres</button></div>';
  $('ranking').querySelector('button').onclick=()=>{
   $('weapon-search').value='';filter='all';selectedMeta=null;
   renderRank();$('weapon-search').focus();
  };
 }
 $('ranking').querySelectorAll('button[data-rank]').forEach(b=>b.onclick=()=>{const x=catalog[Number(b.dataset.rank)];selectedMeta=x;b.setAttribute('aria-expanded','true');renderBuild('rank-detail',x);rankDialog.showModal()});$('filters').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)))}
$('filters').querySelectorAll('button').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;selectedMeta=null;renderRank()});
$('weapon-search').value='';$('weapon-search').oninput=isMP?()=>{selectedMeta=null;renderRank()}:null;
renderHome();renderRank();
}
let patchFilter='all';
function renderPatch(){
 $('patchfilters').innerHTML=[['all','Tous'],['buff','Buffs'],['nerf','Nerfs']].map(([k,l])=>'<button data-patch="'+k+'" aria-pressed="'+(k===patchFilter)+'">'+l+'</button>').join('');
 $('patchfilters').querySelectorAll('button').forEach(b=>b.onclick=()=>{patchFilter=b.dataset.patch;renderPatch()});
 const shown=patchFeed.filter(e=>patchFilter==='all'||e.type===patchFilter);
 $('patchlist').innerHTML=(shown.length?shown.map(e=>'<article class="patchitem"><div class="patchtype '+(e.type==='buff'?'buff':e.type==='nerf'?'nerf':'')+'">'+esc(({buff:'Buff',nerf:'Nerf',balance:'Équilibrage',weapon:'Armes',meta:'Méta'})[e.type]||(e.affectsMeta?'Impact méta':'Information'))+' · '+esc(date(e.date))+(e.mode?' · '+esc(e.mode):'')+'</div><h2>'+esc(e.title)+'</h2><p>'+esc(e.summary)+'</p>'+ (safeUrl(e.source)?'<a href="'+safeUrl(e.source)+'" target="_blank" rel="noopener">Notes officielles ↗</a>':'')+'</article>').join(''):'<article class="patchitem"><p>Aucun changement d’équilibrage documenté dans cette catégorie.</p></article>')+'<p><a href="'+esc(source)+'">Consulter les notes officielles →</a></p>';
}
renderPatch();
let gameMode=lastGame;
function currentMode(){return gameMode==='multiplayer'?br.multiplayer:gameMode==='resurgence'?br.resurgence:br}
function selectGame(mode){
 gameMode=mode;lastGame=mode;document.body.dataset.gameMode=mode;
 try{localStorage.setItem('wz-game-mode',mode)}catch{}
 syncModeLinks();syncPatchShortcut();
 const d=currentMode(),available=Array.isArray(d?.groups)&&d.groups.length>0;
 $('modecontent').hidden=!available;$('modeempty').hidden=available;$('modeempty').textContent='Les données de ce mode seront affichées après vérification.';
 const checked=d?.rankingCheckedDate||d?.reportedDate||'';
 $('mode-title').textContent=({br:'Battle Royale',resurgence:'Résurgence',multiplayer:'Multijoueur'})[mode];
 $('mode-date').textContent=checked?'Méta relevée le '+date(checked):'Date de relevé à confirmer';
 const newerPatch=entries.find(e=>e.affectsMeta===true&&patchApplies(e,mode)&&String(e.date)>checked);
 const pending=[d?.pendingMetaPatch?.date,newerPatch?.date].filter(Boolean).sort().at(-1);
 const modeInfo=pending?'Patch du '+date(pending)+' publié · méta post-patch en cours de vérification. Les classes restent indicatives.':mode==='multiplayer'?(available?'Multijoueur · Saison 1 Rechargée · classes distinctes du BR et de la Résurgence.':'Armurerie MW4 en cours de vérification.'):mode==='resurgence'?(available?'Classement Résurgence · '+(d.verified?'sources recoupées':'source WZStats · recoupement indépendant en attente')+'. Classes observées dans ce mode ; les variantes non recoupées sont signalées.':'Classement Résurgence en cours de vérification.'):'';

 $('modestatus').hidden=!pending;
 $('modestatus').textContent=pending?'Méta post-patch à confirmer · '+date(pending):'';
 if(available){const data=mode==='br'?br:{...d,builds:d.builds||[],buildSources:d.buildSources||{},alternatives:d.alternatives||[]};renderMeta(data,mode,modeInfo)}
}
function applyRoute(k){
 const dialog=$('rank-dialog');
 if(dialog?.open)dialog.close();
 updateHead(k);if(k==='patch'){show('patch');return}const mode=k==='home'?'br':k;if(gameMode!==mode)selectGame(mode);show('meta')}
function navigate(k){if(location.href!==hrefFor(k))history.pushState(null,'',hrefFor(k));applyRoute(k)}
function intercept(e,k){if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();navigate(k)}
$('game-switch').querySelectorAll('[data-game]').forEach(b=>b.addEventListener('click',e=>intercept(e,b.dataset.game)));
patchButton?.addEventListener('click',e=>intercept(e,'patch'));
window.addEventListener('popstate',()=>applyRoute(routeFromLocation()));
window.addEventListener('hashchange',()=>{if(location.hash==='#meta'||location.hash==='#patch'){const k=routeFromLocation();history.replaceState(null,'',hrefFor(k));applyRoute(k)}});
selectGame(gameMode);
$('modecontent').removeAttribute('aria-busy');
}catch(e){$('modecontent').hidden=true;$('modecontent').removeAttribute('aria-busy');console.error(e);const msg=document.createElement('p');msg.className='error';msg.setAttribute('role','alert');msg.textContent='Impossible de charger les données. Actualise la page.';document.querySelector('header').after(msg)}
})();
