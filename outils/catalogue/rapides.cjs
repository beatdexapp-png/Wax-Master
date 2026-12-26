/* Retrouve chez Deezer (réseau rapide) la pochette des albums et singles servis par Cover Art Archive (1 à 2 s par image).
   Correspondance stricte : même artiste ET même titre. Écrit outils/catalogue/pochettes-rapides.json { id Cover Art : empreinte Deezer }. Reprend où il s'est arrêté.
   node outils/catalogue/rapides.cjs */
const fs=require('fs'),path=require('path');const ROOT=path.join(__dirname,'..','..'),OUT=path.join(__dirname,'pochettes-rapides.json');
const N=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’']/g,'').replace(/&/g,' and ').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
/* éditions : « (Deluxe) », « [Remastered] » acceptées en second choix seulement */
const B=s=>N(String(s||'').replace(/\s*[\(\[][^)\]]*(deluxe|remaster|edition|version|explicit|bonus|expanded|anniversary|feat|ft\.|avec|with)[^)\]]*[\)\]]/gi,'').replace(/\s+-\s+(single|ep)$/i,''));
const RG=u=>(/release-group\/([0-9a-f-]{36})\//.exec(u||'')||/\/release\/([0-9a-f-]{36})\//.exec(u||'')||[])[1];
const M=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT,'utf8')):{};
const d=JSON.parse(fs.readFileSync(path.join(ROOT,'catalog.json'),'utf8')),J=[],vu={};
for(const x of d.a){for(const b of x.al||[]){const id=RG(b.c);if(id&&!(id in M)&&!vu[id]){vu[id]=1;J.push([id,x.n,b.t,'album'])}}for(const s of x.sg||[]){const id=RG(s[6]);if(id&&!(id in M)&&!vu[id]){vu[id]=1;J.push([id,x.n,s[0],'track'])}}}
const W=ms=>new Promise(r=>setTimeout(r,ms));let ok=0,ko=0,err=0,i=0,next=0;
async function get(u){for(let k=0;k<5;k++){const t=Date.now();next=Math.max(next+130,t);if(next>t)await W(next-t);try{const r=await fetch(u,{signal:AbortSignal.timeout(9000)});const j=await r.json();if(j.error){await W(1500*(k+1));continue}return j}catch(e){await W(700*(k+1))}}return null}
const meme=(a,b)=>N(a)===N(b);
async function un([id,ar,ti,ty]){let md=null,sure=false;
  for(const q of [`artist:"${ar}" ${ty}:"${ti.replace(/"/g,'')}"`,`${ar} ${ti}`]){const j=await get(`https://api.deezer.com/search/${ty}?limit=15&q=${encodeURIComponent(q)}`);if(!j){err++;return}
    const L=(j.data||[]).filter(r=>r.artist&&meme(r.artist.name,ar));const h=L.find(r=>N(r.title)===N(ti))||L.find(r=>B(r.title)===B(ti)&&B(ti));
    const m=h&&(ty==='album'?h.md5_image:(h.album&&h.album.md5_image)||h.md5_image);if(m&&/^[0-9a-f]{32}$/.test(m)){md=m;break}}
  M[id]=md||0;md?ok++:ko++;if((ok+ko)%200===0){fs.writeFileSync(OUT,JSON.stringify(M));console.log(new Date().toISOString().slice(11,19),ok+ko+'/'+J.length,'trouvees',ok,'absentes',ko,'erreurs',err)}}
(async()=>{console.log('a chercher',J.length);await Promise.all(Array.from({length:6},async()=>{while(i<J.length)await un(J[i++])}));fs.writeFileSync(OUT,JSON.stringify(M));console.log('FINI trouvees',ok,'absentes',ko,'erreurs',err)})();
