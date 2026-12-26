/* Fichiers légers tirés de catalog.json (26/12/2026). Lancé par maj.cjs, ou seul : node outils/catalogue/leger.cjs
   - catalog-c.txt : le même catalogue, identifiants raccourcis (décodé par catalog.js, résultat identique octet pour octet, vérifié ici)
   - catalog-v.json : empreinte du catalogue, pour ne le retélécharger que s'il a changé
   - catalog-lite.json : une sélection de sons à pochette pour la page d'accueil des visiteurs (essai sans compte) */
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const ROOT=path.join(__dirname,'..','..'),t=fs.readFileSync(path.join(ROOT,'catalog.json'),'utf8');
if(/[\x01\x02]/.test(t))throw new Error('caractère réservé présent dans catalog.json');
const b64=h=>Buffer.from(h,'hex').toString('base64').slice(0,22);
const c=t.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|(?<![0-9a-f])[0-9a-f]{32}(?![0-9a-f])/g,m=>m.length===36?'\x01'+b64(m.replace(/-/g,'')):'\x02'+b64(m));
/* même décodage que dans catalog.js */
const src=fs.readFileSync(path.join(ROOT,'catalog.js'),'utf8'),fn=src.match(/\/\*DEC\*\/([\s\S]*?)\/\*FIN\*\//);
if(!fn)throw new Error('décodeur introuvable dans catalog.js');
const dec=new Function(fn[1]+';return dec')();
if(dec(c)!==t)throw new Error('décodage différent de l\'original, fichiers non écrits');
const d=JSON.parse(t),h=crypto.createHash('sha1').update(t).digest('hex').slice(0,16);
/* sélection : par style, les artistes les plus écoutés, leurs sons à pochette, toutes les raretés représentées */
let nS=0;const by={};
for(const A of d.a){const L=[];
  for(const b of A.al||[])for(const x of b.tr||[]){nS++;if(b.c)L.push({r:x[3],s:x[1],b,x})}
  for(const x of A.sg||[]){nS++;if(x[6])L.push({r:x[5],s:x[1],x})}
  if(A.base||!A.n||!L.length)continue;
  L.sort((p,q)=>(q.s||0)-(p.s||0));(by[A.st||A.s]=by[A.st||A.s]||[]).push({A,L,top:L[0].s||0})}
const a=[];
for(const k of Object.keys(by).sort()){by[k].sort((p,q)=>q.top-p.top);
  for(const {A,L} of by[k].slice(0,10)){const got={},P=[];for(const y of L){if((got[y.r]=(got[y.r]||0)+1)<=2&&P.length<6)P.push(y)}
    const al=new Map(),sg=[];for(const y of P){if(y.b){if(!al.has(y.b))al.set(y.b,{...y.b,tr:[]});al.get(y.b).tr.push(y.x)}else sg.push(y.x)}
    const o={n:A.n,k:A.k,s:A.s,al:[...al.values()],sg};if(A.st)o.st=A.st;if(A.p)o.p=A.p;a.push(o)}}
const w=(f,x)=>{fs.writeFileSync(path.join(ROOT,f),x);console.log(f,Math.round(Buffer.byteLength(x)/1024)+' Ko,',Math.round(require('zlib').gzipSync(x).length/1024)+' Ko compressé')};
w('catalog-c.txt',c);w('catalog-v.json',JSON.stringify({h}));w('catalog-lite.json',JSON.stringify({a,h,tot:{s:nS,a:d.a.length}}));
