/* Ajoute à catalog.json : le pays de chaque artiste (pays.json : MusicBrainz et Wikidata) et les pochettes rapides (pochettes-rapides.json : Deezer au lieu de Cover Art Archive).
   Appelé par maj.cjs, ou seul : node outils/catalogue/enrichir.cjs (puis leger.cjs). Rejouable sans risque. */
const fs=require('fs'),path=require('path');const ROOT=path.join(__dirname,'..','..'),FILE=path.join(ROOT,'catalog.json');
const lit=f=>{const p=path.join(__dirname,f);return fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):{}};
function apply(d){const P=lit('pays.json'),R=lit('pochettes-rapides.json');let np=0,nr=0;
  const v=u=>{const m=/\/release(?:-group)?\/([0-9a-f-]{36})\//.exec(u||''),k=m&&/coverartarchive/.test(u)&&R[m[1]];if(k){nr++;return 'https://cdn-images.dzcdn.net/images/cover/'+k+'/250x250-000000-80-0-0.jpg'}return u};
  for(const x of d.a||[]){if(P[x.n]&&x.p!==P[x.n]){x.p=P[x.n];np++}for(const b of x.al||[])if(b.c)b.c=v(b.c);for(const s of x.sg||[])if(s[6])s[6]=v(s[6])}
  return{np,nr}}
module.exports={apply};
if(require.main===module){const d=JSON.parse(fs.readFileSync(FILE,'utf8')),r=apply(d);fs.writeFileSync(FILE,JSON.stringify(d));console.log(r.np+' pays,',r.nr+' pochettes rapides')}
