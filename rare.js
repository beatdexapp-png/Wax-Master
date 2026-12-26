/* WaxDrop : préparation des images d'un drop, révélation des sons rares (pays, album, artiste, puis le son) et éclipse du Divin.
   Rien ici ne touche aux tirages. Toujours passable d'un toucher ; coupé en mode économie et si l'appareil demande moins d'animations. */
(function(){
  if(typeof showOpening!=='function')return;
  function e(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  function calme(){return S.set.lite||matchMedia('(prefers-reduced-motion: reduce)').matches}

  /* ================= IMAGES ================= */
  /* la grande carte prend la version nette quand l'hébergeur en a une */
  function big(u){return u&&u.replace(/^(https:\/\/cdn-images\.dzcdn\.net\/.+\/)250x250/,'$1500x500').replace(/^(https:\/\/i\.scdn\.co\/image\/ab67616d0000)1e02/,'$1b273').replace(/^(https:\/\/coverartarchive\.org\/.+\/front-)250/,'$1500')}
  function face(u){return u&&u.replace(/([?&]width=)320/,'$1640')}
  var M=new Map();
  function load(u,alt){if(!u)return null;var x=M.get(u);if(x)return x;var i=new Image();i.decoding='async';try{i.fetchPriority='high'}catch(_){}
    x={u:u,i:i,ok:0};M.set(u,x);i.src=u;
    x.p=(i.decode?i.decode():new Promise(function(a,b){i.onload=a;i.onerror=b})).then(function(){x.ok=1;return x},function(){x.ok=-1;if(alt&&alt!==u){var y=load(alt);x.alt=y;return y.p}return x});
    if(M.size>90)M.delete(M.keys().next().value);return x}
  function art(c){if(!c||!c.img)return null;return load(big(c.img),c.img)}
  function bon(x){return !x?null:x.ok===1?x:x.alt?bon(x.alt):null}
  function artiste(c){return ARTISTS.find(function(a){return a.key===c.ak})}
  var PREP=window.PREP={
    /* tout le drop d'un coup : grandes pochettes, photos des artistes rares, puis petites pochettes du résumé */
    pack:function(L){L=L.filter(Boolean);L.forEach(art);L.forEach(function(c){if(c.r>=3){var A=artiste(c);if(A&&A.img)load(face(A.img),A.img)}});
      Promise.all(L.map(function(c){var x=art(c);return x?x.p:0})).then(function(){L.forEach(function(c){if(c.img)load(c.img)})})},
    ready:function(c){return !c.img||!!bon(art(c))||art(c).ok===-1&&(!art(c).alt||art(c).alt.ok===-1)},
    wait:function(c,ms){return Promise.race([art(c)?art(c).p:Promise.resolve(),new Promise(function(r){setTimeout(r,ms)})])},
    /* image prête : affichée d'un coup ; sinon elle apparaît en fondu dès qu'elle arrive */
    img:function(c){var x=bon(art(c));return x?'<img class="sqp ok" src="'+e(x.u)+'" alt="" decoding="sync">':'<img class="sqp" src="'+e(big(c.img))+'" data-b="'+e(c.img)+'" alt="" decoding="async" onload="this.classList.add(\'ok\')" onerror="if(this.dataset.b!==this.src){this.src=this.dataset.b}">'}
  };
  var oS=showOpening;window.showOpening=function(){if(reveal)PREP.pack(reveal.res.map(function(x){return x.c}));stopEcl();
    /* le dessin de l'éclipse est préparé pendant que la pochette s'ouvre, pour ne pas saccader au moment du Divin */
    if(reveal&&!calme()&&reveal.res.some(function(x){return x.c.r===5}))setTimeout(function(){if(init())try{cv.width=cv.height=8;g.viewport(0,0,8,8);g.drawArrays(g.TRIANGLES,0,3)}catch(e){}},900);
    return oS.apply(this,arguments)};

  /* ================= PAYS ================= */
  var N={FR:'France',US:'États-Unis',GB:'Royaume-Uni',BE:'Belgique',DZ:'Algérie',CH:'Suisse',NO:'Norvège',NG:'Nigeria',CO:'Colombie',AU:'Australie',CA:'Canada',CD:'RD Congo',CG:'Congo',NL:'Pays-Bas',BB:'Barbade',ES:'Espagne',PR:'Porto Rico',MX:'Mexique',DK:'Danemark',CI:'Côte d’Ivoire',DE:'Allemagne',KR:'Corée du Sud',JM:'Jamaïque',SE:'Suède',GH:'Ghana',TT:'Trinité-et-Tobago',BR:'Brésil',JP:'Japon',IS:'Islande',GM:'Gambie',IE:'Irlande',IT:'Italie',SN:'Sénégal',ML:'Mali',MA:'Maroc',TN:'Tunisie',CM:'Cameroun',GA:'Gabon',GN:'Guinée',PT:'Portugal',RO:'Roumanie',AR:'Argentine',CL:'Chili',CU:'Cuba',PL:'Pologne',AT:'Autriche',RU:'Russie',FI:'Finlande',ZA:'Afrique du Sud',LU:'Luxembourg',HT:'Haïti',BJ:'Bénin',TG:'Togo',LB:'Liban',TR:'Turquie',GR:'Grèce',UA:'Ukraine'};
  function V(x,w,h,c,p){var t=0,s=0;p=p||c.map(function(){return 1});p.forEach(function(k){s+=k});c.forEach(function(k,i){x.fillStyle=k;x.fillRect(t*w/s,0,p[i]*w/s+1,h);t+=p[i]})}
  function H(x,w,h,c,p){var t=0,s=0;p=p||c.map(function(){return 1});p.forEach(function(k){s+=k});c.forEach(function(k,i){x.fillStyle=k;x.fillRect(0,t*h/s,w,p[i]*h/s+1);t+=p[i]})}
  function D(x,a,b,r,c){x.fillStyle=c;x.beginPath();x.arc(a,b,r,0,7);x.fill()}
  function T(x,p,c){x.fillStyle=c;x.beginPath();p.forEach(function(q,i){i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])});x.closePath();x.fill()}
  function E(x,a,b,r,c,t){x.fillStyle=c;x.beginPath();for(var i=0;i<10;i++){var q=(t||0)-Math.PI/2+i*Math.PI/5,k=i%2?r*.382:r;x.lineTo(a+Math.cos(q)*k,b+Math.sin(q)*k)}x.closePath();x.fill()}
  function B(x,a,b,c,d,l,k){x.strokeStyle=k;x.lineWidth=l;x.beginPath();x.moveTo(a,b);x.lineTo(c,d);x.stroke()}
  function croix(x,w,h,f,c,d){x.fillStyle=f;x.fillRect(0,0,w,h);var k=h/8;if(d){x.fillStyle=d;x.fillRect(w*.36-k*1.1,0,k*2.2,h);x.fillRect(0,h/2-k*1.1,w,k*2.2)}var j=d?k*.55:k*.62;x.fillStyle=c;x.fillRect(w*.36-j,0,j*2,h);x.fillRect(0,h/2-j,w,j*2)}
  function uk(x,w,h){x.fillStyle='#012169';x.fillRect(0,0,w,h);B(x,0,0,w,h,h*.2,'#fff');B(x,w,0,0,h,h*.2,'#fff');B(x,0,0,w,h,h*.07,'#C8102E');B(x,w,0,0,h,h*.07,'#C8102E');x.fillStyle='#fff';x.fillRect(w/2-h/6,0,h/3,h);x.fillRect(0,h/3,w,h/3);x.fillStyle='#C8102E';x.fillRect(w/2-h/10,0,h/5,h);x.fillRect(0,h*.4,w,h/5)}
  function croissant(x,a,b,r,c,f,d){D(x,a,b,r,c);D(x,a+(d||r*.28),b,r*.8,f)}
  var P={FR:['V','#0055A4','#fff','#EF4135'],BE:['V','#111','#FAE042','#ED2939'],IT:['V','#009246','#fff','#CE2B37'],IE:['V','#169B62','#fff','#FF883E'],NG:['V','#008751','#fff','#008751'],CI:['V','#F77F00','#fff','#009E60'],ML:['V','#14B53A','#FCD116','#CE1126'],GN:['V','#CE1126','#FCD116','#009460'],RO:['V','#002B7F','#FCD116','#CE1126'],
    NL:['H','#AE1C28','#fff','#21468B'],LU:['H','#ED2939','#fff','#00A1DE'],DE:['H','#111','#DD0000','#FFCE00'],GA:['H','#009E60','#FCD116','#3A75C4'],PL:['H','#fff','#DC143C'],AT:['H','#ED2939','#fff','#ED2939'],RU:['H','#fff','#0039A6','#D52B1E'],UA:['H','#0057B7','#FFD700'],
    CO:function(x,w,h){H(x,w,h,['#FCD116','#003893','#CE1126'],[2,1,1])},ES:function(x,w,h){H(x,w,h,['#AA151B','#F1BF00','#AA151B'],[1,2,1]);x.fillStyle='#AA151B';x.fillRect(w*.27,h*.40,w*.055,h*.2);x.fillStyle='#F1BF00';x.fillRect(w*.288,h*.43,w*.019,h*.06)},
    GM:function(x,w,h){H(x,w,h,['#CE1126','#fff','#0C1C8C','#fff','#3A7728'],[6,1,4,1,6])},CH:function(x,w,h){x.fillStyle='#DA291C';x.fillRect(0,0,w,h);x.fillStyle='#fff';x.fillRect(w/2-h*.095,h*.2,h*.19,h*.6);x.fillRect(w/2-h*.3,h*.405,h*.6,h*.19)},
    SE:function(x,w,h){croix(x,w,h,'#006AA7','#FECC02')},DK:function(x,w,h){croix(x,w,h,'#C8102E','#fff')},FI:function(x,w,h){croix(x,w,h,'#fff','#003580')},NO:function(x,w,h){croix(x,w,h,'#BA0C2F','#00205B','#fff')},IS:function(x,w,h){croix(x,w,h,'#02529C','#DC1E35','#fff')},GB:uk,
    US:function(x,w,h){for(var i=0;i<13;i++){x.fillStyle=i%2?'#fff':'#B22234';x.fillRect(0,i*h/13,w,h/13+1)}x.fillStyle='#3C3B6E';x.fillRect(0,0,w*.4,h*7/13);for(var r=0;r<9;r++)for(var c=0;c<(r%2?5:6);c++)E(x,w*.4*((r%2?2:1)+c*2)/12,h*7/13*(r+1)/10,h*.027,'#fff')},
    AU:function(x,w,h){x.fillStyle='#012169';x.fillRect(0,0,w,h);x.save();x.beginPath();x.rect(0,0,w/2,h/2);x.clip();uk(x,w/2,h/2);x.restore();E(x,w*.25,h*.76,h*.13,'#fff');[[.75,.83,.06],[.63,.45,.06],[.75,.17,.06],[.86,.37,.06],[.8,.55,.035]].forEach(function(p){E(x,w*p[0],h*p[1],h*p[2],'#fff')})},
    CA:function(x,w,h){V(x,w,h,['#D52B1E','#fff','#D52B1E'],[1,2,1]);var a=w/2,b=h*.5,s=h*.0062,p=[[0,-60],[-9,-43],[-20,-49],[-14,-16],[-28,-31],[-32,-23],[-48,-26],[-42,-10],[-50,-6],[-26,14],[-29,23],[-3,19],[-3,48],[3,48],[3,19],[29,23],[26,14],[50,-6],[42,-10],[48,-26],[32,-23],[28,-31],[14,-16],[20,-49],[9,-43]];T(x,p.map(function(q){return[a+q[0]*s,b+q[1]*s]}),'#D52B1E')},
    DZ:function(x,w,h){V(x,w,h,['#006233','#fff']);croissant(x,w*.5,h*.5,h*.25,'#D21034','#fff');x.fillStyle='#006233';x.save();x.beginPath();x.arc(w*.5+h*.07,h*.5,h*.2,0,7);x.clip();V(x,w,h,['#006233','#fff']);x.restore();E(x,w*.54,h*.5,h*.12,'#D21034',-.32)},
    TN:function(x,w,h){x.fillStyle='#E70013';x.fillRect(0,0,w,h);D(x,w/2,h/2,h*.27,'#fff');croissant(x,w/2-h*.02,h/2,h*.19,'#E70013','#fff');E(x,w/2+h*.05,h/2,h*.1,'#E70013',-.32)},TR:function(x,w,h){x.fillStyle='#E30A17';x.fillRect(0,0,w,h);croissant(x,w*.37,h/2,h*.25,'#fff','#E30A17');E(x,w*.55,h/2,h*.12,'#fff',-.32)},
    MA:function(x,w,h){x.fillStyle='#C1272D';x.fillRect(0,0,w,h);x.strokeStyle='#006233';x.lineWidth=h*.03;x.lineJoin='miter';x.beginPath();for(var i=0;i<5;i++){var q=-Math.PI/2+i*Math.PI*.8;x.lineTo(w/2+Math.cos(q)*h*.23,h*.51+Math.sin(q)*h*.23)}x.closePath();x.stroke()},
    SN:function(x,w,h){V(x,w,h,['#00853F','#FDEF42','#E31B23']);E(x,w/2,h/2,h*.17,'#00853F')},CM:function(x,w,h){V(x,w,h,['#007A5E','#CE1126','#FCD116']);E(x,w/2,h/2,h*.17,'#FCD116')},GH:function(x,w,h){H(x,w,h,['#CE1126','#FCD116','#006B3F']);E(x,w/2,h/2,h*.17,'#111')},
    CD:function(x,w,h){x.fillStyle='#007FFF';x.fillRect(0,0,w,h);B(x,-20,h*1.05,w+20,-h*.05,h*.27,'#F7D618');B(x,-20,h*1.05,w+20,-h*.05,h*.19,'#CE1021');E(x,w*.17,h*.25,h*.17,'#F7D618')},CG:function(x,w,h){x.fillStyle='#FBDE4A';x.fillRect(0,0,w,h);T(x,[[0,0],[w*.66,0],[0,h]],'#009543');T(x,[[w,h],[w*.34,h],[w,0]],'#DC241F')},
    BB:function(x,w,h){V(x,w,h,['#00267F','#FFC726','#00267F']);var a=w/2,b=h*.52,l=h*.035;B(x,a,b-h*.2,a,b+h*.2,l,'#111');x.strokeStyle='#111';x.lineWidth=l;x.beginPath();x.arc(a,b-h*.12,h*.13,0,Math.PI);x.stroke();T(x,[[a,b-h*.26],[a-h*.035,b-h*.15],[a+h*.035,b-h*.15]],'#111')},
    PR:function(x,w,h){H(x,w,h,['#ED0000','#fff','#ED0000','#fff','#ED0000']);T(x,[[0,0],[w*.55,h/2],[0,h]],'#0050F0');E(x,w*.19,h/2,h*.17,'#fff')},CU:function(x,w,h){H(x,w,h,['#002A8F','#fff','#002A8F','#fff','#002A8F']);T(x,[[0,0],[w*.55,h/2],[0,h]],'#CF142B');E(x,w*.19,h/2,h*.17,'#fff')},
    MX:function(x,w,h){V(x,w,h,['#006847','#fff','#CE1126']);D(x,w/2,h/2,h*.105,'#8C6239');D(x,w/2,h*.47,h*.06,'#5b3a1a');x.strokeStyle='#4c8a4c';x.lineWidth=h*.022;x.beginPath();x.arc(w/2,h/2,h*.135,.2,2.94);x.stroke()},
    JM:function(x,w,h){x.fillStyle='#009B3A';x.fillRect(0,0,w,h);T(x,[[0,0],[w/2,h/2],[0,h]],'#111');T(x,[[w,0],[w/2,h/2],[w,h]],'#111');B(x,0,0,w,h,h*.17,'#FED100');B(x,w,0,0,h,h*.17,'#FED100')},TT:function(x,w,h){x.fillStyle='#CE1126';x.fillRect(0,0,w,h);B(x,w*.12,-h*.1,w*.88,h*1.1,h*.36,'#fff');B(x,w*.12,-h*.1,w*.88,h*1.1,h*.26,'#111')},
    BR:function(x,w,h){x.fillStyle='#009C3B';x.fillRect(0,0,w,h);T(x,[[w*.08,h/2],[w/2,h*.1],[w*.92,h/2],[w/2,h*.9]],'#FFDF00');D(x,w/2,h/2,h*.24,'#002776');x.save();x.beginPath();x.arc(w/2,h/2,h*.24,0,7);x.clip();x.strokeStyle='#fff';x.lineWidth=h*.045;x.beginPath();x.arc(w*.44,h*1.02,h*.52,0,7);x.stroke();x.restore()},
    JP:function(x,w,h){x.fillStyle='#fff';x.fillRect(0,0,w,h);D(x,w/2,h/2,h*.3,'#BC002D')},KR:function(x,w,h){x.fillStyle='#fff';x.fillRect(0,0,w,h);x.save();x.translate(w/2,h/2);x.rotate(.59);var r=h*.25;x.fillStyle='#CD2E3A';x.beginPath();x.arc(0,0,r,Math.PI,0);x.fill();x.fillStyle='#0047A0';x.beginPath();x.arc(0,0,r,0,Math.PI);x.fill();D(x,-r/2,0,r/2,'#CD2E3A');D(x,r/2,0,r/2,'#0047A0');x.restore();
      [[-1,-1,[1,1,1]],[1,1,[0,0,0]],[1,-1,[0,1,0]],[-1,1,[1,0,1]]].forEach(function(q){x.save();x.translate(w/2+q[0]*h*.46,h/2+q[1]*h*.31);x.rotate(q[0]*q[1]>0?-.98:.98);x.fillStyle='#111';for(var i=0;i<3;i++){var y=(i-1)*h*.062-h*.021;if(q[2][i])x.fillRect(-h*.125,y,h*.25,h*.042);else{x.fillRect(-h*.125,y,h*.115,h*.042);x.fillRect(h*.01,y,h*.115,h*.042)}}x.restore()})},
    PT:function(x,w,h){V(x,w,h,['#006600','#FF0000'],[2,3]);D(x,w*.4,h/2,h*.2,'#FFCC00');x.fillStyle='#fff';x.fillRect(w*.4-h*.09,h*.39,h*.18,h*.22);x.fillStyle='#003399';x.fillRect(w*.4-h*.03,h*.45,h*.06,h*.08)},AR:function(x,w,h){H(x,w,h,['#74ACDF','#fff','#74ACDF']);D(x,w/2,h/2,h*.09,'#F6B40E')},CL:function(x,w,h){H(x,w,h,['#fff','#D52B1E']);x.fillStyle='#0039A6';x.fillRect(0,0,w/3,h/2);E(x,w/6,h/4,h*.13,'#fff')},
    BJ:function(x,w,h){H(x,w,h,['#FCD116','#E8112D']);x.fillStyle='#008751';x.fillRect(0,0,w*.4,h)},TG:function(x,w,h){H(x,w,h,['#006A4E','#FFCE00','#006A4E','#FFCE00','#006A4E']);x.fillStyle='#D21034';x.fillRect(0,0,h*.6,h*.6);E(x,h*.3,h*.31,h*.2,'#fff')},HT:function(x,w,h){H(x,w,h,['#00209F','#D21034']);x.fillStyle='#fff';x.fillRect(w*.39,h*.36,w*.22,h*.28);x.fillStyle='#016a16';x.fillRect(w*.46,h*.42,w*.08,h*.17)},LB:function(x,w,h){H(x,w,h,['#ED1C24','#fff','#ED1C24'],[1,2,1]);T(x,[[w/2,h*.28],[w*.4,h*.68],[w*.6,h*.68]],'#00A651')},
    ZA:function(x,w,h){H(x,w,h,['#E03C31','#001489']);x.fillStyle='#fff';x.fillRect(w*.3,h/3,w,h/3);B(x,-h*.1,-h*.12,w*.38,h/2,h*.33,'#fff');B(x,-h*.1,h*1.12,w*.38,h/2,h*.33,'#fff');x.fillStyle='#007749';x.fillRect(w*.3,h*.4,w,h*.2);B(x,-h*.1,-h*.12,w*.38,h/2,h*.2,'#007749');B(x,-h*.1,h*1.12,w*.38,h/2,h*.2,'#007749');T(x,[[0,h*.17],[w*.3,h/2],[0,h*.83]],'#FFB81C');T(x,[[0,h*.27],[w*.23,h/2],[0,h*.73]],'#111')},
    GR:function(x,w,h){for(var i=0;i<9;i++){x.fillStyle=i%2?'#fff':'#0D5EAF';x.fillRect(0,i*h/9,w,h/9+1)}var k=h*5/9;x.fillStyle='#0D5EAF';x.fillRect(0,0,k,k);x.fillStyle='#fff';x.fillRect(k*.4,0,k*.2,k);x.fillRect(0,k*.4,k,k*.2)}};
  function peint(code){var f=P[code];if(!f)return null;var c=document.createElement('canvas');c.width=600;c.height=400;var x=c.getContext('2d');if(typeof f==='function')f(x,600,400);else(f[0]==='V'?V:H)(x,600,400,f.slice(1));return c}
  function pays(c){var A=artiste(c),k=A&&window.CATIMG&&CATIMG.p&&CATIMG.p[A.n];return k&&N[k]&&P[k]?k:null}
  /* le drapeau flotte : colonnes décalées par une onde, ombre et lumière selon la pente */
  function flotte(cv,src){var x=cv.getContext('2d'),t0=performance.now(),W=cv.width,Hh=cv.height,m=Hh*.1,n=Math.ceil(W/5);
    (function f(t){if(!cv.isConnected)return;requestAnimationFrame(f);if(document.hidden)return;var s=(t-t0)/1000;x.clearRect(0,0,W,Hh);
      for(var i=0;i<n;i++){var u=i/n,a=u*7.2-s*4.6,k=.25+.75*u,y=Math.sin(a)*m*.62*k+Math.sin(a*.47+1)*m*.3*k,p=Math.cos(a)*k,X=i*5;
        x.drawImage(src,u*600,0,600/n+1,400,X,m+y,6,Hh-2*m);x.fillStyle=p>0?'rgba(255,255,255,'+(p*.17).toFixed(3)+')':'rgba(0,0,12,'+(-p*.42).toFixed(3)+')';x.fillRect(X,m+y,p>0?5:5,Hh-2*m)}})(t0)}

  /* ================= RÉVÉLATION DES RARES ================= */
  function lettres(t){return String(t).split(' ').map(function(w){return '<span class="wkw"><i>'+e(w)+'</i></span>'}).join(' ')}
  function taille(t,max,min){var L=Math.max.apply(null,String(t).split(' ').map(function(w){return w.length}));var n=Math.max(L,Math.min(String(t).length*.62,16));return Math.max(min,Math.min(max,150/n))}
  function etapes(x){var c=x.c,A=artiste(c),B=c.alk&&RW[c.alk],L=[],k=pays(c),im=bon(art(c));
    if(k)L.push({t:1250,k:'p',h:'<canvas class="wk-f" width="'+(innerWidth>700?900:720)+'" height="'+(innerWidth>700?640:512)+'"></canvas><b class="wk-n" style="--z:'+taille(N[k],19,8)+'">'+lettres(N[k])+'</b>',go:function(d){var s=peint(k);if(s)flotte(d.querySelector('canvas'),s)}});
    var al=B&&!B.single&&c.al,an=c.y;
    if(al||an)L.push({t:1250,k:'a',h:(an?'<span class="wk-y" aria-hidden="true">'+e(an)+'</span>':'')+(im?'<span class="wk-c" style="background-image:url(&quot;'+e(im.u)+'&quot;)"></span>':'')+'<span class="wk-b"><small>'+(al?'Album':'Single')+(an?' · '+e(an):'')+'</small><b class="wk-n" style="--z:'+taille(al||'Titre',12,6)+'">'+(al?lettres(al):'')+'</b></span>'});
    if(c.r>=4){var ph=A&&A.img&&bon(load(face(A.img),A.img));L.push({t:ph?1950:1250,k:'s'+(ph?'':' nu'),h:(ph?'<span class="wk-a" style="background-image:url(&quot;'+e(ph.u)+'&quot;)"></span>':'')+'<b class="wk-n" style="--z:'+taille(c.a,17,8)+'">'+lettres(c.a)+'</b>'})}
    return L}
  function marche(x,fin){var op=$('op'),L=etapes(x);if(!op||!L.length){fin();return}
    var R=reveal,d=document.createElement('div');d.className='wk r'+x.c.r;d.innerHTML='<i class="wk-l a"></i><i class="wk-l b"></i>';op.appendChild(d);op.classList.add('wkon');hint('');stamp('');R.stage='walk';
    var t=0;L.forEach(function(s,i){after(t,function(){var o=d.querySelector('.wk-s:not(.bye)');if(o){o.classList.add('bye');setTimeout(function(){o.remove()},420)}
        var n=document.createElement('div');n.className='wk-s '+s.k;n.innerHTML=s.h;d.appendChild(n);if(s.go)s.go(n);if(window.SFX&&SFX.beat)SFX.beat(i,x.c.r);buzz(18)});t+=s.t});
    after(t-120,function(){d.classList.add('fin')});
    run(t+80,function(){d.remove();var o=$('op');if(!o||reveal!==R)return;o.classList.remove('wkon');R.stage='spin';fin()})}
  var go=function(fin){var R=reveal,x=R&&R.res[R.i];if(!x)return;
    var suite=function(){if(reveal!==R||R.stage!=='spin')return;if(x.c.r>=3&&!calme()&&!x.vu){x.vu=1;marche(x,fin)}else fin()};
    if(PREP.ready(x.c)||x.att){suite();return}
    /* image pas encore arrivée : le vinyle accélère encore un instant (1 s au plus) */
    x.att=1;var op=$('op');op.classList.add('rush');hint('');A.busy=true;var f=A.fin=function(){suite()};PREP.wait(x.c,1000).then(function(){if(A.fin===f)finish(false)})};

  /* ================= DIVIN : ÉCLIPSE ================= */
  var g=null,cv=null,U={},mort=false,raf=0,t0=0,fond=1,qual=1;
  var FS=['precision highp float;uniform vec2 uR,uC;uniform float uS,uT,uK;',
  'float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
  'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}',
  'float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}',
  'void main(){vec2 p=(gl_FragCoord.xy-uC)/uS;float d=length(p),px=1.5/uS;vec2 u=p/max(d,.001);float B=uT-1.15;',
  ' float on=smoothstep(0.,.35,B),hit=exp(-max(B,0.)*2.6)*step(0.,B);',
  /* anneau : se dessine depuis le haut, des deux côtés */
  ' float an=acos(clamp(u.y,-1.,1.))/3.14159,pr=clamp(uT/1.05,0.,1.);pr=pr*pr*(3.-2.*pr);float arc=smoothstep(pr+.012,pr-.03,an);',
  ' float ring=(exp(-abs(d-1.)*90.)*1.1+exp(-abs(d-1.)*18.)*.28)*arc;',
  ' vec3 c=vec3(1.,.97,.92)*ring*(1.+hit*2.);',
  /* tête lumineuse qui court sur l\'anneau, puis point de diamant */
  ' float hx=sin(pr*3.14159),hy=cos(pr*3.14159);float hd=min(length(p-vec2(hx,hy)),length(p-vec2(-hx,hy)));c+=vec3(1.,.95,.85)*exp(-hd*26.)*1.6*(1.-on)*step(.01,uT);',
  /* couronne solaire : filaments étirés vers l\'extérieur */
  ' float o=max(d-1.,0.);float f=fb(u*3.2+vec2(uT*.05,-uT*.03)),f2=fb(u*9.+vec2(-uT*.04,uT*.06)+o*.6);',
  ' float len=.16+.75*f*f+.22*f2;float cor=exp(-o/len*1.15)*smoothstep(-px*2.,px*4.,d-1.);cor*=.42+.9*f2;',
  ' vec3 cc=mix(vec3(1.,.96,.9),vec3(1.,.70,.36),clamp(o*1.15,0.,1.));cc=mix(cc,vec3(.62,.72,1.),clamp((o-.75)*.8,0.,.55));c+=cc*cor*on*(.9+hit*1.1);',
  ' vec2 q=p-vec2(.707,.707);float ds=length(q);float gl=exp(-ds*7.)*1.2+.028/(ds+.02);gl+=exp(-abs(q.y)*46.)*exp(-abs(q.x)*1.15)*.75;gl+=exp(-abs(q.x)*70.)*exp(-abs(q.y)*3.)*.28;',
  ' c+=vec3(1.,.95,.88)*gl*on*(.42+hit*2.2)*(.93+.07*sin(uT*3.));',
  /* onde de lumière */
  ' float w=1.+max(B,0.)*2.4;c+=vec3(1.,.93,.82)*exp(-abs(d-w)*14.)*hit*.55;',
  /* poussière de lumière, très fine, qui s\'éloigne lentement */
  ' for(int i=0;i<2;i++){float z=float(i);vec2 s=vec2(atan(p.y,p.x)*(7.+z*5.),log(d+.001)*(5.+z*3.)-uT*(.22+z*.12));vec2 id=floor(s),fr=fract(s)-.5;float r=h(id+z*17.);vec2 of=(vec2(h(id+3.1),h(id+8.7))-.5)*.7;float st=exp(-length((fr-of)*vec2(1.,1.3))*(34.+z*14.))*step(.72,r);c+=vec3(1.,.92,.8)*st*on*smoothstep(1.02,1.2,d)*(.6+.4*sin(uT*2.+r*40.));}',
  ' c*=mix(.35,1.,smoothstep(.9,1.,d));c=1.-exp(-c*1.25);c*=uK;c+=(h(gl_FragCoord.xy+uT)-.5)*.012*uK;gl_FragColor=vec4(c,clamp(max(c.r,max(c.g,c.b)),0.,1.));}'].join('\n');
  function init(){if(g||mort)return !!g;try{cv=document.createElement('canvas');cv.className='ecl';cv.setAttribute('aria-hidden','true');
      g=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,failIfMajorPerformanceCaveat:!window.V3FORCE});if(!g){mort=true;return false}
      var p=g.createProgram();[[g.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'],[g.FRAGMENT_SHADER,FS]].forEach(function(s){var o=g.createShader(s[0]);g.shaderSource(o,s[1]);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(o)||'shader');g.attachShader(p,o)});
      g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error('link');g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);var a=g.getAttribLocation(p,'a');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
      ['uR','uC','uS','uT','uK'].forEach(function(n){U[n]=g.getUniformLocation(p,n)});cv.addEventListener('webglcontextlost',function(ev){ev.preventDefault();mort=true;g=null;stopEcl()});return true}
    catch(x){window.RAREERR=String(x&&x.message||x);mort=true;g=null;return false}}
  function stopEcl(){cancelAnimationFrame(raf);raf=0;if(cv)cv.remove();var o=$('op');if(o)o.classList.remove('eclo','ecl0')}
  function dessine(ts){raf=0;var op=$('op');if(!op||!g||!cv.isConnected){stopEcl();return}raf=requestAnimationFrame(dessine);if(document.hidden||op.classList.contains('wkon'))return;
    var c=op.classList;if(!c.contains('lv-5')&&(ts-t0)>400){fond-=.06;if(fond<=0){stopEcl();return}}
    var dt=ts-(dessine.l||ts);dessine.l=ts;if(dt>0&&dt<100){dessine.n=(dessine.n||0)+1;dessine.s=(dessine.s||0)+dt;if(dessine.n>=30){if(dessine.s/30>22&&qual>.45&&!window.V3FORCE)qual*=.75;dessine.n=dessine.s=0}}
    var T=(ts-t0)/1000;if(T>1.15&&c.contains('ecl0'))c.remove('ecl0');
    var r=op.getBoundingClientRect(),k=Math.min(devicePixelRatio||1,1.25)*qual,w=Math.round(r.width*k),h=Math.round(r.height*k);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;g.viewport(0,0,w,h)}
    var s=op.querySelector('.stage').getBoundingClientRect();g.uniform2f(U.uR,w,h);g.uniform2f(U.uC,(s.left+s.width/2-r.left)*k,(r.bottom-s.top-s.height/2)*k);g.uniform1f(U.uS,s.width*.462*k);g.uniform1f(U.uT,T);
    var cible=c.contains('out')||c.contains('brk')?.55:1;dessine.k=(dessine.k||0)+(cible-(dessine.k||0))*.12;g.uniform1f(U.uK,dessine.k*Math.max(0,fond));g.drawArrays(g.TRIANGLES,0,3)}
  window.RARE={go:go,ecl:function(){return !!raf},pays:pays,noms:N,peint:peint,
    divin:function(){var op=$('op');if(!op||calme()||!init())return;fond=1;t0=performance.now();dessine.k=1;dessine.l=0;op.insertBefore(cv,op.querySelector('.optop'));op.classList.add('eclo','ecl0');cancelAnimationFrame(raf);raf=requestAnimationFrame(dessine)},
    test:function(t){t0=performance.now()-t*1000}};
  /* touche pendant l'éclipse ou la révélation : on saute au bout */
  var oF=finish;window.finish=function(skip){if(skip){var op=$('op');if(op){op.classList.remove('ecl0');if(raf&&performance.now()-t0<1150)t0=performance.now()-1600}}return oF.apply(this,arguments)};
})();
