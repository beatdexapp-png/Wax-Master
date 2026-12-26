/* Complète pays.json avec Wikidata (identifiant MusicBrainz de l'artiste, P434) : nationalité (P27) d'une personne, pays d'origine (P495) d'un groupe.
   Plusieurs nationalités : on garde celle de la scène du jeu si elle y figure, sinon rien (jamais de pays deviné). */
const fs=require('fs'),path=require('path');const ROOT=path.join(__dirname,'..','..'),OUT=path.join(__dirname,'pays.json');
const d=JSON.parse(fs.readFileSync(path.join(ROOT,'catalog.json'),'utf8')),P=fs.existsSync(OUT)?JSON.parse(fs.readFileSync(OUT,'utf8')):{};
const L=d.a.filter(x=>/^sp-[0-9a-f-]{36}$/.test(x.k||'')&&!P[x.n]),by={};L.forEach(x=>by[x.k.slice(3)]=x);const SC={'rap-fr':'FR','rap-us':'US','rap-uk':'GB'};
(async()=>{let amb=[];for(let i=0;i<L.length;i+=150){const q='SELECT ?m ?c ?o WHERE{VALUES ?m{'+L.slice(i,i+150).map(x=>'"'+x.k.slice(3)+'"').join(' ')+'} ?a wdt:P434 ?m. OPTIONAL{?a wdt:P27/wdt:P297 ?c} OPTIONAL{?a wdt:P495/wdt:P297 ?o}}';
  const r=await fetch('https://query.wikidata.org/sparql?format=json',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded','User-Agent':'catalog-tool/1.0'},body:'query='+encodeURIComponent(q)});if(!r.ok){console.log('erreur',r.status);await new Promise(z=>setTimeout(z,5000));continue}
  const T={};(await r.json()).results.bindings.forEach(b=>{const t=T[b.m.value]=T[b.m.value]||[new Set(),new Set()];if(b.c)t[0].add(b.c.value);if(b.o)t[1].add(b.o.value)});
  for(const m in T){const x=by[m],c=[...(T[m][0].size?T[m][0]:T[m][1])];if(!c.length)continue;if(c.length===1)P[x.n]=c[0];else if(c.includes(SC[x.s]))P[x.n]=SC[x.s];else amb.push(x.n+':'+c)}
  await new Promise(z=>setTimeout(z,1200))}
 fs.writeFileSync(OUT,JSON.stringify(P));const C={};Object.values(P).forEach(c=>C[c]=(C[c]||0)+1);console.log('avec pays',Object.keys(P).length,'/',d.a.length,JSON.stringify(C));console.log('plusieurs',amb.length,amb.slice(0,20).join(' ; '));console.log('sans',d.a.filter(x=>!P[x.n]).map(x=>x.n).slice(0,60).join('|'))})();
