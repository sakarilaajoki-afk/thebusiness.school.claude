/* How a lesson runs: one lesson as a scroll story (home page, owner 28.11.2026).
   It replaces the "How a lesson runs" carousel (owner 22.11.2026). Plain JS, no libraries.

   The page template (x-dc on React, re-rendered every 2 s for the hero's live view) renders only a static
   section#lesson-story: its heading, a <noscript> link and an empty #ls-mount. This script waits for the
   mount (as howto.js does), builds the story inside it and runs it, so the template never touches it.

   The story: two canvases scrub JPEG frame sequences (clip A the teacher's laptop, C the classroom wall,
   E over the teacher's shoulder), real game screens sit on the laptop and wall screens (CSS matrix3d), and
   the firms are group photos on white. The home page opening shows the title, so this story
   starts as the teacher's hand opens the laptop (P0 below).

   Network: nothing is requested at page load. When the section comes within 1.5 screens the frames load in
   the story's own order (clip A, then C, then E) with the stills; the animation loop runs only while the
   section is on screen; scroll listeners are passive. A phone held upright gets the phone story (buildDeck): the
   same pinned scroll, one big thing at a time. Reduced motion, and a phone on its side, get the light version:
   the ten steps as cards in the page's own scroll.

   The group photos on white (firm-left.jpg, firm-top.jpg, firm-right.jpg) are stills from clips made in the owner's
   Canva Pro account, with the background lifted to white. */
(function(){
"use strict";

var V="20261128";                                  /* bump when an image changes: /assets is cached for a year */
var IMG="/assets/tbs-web/lesson-story/img/";
function src(name){return IMG+name+"?v="+V}
var TRIAL="/trial/", DEMO="https://play.thebusiness.school/demo/group-classroom/", MAP="/lesson-map/", GUIDES="/teacher-guides/", TASKS="/topic-tasks/";

/* The ten steps, shared by the story's captions and the light version. Game facts are checked against the
   game (bs-multiplayer); the carousel's nine steps are folded in, so nothing it said is lost.
   crop: the part of the 1600 x 900 screenshot the light version shows [x, y, width, height], so it can be read on a phone.
   links: [label, address, 1 when it leads to a PDF]. */
var STEPS=[
  {n:"01 · Start a lesson",h:"I'm a Teacher. Pick the class, the topic and the length.",
   pic:["live-setup-white.jpg"],alt:["The game's set-up page: class, topic and lesson length"],crop:[195,152,700,362],
   links:[["Teacher Demo",DEMO],["Lesson map and year plan",MAP,1]]},
  {n:"02 · Students join",h:"They type the PIN from the board on their own laptop or tablet.",
   pic:["live-lobby-white.jpg"],alt:["The lobby on the board: the Game PIN and the students who have joined"],crop:[256,24,1088,735]},
  {n:"03 · Firms",h:"The game makes firms of three or four and gives everyone a role.",
   pic:["firm-left.jpg"],alt:["A firm of four students at two desks, each on their own laptop"],white:1},
  {n:"04 · Pick your place",h:"Each firm votes where to open. Everyone votes. Most votes wins.",
   pic:["uk-g-reveal.jpg"],alt:["Pick your place: everyone in the firm has voted"],crop:[850,235,700,610]},
  {n:"05 · Decisions",h:"Staff, marketing, loans: every role has its own page. About three minutes, then decisions lock.",
   pic:["uk-g-staff.jpg"],alt:["The CEO's Staff page in Round 1"],crop:[376,155,604,495]},
  {n:"06 · Deals",h:"Everyone deals, face to face and on screen: buy, set a price, negotiate. In a B2B deal, one firm sells three or four vehicles to another at a price they agree.",
   pic:["uk-g-deal.jpg"],alt:["A deal on a student's screen: the classmate's price and the student's own offer"],crop:[400,225,750,650]},
  {n:"07 · Topic task",h:"Every round, the same task lands on every screen. One shared answer. Right answers pay the firm.",
   pic:["uk-g-topic-card.jpg"],alt:["A Cash flow task: one answer for the firm and who has agreed"],crop:[392,100,810,740],
   links:[["Topic tasks",TASKS],["Teacher guide for each lesson",GUIDES,1]]},
  {n:"08 · Teacher",h:"You follow every firm, live, from one screen. Pause and Stop are one click away.",
   pic:["live-teacher.jpg"],alt:["The teacher's live view: the task and each firm's answer"],crop:[37,566,789,250]},
  {n:"09 · Results",h:"Six final questions, then the final standings go up on the board.",
   pic:["live-podium.jpg"],alt:["The final standings on the board"],crop:[160,155,1280,540]},
  {n:"10 · Reports",h:"Every student downloads their own report. You download the class pack.",
   pic:["report-student-2.jpg","report-class-2.jpg"],alt:["A student's own report","The class report"],pair:1}
];
var END={n:"The Business School",h:"Bring your Business lessons to life."};

function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function linksHTML(s){return s.links?'<div class="ls-cta ls-small">'+s.links.map(function(l){return '<a href="'+l[1]+'">'+(l[2]?'<span class="ls-pdf">PDF</span> ':"")+esc(l[0])+'</a>'}).join("")+'</div>':""}
var ENDCTA='<div class="ls-cta"><a class="ls-pri" href="'+TRIAL+'">Request a trial</a><a href="'+DEMO+'">Try the Teacher Demo</a></div>';

var clamp=function(v,a,b){return v<a?a:v>b?b:v}, lerp=function(a,b,t){return a+(b-a)*t};
var ease=function(t){t=clamp(t,0,1);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
var seg=function(p,a,b){return clamp((p-a)/(b-a),0,1)};
var win=function(p,a,b,c,d){return seg(p,a,b)*(1-seg(p,c,d))};

/* The template's section around the mount (only read, never changed). */
function sectionOf(mount){return (mount.closest&&mount.closest("#lesson-story"))||mount}
/* Calls fn once when el is within 1.5 screens of the viewport. Returns a stop function. */
function whenNear(el,fn){
  if(!("IntersectionObserver" in window)){fn();return function(){}}
  var io=new IntersectionObserver(function(es){for(var i=0;i<es.length;i++)if(es[i].isIntersecting){io.disconnect();fn();return}},{rootMargin:"150% 0px 150% 0px"});
  io.observe(el);
  return function(){io.disconnect()};
}

/* ============================== shared by the pinned story and the phone story ============================== */
/* the laptop screen in the last frame of clip A (frame pixels, 1280 x 732) */
var QA=[[369.0,159.2],[745.1,95.4],[751.5,361.7],[388.6,451.8]];
/* ---------- rectangle-to-quad projection for CSS matrix3d ---------- */
function adj(m){return [m[4]*m[8]-m[5]*m[7],m[2]*m[7]-m[1]*m[8],m[1]*m[5]-m[2]*m[4],m[5]*m[6]-m[3]*m[8],m[0]*m[8]-m[2]*m[6],m[2]*m[3]-m[0]*m[5],m[3]*m[7]-m[4]*m[6],m[1]*m[6]-m[0]*m[7],m[0]*m[4]-m[1]*m[3]]}
function mm(a,b){var c=[];for(var i=0;i<3;i++)for(var j=0;j<3;j++){var s=0;for(var k=0;k<3;k++)s+=a[3*i+k]*b[3*k+j];c[3*i+j]=s}return c}
function mv(m,v){return [m[0]*v[0]+m[1]*v[1]+m[2]*v[2],m[3]*v[0]+m[4]*v[1]+m[5]*v[2],m[6]*v[0]+m[7]*v[1]+m[8]*v[2]]}
function basis(p){var m=[p[0][0],p[1][0],p[2][0],p[0][1],p[1][1],p[2][1],1,1,1];var v=mv(adj(m),[p[3][0],p[3][1],1]);return mm(m,[v[0],0,0,0,v[1],0,0,0,v[2]])}
function quadMatrix(q){var s=basis([[0,0],[1600,0],[0,900],[1600,900]]),d=basis([q[0],q[1],q[3],q[2]]),t=mm(d,adj(s));for(var i=0;i<9;i++)t[i]=t[i]/t[8];
  return "matrix3d("+[t[0],t[3],0,t[6],t[1],t[4],0,t[7],0,0,1,0,t[2],t[5],0,t[8]].map(function(n){return +n.toFixed(8)}).join(",")+")"}
function mixQ(a,b,t){return a.map(function(c,i){return [lerp(c[0],b[i][0],t),lerp(c[1],b[i][1],t)]})}
function rectQ(r){return [[r[0],r[1]],[r[0]+r[2],r[1]],[r[0]+r[2],r[1]+r[3]],[r[0],r[1]+r[3]]]}
/* the site's sticky header, in pixels */
function headerH(){
  var h=document.querySelector("#tbs-home > header")||document.querySelector("body header");
  if(!h)return 0;
  var pos=getComputedStyle(h).position;
  return pos==="sticky"||pos==="fixed"?Math.round(h.getBoundingClientRect().height):0;
}

/* ============================== the light version (reduced motion, and phones on their side) ==============================
   The ten steps as cards in the page's own scroll: no pinned stage, no frames, no blur. With `animate` each card
   fades in once as it comes on screen; reduced motion gets the cards still. */
/* one step's picture; a crop shows only that part of the screenshot and can be scaled about its middle */
function picHTML(s,extra){
  var c=s.crop, h='<div class="ls-pic'+(s.white?" ls-white":"")+(s.pair?" ls-pair":"")+(c?" ls-crop":"")+'"'+(c?' style="aspect-ratio:'+c[2]+'/'+c[3]+'"':"")+'>';
  s.pic.forEach(function(p,i){
    var size=s.pair?' width="900" height="1272"':s.white?' width="640" height="728"':' width="1600" height="900"';
    var cut=c?' style="width:'+(160000/c[2]).toFixed(2)+'%;left:'+(-100*c[0]/c[2]).toFixed(2)+'%;top:'+(-100*c[1]/c[3]).toFixed(2)+'%;transform-origin:'+(100*(c[0]+c[2]/2)/1600).toFixed(2)+'% '+(100*(c[1]+c[3]/2)/900).toFixed(2)+'%"':"";
    h+='<img data-src="'+p+'" alt="'+esc(s.alt[i])+'" decoding="async"'+size+cut+'>'});
  return h+(extra||"")+'</div>';
}
function loadPics(root){[].forEach.call(root.querySelectorAll("img[data-src]"),function(im){im.src=src(im.getAttribute("data-src"));im.removeAttribute("data-src")})}
var FINHTML='<div class="ls-fin"><div class="ls-t1">The Business School</div><div class="ls-t2">simulation</div><p>'+esc(END.h)+'</p>'+ENDCTA+'</div>';

function buildStill(mount,animate){
  var root=document.createElement("div"), h='<div class="ls-static"><ol class="ls-steps">';
  root.className="ls-story ls-still"+(animate?" ls-anim":"");
  STEPS.forEach(function(s){h+='<li class="ls-step">'+picHTML(s)+'<div class="ls-txt"><div class="ls-n">'+esc(s.n)+'</div><h3>'+esc(s.h)+'</h3>'+linksHTML(s)+'</div></li>'});
  h+='</ol>'+FINHTML+'</div>';
  root.innerHTML=h;
  mount.appendChild(root);
  var stop=whenNear(sectionOf(mount),function(){loadPics(root)});
  var io=null, cards=[].slice.call(root.querySelectorAll(".ls-step,.ls-fin"));
  if(animate&&"IntersectionObserver" in window){
    io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add("ls-in");io.unobserve(e.target)}})},{rootMargin:"0px 0px -6% 0px",threshold:.08});
    cards.forEach(function(c){io.observe(c)});
  }else cards.forEach(function(c){c.classList.add("ls-in")});
  return {root:root,stop:function(){stop();if(io)io.disconnect();if(root.parentNode)root.parentNode.removeChild(root)}};
}

/* ============================== the phone story ==============================
   Phones held upright (owner 29.11.2026: keep the scroll, but clear and without lag). The stage is pinned and
   scrolling does one thing at a time: the laptop opens, the game's start page lights up on its screen, then each
   of the ten steps rises as one big card over the last. Only transforms and opacity change, one small canvas is
   redrawn when the laptop frame changes, and nothing runs between scroll events. */
function buildDeck(mount){
  var N=STEPS.length, A=1.55, TOTAL=A+N+.25, PER=64; /* in steps: the laptop's share and the whole track; PER is the scrolling for one step, in % of the screen */
  var NF=30, FIRM=2, ROLES=[["Oliver","CEO","left:4%;top:3%"],["Amelia","Finance","right:4%;top:3%"],["Grace","Sales &amp; Marketing","left:3%;top:46%"],["Jack","Operations","right:3%;top:58%"]];
  var easeOut=function(t){t=clamp(t,0,1);return 1-Math.pow(1-t,3)};
  var root=document.createElement("div"), h;
  root.className="ls-story ls-deck";
  h='<div class="ls-dtrack"><div class="ls-dstage">'+
    '<div class="ls-dlap" aria-hidden="true"><canvas class="ls-dfilm"></canvas>'+
      '<div class="ls-dscreen"><img data-src="live-entry-white.jpg" alt="" decoding="async" width="1600" height="900"><div class="ls-dring"></div><div class="ls-dtap"></div></div></div>'+
    '<ol class="ls-dcards">';
  STEPS.forEach(function(s,i){
    var chips=i===FIRM?ROLES.map(function(r){return '<span class="ls-drole" style="'+r[2]+'">'+r[0]+' · <i>'+r[1]+'</i></span>'}).join(""):"";
    h+='<li class="ls-dcard">'+picHTML(s,chips)+'<div class="ls-txt"><div class="ls-n">'+esc(s.n)+'</div><h3>'+esc(s.h)+'</h3>'+linksHTML(s)+'</div></li>'});
  h+='<li class="ls-dcard ls-dend" id="ls-end">'+FINHTML+'</li></ol>'+
    '<div class="ls-hud ls-on"><div class="ls-l"><span class="ls-live">Live</span></div><div class="ls-r"><span class="ls-beat"></span><a class="ls-skip" href="#ls-end">Skip</a></div></div>'+
    '<div class="ls-prog ls-on" aria-hidden="true"></div>'+
  '</div></div>';
  root.innerHTML=h;
  mount.appendChild(root);

  var q1=function(c){return root.querySelector(c)}, qa=function(c){return [].slice.call(root.querySelectorAll(c))};
  var track=q1(".ls-dtrack"), stage=q1(".ls-dstage"), lap=q1(".ls-dlap"), film=q1(".ls-dfilm"), ctx=film.getContext("2d"), screen=q1(".ls-dscreen"), ring=q1(".ls-dring"), tap=q1(".ls-dtap");
  var cards=qa(".ls-dcard"), beat=q1(".ls-beat"), prog=q1(".ls-prog"), roles=qa(".ls-drole"), pair=qa(".ls-pair img");
  var pics=cards.map(function(c){return [].slice.call(c.querySelectorAll(".ls-crop img"))});
  var frames=[], VW=0, VH=0, HH=-1, DPR=1, fit=[], top=[], on=[], L={s:1,dx:0,dy:0,c:[0,0]}, lastF=-1, raf=0, alive=true, tapped=false, lastBeat=null;
  var svh=window.CSS&&CSS.supports&&CSS.supports("height","1svh")?"svh":"vh";
  track.style.height="calc("+(TOTAL*PER).toFixed(0)+svh+" + 100"+svh+" - var(--ls-hh))";

  function measure(){
    var hh=headerH(); if(hh!==HH){HH=hh;root.style.setProperty("--ls-hh",HH+"px")}
    VW=stage.clientWidth; VH=stage.clientHeight;
    DPR=Math.min(2,window.devicePixelRatio||1); film.width=Math.round(VW*DPR); film.height=Math.round(VH*DPR); lastF=-1;
    /* the laptop across the phone's width, and its screen's four corners on the stage */
    var s=VW*1.02/740, dx=VW/2-650*s, dy=VH*.36-370*s, q=QA.map(function(c){return [dx+c[0]*s,dy+c[1]*s]});
    L={s:s,dx:dx,dy:dy,c:[(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2]};
    screen.style.transform=quadMatrix(q);
    lap.style.transformOrigin=L.c[0].toFixed(1)+"px "+L.c[1].toFixed(1)+"px";
    /* every card fits between the top bar and the bottom of the stage */
    var room=VH-52-14;
    cards.forEach(function(c,i){var ch=c.offsetHeight||1;fit[i]=Math.min(1,room/ch);top[i]=52+Math.max(0,room-ch*fit[i])*.42;on[i]=null});
    schedule();
  }
  function ready(im){return im&&im.complete&&im.naturalWidth}
  function draw(fi){
    var im=frames[fi], d, g, y0, hF, f;
    for(d=1;!ready(im)&&d<NF;d++)im=ready(frames[fi-d])?frames[fi-d]:frames[fi+d];
    if(!ready(im))return false;
    ctx.setTransform(DPR,0,0,DPR,0,0); ctx.fillStyle="#fff"; ctx.fillRect(0,0,VW,VH);
    ctx.drawImage(im,L.dx,L.dy,1280*L.s,732*L.s);
    y0=L.dy; hF=732*L.s; f=hF*.16; /* the clip's top and bottom edges soften into the white page */
    g=ctx.createLinearGradient(0,y0,0,y0+f); g.addColorStop(0,"#fff"); g.addColorStop(1,"rgba(255,255,255,0)"); ctx.fillStyle=g; ctx.fillRect(0,y0-1,VW,f+1);
    g=ctx.createLinearGradient(0,y0+hF,0,y0+hF-f); g.addColorStop(0,"#fff"); g.addColorStop(1,"rgba(255,255,255,0)"); ctx.fillStyle=g; ctx.fillRect(0,y0+hF-f,VW,f+1);
    return true;
  }
  function render(){
    raf=0; if(!alive)return;
    var r=track.getBoundingClientRect();
    if(r.bottom<-VH||r.top>2*VH)return; /* far from the screen */
    var S=clamp((HH-r.top)/Math.max(1,r.height-VH),0,1), pos=S*TOTAL, i, j;
    prog.style.transform="scaleX("+S.toFixed(4)+")";
    /* the laptop opens, comes closer, the start page lights up, a tap on "I'm a Teacher" */
    var lapO=1-seg(pos,A-.35,A-.02);
    if(lapO>0){
      var fi=Math.round(seg(pos,0,.76)*(NF-1)); if(fi!==lastF&&draw(fi))lastF=fi;
      var z=ease(seg(pos,.55,.92)), go=pos>=.95;
      lap.style.transform="translate3d("+((VW*.54-L.c[0])*z).toFixed(1)+"px,"+((VH*.34-L.c[1])*z).toFixed(1)+"px,0) scale("+(1+.5*z).toFixed(4)+")";
      screen.style.opacity=seg(pos,.72,.84).toFixed(3);
      ring.style.opacity=go?"1":"0";
      if(go!==tapped){tapped=go;if(go){tap.classList.remove("ls-go");void tap.offsetWidth;tap.classList.add("ls-go")}}
    }
    lap.style.opacity=lapO.toFixed(3);
    /* the cards: each rises from below, rests, then sinks a little as the next one covers it */
    for(i=0;i<cards.length;i++){
      var d=pos-(A+i), c=cards[i], last=i===cards.length-1;
      if(d<=-.5||(!last&&d>=1)){if(on[i]!==0){on[i]=0;c.style.opacity="0";c.classList.remove("ls-on")}continue}
      var rise=1-easeOut(seg(d,-.5,0)), cov=last?0:ease(seg(d,.5,1));
      c.style.transform="translate3d(0,"+(top[i]+rise*(VH-top[i]+24)-14*cov).toFixed(1)+"px,0) scale("+(fit[i]*(1-.06*cov)).toFixed(4)+")";
      c.style.opacity=(1-cov).toFixed(3);
      if(on[i]!==1){on[i]=1;c.classList.add("ls-on")}
      var k=1.1-.1*easeOut(seg(d,-.5,.15))+.03*seg(d,.15,1); /* the picture settles into its crop, then drifts closer */
      for(j=0;j<pics[i].length;j++)pics[i][j].style.transform="scale("+k.toFixed(4)+")";
      if(i===FIRM)for(j=0;j<roles.length;j++){var o=seg(d,-.34+j*.1,-.24+j*.1);roles[j].style.opacity=o.toFixed(3);roles[j].style.transform="translate3d(0,"+((1-o)*8).toFixed(1)+"px,0)"}
      if(i===N-1&&pair.length===2){var e=1-easeOut(seg(d,-.4,.2));
        pair[0].style.transform="translate3d("+(-26*e).toFixed(1)+"px,"+(18*e).toFixed(1)+"px,0) rotate("+(-4*e).toFixed(2)+"deg)";
        pair[1].style.transform="translate3d("+(26*e).toFixed(1)+"px,"+(18*e).toFixed(1)+"px,0) rotate("+(4*e).toFixed(2)+"deg)"}
    }
    var b=Math.floor(pos-A+.3), txt=b>=0&&b<N?("0"+(b+1)).slice(-2)+" / "+N:"";
    if(txt!==lastBeat){lastBeat=txt;beat.textContent=txt}
  }
  function schedule(){if(!raf&&alive)raf=requestAnimationFrame(render)}
  /* where the page must be for step i to rest on the stage (i = N is the end) */
  function scrollToStep(i){var r=track.getBoundingClientRect(),y=Math.round(window.pageYOffset+r.top-HH+(r.height-VH)*clamp((A+i+.08)/TOTAL,0,1));
    try{window.scrollTo({top:y,behavior:"instant"})}catch(e){window.scrollTo(0,y)}} /* at once: a glide would flick through every card on the way */
  function onSkip(e){e.preventDefault();scrollToStep(N)}
  function onFocus(e){var c=e.target.closest&&e.target.closest(".ls-dcard");if(c&&!c.classList.contains("ls-on"))scrollToStep(cards.indexOf(c))} /* a link reached with the keyboard brings its card up */
  var resizeRaf=0; function onResize(){if(!resizeRaf)resizeRaf=requestAnimationFrame(function(){resizeRaf=0;if(alive)measure()})}
  q1(".ls-skip").addEventListener("click",onSkip);
  root.addEventListener("focusin",onFocus);
  window.addEventListener("scroll",schedule,{passive:true});
  window.addEventListener("resize",onResize);
  var stop=whenNear(sectionOf(mount),function(){
    loadPics(root);
    [].forEach.call(root.querySelectorAll(".ls-dcard img"),function(im){im.addEventListener("load",onResize)}); /* a card's height is known once its picture is in */
    for(var i=0;i<NF;i++){var im=new Image();im.decoding="async";im.onload=function(){lastF=-1;schedule()};im.src=src("am/am"+("0"+(i+1)).slice(-2)+".jpg");frames[i]=im}
  });
  measure();
  return {root:root,stop:function(){alive=false;stop();if(raf)cancelAnimationFrame(raf);if(resizeRaf)cancelAnimationFrame(resizeRaf);window.removeEventListener("scroll",schedule);window.removeEventListener("resize",onResize);if(root.parentNode)root.parentNode.removeChild(root)}};
}

/* ============================== the story ============================== */
function storyHTML(){
  var caps="";
  STEPS.forEach(function(s){caps+='<div class="ls-cap"><div class="ls-n">'+esc(s.n)+'</div><h3>'+esc(s.h)+'</h3>'+linksHTML(s)+'</div>'});
  caps+='<div class="ls-cap ls-end" id="ls-end"><div class="ls-n">'+esc(END.n)+'</div><h3>'+esc(END.h)+'</h3>'+ENDCTA+'</div>';
  caps=caps.replace(/<a /g,'<a tabindex="-1" '); /* a caption's links can be tabbed to while it is on screen (render) */
  function shot(id,file,extra,style){return '<div class="ls-shot"'+(id?' id="ls-'+id+'"':"")+(style?' style="'+style+'"':"")+'><img data-src="'+file+'" alt="" decoding="async">'+(extra||"")+'</div>'}
  function card(id,who,page,file,ring){return '<div class="ls-card" id="ls-'+id+'" aria-hidden="true"><div class="ls-bar"><span>'+who+'</span><em>'+page+'</em></div><div class="ls-view">'+shot("",file,ring?'<div class="ls-ring" style="'+ring+'"></div>':"")+'</div></div>'}
  var P='<div class="ls-p" ';
  return ''+
  '<div class="ls-track" id="ls-track">'+
  '<div class="ls-stage" id="ls-stage">'+
    '<canvas class="ls-film" id="ls-film" aria-hidden="true"></canvas>'+
    '<canvas class="ls-film" id="ls-film2" aria-hidden="true"></canvas>'+
    '<img class="ls-grp" id="ls-gL" data-src="firm-left.jpg" width="640" height="728" alt="A firm of four students at two desks, each on their own laptop" decoding="async">'+
    '<img class="ls-grp" id="ls-gT" data-src="firm-top.jpg" width="640" height="684" alt="A second firm of four students talking it through" decoding="async">'+
    '<img class="ls-grp" id="ls-gR" data-src="firm-right.jpg" width="640" height="742" alt="A third firm of four students, each on their own laptop" decoding="async">'+
    '<svg class="ls-links" id="ls-links" aria-hidden="true"></svg>'+
    '<div class="ls-layer" id="ls-marks" aria-hidden="true">'+
      '<div class="ls-bracket" id="ls-bL"></div><div class="ls-bracket" id="ls-bT"></div><div class="ls-bracket" id="ls-bR"></div>'+
      '<div class="ls-tag ls-new" id="ls-tL"><b>New firm</b></div>'+
      '<div class="ls-tag" id="ls-tT"><b>Ironside Machinery</b></div>'+
      '<div class="ls-tag ls-new" id="ls-tR"><b>New firm</b></div>'+
      '<div class="ls-chip ls-lt" id="ls-r0">Oliver · <i>CEO</i></div>'+
      '<div class="ls-chip ls-rt" id="ls-r1">Amelia · <i>Finance</i></div>'+
      '<div class="ls-chip ls-lt" id="ls-r2">Grace · <i>Sales &amp; Marketing</i></div>'+
      '<div class="ls-chip ls-rt" id="ls-r3">Jack · <i>Operations</i></div>'+
      '<div class="ls-item" id="ls-i0">EV city car · <i>£11,500</i></div>'+
      '<div class="ls-item" id="ls-i1">Quad bike</div>'+
      '<div class="ls-item" id="ls-i2">3 × E-van</div>'+
    '</div>'+
    '<div class="ls-layer" id="ls-pings" aria-hidden="true"></div>'+
    /* four role pages, one firm */
    card("d0","Chloe · Finance","Investments","uk-g-investments.jpg","left:732px;top:316px;width:505px;height:67px")+
    card("d1","Noah · CEO","Staff","uk-g-staff.jpg","left:579px;top:340px;width:376px;height:70px")+
    card("d2","Leo · Operations","Seasonal stock","uk-g-seasonal.jpg","left:716px;top:518px;width:62px;height:64px")+
    card("d3","Ava · Sales &amp; Marketing","Marketing","uk-g-marketing.jpg","left:579px;top:340px;width:376px;height:70px")+
    /* a deal between firms */
    card("cDeal","Ironside Machinery · Mia's screen","Deal","uk-g-deal.jpg","")+
    /* the teacher's laptop: start page, set up, then the lobby on the board */
    '<div class="ls-scr" id="ls-sStart" aria-hidden="true">'+
      shot("sEntry","live-entry-white.jpg",P+'id="ls-eCard" style="left:229px;top:410px;width:373px;height:250px;background:transparent;border:4px solid #0e8a7c;opacity:0"></div>')+
      shot("sSetup","live-setup-white.jpg",
        P+'id="ls-uTopic" style="left:206px;top:299px;width:337px;height:72px;background:transparent;border:4px solid #0e8a7c;opacity:0"></div>'+
        P+'id="ls-uBtn" style="left:210px;top:670px;width:670px;height:66px;background:#0e8a7c;color:#fff;font:700 17px/66px var(--ls-f);text-align:center;opacity:0">Create session &amp; show PIN →</div>',"opacity:0")+
      shot("sLobby","live-lobby-white.jpg",
        P+'id="ls-lCount" style="left:436px;top:181px;width:200px;height:26px;background:#fff;color:#6c757d;font:400 13px/26px var(--ls-f);padding-left:4px">0 students joined</div>'+
        '<div id="ls-lChips"></div>'+
        P+'id="ls-lFoot" style="left:300px;top:605px;width:1000px;height:147px;background:#fff"></div>'+
        P+'id="ls-lPress" style="left:304px;top:641px;width:992px;height:74px;background:rgba(0,0,0,.18);opacity:0"></div>',"opacity:0")+
      '<div class="ls-cursor" id="ls-cur"><svg viewBox="0 0 22 28"><path d="M2 2 L2 23 L7.5 17.5 L11.5 26 L15 24.5 L11 16 L19 16 Z" fill="#0f172a" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg></div>'+
    '</div>'+
    /* Pick your place, on one student's laptop */
    '<div class="ls-scr" id="ls-sPlace" aria-hidden="true">'+
      shot("","uk-g-place.jpg",
        P+'id="ls-pVoted" style="left:876px;top:273px;width:130px;height:30px;font:700 18px/30px var(--ls-f)">0 of 4 voted</div>'+
        '<div class="ls-ring" id="ls-pVote" style="left:1068px;top:736px;width:259px;height:88px"></div>')+
      shot("sReveal","uk-g-reveal.jpg","","opacity:0")+
    '</div>'+
    /* the real topic task */
    '<div class="ls-scr" id="ls-sTopic" aria-hidden="true">'+
      shot("","uk-g-topic-card.jpg",
        P+'id="ls-pTimer" style="left:704px;top:6px;width:96px;height:46px;font:700 32px/46px var(--ls-f);padding-left:6px">1:30</div>'+
        P+'id="ls-pType" style="left:985px;top:703px;width:166px;height:60px;font:600 31px/60px var(--ls-f);padding-left:8px;opacity:0"></div>'+
        P+'id="ls-k0" style="left:1499px;top:268px;width:38px;height:30px;font:800 26px/30px var(--ls-f);color:#0e8a7c;text-align:center;opacity:0">✓</div>'+
        P+'id="ls-k1" style="left:1499px;top:371px;width:38px;height:30px;font:800 26px/30px var(--ls-f);color:#0e8a7c;text-align:center;opacity:0">✓</div>'+
        P+'id="ls-k2" style="left:1499px;top:475px;width:38px;height:30px;font:800 26px/30px var(--ls-f);color:#0e8a7c;text-align:center;opacity:0">✓</div>'+
        P+'id="ls-k3" style="left:1499px;top:578px;width:38px;height:30px;font:800 26px/30px var(--ls-f);color:#0e8a7c;text-align:center;opacity:0">✓</div>'+
        P+'id="ls-pCount" style="left:1238px;top:668px;width:310px;height:56px;font:700 35px/56px var(--ls-f);text-align:center;opacity:0">0 of 4 agreed</div>'+
        P+'id="ls-pAgree" style="left:1248px;top:734px;width:141px;height:75px;font:700 24px/75px var(--ls-f);text-align:center;background:#0e8a7c;color:#fff;opacity:0">Agreed ✓</div>'+
        '<div class="ls-res" id="ls-pRes">'+
          '<div class="ls-big">✓ Deal won</div>'+
          '<div class="ls-plus">+£6,000</div>'+
          '<div class="ls-learn">£5,400 profit, but £50,100 is out of your cash for 30 days.</div>'+
          '<div class="ls-back" id="ls-pBack">Back to Do now · 6</div>'+
        '</div>')+
    '</div>'+
    /* the teacher's live view */
    '<div class="ls-scr" id="ls-sTeach" aria-hidden="true">'+shot("","live-teacher.jpg")+'</div>'+
    /* the lesson's end: the podium on the board, the reports, the teacher's laptop */
    '<div class="ls-scr" id="ls-sPod" aria-hidden="true">'+shot("","live-podium.jpg",'<div class="ls-ring" id="ls-podRing" style="left:1268px;top:28px;width:167px;height:68px"></div>')+'</div>'+
    '<div class="ls-scr" id="ls-sEnd" aria-hidden="true">'+shot("","live-podium.jpg")+'</div>'+
    '<div class="ls-sheet" id="ls-rep1" aria-hidden="true"><img data-src="report-student-2.jpg" alt="" decoding="async"></div>'+
    '<div class="ls-sheet" id="ls-rep2" aria-hidden="true"><img data-src="report-class-2.jpg" alt="" decoding="async"></div>'+
    '<div class="ls-sheetLab" id="ls-lab1" aria-hidden="true">Every student · <b>Download my report</b></div>'+
    '<div class="ls-sheetLab" id="ls-lab2" aria-hidden="true">Teacher · <b>Class report</b></div>'+
    '<div class="ls-endT" id="ls-endT" aria-hidden="true"><div class="ls-t1">The Business School</div><div class="ls-t2">simulation</div></div>'+
    '<div class="ls-hud" id="ls-hud">'+
      '<div class="ls-l"><span class="ls-live">Live</span><span class="ls-phase" id="ls-phase"></span></div>'+
      '<div class="ls-r"><span class="ls-ff" id="ls-ff">▶▶ ×8</span><span class="ls-beat" id="ls-beat"></span><a class="ls-skip" href="#ls-end" id="ls-skip">Skip</a></div>'+
    '</div>'+
    '<div class="ls-prog" id="ls-prog" aria-hidden="true"></div>'+
    '<div class="ls-caps" id="ls-caps">'+caps+'</div>'+
  '</div>'+
  '</div>';
}

function buildStory(mount){
  var root=document.createElement("div");
  root.className="ls-story";
  root.innerHTML=storyHTML();
  mount.appendChild(root);

  var $=function(id){return document.getElementById("ls-"+id)};
  var stage=$("stage"), track=$("track"), links=$("links"), hud=$("hud"), prog=$("prog"), skip=$("skip"), NS="http://www.w3.org/2000/svg";

  /* ---------- small writers that skip a write when nothing changed ---------- */
  function show(el,o){var v=o<.001?"0":o.toFixed(3);if(el.__o!==v){el.style.opacity=v;el.__o=v}}
  function at(el,x,y){var l=x.toFixed(1)+"px",t=y.toFixed(1)+"px";if(el.__l!==l){el.style.left=l;el.__l=l}if(el.__t!==t){el.style.top=t;el.__t=t}}
  function size(el,w,h){if(w!=null&&el.__w!==w){el.style.width=w;el.__w=w}if(h!=null&&el.__h!==h){el.style.height=h;el.__h=h}}
  function setT(el,v){if(el.__tr!==v){el.style.transform=v;el.__tr=v}}
  function setF(el,v){if(el.__f!==v){el.style.filter=v;el.__f=v}}
  function setBS(el,v){if(el.__bs!==v){el.style.boxShadow=v;el.__bs=v}}
  function setText(el,v){if(el.__x!==v){el.textContent=v;el.__x=v}}
  function setHTML(el,v){if(el.__hm!==v){el.innerHTML=v;el.__hm=v}}
  function setAttr(el,k,v){var c="__a"+k;if(el[c]!==v){el.setAttribute(k,v);el[c]=v}}
  function toggle(el,c,on){on=!!on;if(el["__c"+c]!==on){el.classList.toggle(c,on);el["__c"+c]=on}}

  /* ---------- the three clips, as frames scrubbed by scroll ---------- */
  function pad(n){return ("00"+n).slice(-3)}
  var VA={n:79,dir:"a/a",w:1280,h:732,imgs:[]}, VE={n:6,dir:"f/f",w:1280,h:732,imgs:[]}, VC={n:53,dir:"c/c",w:1280,h:732,imgs:[]};
  function load(v,done){var left=v.n;for(var i=0;i<v.n;i++){var im=new Image();im.decoding="async";if(v===VA&&i===0)im.fetchPriority="high";im.onload=im.onerror=function(){dirty=true;if(--left===0&&done)done()};im.src=src(v.dir+pad(i+1)+".jpg");v.imgs[i]=im}}
  function frame(v,i){i=clamp(Math.round(i),0,v.n-1);for(var d=0;d<v.n;d++){var a=v.imgs[i-d],b=v.imgs[i+d];if(a&&a.complete&&a.naturalWidth)return a;if(b&&b.complete&&b.naturalWidth)return b}return null}
  var QA=[[369.0,159.2],[745.1,95.4],[751.5,361.7],[388.6,451.8]];
  /* the teacher's laptop screen seen from the front in clip E (frame pixels) */
  var QE=[[334.3,54.3],[941.9,54.3],[941.9,409.5],[334.3,409.5]];
  /* the wall display in clip C (frame pixels) and where the students sit (for the join ticks) */
  var QC=[[446.8,46],[802.2,46],[798.7,251],[450.3,251]], HC=[[410,400],[770,420],[497,338],[737,325],[517,300],[700,272],[545,290],[162,298],[25,282],[1083,298],[1218,325],[1250,288]];

  /* ---------- the three firms on white (photo pixels; f is the size the photo is shown at) ---------- */
  var G={
    L:{el:$("gL"),w:640,h:728,f:.9,heads:[[165,65],[495,85],[100,215],[505,195]],tag:[320,40],
       screen:[[204.5,214.5],[290.5,245.5],[275.5,324],[190.5,289]],toT:[540,120],toR:[615,400]},
    T:{el:$("gT"),w:640,h:684,f:.9,tag:[320,40],lead:[118,95],toL:[130,520],toR:[510,520]},
    R:{el:$("gR"),w:640,h:742,f:.9,heads:[[195,55],[488,65],[108,245],[510,290]],tag:[320,48],
       screen:[[333.5,299.5],[430.5,248.5],[443.5,315.5],[349.5,367]],toT:[150,150],toL:[35,370]}
  };
  function centre(q){return [(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2]}
  G.L.sc=centre(G.L.screen); G.R.sc=centre(G.R.screen);

  /* firm positions in a 1600 x 900 canvas (wide) or 900 x 1250 (tall): [x, y, scale, opacity] */
  var KW=[
    {p:0,    L:[430,490,.94,0], T:[800,600,.55,0], R:[1170,490,.94,0]},
    {p:.27,  L:[430,490,.94,0], T:[800,600,.55,0], R:[1170,490,.94,0]},
    {p:.284, L:[430,470,1.0,1], T:[800,600,.55,0], R:[1170,470,1.0,1]},
    {p:.296, L:[430,470,1.0,1], T:[800,600,.55,0], R:[1170,470,1.0,1]},
    {p:.31,  L:[800,470,1.15,1],T:[800,600,.55,0], R:[1860,520,.9,0]},
    {p:.405, L:[800,470,1.15,1],T:[800,600,.55,0], R:[1860,520,.9,0]},
    {p:.425, L:[-260,520,.9,0], T:[800,600,.55,0], R:[800,470,.86,1]},
    {p:.515, L:[-260,520,.9,0], T:[800,600,.55,0], R:[800,470,.86,1]},
    {p:.54,  L:[415,650,.74,1], T:[800,262,.74,1], R:[1185,646,.74,1]},
    {p:1,    L:[415,650,.74,1], T:[800,262,.74,1], R:[1185,646,.74,1]}
  ];
  var KT=[
    {p:0,    L:[450,330,.86,0], T:[450,600,.6,0],  R:[450,900,.86,0]},
    {p:.27,  L:[450,330,.86,0], T:[450,600,.6,0],  R:[450,900,.86,0]},
    {p:.284, L:[450,318,.9,1],  T:[450,600,.6,0],  R:[450,915,.9,1]},
    {p:.296, L:[450,318,.9,1],  T:[450,600,.6,0],  R:[450,915,.9,1]},
    {p:.31,  L:[450,430,1.25,1],T:[450,600,.6,0],  R:[1320,880,.9,0]},
    {p:.405, L:[450,430,1.25,1],T:[450,600,.6,0],  R:[1320,880,.9,0]},
    {p:.425, L:[-420,320,.9,0], T:[450,600,.6,0],  R:[450,300,.86,1]},
    {p:.515, L:[-420,320,.9,0], T:[450,600,.6,0],  R:[450,300,.86,1]},
    {p:.54,  L:[232,830,.66,1], T:[450,322,.86,1], R:[668,830,.66,1]},
    {p:1,    L:[232,830,.66,1], T:[450,322,.86,1], R:[668,830,.66,1]}
  ];
  function frameAt(K,p,name){
    for(var i=0;i<K.length-1;i++){var a=K[i],b=K[i+1]; if(p<=b.p){var t=ease((p-a.p)/Math.max(1e-6,b.p-a.p)); return a[name].map(function(v,j){return lerp(v,b[name][j],t)});}}
    return K[K.length-1][name].slice();
  }


  /* ---------- svg lines ---------- */
  function line(stroke,w,dash){var e=document.createElementNS(NS,"path");e.setAttribute("fill","none");e.setAttribute("stroke",stroke);e.setAttribute("stroke-width",w);if(dash)e.setAttribute("stroke-dasharray",dash);e.setAttribute("opacity","0");links.appendChild(e);return e}
  var roleLines=[0,1,2,3].map(function(){return line("#0e2038",1)}), decLines=[0,1,2,3].map(function(){return line("#0e2038",1,"3 4")});
  var leadDeal=line("#0e2038",1,"3 4"), arcs=[0,1,2].map(function(){var l=line("#0a6b73",2,"7 9");l.setAttribute("stroke-linecap","square");return l});
  function setLine(l,a,b,o){if(o<.001){setAttr(l,"opacity","0");return}setAttr(l,"d","M"+a[0].toFixed(1)+" "+a[1].toFixed(1)+" L"+b[0].toFixed(1)+" "+b[1].toFixed(1));setAttr(l,"opacity",o.toFixed(3))}

  /* ---------- ticks for the twelve students as they join ---------- */
  var PING=[["L",0],["L",1],["L",2],["L",3],["T",0],["T",1],["T",2],["T",3],["R",0],["R",1],["R",2],["R",3]].map(function(a){var e=document.createElement("div");e.className="ls-ping";e.textContent="✓";$("pings").appendChild(e);return {g:a[0],i:a[1],el:e}});
  /* lobby chips: the real chip boxes, hidden until each student joins */
  /* one cover for each of the 24 names on the lobby screen (screen pixels: left, top, width) */
  var CHIPS=[[314,226.7,192.8],[508.8,226.7,192.8],[703.6,226.7,192.8],[898.4,226.7,192.8],[1093.2,226.7,192.8],[314,265.9,192.8],[508.8,265.9,192.8],[703.6,265.9,192.8],[898.4,265.9,192.8],[1093.2,265.9,192.8],[314,305.2,192.8],[508.8,305.2,192.8],[703.6,305.2,192.8],[898.4,305.2,192.8],[1093.2,305.2,192.8],[314,344.4,192.8],[508.8,344.4,192.8],[703.6,344.4,192.8],[898.4,344.4,192.8],[1093.2,344.4,192.8],[314,383.7,192.8],[508.8,383.7,192.8],[703.6,383.7,192.8],[898.4,383.7,192.8]];
  CHIPS.forEach(function(c){var d=document.createElement("div");d.className="ls-p";d.style.cssText="left:"+c[0]+"px;top:"+c[1]+"px;width:"+c[2]+"px;height:41px;background:#f4f6f9";$("lChips").appendChild(d);c.el=d});

  /* ---------- where the story starts on this page ----------
     The story used to open with its own title and BOOM (p 0 to .045). The home page opening shows those, so
     here it starts as the teacher's hand opens the laptop: S, this track's 0 to 1, maps onto the story's own
     timeline P from P0. Every later beat keeps its timing. The track is 900vh long (story.css): a little under
     one screen of scrolling for each of the ten steps (owner 29.11.2026: not too long). */
  var P0=.0375;

  var VW=0,VH=0,TALL=false,U=1,OX=0,OY=0,DPR=1,HH=0,S=0,ST=0,lastNow=0,pinned=false,T0=performance.now();
  var near=false, raf=0, dirty=true, lastS=-1, lastPin=null, animating=false, quiet=false, alive=true;
  function makeFilm(el){return {el:el,ctx:el.getContext("2d"),last:""}}
  var F1=makeFilm($("film")), F2=makeFilm($("film2"));
  var caps=[].slice.call(root.querySelectorAll(".ls-cap")), capTop=[], chipW=[0,0,0,0];
  var CARDS=["d0","d1","d2","d3","cDeal"].map(function(id){var c=$(id);c.__view=c.querySelector(".ls-view");c.__shot=c.querySelector(".ls-shot");c.__bar=26;return c});
  var RINGS=[].slice.call(root.querySelectorAll(".ls-card .ls-ring"));
  var endPri=$("end").querySelector("a");
  ["sStart","sTeach","sPod","sEnd"].forEach(function(id){setBS($(id),"none")});

  function updateHH(){var hh=headerH();if(hh!==HH){HH=hh;root.style.setProperty("--ls-hh",HH+"px")}}
  function measure(){
    updateHH();
    VW=stage.clientWidth; VH=stage.clientHeight; TALL=VW/VH<.9;
    if(!TALL){U=Math.min(VW/1600,(VH-40)/900);OX=(VW-1600*U)/2;OY=(VH-900*U)/2+10}
    else{U=Math.min(VW/900,(VH-230)/1250);OX=(VW-900*U)/2;OY=54}
    setAttr(links,"viewBox","0 0 "+VW+" "+VH);
    var d=Math.min(2,window.devicePixelRatio||1);
    if(d!==DPR||F1.el.width!==Math.round(VW*d)||F1.el.height!==Math.round(VH*d)){DPR=d;[F1,F2].forEach(function(F){F.el.width=Math.round(VW*DPR);F.el.height=Math.round(VH*DPR);F.last=""})}
    var st=stage.getBoundingClientRect().top;
    caps.forEach(function(c,i){capTop[i]=c.getBoundingClientRect().top-st-(c.classList.contains("ls-on")?0:12)});
    for(var i=0;i<4;i++)chipW[i]=$("r"+i).offsetWidth||0;
    CARDS.forEach(function(c){c.__bar=c.querySelector(".ls-bar").offsetHeight||26});
    dirty=true;
  }
  /* S from the track: the stage is pinned while the track's top is above the header's bottom
     and its bottom below the stage's bottom. */
  /* ST is where the page is; S, what the story shows, follows it smoothly (see loop), so a mouse wheel's
     steps and a quick flick read as one movement. snap makes S jump there at once. */
  function readProgress(snap){
    var r=track.getBoundingClientRect(), raw=(HH-r.top)/Math.max(1,r.height-VH);
    ST=clamp(raw,0,1); pinned=raw>0&&raw<1; if(snap)S=ST;
  }

  /* a screen rectangle that ends above the caption of beat c */
  function fitAbove(c){var top=(capTop[c]||VH-150), avail=top-62-16, w=TALL?VW-20:Math.min(VW*.8,avail*16/9,VW-40), h=w*9/16;return [(VW-w)/2,TALL?OY+12:62+(avail-h)/2,w,h]}

  /* where a clip frame sits on the stage, with a zoom k about point z */
  function clipRect(v,mode,k,z,t){
    var s,dx,dy;
    if(mode==="A"){ /* fit the laptop, white all around */
      s=TALL?VW*1.02/740:Math.min(VW/740,(VH-150)/620)*.92; dx=VW/2-650*s; dy=(TALL?VH*.4:VH/2)-370*s;
    }else if(mode==="C"&&TALL){ /* the wall display across the phone's width */
      var dc=centre(QC), dw=QC[1][0]-QC[0][0]; s=VW*.96/dw; dx=VW/2-dc[0]*s; dy=VH*.36-dc[1]*s;
    }else{ /* cover the stage */
      s=TALL?VW*2.05/v.w:Math.max(VW/v.w,VH/v.h); dx=(VW-v.w*s)/2; dy=TALL?VH*.38-v.h*s/2:(VH-v.h*s)/2;
    }
    k=k||1; z=z||[VW/2,VH/2]; t=t||[0,0];
    var S2=s*k, DX=z[0]+(dx-z[0])*k+t[0], DY=z[1]+(dy-z[1])*k+t[1];
    if(mode!=="A"&&!TALL){var fw=v.w*S2,fh=v.h*S2;if(fw>=VW)DX=clamp(DX,VW-fw,0);if(fh>=VH)DY=clamp(DY,VH-fh,0)} /* never show the clip's edge */
    return {s:S2,dx:DX,dy:DY};
  }
  function clipPt(r,q){return [r.dx+q[0]*r.s,r.dy+q[1]*r.s]}
  /* soften a clip's edges into the white page: sides "tblr" */
  function fadeEdges(ctx,r,v,sides){
    var x=r.dx,y=r.dy,w=v.w*r.s,h=v.h*r.s,fx=w*.12,fy=h*.16;
    function g(x0,y0,x1,y1,rx,ry,rw,rh){var gr=ctx.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,"rgba(255,255,255,1)");gr.addColorStop(1,"rgba(255,255,255,0)");ctx.fillStyle=gr;ctx.fillRect(rx,ry,rw,rh)}
    if(sides.indexOf("t")>=0)g(x,y,x,y+fy,x,y,w,fy);
    if(sides.indexOf("b")>=0)g(x,y+h,x,y+h-fy,x,y+h-fy,w,fy);
    if(sides.indexOf("l")>=0)g(x,y,x+fx,y,x,y,fx,h);
    if(sides.indexOf("r")>=0)g(x+w,y,x+w-fx,y,x+w-fx,y,fx,h);
  }
  function drawClip(F,v,idx,r,blur,sides){
    var im=frame(v,idx); if(!im)return;
    var key=im.src+"|"+r.s.toFixed(4)+"|"+r.dx.toFixed(1)+"|"+r.dy.toFixed(1)+"|"+VW+"x"+VH+"|"+sides, ctx=F.ctx;
    if(key!==F.last){ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle="#fff";ctx.fillRect(0,0,VW,VH);ctx.drawImage(im,r.dx,r.dy,v.w*r.s,v.h*r.s);if(sides)fadeEdges(ctx,r,v,sides);F.last=key}
    setF(F.el,blur>.05?"blur("+blur.toFixed(1)+"px)":"none");
  }

  /* place one firm photo: canvas point (x, y) gets crop point `anchor` */
  function placeGroup(g,x,y,s,o,anchor,blur){
    var k=s*U*g.f, a=anchor||[g.w/2,g.h/2], tx=OX+x*U-a[0]*k, ty=OY+y*U-a[1]*k;
    setT(g.el,"translate("+tx.toFixed(2)+"px,"+ty.toFixed(2)+"px) scale("+k.toFixed(5)+")");
    setF(g.el,blur>.05?"blur("+blur.toFixed(1)+"px)":"none");
    show(g.el,o); g.k=k;g.tx=tx;g.ty=ty;g.o=o;
  }
  function pt(g,c){return [g.tx+c[0]*g.k,g.ty+c[1]*g.k]}
  function bracket(el,g,o){var m=24*g.k;at(el,g.tx+m*1.6,g.ty+m);size(el,Math.max(0,g.w*g.k-m*3.2).toFixed(1)+"px",Math.max(0,g.h*g.k-m*2.2).toFixed(1)+"px");show(el,o)}
  function arcPath(a,b,bend){var mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2-bend;return {d:"M"+a[0].toFixed(1)+" "+a[1].toFixed(1)+" Q"+mx.toFixed(1)+" "+my.toFixed(1)+" "+b[0].toFixed(1)+" "+b[1].toFixed(1),m:[mx,my]}}
  function onArc(a,m,b,u){var v=1-u;return [v*v*a[0]+2*v*u*m[0]+u*u*b[0],v*v*a[1]+2*v*u*m[1]+u*u*b[1]]}
  function placeCard(card,x,y,w,o){var k=w/1600;size(card,w+"px");at(card,x,y);size(card.__view,null,(900*k).toFixed(1)+"px");setT(card.__shot,"scale("+k.toFixed(5)+")");show(card,o);return {x:x,y:y,w:w,h:900*k+card.__bar}}
  /* a firm zooms in on one laptop: the screen point moves to the middle of the stage */
  function zoomGroup(g,base,anchor,z,blur,o){
    var k3=base[2]*U*g.f, q=[OX+base[0]*U+(anchor[0]-g.w/2)*k3, OY+base[1]*U+(anchor[1]-g.h/2)*k3], tgt=[VW/2,TALL?VH*.36:VH/2];
    var cx=lerp(q[0],tgt[0],z), cy=lerp(q[1],tgt[1],z);
    placeGroup(g,(cx-OX)/U,(cy-OY)/U,base[2]*lerp(1,3.5,z),o,anchor,blur);
  }
  var lastCap=-2;

  /* the cursor's path on the teacher's screen (1600 x 900 pixels) */
  var CUR=[[.128,1250,820],[.138,415,535],[.146,415,535],[.153,374,336],[.16,374,336],[.168,545,704],[.18,545,704]];
  function cursorAt(p){for(var i=0;i<CUR.length-1;i++){var a=CUR[i],b=CUR[i+1];if(p<=b[0]){var t=ease((p-a[0])/(b[0]-a[0]));return [lerp(a[1],b[1],t),lerp(a[2],b[2],t)]}}return [CUR[CUR.length-1][1],CUR[CUR.length-1][2]]}
  var clicked={};
  function click(name,p,t0){var cur=$("cur");if(p>=t0&&p<t0+.004&&!clicked[name]){clicked[name]=1;cur.classList.remove("ls-click");void cur.offsetWidth;cur.classList.add("ls-click")}if(p<t0-.002)clicked[name]=0}

  /* which caption shows (0-9 the steps, 10 the end, -1 none) */
  function beatAt(p,q){return p<.128?-1:p<.18?0:p<.27?1:p<.31?2:p<.418?3:p<.52?4:p<.6?5:q<.02?6:q<.26?-1:q<.475?7:q<.635?8:q<.8?9:q<.95?-1:10}
  /* the middle of each caption's stretch of the track, for keyboard focus */
  var focusS=[];
  (function(){var r={};for(var k=0;k<=4000;k++){var s=k/4000,P=P0+s*(1-P0),b=beatAt(P/.837,seg(P,.615,1));if(b>=0){if(!r[b])r[b]=[s,s];r[b][1]=s}}for(var b in r)focusS[b]=(r[b][0]+r[b][1])/2})();
  var SKIP_S=.99; /* the end: the laptop closed, the end title and its two buttons */

  function render(now){
    var P=P0+S*(1-P0), p=P/.837, q=seg(P,.615,1), K=TALL?KT:KW, tt=(now-T0)/1000, i;
    animating=false;

    /* ---- 1. the clip: the laptop opens ---- */
    var aOn=1-seg(p,.182,.194), zA=ease(seg(p,.106,.128));
    var rA=clipRect(VA,"A",1);
    if(zA>0){var a0=clipRect(VA,"A",1), sc0=clipPt(a0,centre(QA)), sw0=(QA[1][0]-QA[0][0])*a0.s,
        want=TALL?VW*.9:Math.min(VW*.6,(VH-210)*1.3), KA=Math.max(1,want/sw0), goal=[VW/2,TALL?VH*.4:VH*.47];
      rA=clipRect(VA,"A",lerp(1,KA,zA),sc0,[(goal[0]-sc0[0])*zA,(goal[1]-sc0[1])*zA])}
    var cOn=seg(p,.182,.194)*(1-seg(p,.262,.276)), zC=ease(seg(p,.196,.24));
    var rC=clipRect(VC,"C",lerp(1,TALL?1.08:1.32,zC),null);
    if(zC>0&&!TALL){var c0=clipRect(VC,"C",1), dc0=clipPt(c0,centre(QC));rC=clipRect(VC,"C",lerp(1,1.32,zC),dc0,[(VW/2-dc0[0])*zC,(VH*.44-dc0[1])*zC])}
    /* the end of the lesson: the teacher's laptop from the front (F2), the board (F1), the laptop closing (F1) */
    var d2On=seg(q,.26,.31)*(1-seg(q,.47,.5));
    var zE=ease(seg(q,.34,.42)), e0=clipRect(VE,"B",1), sce=clipPt(e0,centre(QE)), swe=(QE[1][0]-QE[0][0])*e0.s;
    var KE=Math.max(1,(TALL?VW*.92:Math.min(VW*.62,(VH-210)*1.3))/swe), goalE=[VW/2,TALL?VH*.4:VH*.46];
    var rE=clipRect(VE,"B",lerp(1,KE,zE),sce,[(goalE[0]-sce[0])*zE,(goalE[1]-sce[1])*zE]);
    var wOn=seg(q,.47,.5)*(1-seg(q,.62,.65)), zW=ease(seg(q,.5,.56)), w0=clipRect(VC,"C",1), dw0=clipPt(w0,centre(QC));
    var rW=TALL?clipRect(VC,"C",lerp(1,1.08,zW)):clipRect(VC,"C",lerp(1,1.32,zW),dw0,[(VW/2-dw0[0])*zW,(VH*.44-dw0[1])*zW]);
    var xOn=seg(q,.765,.795), rX=clipRect(VA,"A",1);
    if(aOn>0&&P<.3){drawClip(F1,VA,seg(p,.045,.1)*(VA.n-1),rA,0,"tblr");show(F1.el,aOn)}
    else if(wOn>0){drawClip(F1,VC,seg(q,.48,.64)*(VC.n-1),rW,0,TALL?"tb":"");show(F1.el,wOn)}
    else if(xOn>0){drawClip(F1,VA,(1-seg(q,.82,.95))*(VA.n-1),rX,0,"tblr");show(F1.el,xOn)}
    else show(F1.el,0);
    if(cOn>0){drawClip(F2,VC,seg(p,.186,.27)*(VC.n-1),rC,0,TALL?"tb":"");show(F2.el,cOn)}
    else if(d2On>0){drawClip(F2,VE,seg(q,.27,.42)*(VE.n-1),rE,0,TALL?"tb":"");show(F2.el,d2On)}
    else show(F2.el,0);

    /* ---- 2. on the laptop: I'm a Teacher, set up, Create session ---- */
    var sStart=$("sStart"), qA=QA.map(function(c){return clipPt(rA,c)});
    var qC=QC.map(function(c){return clipPt(rC,c)}), toWall=ease(seg(p,.182,.196)), oStart=seg(p,.098,.11)*(1-seg(p,.262,.276));
    if(oStart>0)setT(sStart,quadMatrix(mixQ(qA,qC,toWall))); show(sStart,oStart);
    var c=cursorAt(p), cur=$("cur"); at(cur,c[0],c[1]); show(cur,win(p,.128,.134,.176,.182));
    click("teacher",p,.141); click("topic",p,.157); click("create",p,.173);
    show($("eCard"),seg(p,.139,.142)); var toSetup=seg(p,.145,.15); show($("sSetup"),toSetup); show($("sEntry"),1-toSetup*.999);
    show($("uTopic"),seg(p,.158,.161)); show($("uBtn"),win(p,.173,.175,.18,.182));
    show($("sLobby"),seg(p,.178,.186));
    var joined=Math.floor(seg(p,.196,.252)*24+.0001);
    setText($("lCount"),joined+(joined===1?" student joined":" students joined"));
    CHIPS.forEach(function(ch,i){show(ch.el,i<joined?0:1)});
    show($("lFoot"),joined>=24?1-seg(p,.252,.256):1); show($("lPress"),win(p,.257,.258,.261,.262));

    /* ---- firms: base positions, and the two zooms ---- */
    var sL=frameAt(K,p,"L"), sT=frameAt(K,p,"T"), sR=frameAt(K,p,"R");
    var zP=ease(seg(p,.327,.344))*(1-ease(seg(p,.392,.405))), lP=ease(seg(p,.344,.357))*(1-ease(seg(p,.384,.394)));
    var zT=ease(seg(p,.6,.64))*(1-ease(seg(q,.03,.13))), lT=ease(seg(p,.64,.67))*(1-ease(seg(q,0,.04))), goneT=1-seg(q,.25,.3);
    if(zP>0){
      zoomGroup(G.L,frameAt(K,.36,"L"),G.L.sc,zP,lP*7,1-.86*lP);
      placeGroup(G.T,sT[0],sT[1],sT[2],sT[3]); placeGroup(G.R,sR[0],sR[1],sR[2],sR[3]);
    }else if(zT>0){
      zoomGroup(G.R,frameAt(K,.58,"R"),G.R.sc,zT,lT*7,(1-.86*lT)*goneT);
      var out=1-(q>0?zT:seg(p,.6,.64));
      placeGroup(G.L,sL[0]-90*zT,sL[1]+30*zT,sL[2],sL[3]*out*goneT); placeGroup(G.T,sT[0],sT[1]-90*zT,sT[2],sT[3]*out*goneT);
    }else{
      var gg=q>0?goneT:1;
      placeGroup(G.L,sL[0],sL[1],sL[2],sL[3]*gg); placeGroup(G.T,sT[0],sT[1],sT[2],sT[3]*gg); placeGroup(G.R,sR[0],sR[1],sR[2],sR[3]*gg);
    }
    PING.forEach(function(pg,i){var h=HC[i%HC.length],a=clipPt(rC,h);at(pg.el,a[0],a[1]);toggle(pg.el,"ls-on",i*2<joined&&i<HC.length&&p>.19&&p<.264)});

    /* ---- 3-4. firms, roles, Pick your place ---- */
    var firmsO=win(p,.285,.292,.298,.306);
    var nameL=p>=.398?"Haulage & Co Trucks Thames":"New firm";
    var tL=$("tL"), tR=$("tR");
    setText(tL.firstChild,nameL); toggle(tL,"ls-new",nameL==="New firm");
    var nameR=p>=.42?"Volt Motors":"New firm";
    setText(tR.firstChild,nameR); toggle(tR,"ls-new",nameR==="New firm");
    var dealTag=TALL?0:win(p,.545,.555,.585,.598);
    var lO=firmsO+win(p,.398,.404,.414,.422)+dealTag;
    var rO=firmsO+win(p,.43,.44,.505,.515)+dealTag;
    var tO=win(p,.545,.555,.585,.598);
    bracket($("bL"),G.L,lO*G.L.o); bracket($("bR"),G.R,rO*G.R.o); bracket($("bT"),G.T,tO*G.T.o);
    var a1=pt(G.L,G.L.tag),a2=pt(G.R,G.R.tag),a3=pt(G.T,G.T.tag);
    at(tL,a1[0],a1[1]-20); show(tL,lO*G.L.o); at(tR,a2[0],a2[1]-20); show(tR,rO*G.R.o); at($("tT"),a3[0],a3[1]-20); show($("tT"),tO*G.T.o);
    var roleO=win(p,.31,.315,.324,.329);
    var off=TALL?60:100*U*1.3, dirs=[-1,1,-1,1];
    G.L.heads.forEach(function(h,i){var a=pt(G.L,h),b=[a[0]+dirs[i]*off,a[1]+(TALL?(i<2?-40:48):-18)],chip=$("r"+i),cw=chipW[i]; /* on a phone: above the far heads, on the backs of the near ones */
      if(dirs[i]<0)b[0]=Math.max(b[0],cw+8);else b[0]=Math.min(b[0],VW-cw-8);at(chip,b[0],b[1]);show(chip,roleO);setLine(roleLines[i],a,b,roleO)});
    var sPlace=$("sPlace"), rect4=fitAbove(3), oPlace=win(p,.338,.348,.392,.4);
    if(oPlace>0)setT(sPlace,quadMatrix(mixQ(G.L.screen.map(function(c){return pt(G.L,c)}),rectQ(rect4),lP))); show(sPlace,oPlace);
    setBS(sPlace,lP>.5?"":"none");
    var votes=[.358,.364,.37,.376].filter(function(t){return p>=t}).length;
    setText($("pVoted"),Math.min(votes,3)+" of 4 voted"); toggle($("pVote"),"ls-on",p>.352&&p<.378);
    show($("sReveal"),seg(p,.377,.381));

    /* ---- 5. decisions: four role pages, one firm ---- */
    var decO=win(p,.428,.44,.508,.518), cards=CARDS.slice(0,4);
    var heads=G.R.heads.map(function(h){return pt(G.R,h)}), side=[0,1,0,1], cw2,ch2,boxes;
    if(!TALL){cw2=Math.min(380,(VW-G.R.w*G.R.f*.86*U)/2-70);ch2=cw2*9/16+26;var gap=22,capT=Math.min(capTop[4]||VH,VH),room=capT-70-14;
      if(2*ch2+gap>room){ch2=Math.max(90,(room-gap)/2);cw2=(ch2-26)*16/9} /* a short screen: the cards shrink to stay above the caption */
      var top0=Math.max(70,(capT-2*ch2-gap)/2);
      boxes=[[36,top0],[VW-36-cw2,top0],[36,top0+ch2+gap],[VW-36-cw2,top0+ch2+gap]]}
    else{cw2=(VW-30)/2;var bh=CARDS[0].__bar||20;ch2=cw2*9/16+bh;var y0=OY+(300+G.R.h*G.R.f*.86/2)*U+8,room=Math.min(capTop[4]||VH,VH)-12-y0;
      if(2*ch2+8>room){ch2=Math.max(60,(room-8)/2);cw2=(ch2-bh)*16/9} /* a tablet: the cards shrink to stay above the caption */
      var x0=(VW-2*cw2-10)/2;boxes=[[x0,y0],[x0+cw2+10,y0],[x0,y0+ch2+8],[x0+cw2+10,y0+ch2+8]]}
    cards.forEach(function(cd,i){var o=decO*seg(p,.43+i*.004,.438+i*.004),b=placeCard(cd,boxes[i][0],boxes[i][1],cw2,o);
      var e=TALL?[b.x+b.w/2,b.y]:[side[i]?b.x:b.x+b.w,b.y+b.h/2]; setLine(decLines[i],heads[i],e,o*.9)});
    var rk=[.452,.468,.484,.5];
    RINGS.forEach(function(r,i){toggle(r,"ls-on",decO>.5&&p>=rk[i]&&p<rk[i]+.03)});

    /* ---- 6. deals ---- */
    var dealO=win(p,.548,.56,.585,.598)+win(q,.12,.15,.23,.26);
    if(dealO>0){
      animating=true; /* the arcs and the items move with time */
      var pairs=[[pt(G.R,G.R.toT),pt(G.T,G.T.toR),60*U],[pt(G.T,G.T.toL),pt(G.L,G.L.toT),60*U],[pt(G.L,G.L.toR),pt(G.R,G.R.toL),-26*U]];
      pairs.forEach(function(pr,i){var A=arcPath(pr[0],pr[1],pr[2]);setAttr(arcs[i],"d",A.d);setAttr(arcs[i],"opacity",(dealO*.85).toFixed(3));
        setAttr(arcs[i],"stroke-dashoffset",(-tt*36).toFixed(1));var u=.18+.64*((tt*.2+i/3)%1),q2=onArc(pr[0],A.m,pr[1],u),it=$("i"+i);at(it,q2[0],q2[1]);show(it,dealO)});
    }else{for(i=0;i<3;i++){setAttr(arcs[i],"opacity","0");show($("i"+i),0)}}
    if(!TALL){var dO=win(p,.556,.566,.585,.598),dW=Math.min(440*U*1.05,440),dc=placeCard($("cDeal"),OX+30*U,OY+30*U,dW,dO);
      setLine(leadDeal,[dc.x+dc.w,dc.y+dc.h*.6],pt(G.T,G.T.lead),dO)}else{show($("cDeal"),0);setAttr(leadDeal,"opacity","0")}
    toggle($("ff"),"ls-on",(p>.548&&p<.598)||(q>.12&&q<.26));

    /* ---- 7. topic task ---- */
    var sTopic=$("sTopic"), rect7=fitAbove(6), oTopic=seg(p,.635,.66)*(1-seg(p,.735,.745));
    if(oTopic>0)setT(sTopic,quadMatrix(mixQ(G.R.screen.map(function(c){return pt(G.R,c)}),rectQ(rect7),lT))); show(sTopic,oTopic);
    setBS(sTopic,lT>.5?"":"none");
    var secs=Math.round(90-28*seg(p,.66,.735)), timer=Math.floor(secs/60)+":"+String(secs%60).padStart(2,"0"); setText($("pTimer"),timer);
    var typed="5,400".slice(0,Math.floor(seg(p,.675,.69)*5.999)); setHTML($("pType"),typed?typed+(p<.72?'<span class="ls-caret"></span>':""):""); show($("pType"),typed?1:0);
    var agreed=[.695,.701,.707,.713].filter(function(t){return p>=t}).length;
    for(i=0;i<4;i++)show($("k"+i),i<agreed?1:0);
    setText($("pCount"),agreed+" of 4 agreed"); show($("pCount"),agreed?1:0); show($("pAgree"),agreed>=4?1:0);
    show($("pRes"),seg(p,.717,.722)); setText($("pBack"),"Back to Do now · "+Math.max(1,6-Math.floor(seg(p,.722,.735)*5.999)));

    /* ---- 8. the teacher's live view, on the teacher's own laptop ---- */
    var sTeach=$("sTeach"), oTeach=win(q,.285,.31,.46,.49);
    if(oTeach>0)setT(sTeach,quadMatrix(QE.map(function(c){return clipPt(rE,c)}))); show(sTeach,oTeach);

    /* ---- 9. results on the board ---- */
    var sPod=$("sPod"), oPod=win(q,.49,.52,.62,.645);
    if(oPod>0)setT(sPod,quadMatrix(QC.map(function(c){return clipPt(rW,c)}))); show(sPod,oPod);
    toggle($("podRing"),"ls-on",q>.565&&q<.625);

    /* ---- 10. the reports, as paper ---- */
    var repO=win(q,.635,.66,.765,.785), sh, sw, sx1, sx2, sy;
    if(!TALL){var avail=(capTop[9]||VH-150)-70-40;sh=Math.min(avail,VH*.7,(VW*.36)/.707);sw=sh*.707;sx1=VW/2-sw-24;sx2=VW/2+24;sy=70+28+(avail-28-sh)/2}
    else{sw=(VW-40)/2;sh=sw/.707;sx1=14;sx2=26+sw;sy=OY+40}
    [[$("rep1"),$("lab1"),sx1,-2.2,.635],[$("rep2"),$("lab2"),sx2,1.8,.655]].forEach(function(r){
      var t=ease(seg(q,r[4],r[4]+.03)), o=repO*seg(q,r[4],r[4]+.02);
      size(r[0],sw.toFixed(0)+"px",sh.toFixed(0)+"px"); at(r[0],r[2],sy);
      setT(r[0],"translateY("+((1-t)*60).toFixed(1)+"px) rotate("+r[3]+"deg)"); show(r[0],o);
      at(r[1],r[2]+sw/2,sy-12); show(r[1],TALL?0:o)});

    /* ---- back to the teacher's laptop: the lid closes ---- */
    var sEnd=$("sEnd"), oEnd=seg(q,.775,.795)*(1-seg(q,.815,.835));
    if(oEnd>0)setT(sEnd,quadMatrix(QA.map(function(c){return clipPt(rX,c)}))); show(sEnd,oEnd);
    show($("endT"),seg(q,.94,.97));

    /* ---- heads-up line and captions ---- */
    var beat=beatAt(p,q), ph="";
    if(p<.128)ph="Before the lesson";
    else if(p<.18)ph="Teacher · <em>set up the lesson</em>";
    else if(p<.27)ph="Lobby · <em>"+joined+" joined</em>";
    else if(p<.31)ph="Setup · <em>firms</em>";
    else if(p<.418)ph="Setup · <em>round 1 starts in 2:23</em>";
    else if(p<.52){var ds=Math.round(155-155*seg(p,.43,.508));ph=ds>0?"Round 1 · <em>decisions lock in "+Math.floor(ds/60)+":"+String(ds%60).padStart(2,"0")+"</em>":"Round 1 · <em>decisions locked</em>"}
    else if(p<.6)ph="Round 1 · <em>deals</em>";
    else if(q<.02)ph="Round 1 · <em>topic task, answer goes in "+timer+"</em>";
    else if(q<.26)ph="Rounds 2 and 3 · <em>the market keeps moving</em>";
    else if(q<.475)ph="Teacher view · <em>every firm, live</em>"; /* the screen shown is Round 2 */
    else if(q<.635)ph="Lesson ended · <em>results</em>";
    else if(q<.8)ph="After the lesson · <em>reports</em>";
    else ph="After the lesson";
    setHTML($("phase"),ph);
    /* the heads-up line and the progress line show only while the story is pinned */
    toggle(hud,"ls-on",pinned&&q<.93);
    toggle(prog,"ls-on",pinned);
    setHTML($("beat"),beat>=0&&beat<10?"<b>"+String(beat+1).padStart(2,"0")+"</b> / 10":"");
    if(beat!==lastCap){caps.forEach(function(c,i){toggle(c,"ls-on",i===beat);[].forEach.call(c.querySelectorAll("a"),function(a){if(i===beat)a.removeAttribute("tabindex");else a.setAttribute("tabindex","-1")})});lastCap=beat}
    setT(prog,"scaleX("+S.toFixed(4)+")");
  }

  /* ---------- running it ---------- */
  function loop(now){
    raf=requestAnimationFrame(loop);
    readProgress();
    var dt=Math.min(64,Math.max(0,now-(lastNow||now))), d=ST-S; lastNow=now;
    /* ease towards the page's position; a long jump (Skip, a link, a resize) is taken at once */
    if(Math.abs(d)<.00005||Math.abs(d)>.09)S=ST;else S+=d*(1-Math.exp(-dt/90));
    if(dirty||animating||S!==lastS||pinned!==lastPin){dirty=false;lastS=S;lastPin=pinned;render(now)}
  }
  function startLoop(){ensureNear();if(!raf&&alive)raf=requestAnimationFrame(loop)}
  function stopLoop(){if(raf){cancelAnimationFrame(raf);raf=0}lastNow=0}
  /* Within 1.5 screens: size the stage, draw the first state, and load in the story's own order. */
  function ensureNear(){
    if(near||!alive)return; near=true;
    measure(); readProgress(1); render(performance.now());
    load(VA,function(){load(VC,function(){load(VE)})});
    [].forEach.call(root.querySelectorAll("img[data-src]"),function(im){im.src=src(im.getAttribute("data-src"));im.removeAttribute("data-src")});
  }
  function jumpTo(s,behavior){
    if(!near)ensureNear();
    var r=track.getBoundingClientRect(), y=Math.round((window.pageYOffset||document.documentElement.scrollTop)+r.top-HH+(r.height-VH)*s);
    try{window.scrollTo({top:y,left:0,behavior:behavior})}catch(e){window.scrollTo(0,y)}
  }
  /* If the template ever replaced the section, build the story again in the new mount. */
  function onScroll(){if(!root.isConnected)rebuild()}
  function onResize(){if(near){measure();readProgress(1)}else updateHH()}

  updateHH();
  var stopNear=whenNear(sectionOf(mount),ensureNear), io=null;
  if("IntersectionObserver" in window){
    /* the loop runs only while the story is on screen (it starts a little early so the first frame is ready) */
    io=new IntersectionObserver(function(es){var on=false;es.forEach(function(e){on=e.isIntersecting});if(on)startLoop();else stopLoop()},{rootMargin:"15% 0px 15% 0px"});
    io.observe(track);
  }else startLoop();
  addEventListener("scroll",onScroll,{passive:true});
  addEventListener("resize",onResize,{passive:true});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(near&&alive)measure()});

  /* Skip: to the end of this story (the closed laptop and the two buttons), not the end of the page. */
  skip.addEventListener("click",function(e){
    e.preventDefault();
    jumpTo(SKIP_S,"smooth");
    quiet=true;try{endPri.focus({preventScroll:true})}catch(err){}quiet=false;
  });
  /* Keyboard: a link in a caption that is not on screen takes the story to that caption; Skip shows the story. */
  stage.addEventListener("focusin",function(e){
    if(quiet)return;
    var t=e.target, cap=t.closest?t.closest(".ls-cap"):null, k=cap?caps.indexOf(cap):-1;
    if(k<0&&t!==skip)return;
    setTimeout(function(){
      if(!alive)return;
      if(!near)ensureNear();
      readProgress(1); /* the loop may be stopped, so read where the story is now */
      var P=P0+S*(1-P0);
      if(k>=0){if((!pinned||beatAt(P/.837,seg(P,.615,1))!==k)&&focusS[k]!=null)jumpTo(focusS[k],"instant")}
      else if(!pinned)jumpTo(.002,"instant");
    },0);
  });

  function stop(){
    alive=false; stopLoop(); stopNear(); if(io)io.disconnect();
    removeEventListener("scroll",onScroll,{passive:true}); removeEventListener("resize",onResize,{passive:true});
    if(root.parentNode)root.parentNode.removeChild(root);
  }
  return {root:root,stop:stop};
}

/* ============================== boot ============================== */
var current=null, mq=window.matchMedia?window.matchMedia("(prefers-reduced-motion: reduce)"):null;
var mqDeck=window.matchMedia?window.matchMedia("(max-width: 759px) and (min-height: 520px)"):null; /* a phone held upright: the phone story */
var mqLow=window.matchMedia?window.matchMedia("(max-height: 519px)"):null;                          /* a phone on its side: the light version */
function rebuild(){if(current){current.stop();current=null}tries=0;wait()}
function boot(){
  var mount=document.getElementById("ls-mount");
  if(!mount)return;
  if(current&&current.root.isConnected&&current.root.parentNode===mount)return;
  if(current){current.stop();current=null}
  var still=!!(mq&&mq.matches);
  current=still?buildStill(mount,false):(mqDeck&&mqDeck.matches)?buildDeck(mount):(mqLow&&mqLow.matches)?buildStill(mount,true):buildStory(mount);
}
var onMq=function(){if(current)rebuild()};
[mq,mqDeck,mqLow].forEach(function(m){if(m){if(m.addEventListener)m.addEventListener("change",onMq);else if(m.addListener)m.addListener(onMq)}});
var tries=0;function wait(){if(document.getElementById("ls-mount")){boot();return}if(tries++<80)setTimeout(wait,150)}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",wait);else wait();
})();
