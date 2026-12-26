/* WaxDrop : pochette et vinyle en vraie 3D pendant l'ouverture d'un drop (WebGL, sans bibliothèque).
   Ne touche ni aux règles ni aux tirages : lit les classes posées par app.js sur #op et dessine.
   Secours automatique sur l'affichage CSS : mode économie, animations réduites, pas de carte graphique, téléphone trop lent. */
(function(){
  if(typeof showOpening!=='function')return;
  var K=1.36,cv=null,gl=null,U={},texS,texL,dead=false,q=1,raf=0,st=null,snap=null;
  var VS='attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
  var FS=['precision highp float;varying vec2 v;',
  'uniform mat3 uM,uSM;uniform vec3 uP,uSP,uLab,uRC;uniform float uK,uPx,uLA,uLB,uLX,uAng,uW,uT,uGlow,uDim,uSO;uniform sampler2D uTS,uTL;',
  'const float R=.93;',
  'float h1(float n){return fract(sin(n*127.1)*43758.5453);}',
  'float ns(float x){float i=floor(x),f=fract(x);return mix(h1(i),h1(i+1.),f*f*(3.-2.*f));}',
  'vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}',
  'void mat(float l,float r,float a,float f,out vec3 b,out vec3 s){',
  ' if(l<.5){b=vec3(.016,.017,.022);s=vec3(.72,.78,.9);}',
  ' else if(l<1.5){b=mix(vec3(.01,.06,.17),vec3(.03,.17,.40),.5+.5*sin(a*2.));s=vec3(.45,.74,1.);}',
  ' else if(l<2.5){b=mix(vec3(.07,.02,.16),vec3(.25,.08,.45),.5+.5*sin(a*2.+1.));s=vec3(.84,.6,1.);}',
  ' else if(l<3.5){b=mix(vec3(.36,.20,.02),vec3(.62,.40,.08),ns(r*60.));s=vec3(1.,.86,.5);}',
  ' else if(l<4.5){vec3 c=hue(fract(a/6.2832+f*.35+r*.25));b=c*c*.55;s=mix(vec3(1.),hue(fract(a/6.2832+.15)),.45);}',
  ' else{b=mix(vec3(.66,.69,.76),.6+.4*hue(fract(r*1.3+f*.6+a/6.2832)),.32);s=vec3(1.);}',
  '}',
  'vec4 disc(vec3 ro,vec3 rd){',
  ' vec3 o=(ro-uP)*uM,d=rd*uM;float sd=d.z<0.?1.:-1.;vec4 acc=vec4(0.);vec2 p=vec2(0.);float r=9.;',
  ' float px=uPx*(1.+.6*(1.-abs(d.z)));',
  ' for(int i=0;i<4;i++){float z=sd*(-.02+.0133*float(i));float t=(z-o.z)/d.z;p=o.xy+d.xy*t;r=length(p);float al=smoothstep(R+px,R-px,r);',
  '  vec3 e=mix(vec3(.05,.052,.06),uRC*.35,min(uLX*.6+step(.5,uLA)*.6,.6));acc=mix(acc,vec4(e,1.),al);}',
  ' if(r>R+px)return acc;',
  ' float a=atan(p.y,p.x);vec3 N=vec3(0.,0.,sd),T=vec3(-p.y,p.x,0.)/max(r,.001),V=-d;float fr=1.-abs(d.z);',
  ' vec3 b0,s0,b1,s1;mat(uLA,r,a-uAng,fr,b0,s0);mat(uLB,r,a-uAng,fr,b1,s1);vec3 b=mix(b0,b1,uLX),s=mix(s0,s1,uLX);',
  ' float gf=1.-smoothstep(.12,.42,uPx*46.);float gr=.5+.5*sin(r*289.);float band=ns(r*34.)*.55+ns(r*95.)*.45;',
  ' float gap=0.;for(int i=0;i<5;i++){float g=.425+.098*float(i)+.018*h1(float(i));gap=max(gap,1.-smoothstep(.003,.009+uPx,abs(r-g)));}',
  ' float inG=smoothstep(.355,.375,r)*(1.-smoothstep(.885,.9,r));',
  ' vec3 c=b*(.55+.45*mix(.6,gr,gf*inG));',
  ' vec3 L1=normalize(vec3(-.55,.95,.75))*uM,L2=normalize(vec3(.95,-.35,.6))*uM,L3=normalize(vec3(.1,-1.,.35))*uM;',
  ' vec3 H1=normalize(L1+V),H2=normalize(L2+V),H3=normalize(L3+V);float k1=dot(T,H1),k2=dot(T,H2),k3=dot(T,H3);',
  ' float a1=pow(max(1.-k1*k1,0.),70.),a2=pow(max(1.-k2*k2,0.),130.),a3=pow(max(1.-k3*k3,0.),50.);',
  ' float sp=(a1*.95+a2*.5+a3*.22)*(.35+.8*band)*mix(.75,1.15*gr+.3,gf)*mix(.25,1.,inG)*(1.-gap*.8);',
  ' sp+=(pow(max(1.-k1*k1,0.),9.)*.06);c+=s*sp;',
  ' vec3 rf=reflect(d,N);vec3 rw=uM*rf;float box=smoothstep(.35,.0,abs(rw.x*.8+rw.y*.55-.32))*.10+smoothstep(.12,.0,abs(rw.x*.8+rw.y*.55+.18))*.05;c+=s*box*(1.-inG*.45);',
  ' c+=s*pow(fr,3.)*.5;c+=s*(1.-smoothstep(.0,.012+uPx,abs(r-.912)))*(.10+.5*a1);',
  ' float sc=step(.86,h1(floor((a-uAng)*40.)+floor(r*9.)*57.))*inG*.05*a1;c+=s*sc;',
  /* étiquette, avec flou de rotation */
  ' if(r<.335){vec2 lp=vec2(p.x*sd,p.y);float ink=0.;for(int i=0;i<6;i++){float w=-(uAng*sd)+uW*(float(i)/6.-.5);float cs=cos(w),sn=sin(w);vec2 u=mat2(cs,sn,-sn,cs)*lp;ink+=texture2D(uTL,u/.62+.5).r;}ink/=6.;',
  '  vec3 lc=uLab*(.62+.3*max(dot(N,L1),0.)+.18*smoothstep(.5,.0,abs(rw.x*.8+rw.y*.55-.32)));lc=mix(lc,lc*.16,ink);lc*=.86+.14*smoothstep(.305,.27,r);',
  '  c=mix(lc,c,smoothstep(.305-uPx,.305+uPx,r));c=mix(vec3(.0),c,smoothstep(.022-uPx,.022+uPx,r));c+=vec3(.5)*(1.-smoothstep(.0,.004+uPx,abs(r-.026)))*.5;}',
  ' c+=uRC*uGlow*(.10+.5*pow(r/R,6.));',
  ' float al=smoothstep(R+px,R-px,r);return vec4(mix(acc.rgb,c,al),max(acc.a,al));}',
  'vec4 sleeve(vec3 ro,vec3 rd){',
  ' vec3 o=(ro-uSP)*uSM,d=rd*uSM,B=vec3(.95,.95,.028);vec3 m=1./d,n=m*o,k=abs(m)*B,t1=-n-k,t2=-n+k;float tN=max(max(t1.x,t1.y),t1.z),tF=min(min(t2.x,t2.y),t2.z);',
  ' if(tN>tF||tF<0.)return vec4(0.);vec3 N=-sign(d)*step(t1.yzx,t1.xyz)*step(t1.zxy,t1.xyz),p=o+d*tN;vec3 L=normalize(vec3(-.5,.9,.9))*uSM;',
  ' vec3 rw=uSM*reflect(d,N);float lit=.55+.55*max(dot(N,L),0.);vec3 c;',
  ' if(abs(N.z)>.5){vec2 u=vec2(p.x*N.z,p.y)/.95*.5+.5;c=N.z>0.?texture2D(uTS,u).rgb:vec3(.07,.072,.085);float e=max(abs(p.x),abs(p.y));c*=lit;c+=vec3(.16)*smoothstep(.55,.0,abs(rw.x*.7+rw.y*.6-.25));c+=vec3(.22)*smoothstep(.930,.948,e);}',
  ' else c=vec3(.20,.21,.25)*lit*(.6+.4*step(.0,p.z));return vec4(c,1.);}',
  'void main(){vec2 p=v*uK;vec3 ro=vec3(0.,0.,5.);vec4 o=vec4(0.);',
  ' float sh=length((p-vec2(0.,-.10))*vec2(1.,1.08));o.a=.55*smoothstep(1.16,.72,sh)*(1.-uDim*.5);',
  ' float gl2=uGlow*exp(-max(length(p)-.86,0.)*7.)*.8*smoothstep(1.34,1.05,length(p));vec4 g=vec4(uRC*gl2,gl2*.6);o=g+o*(1.-g.a);',
  ' vec4 d=disc(ro,normalize(vec3(p,0.)-ro));d.rgb=1.-exp(-d.rgb*1.35);d.rgb=pow(d.rgb,vec3(.86));o=vec4(d.rgb*d.a,d.a)+o*(1.-d.a);',
  ' if(uSO>.003){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 j=vec2(mod(float(i),2.)-.5,floor(float(i)/2.)-.5)*uPx;vec4 x=sleeve(ro,normalize(vec3(p+j,0.)-ro));s+=vec4(x.rgb*x.a,x.a)*.25;}s*=uSO*smoothstep(1.35,1.12,abs(p.x))*smoothstep(1.35,1.2,abs(p.y));o=s+o*(1.-s.a);}',
  ' o.rgb*=1.-uDim*.82;gl_FragColor=o;}'].join('\n');
  function reduced(){return matchMedia('(prefers-reduced-motion: reduce)').matches}
  function init(){
    if(gl||dead)return !!gl;
    try{cv=document.createElement('canvas');cv.className='v3';cv.setAttribute('aria-hidden','true');
      var o={alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:!window.V3FORCE};
      gl=cv.getContext('webgl',o);if(!gl){dead=true;return false}
      var P=gl.createProgram();[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]].forEach(function(x){var s=gl.createShader(x[0]);gl.shaderSource(s,x[1]);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||'shader');gl.attachShader(P,s)});
      gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw new Error('link');gl.useProgram(P);
      var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);var a=gl.getAttribLocation(P,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
      ['uM','uSM','uP','uSP','uLab','uRC','uK','uPx','uLA','uLB','uLX','uAng','uW','uT','uGlow','uDim','uSO','uTS','uTL'].forEach(function(n){U[n]=gl.getUniformLocation(P,n)});
      gl.uniform1i(U.uTS,0);gl.uniform1i(U.uTL,1);gl.uniform1f(U.uK,K);gl.disable(gl.BLEND);
      texS=gl.createTexture();texL=gl.createTexture();label();
      cv.addEventListener('webglcontextlost',function(e){e.preventDefault();kill()});
      return true}
    catch(e){window.V3ERR=String(e&&e.message||e);dead=true;gl=null;return false}}
  function kill(){dead=true;cancelAnimationFrame(raf);raf=0;gl=null;var o=document.getElementById('op');if(o)o.classList.remove('g3');if(cv)cv.remove()}
  function up(tex,unit,c){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
  function pen(n){var c=document.createElement('canvas');c.width=c.height=n;return c}
  function disp(){return getComputedStyle(document.documentElement).getPropertyValue('--disp').trim()||'sans-serif'}
  function label(){var c=pen(512),x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,512,512);x.fillStyle='#fff';x.strokeStyle='#fff';x.textAlign='center';x.textBaseline='middle';
    x.font='800 62px '+disp();x.fillText('WAXDROP',256,150);x.font='700 25px '+disp();x.fillText('33 TOURS',256,342);x.fillText('FACE A',256,376);
    x.lineWidth=3;x.beginPath();x.arc(256,256,226,0,7);x.stroke();x.lineWidth=2;x.beginPath();x.arc(256,256,46,0,7);x.stroke();x.fillRect(86,250,96,5);x.fillRect(330,250,96,5);up(texL,1,c)}
  var SK={nacre:['#f4f1fa','#b9c4e6','#1b1d2b'],diamant:['#8fe9ff','#5868e8','#0a1030'],gold:['#f6cf6a','#9a6410','#2a1a00'],secret:['#f0cd78','#8c6420','#241700'],std:['#3b3e4b','#14151b','#f4f5f8']};
  function skin(kind,txt,secret){var s=SK[kind]||(secret?SK.secret:SK.std),c=pen(1024),x=c.getContext('2d'),g=x.createLinearGradient(0,0,1024,1024);g.addColorStop(0,s[0]);g.addColorStop(1,s[1]);x.fillStyle=g;x.fillRect(0,0,1024,1024);
    /* sillons gravés dans le carton */
    x.save();x.globalAlpha=.10;x.strokeStyle=s[2];x.lineWidth=2.5;for(var r=150;r<760;r+=17){x.beginPath();x.arc(1024,1024,r,0,7);x.stroke()}x.restore();
    x.fillStyle=s[2];x.textBaseline='alphabetic';x.font='800 218px '+disp();try{x.letterSpacing='-6px'}catch(e){}x.fillText('Wax',84,262);x.fillText('Drop',84,450);
    try{x.letterSpacing='8px'}catch(e){}x.globalAlpha=.8;x.font='600 44px '+disp();x.fillText(String(txt||'').toUpperCase(),88,940);x.globalAlpha=1;up(texS,0,c)}
  /* vraie image du drop choisi (celle de l'écran Ouvrir), sinon image du type de drop ; les images d'un autre site ne peuvent pas être plaquées en 3D */
  function photo(i){var c=pen(512),x=c.getContext('2d');x.drawImage(i,0,0,512,512);var g=x.createLinearGradient(0,0,46,0);g.addColorStop(0,'rgba(255,255,255,.20)');g.addColorStop(.45,'rgba(255,255,255,.05)');g.addColorStop(.6,'rgba(0,0,0,.28)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,46,512);up(texS,0,c)}
  var mode='';
  function habille(kind){if(kind==='drop')return;var f={nacre:'sp-ultra',diamant:'sp-diamant'}[kind]||(mode==='gold'?'sp-or':''),u;
    if(!f){var h=document.querySelector('#main .dpk-hero .dpk-s img');if(h&&h.complete&&h.naturalWidth&&(h.currentSrc||h.src).indexOf(location.origin+'/')===0){photo(h);return}
      try{f=window.SB&&window.L4&&L4.cur?SB.key(L4.cur().k):'sp-tout'}catch(e){f='sp-tout'}
      if(h&&/^https:/.test(h.src))u=h.src}
    var me=st,own='/img/drops/'+f+'-480.webp';
    function charge(a,cors,ko){var i=new Image();if(cors)i.crossOrigin='anonymous';i.onload=function(){if(gl&&!dead&&st===me)try{photo(i)}catch(e){if(ko)ko()}};if(ko)i.onerror=ko;i.src=a}
    if(u)charge(u,true,function(){charge(own)});else charge(own)}
  function rot(x,y,z){var a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z);
    /* Ry * Rx * Rz, rangé par colonnes */
    return [c*e+d*b*f,a*f,-d*e+c*b*f,-c*f+d*b*e,a*e,d*f+c*b*e,d*a,-b,c*a]}
  function hex(c){var m=/^#(..)(..)(..)/.exec(c||'')||[0,'ff','ff','ff'];return [1,2,3].map(function(i){return Math.pow(parseInt(m[i],16)/255,1.6)})}
  function size(){var w=cv.clientWidth||400,n=Math.max(200,Math.min(1080,Math.round(w*Math.min(devicePixelRatio||1,2)*q)));if(cv.width!==n){cv.width=cv.height=n;gl.viewport(0,0,n,n)}}
  function draw(s){size();var g=gl;g.uniform1f(U.uPx,2*K/cv.width);
    g.uniformMatrix3fv(U.uM,false,rot(s.rx,s.ry,0));g.uniform3f(U.uP,0,s.y,s.z);
    g.uniformMatrix3fv(U.uSM,false,rot(s.sx,s.sy,s.sz));g.uniform3f(U.uSP,s.px,s.py,s.pz);g.uniform1f(U.uSO,s.so);
    g.uniform1f(U.uLA,s.la);g.uniform1f(U.uLB,s.lb);g.uniform1f(U.uLX,s.lx);g.uniform3fv(U.uLab,s.lab);g.uniform3fv(U.uRC,s.rc);
    g.uniform1f(U.uAng,s.ang%6.283185);g.uniform1f(U.uW,Math.min(2.4,Math.abs(s.w)*.02));g.uniform1f(U.uT,s.t);g.uniform1f(U.uGlow,s.glow);g.uniform1f(U.uDim,s.dim);g.drawArrays(g.TRIANGLES,0,3)}
  function ease(x){x=x<0?0:x>1?1:x;return x*x*(3-2*x)}
  function shot(){if(snap&&snap.url)URL.revokeObjectURL(snap.url);var me=snap={url:''};try{draw(st);var c=pen(480),n=cv.width,k=.88/K;c.getContext('2d').drawImage(cv,n*(1-k)/2,n*(1-k)/2,n*k,n*k,0,0,480,480);
    c.toBlob(function(b){if(!b||snap!==me)return;var u=URL.createObjectURL(b),i=new Image();i.src=u;(i.decode?i.decode():Promise.resolve()).then(function(){me.url=u},function(){})})}catch(e){}}
  function near(a,b,k,dt){return a+(b-a)*(1-Math.exp(-k*dt))}
  function step(ts){
    raf=0;var op=document.getElementById('op');if(!op||!cv.isConnected||dead)return;raf=requestAnimationFrame(step);
    var s=st,raw=s.ts?ts-s.ts:16;s.ts=ts;var dt=Math.min(.05,raw/1000);if(document.hidden||op.classList.contains('wkon'))return;
    var c=op.classList,h=function(n){return c.contains(n)};s.t+=dt;
    if(h('brk')||h('out')){s.gone=true;return}
    if(s.gone){s.gone=false;s.z=-2.6;s.y=-.25;s.vx+=2.2;s.la=s.lb=0;s.lx=1;s.snapd=false;if(snap)snap.used=true}
    pace(raw,op);
    /* niveau affiché : fondu entre deux matières */
    var L=0;for(var i=1;i<6;i++)if(h('lv-'+i))L=i;
    if(L!==s.lb){s.la=s.lb;s.lb=L;s.lx=0;if(L){s.vx-=2.6;s.vy+=(L%2?1:-1)*2.2}}s.lx=Math.min(1,s.lx+dt*3.2);
    var rc=hex(RAR[L].c),lab=L?rc:[.28,.29,.34];for(i=0;i<3;i++){s.rc[i]=near(s.rc[i],rc[i],8,dt);s.lab[i]=near(s.lab[i],lab[i],8,dt)}
    /* vitesse du plateau */
    var play=h('play'),hold=h('fake')||h('bo')||h('ndl')||h('crack')||h('lag'),tw=!play?0:h('scr')?15*Math.sin(s.t*19):hold?0:h('rw')?-24:h('rush')?34:h('charge')?30:h('hype')?(L>=2?24:17):h('pulse')?1.6:3.5;
    s.w=near(s.w,tw,h('crack')||h('scr')?30:h('charge')?2.6:5,dt);s.ang+=s.w*dt;
    /* inclinaison : ressort, respiration lente, doigt ou souris */
    var flat=h('crack'),fast=Math.min(1,Math.abs(s.w)/30),tx=flat?0:-.44+.10*Math.sin(s.t*.9)+fast*.16-s.my*.22,ty=flat?0:.16*Math.sin(s.t*.63+1)+s.mx*.34;
    if(h('charge')||h('rush')){tx+=.03*Math.sin(s.t*41);ty+=.03*Math.sin(s.t*37)}
    if(h('kick')&&!s.kk){s.vx-=3.4;s.kk=1}else if(!h('kick'))s.kk=0;
    if(h('ping')&&!s.pp){s.vx-=1.1;s.vy+=.8;s.pp=1}else if(!h('ping'))s.pp=0;
    var ks=flat?420:85,kd=flat?40:12;s.vx+=((tx-s.bx)*ks-s.vx*kd)*dt;s.vy+=((ty-s.by)*ks-s.vy*kd)*dt;s.bx+=s.vx*dt;s.by+=s.vy*dt;
    if(h('fb')){if(!s.fb)s.fb=s.t;s.rx=s.bx-6.283185*ease((s.t-s.fb)/.9)}else{s.fb=0;s.rx=s.bx}s.ry=s.by;
    s.z=near(s.z,0,7,dt);s.y=near(s.y,0,7,dt);
    s.glow=near(s.glow,h('charge')?1:h('rush')?.7:h('hype')?.45:L?.16+.05*L:0,h('charge')?2.4:6,dt);s.dim=near(s.dim,h('bo')?1:h('ecl0')?1.2:0,h('ecl0')?30:9,dt);
    /* pochette : arrive de face, puis s'ouvre et part sur la gauche */
    if(!play&&s.droit){var e=ease(s.t/.42);s.so=1;s.sx=-.16*e;s.sy=-.2*e;s.sz=-.02*e;s.pz=.12*e;s.px=s.py=0}
    else if(!play){var e=ease(s.t/.30);s.so=e;s.sx=-.16*e;s.sy=-.62+.42*e;s.sz=-.02;s.px=0;s.py=0;s.pz=.12-.9*(1-e)}
    else if(s.so>0){if(!s.p0)s.p0=s.t;var u=(s.t-s.p0)/.72,f=ease(u);s.px=-2.35*f;s.py=-.16*f;s.pz=.12+.55*Math.sin(Math.min(1,u)*3.14);s.sy=-.2+1.35*f;s.sx=-.16-.10*f;s.sz=-.02+.22*f;s.so=u>=1?0:1-ease((u-.72)/.28)}
    draw(s);
    if(flat){if(!s.cr)s.cr=s.t;if(!s.snapd&&s.t-s.cr>.2){s.snapd=true;shot()}}else s.cr=0}
  /* fluidité : baisse la définition si le téléphone peine, puis repasse à l'ancien affichage s'il ne suit toujours pas */
  function pace(ms,op){var s=st;if(ms>100||s.t<.5)return;s.n++;s.sum+=ms;if(s.n<40)return;var m=s.sum/s.n;s.n=0;s.sum=0;V3.ms=Math.round(m*10)/10;
    if(window.V3FORCE)return;if(m>22&&q>.5)q=Math.max(.5,q*.75);else if(m>45&&q<=.5&&++s.bad>=2)kill()}
  var V3=window.V3={ms:0,on:function(){return !!gl&&!dead},q:function(){return q},state:function(){return st},pause:function(){cancelAnimationFrame(raf);raf=0},one:function(){draw(st)},ready:function(){return !!gl&&ok()},poser:function(){if(!st)return;st.t=0;st.droit=1;st.p0=0;st.so=1;st.sx=st.sy=st.sz=st.pz=0}};
  function ok(){return !dead&&!window.V3OFF&&!S.set.lite&&!reduced()}
  function neuf(){return {t:0,ts:0,n:0,sum:0,bad:0,ang:.4,w:0,bx:-.2,by:0,rx:-.2,ry:0,vx:0,vy:0,mx:0,my:0,y:0,z:0,la:0,lb:0,lx:1,rc:[1,1,1],lab:[.28,.29,.34],glow:0,dim:0,so:0,sx:0,sy:-.6,sz:0,px:0,py:0,pz:0};}
  function start(){
    if(!ok()||!init())return;var op=document.getElementById('op'),pl=op&&op.querySelector('.pl');if(!pl||!reveal)return;
    var sl=op.querySelector('.slv span');skin(reveal.kind,sl?sl.textContent:'',op.classList.contains('secret'));
    st=neuf();try{habille(reveal.kind)}catch(e){}
    pl.insertBefore(cv,pl.firstChild);op.classList.add('g3');size();draw(st);cancelAnimationFrame(raf);raf=requestAnimationFrame(step)}
  if(typeof openPack==='function'){var oP=openPack;window.openPack=function(m){mode=m;return oP.apply(this,arguments)}}
  var oS=showOpening;window.showOpening=function(){var r=oS.apply(this,arguments);try{start()}catch(e){window.V3ERR=String(e&&e.message||e);kill()}return r};
  if(typeof shatter==='function'){var oB=shatter;window.shatter=function(){var r=oB.apply(this,arguments);try{var op=document.getElementById('op');if(op&&op.classList.contains('g3')&&snap&&snap.url&&!snap.used)op.querySelectorAll('.shards .shd .bvr').forEach(function(b){b.innerHTML='';b.style.background='url('+snap.url+') center/100% 100%'})}catch(e){}return r}}
  addEventListener('pointermove',function(e){if(!st||!raf)return;st.mx=(e.clientX/innerWidth-.5)*2;st.my=(e.clientY/innerHeight-.5)*2},{passive:true});
  /* préparation au calme, pour que le premier drop ne saccade pas */
  function warm(){if(window.WDLITE||!ok())return;(window.requestIdleCallback||function(f){setTimeout(f,1)})(function(){if(!init()||raf)return;try{skin('std','Vol. 01',false);st=neuf();st.so=1;draw(st);gl.finish()}catch(e){}})}
  setTimeout(warm,5000);
})();
