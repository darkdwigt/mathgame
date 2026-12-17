/* Learn and Win: the learning questions, stars and picture prizes shared by the kids' games.

   How it works for the child
     - Every level asks 3 spoken questions. Each right answer is a star, so stars only come from learning.
     - Every 5 levels are a set. All 15 stars in a set win the real prize shown in the picture.
   How a game uses it (see "Kids' games" in CLAUDE.md)
     LW.init({game:'my-game', levels:20, duck(on){...}, changed(){...}})
     const q = LW.ask(level)         a new question. Show LW.card(q.opts[0..2]) as three things to hit or drive through
     LW.answer(q, i)                 true or false. Says what was right, fills a star
     LW.finish(level)                saves the stars, gives back {stars, best, newPrize}
     LW.stars(level), LW.setStars(set), LW.prizeButton(set), LW.strip(level), LW.celebrate(set), LW.grownups()      */
(function(){
const KEY='learn-and-win-1',SET=5,PER=3,NEED=SET*PER;
let db={stars:{},prize:{},photo:{},label:{},won:{},stat:{},ease:0,all:{}},G={game:'game',levels:SET},run=null,lastKinds=[];
try{db=Object.assign(db,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(e){}
function store(){try{localStorage.setItem(KEY,JSON.stringify(db));return true;}catch(e){return false;}}
const pick=a=>a[Math.floor(Math.random()*a.length)],R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const mix=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=R(0,i);[a[i],a[j]]=[a[j],a[i]];}return a;};
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!==undefined)e.innerHTML=h;return e;};

/* ==================== TALKING ==================== */
/* Every line is recorded (kids-voice.bin, made by make-voice.py). A line is a list of parts, so a few clips make many
   sentences. If the recordings cannot load, or a part was never recorded, the device's own voice says it. */
let voice=null,quiet=false,primed=false,turn=0,sayT=0,clips=null,pack=null,node=null,decoded={},vol=null,ownCtx=null;
fetch('kids-voice.bin').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}).then(b=>{const n=new DataView(b).getUint32(0,true);clips=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));pack=b;clips.at0=4+n;}).catch(()=>{clips=null;});
function audio(){try{if(G.audio)return G.audio();const C=window.AudioContext||window.webkitAudioContext;if(!ownCtx&&C)ownCtx=new C();if(ownCtx&&ownCtx.state!=='running')ownCtx.resume();return ownCtx;}catch(e){return null;}}
function findVoice(){if(!window.speechSynthesis)return;try{const v=speechSynthesis.getVoices();for(const l of['en-ZA','en-GB','en-AU','en-US','en']){const m=v.filter(x=>x.lang.replace('_','-').startsWith(l));if(m.length){voice=m.find(x=>/enhanced|premium|siri/i.test(x.name+x.voiceURI))||m[0];return;}}}catch(e){}}
if(window.speechSynthesis){setTimeout(findVoice,400);try{speechSynthesis.addEventListener('voiceschanged',findVoice);}catch(e){}}
function prime(){if(primed)return;primed=true;audio();if(!window.speechSynthesis||(clips&&!Object.keys(db.label).length))return;try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;speechSynthesis.speak(u);}catch(e){}}   // iPads only allow talking after a first tap
function stopTalk(){turn++;clearTimeout(sayT);if(node){try{node.onended=null;node.stop();}catch(e){}node=null;}if(window.speechSynthesis)try{if(speechSynthesis.speaking||speechSynthesis.pending)speechSynthesis.cancel();}catch(e){}}
function hush(){stopTalk();if(G.duck)G.duck(false);}
function clip(c,t){if(decoded[t])return Promise.resolve(decoded[t]);const[o,n]=clips[t],d=pack.slice(clips.at0+o,clips.at0+o+n);return new Promise((ok,no)=>{const p=c.decodeAudioData(d,ok,no);if(p&&p.catch)p.catch(no);}).then(b=>decoded[t]=b);}
function device(t){return new Promise(ok=>{if(!window.speechSynthesis)return ok();const u=new SpeechSynthesisUtterance(t);if(voice)u.voice=voice;u.lang=voice?voice.lang:'en-ZA';u.rate=.86;u.pitch=1.1;u.onend=u.onerror=()=>ok();setTimeout(ok,1500+t.length*110);speechSynthesis.speak(u);});}
async function say(line){if(quiet||!line)return;const parts=(Array.isArray(line)?line:[line]).filter(Boolean);stopTalk();const me=turn;if(G.duck)G.duck(true);
  try{const c=audio(),can=c&&c.state==='running'&&clips;const bufs=await Promise.all(parts.map(t=>can&&clips[t]?clip(c,t).catch(()=>null):null));
    for(let i=0;i<parts.length;i++){if(turn!==me)return;if(bufs[i]){if(!vol||vol.context!==c){vol=c.createGain();vol.gain.value=1.25;vol.connect(c.destination);}await new Promise(ok=>{const n=node=c.createBufferSource();n.buffer=bufs[i];n.connect(vol);n.onended=ok;n.start();sayT=setTimeout(ok,bufs[i].duration*1000+400);});}else await device(parts[i]);}
  }catch(e){}
  if(turn===me&&G.duck)G.duck(false);}

/* ==================== QUESTIONS ====================
   Things a question can show:  {w:'5'} text   {e:'🍎'} picture   {e:'🍎',n:4} a group   {s:'circle',c:'#f00'} shape */
const THINGS=[['🍎','apples','apple'],['🐟','fish','fish'],['⚽','balls','ball'],['🚗','cars','car'],['🌸','flowers','flower'],['🐥','chicks','chick'],['🎈','balloons','balloon'],['🍓','strawberries','strawberry'],['🦋','butterflies','butterfly'],['🍪','biscuits','biscuit']];
const COL=['#ff3b5c','#2a8cff','#1fb85a','#ffae00','#9a4dff','#ff7a1a'];
const SHAPES=['circle','square','triangle','star','heart','diamond','rectangle','oval'];
const WORDS={A:[['🍎','apple'],['🐜','ant']],B:[['🐝','bee'],['🍌','banana'],['🐻','bear']],C:[['🐱','cat'],['🚗','car'],['🎂','cake']],D:[['🐶','dog'],['🦆','duck'],['🥁','drum']],E:[['🥚','egg'],['🐘','elephant']],F:[['🐟','fish'],['🐸','frog'],['🌸','flower']],G:[['🐐','goat'],['🍇','grapes'],['👻','ghost']],H:[['🏠','house'],['🎩','hat'],['🐴','horse']],J:[['🫙','jar'],['🧃','juice']],K:[['🔑','key'],['🪁','kite']],L:[['🦁','lion'],['🍋','lemon'],['🍃','leaf']],M:[['🌙','moon'],['🐭','mouse'],['🐒','monkey']],N:[['👃','nose'],['🥜','nut']],O:[['🍊','orange'],['🐙','octopus']],P:[['🐷','pig'],['🍕','pizza'],['🐧','penguin']],R:[['🌈','rainbow'],['🤖','robot'],['🐰','rabbit']],S:[['☀️','sun'],['🐍','snake'],['⭐','star']],T:[['🌳','tree'],['🐯','tiger'],['🐢','turtle']],U:[['☂️','umbrella']],V:[['🚐','van'],['🎻','violin']],W:[['🍉','watermelon'],['🐋','whale']],Z:[['🦓','zebra']]};
delete WORDS.J;
const LOOK={B:'DPR',D:'BOP',P:'BRD',M:'NW',N:'MH',W:'MV',V:'WU',C:'GO',G:'CO',O:'CG',E:'FL',F:'ET',L:'TE',T:'FL',U:'VO',R:'PB',S:'ZC',Z:'SN',K:'RH',H:'NK',A:'VH'};
const RHYME=[[['🐱','cat'],[['🎩','hat'],['🦇','bat']]],[['⭐','star'],[['🚗','car']]],[['🐝','bee'],[['🌳','tree'],['🔑','key']]],[['🐭','mouse'],[['🏠','house']]],[['🌙','moon'],[['🥄','spoon']]],[['🦊','fox'],[['📦','box']]],[['🐸','frog'],[['🐶','dog']]],[['🐍','snake'],[['🎂','cake']]],[['👑','king'],[['💍','ring']]],[['🐐','goat'],[['⛵','boat'],['🧥','coat']]],[['🪁','kite'],[['💡','light']]],[['🐻','bear'],[['🍐','pear'],['🪑','chair']]]];
const numOpts=(n,lo,hi)=>{const c=mix([n-1,n+1,n-2,n+2,n+3].filter(x=>x>=lo&&x<=hi&&x!==n)).sort((a,b)=>Math.abs(a-n)-Math.abs(b-n)+(Math.random()-.5)).slice(0,2);return[n,...c].map(x=>({w:String(x),say:String(x)}));};
const letterOpts=l=>{const o=LOOK[l]||'';const all=Object.keys(WORDS).filter(x=>x!==l);const a=pick(all.filter(x=>!o.includes(x))),b=pick(all.filter(x=>x!==a));return[l,a,b].map(x=>({w:x,say:x}));};
const many=(n,e)=>{const t=THINGS.find(x=>x[0]===e);return`${n} ${n===1?t[2]:t[1]}.`;};
const YES=['Yes!','Well done!','Great!','That is right!'];
const KINDS={
  count:{name:'Counting',f(t){const hi=[5,9,10,10][t],n=R(t?3:1,hi),[e,p]=pick(THINGS);return{say:[`Count the ${p}. How many?`],show:[{e,n}],opts:numOpts(n,1,hi+1),good:many(n,e)};}},
  number:{name:'Finding numbers',f(t){const n=R([1,4,10,11][t],[5,10,15,20][t]);return{say:[`Find the number ${n}.`],show:[{ear:1}],opts:numOpts(n,0,20),good:`Number ${n}.`};}},
  letter:{name:'Finding letters',f(){const l=pick(Object.keys(WORDS)),[e,w]=pick(WORDS[l]);return{say:[`Find the letter ${l}. ${l} is for ${w}.`],show:[{ear:1},{e}],opts:letterOpts(l),good:`${l} is for ${w}.`};}},
  first:{name:'First sounds',f(){const l=pick(Object.keys(WORDS).filter(x=>!'UZ'.includes(x))),[e,w]=pick(WORDS[l]);const o=letterOpts(l);if(l==='C')o.forEach((x,i)=>{if(i&&x.w==='K')x.w=x.say='M';});if(l==='K')o.forEach((x,i)=>{if(i&&x.w==='C')x.w=x.say='B';});if(o[1].w===o[2].w)o[2]={w:o[1].w==='T'?'S':'T',say:o[1].w==='T'?'S':'T'};return{say:[`What letter does ${w} start with?`],show:[{e}],opts:o,good:`${w} starts with ${l}.`};}},
  shape:{name:'Shapes',f(t){const s=mix(SHAPES.slice(0,t?8:6)),c=pick(COL);if((s[0]==='rectangle'&&s.slice(1,3).includes('square')))s[s.indexOf('square')]='star';if(s[0]==='oval'&&s.slice(1,3).includes('circle'))s[s.indexOf('circle')]='heart';return{say:[`Find the ${s[0]}.`],show:[{ear:1}],opts:[...new Set(s)].slice(0,3).map(x=>({s:x,c,say:x})),good:`The ${s[0]}.`};}},
  most:{name:'More and less',f(t){const [e,p]=pick(THINGS),a=mix([1,2,3,4,5,6,7].slice(0,t?7:6)),less=t>0&&Math.random()<.5;let o=a.slice(0,3).sort((x,y)=>less?x-y:y-x);if(Math.abs(o[0]-o[1])<2&&t<2){o=less?[1,4,6]:[6,3,2];}return{say:[less?`Which one has the fewest ${p}?`:`Which one has the most ${p}?`],show:[{ear:1},{e}],opts:o.map(n=>({e,n,say:n+' '+p})),good:`${o[0]} is the ${less?'fewest':'most'}.`};}},
  next:{name:'What number comes next',f(t){const n=R(1,[3,6,9,16][t]);return{say:[`${n}, ${n+1}, ${n+2}. What comes next?`],show:[n,n+1,n+2].map(x=>({w:String(x)})).concat({w:'?'}),opts:numOpts(n+3,1,21),good:`${n}, ${n+1}, ${n+2}, ${n+3}.`};}},
  pattern:{name:'Patterns',f(t){const s=mix(THINGS).slice(0,3).map(x=>x[0]),p=t<2?pick(['ABAB','ABCAB','AABA']):pick(['ABBAB','ABCABC','AABBAAB','ABCAB']),nx={ABAB:'A',ABCAB:'C',AABA:'A',ABBAB:'B',ABCABC:'A',AABBAAB:'B'}[p],k='ABC'.indexOf(nx);const nm=THINGS.find(x=>x[0]===s[k])[2];return{say:['Look at the pattern. What comes next?'],show:[...p].map(c=>({e:s['ABC'.indexOf(c)]})).concat({w:'?'}),opts:[k,...[0,1,2].filter(x=>x!==k)].map(i=>({e:s[i],say:THINGS.find(x=>x[0]===s[i])[2]})),good:`The ${nm}.`};}},
  add:{name:'Adding',f(t){const m=t<3?5:10,a=R(1,m-1),b=R(1,Math.min(m-a,t<3?3:5)),[e,p,o]=pick(THINGS);return{say:[many(a,e),`And ${b} more. How many altogether?`],show:[{e,n:a},{w:'+'},{e,n:b}],opts:numOpts(a+b,1,11),good:`${a} and ${b} make ${a+b}.`};}},
  take:{name:'Taking away',f(){const a=R(3,6),b=R(1,a-1),[e,p,o]=pick(THINGS);return{say:[many(a,e),`Take away ${b}. How many are left?`],show:[{e,n:a,x:b}],opts:numOpts(a-b,0,7),good:`${a} take away ${b} is ${a-b}.`};}},
  rhyme:{name:'Rhyming',f(){const r=pick(RHYME),[e,w]=r[0],g=pick(r[1]);const bad=mix(RHYME.filter(x=>x!==r&&!(w==='bear'&&0)).map(x=>pick(x[1])).filter(x=>x[1]!=='chair'||w!=='bear')).slice(0,2);return{say:[`What rhymes with ${w}?`,...[g,...bad].map(x=>x[1]+'.').sort()],show:[{ear:1},{e}],opts:[g,...bad].map(x=>({e:x[0],say:x[1]})),good:`${w} rhymes with ${g[1]}.`};}},
};
const TIERS=[['count','number','shape','letter','most'],['count','number','letter','pattern','next','shape','most'],['add','first','number','rhyme','pattern','next','letter'],['add','take','first','rhyme','number','next','pattern']];
/* prepare() does all the slow work (pictures, loading the recordings) while the level loads; show() is then instant */
function prepare(level){if(!run||run.level!==level)run={level,n:0,right:0,kinds:[]};
  const sets=Math.ceil(G.levels/SET),tier=Math.max(0,Math.min(3,Math.floor(level/SET)*(sets<3?1:1)+(db.ease||0)));
  /* things he gets wrong come round more often */
  const pool=TIERS[tier].filter(k=>!run.kinds.includes(k)),wt=pool.map(k=>{const s=db.stat[k]||[0,0];return(lastKinds.includes(k)?.5:1)*(1+2.5*(s[1]?1-s[0]/s[1]:.3));});
  let x=Math.random()*wt.reduce((a,b)=>a+b,0),k=pool[0];for(let i=0;i<pool.length;i++){x-=wt[i];if(x<=0){k=pool[i];break;}}
  const q=KINDS[k].f(tier),right=q.opts[0];q.opts=mix(q.opts);q.ans=q.opts.indexOf(right);q.kind=k;run.kinds.push(k);lastKinds=[k,...lastKinds].slice(0,3);q.ban=banner(q);q.card=card(q.opts[q.ans],180);warm([...q.say,q.good]);return q;}
function show(q){hide();document.body.append(q.ban);say(q.say);return q;}
function ask(level){return show(prepare(level));}
function warm(a){const c=audio();if(c&&clips)for(const t of a)if(clips[t]&&!decoded[t])clip(c,t).catch(()=>{});}
function answer(q,i){const ok=i===q.ans;const s=db.stat[q.kind]=db.stat[q.kind]||[0,0];s[1]++;if(ok)s[0]++;store();
  if(run){run.n++;if(ok)run.right++;run.log=[...(run.log||[]),ok];}pips();
  say(ok?[pick(YES),q.good]:['Good try. The answer is:',q.good]);
  const b=document.querySelector('#lw-ban');if(b){b.classList.add(ok?'yes':'no');const c=b.querySelector('.lw-q');c.innerHTML='';c.append(q.card);}clearTimeout(banT);banT=setTimeout(hide,2300);return ok;}
function begin(level){run={level,n:0,right:0,kinds:[]};hide();hush();pips();warm([...YES,'Good try. The answer is:']);}

/* ==================== PICTURES ON CARDS ==================== */
function shape(x,s,cx,cy,r,c){x.fillStyle=c;x.beginPath();
  if(s==='circle')x.arc(cx,cy,r,0,7);else if(s==='oval')x.ellipse(cx,cy,r*1.1,r*.66,0,0,7);else if(s==='square')x.rect(cx-r*.86,cy-r*.86,r*1.72,r*1.72);else if(s==='rectangle')x.rect(cx-r*1.08,cy-r*.58,r*2.16,r*1.16);
  else if(s==='triangle'){x.moveTo(cx,cy-r*.95);x.lineTo(cx+r*1.05,cy+r*.85);x.lineTo(cx-r*1.05,cy+r*.85);}else if(s==='diamond'){x.moveTo(cx,cy-r*1.1);x.lineTo(cx+r*.78,cy);x.lineTo(cx,cy+r*1.1);x.lineTo(cx-r*.78,cy);}
  else if(s==='star')for(let i=0;i<10;i++){const q=i%2?r*.46:r*1.1,a=-Math.PI/2+i*Math.PI/5;x.lineTo(cx+Math.cos(a)*q,cy+.05*r+Math.sin(a)*q);}
  else if(s==='heart'){x.moveTo(cx,cy+r);x.bezierCurveTo(cx-r*1.9,cy-r*.2,cx-r*.9,cy-r*1.4,cx,cy-r*.45);x.bezierCurveTo(cx+r*.9,cy-r*1.4,cx+r*1.9,cy-r*.2,cx,cy+r);}x.closePath();x.fill();}
const FONT='ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",Arial,sans-serif',EMO='"Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif';
function paint(x,it,X,Y,w,h){const cx=X+w/2,cy=Y+h/2,m=Math.min(w,h);x.textAlign='center';x.textBaseline='middle';
  if(it.ear){x.fillStyle='#2a8cff';x.beginPath();x.moveTo(cx-m*.34,cy-m*.13);x.lineTo(cx-m*.16,cy-m*.13);x.lineTo(cx+m*.06,cy-m*.32);x.lineTo(cx+m*.06,cy+m*.32);x.lineTo(cx-m*.16,cy+m*.13);x.lineTo(cx-m*.34,cy+m*.13);x.fill();x.strokeStyle='#2a8cff';x.lineWidth=m*.06;x.lineCap='round';for(const r of[.17,.31]){x.beginPath();x.arc(cx+m*.10,cy,m*r,-.85,.85);x.stroke();}}
  else if(it.w!==undefined){const one=it.w.length<2;x.fillStyle='#2b1a4a';x.font=`900 ${m*(one?.86:.66)}px ${FONT}`;x.fillText(it.w,cx,cy+m*.04);if('69'.includes(it.w)&&one){x.fillRect(cx-m*.2,cy+m*.40,m*.4,m*.05);}}
  else if(it.s)shape(x,it.s,cx,cy,m*.36,it.c);
  else if(it.n===undefined){x.font=`${m*.76}px ${EMO}`;x.fillStyle='#000';x.fillText(it.e,cx,cy+m*.05);}
  else{const n=it.n,per=n<=3&&w<h*1.4?Math.min(2,n):n<=4?(w>h*1.4?n:2):w>h*1.4?5:3,rows=Math.ceil(n/per),s=Math.min(w/per,h/rows)*.94;x.font=`${s*.80}px ${EMO}`;for(let i=0;i<n;i++){const r=Math.floor(i/per),inr=Math.min(per,n-r*per),px=cx+((i%per)-(inr-1)/2)*s,py=cy+(r-(rows-1)/2)*s;x.fillStyle='#000';x.fillText(it.e,px,py+s*.04);if(it.x&&i>=n-it.x){x.strokeStyle='#ff2e43';x.lineWidth=s*.12;x.lineCap='round';x.beginPath();x.moveTo(px-s*.34,py-s*.34);x.lineTo(px+s*.34,py+s*.34);x.moveTo(px+s*.34,py-s*.34);x.lineTo(px-s*.34,py+s*.34);x.stroke();}}}}
function card(it,n=256){const c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),b=n*.045;x.fillStyle='#3a1d5c';x.beginPath();(x.roundRect?x.roundRect(0,0,n,n,n*.16):x.rect(0,0,n,n));x.fill();x.fillStyle='#fff';x.beginPath();(x.roundRect?x.roundRect(b,b,n-2*b,n-2*b,n*.12):x.rect(b,b,n-2*b,n-2*b));x.fill();paint(x,it,n*.1,n*.1,n*.8,n*.8);return c;}

/* ==================== QUESTION BANNER AND STAR SLOTS ==================== */
let banT=0;
function banner(q){const b=el('button');b.id='lw-ban';b.setAttribute('aria-label','Hear the question again');const r=el('span','lw-q');
  for(const it of q.show){const wide=it.n>2?(it.n>5?2.6:it.n*.56+.3):it.w==='+'?.5:1,n=176,c=document.createElement('canvas');c.width=n*wide;c.height=n;c.style.aspectRatio=wide+'/1';paint(c.getContext('2d'),it,0,0,n*wide,n);r.append(c);}
  b.append(r);b.onclick=()=>say(q.say);return b;}
function hide(){const b=document.getElementById('lw-ban');if(b)b.remove();}
const STAR='<svg viewBox="0 0 24 24"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.9z"/></svg>';
function pips(){for(const e of document.querySelectorAll('.lw-pips')){const n=run?run.right:0;e.innerHTML=[0,1,2].map(i=>`<i class="${i<n?'on':''}">${STAR}</i>`).join('');e.setAttribute('aria-label',n+' of 3 stars');}}

/* ==================== PRIZES ==================== */
const P=(b)=>`<svg viewBox="0 0 100 100" aria-hidden="true">${b}</svg>`;
const PRIZES={
  gift:['a surprise',P('<rect x="16" y="44" width="68" height="46" rx="5" fill="#9a4dff"/><rect x="11" y="30" width="78" height="18" rx="5" fill="#b57aff"/><path d="M43 30h14v60H43z" fill="#ffd23f"/><path d="M50 30C34 32 22 22 29 13c7-8 19 3 21 17 2-14 14-25 21-17 7 9-5 19-21 17z" fill="none" stroke="#ffb000" stroke-width="7"/>')],
  yoghurt:['frozen yoghurt',P('<path d="M24 52h52l-8 38a6 6 0 0 1-6 5H38a6 6 0 0 1-6-5z" fill="#ff5fa2"/><path d="M27 64h46l-2 9H29z" fill="#fff" opacity=".85"/><path d="M20 54c-5-13 8-17 12-17-3-11 9-14 13-14-2-8 5-14 9-17 0 8 9 8 8 17 8 1 12 8 8 15 8 0 14 8 10 16z" fill="#fff4e2"/><path d="M27 48c14 5 32 3 43-4M37 33c8 3 17 2 24-3" fill="none" stroke="#f0d3ad" stroke-width="4" stroke-linecap="round"/><path d="M60 14l19-9 4 7-21 11z" fill="#b9793f"/><g fill="#ff2e4d"><path d="M28 40c6-5 13 0 12 7-1 6-7 8-10 8-4-3-6-10-2-15z"/></g><path d="M29 39l5-4 3 5z" fill="#2fb457"/><circle cx="57" cy="42" r="6" fill="#3c55c9"/><circle cx="66" cy="47" r="5.500" fill="#4a66e0"/><circle cx="50" cy="26" r="4" fill="#ffae00"/><circle cx="46" cy="50" r="3" fill="#23c48e"/>')],
  icecream:['an ice cream',P('<path d="M28 48h44L50 96z" fill="#e6a45a"/><path d="M34 60l22 24M44 50l18 20M66 60L46 84M56 50L38 70" stroke="#c07f38" stroke-width="3"/><circle cx="36" cy="38" r="18" fill="#ff8fbd"/><circle cx="64" cy="38" r="18" fill="#8fe3c0"/><circle cx="50" cy="24" r="18" fill="#fff0d0"/><path d="M22 46c8 8 14 2 18 4s8 6 14 1 12 4 24-5l-6 8H28z" fill="#ff8fbd"/><circle cx="52" cy="7" r="6" fill="#ff2e43"/>')],
  pizza:['pizza',P('<path d="M10 24C34 8 66 8 90 24L50 94z" fill="#ffcf5c"/><path d="M8 26C32 8 68 8 92 26l-5 9C64 20 36 20 13 35z" fill="#d88a3a"/><circle cx="40" cy="42" r="8" fill="#e2382f"/><circle cx="62" cy="44" r="8" fill="#e2382f"/><circle cx="51" cy="64" r="8" fill="#e2382f"/><path d="M50 32l6 4M36 56l5 3M60 58l5-3" stroke="#2f9a45" stroke-width="4" stroke-linecap="round"/>')],
  movie:['a movie night',P('<path d="M24 40h52l-7 52H31z" fill="#fff"/><path d="M24 40h10l3 52h-6zM44 40h12l-2 52h-8zM66 40h10l-7 52h-6z" fill="#ff2e43"/><g fill="#fff3c4" stroke="#f0cf74" stroke-width="2"><circle cx="30" cy="34" r="10"/><circle cx="46" cy="27" r="11"/><circle cx="62" cy="28" r="11"/><circle cx="72" cy="36" r="9"/><circle cx="53" cy="36" r="10"/><circle cx="38" cy="18" r="8"/><circle cx="58" cy="15" r="8"/></g>')],
  car:['a toy car',P('<path d="M8 66V54q0-6 8-7l12-2 12-15q3-4 9-4h16q6 0 9 5l8 14 8 3q6 2 6 9v9z" fill="#ff2e43"/><path d="M36 45l9-11q2-2 5-2h5v13zM60 32h5q3 0 5 3l6 10H60z" fill="#bfe9ff"/><circle cx="28" cy="68" r="12" fill="#2b2b36"/><circle cx="74" cy="68" r="12" fill="#2b2b36"/><circle cx="28" cy="68" r="5.500" fill="#e2e6ee"/><circle cx="74" cy="68" r="5.500" fill="#e2e6ee"/><path d="M88 54h7v6h-7z" fill="#ffd23f"/>')],
  park:['a trip to the park',P('<circle cx="80" cy="20" r="11" fill="#ffd23f"/><path d="M0 84h100v16H0z" fill="#5cc95a"/><path d="M22 88V30M42 88V30M22 44h20M22 58h20M22 72h20" stroke="#8d4dff" stroke-width="6" stroke-linecap="round"/><path d="M18 30l14-16 14 16z" fill="#ff2e43"/><path d="M42 40c22 4 18 42 44 44" fill="none" stroke="#ffae00" stroke-width="11" stroke-linecap="round"/>')],
  swim:['a swim',P('<circle cx="78" cy="22" r="12" fill="#ffd23f"/><circle cx="46" cy="50" r="24" fill="none" stroke="#fff" stroke-width="15"/><circle cx="46" cy="50" r="24" fill="none" stroke="#ff2e43" stroke-width="15" stroke-dasharray="19 18.700"/><path d="M0 66q12-10 25 0t25 0 25 0 25 0v34H0z" fill="#2a9cff" opacity=".93"/><path d="M0 80q12-8 25 0t25 0 25 0 25 0" fill="none" stroke="#9fdcff" stroke-width="4"/>')],
  book:['a new book',P('<path d="M50 24C38 14 22 14 8 18v60c14-4 30-4 42 6 12-10 28-10 42-6V18C78 14 62 14 50 24z" fill="#fff"/><path d="M50 24v60M8 78c14-4 30-4 42 6 12-10 28-10 42-6v8c-14-4-30-4-42 6-12-10-28-10-42-6z" fill="#2a8cff" stroke="#2a8cff" stroke-width="3"/><path d="M18 34q12-3 22 3M18 46q12-3 22 3" fill="none" stroke="#c3c9d6" stroke-width="4"/><path d="M71 28l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#ffd23f"/>')],
  teddy:['a teddy',P('<g fill="#b9783f"><circle cx="30" cy="20" r="11"/><circle cx="70" cy="20" r="11"/><circle cx="50" cy="34" r="25"/><ellipse cx="50" cy="74" rx="25" ry="22"/><ellipse cx="23" cy="66" rx="9" ry="14"/><ellipse cx="77" cy="66" rx="9" ry="14"/><circle cx="32" cy="92" r="9"/><circle cx="68" cy="92" r="9"/></g><ellipse cx="50" cy="42" rx="12" ry="9" fill="#f2d2a4"/><ellipse cx="50" cy="76" rx="15" ry="14" fill="#f2d2a4"/><circle cx="41" cy="30" r="3.500" fill="#2b1a4a"/><circle cx="59" cy="30" r="3.500" fill="#2b1a4a"/><ellipse cx="50" cy="38" rx="4.500" ry="3.500" fill="#2b1a4a"/>')],
  blocks:['building blocks',P('<rect x="8" y="60" width="40" height="30" rx="3" fill="#2a8cff"/><rect x="52" y="60" width="40" height="30" rx="3" fill="#1fb85a"/><rect x="30" y="28" width="40" height="28" rx="3" fill="#ff2e43"/><g fill="#1b6fd6"><rect x="14" y="54" width="11" height="7"/><rect x="31" y="54" width="11" height="7"/></g><g fill="#158f45"><rect x="58" y="54" width="11" height="7"/><rect x="75" y="54" width="11" height="7"/></g><g fill="#cc1f33"><rect x="36" y="21" width="11" height="8"/><rect x="53" y="21" width="11" height="8"/></g>')],
  cake:['a cupcake',P('<path d="M26 56h48l-7 36H33z" fill="#2a8cff"/><path d="M36 56l3 36M50 56v36M64 56l-3 36" stroke="#1b6fd6" stroke-width="4"/><path d="M18 58c-4-13 8-18 13-17 0-12 12-16 19-13 9-4 20 3 19 14 8 0 16 6 12 16z" fill="#ff9ecb"/><circle cx="50" cy="20" r="9" fill="#ff2e43"/><g stroke-width="4" stroke-linecap="round"><path d="M34 48l5 3" stroke="#ffd23f"/><path d="M50 40l5-2" stroke="#fff"/><path d="M62 50l4-4" stroke="#23c48e"/></g>')],
  football:['a new ball',P('<circle cx="50" cy="50" r="42" fill="#fff" stroke="#2b2b36" stroke-width="4"/><path d="M50 32l17 12-6 20H39l-6-20z" fill="#2b2b36"/><path d="M50 32V10M67 44l22-8M61 64l13 19M39 64L26 83M33 44l-22-8" stroke="#2b2b36" stroke-width="5"/>')],
};
const setOf=l=>Math.floor(l/SET),id=s=>G.game+':'+s,sets=()=>Math.ceil(G.levels/SET);
const mine=()=>db.stars[G.game]=db.stars[G.game]||{};
const stars=l=>mine()[l]||0,setStars=s=>{let n=0;for(let i=s*SET;i<(s+1)*SET;i++)n+=stars(i);return n;};
const prizeKey=s=>db.prize[id(s)]||(s===0&&G.first?G.first:'gift');
const prizeName=s=>{const k=prizeKey(s);return db.label[id(s)]||(k==='photo'?'your prize':PRIZES[k][0]);};
const prizePic=s=>{const k=prizeKey(s);if(k==='photo'&&db.photo[id(s)]){const i=new Image();i.src=db.photo[id(s)];i.alt='';return i;}const d=el('span','lw-pic',PRIZES[k==='photo'?'gift':k][1]);return d;};
function finish(level){const n=run&&run.level===level?run.right:0,s=setOf(level),was=setStars(s),m=mine();m[level]=Math.max(m[level]||0,n);const now=setStars(s),newPrize=now>=NEED&&!db.won[id(s)];if(newPrize)db.won[id(s)]={on:new Date().toLocaleDateString('en-CA'),given:false};store();return{stars:n,best:m[level],gained:now-was,newPrize,set:s};}
const moreStars=n=>`Get ${n} more ${n===1?'star':'stars'} to win`;
/* the prize as a button: picture, how full the star jar is, says what is needed */
function prizeButton(s){const n=setStars(s),b=el('button','lw-prize'+(db.won[id(s)]?' won':''));b.type='button';b.style.setProperty('--p',n/NEED*100+'%');b.append(prizePic(s),el('span','lw-n',db.won[id(s)]?'<svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6" fill="none" stroke="#fff" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></svg>':`${n}<small>/${NEED}</small>${STAR}`));
  b.setAttribute('aria-label',`Prize: ${prizeName(s)}. ${n} of ${NEED} stars`);b.onclick=()=>{prime();say(db.won[id(s)]?['You won',prizeName(s)+'!']:[moreStars(NEED-n),prizeName(s)+'!']);b.classList.remove('hop');void b.offsetWidth;b.classList.add('hop');};return b;}
/* for the end of a level: 15 star slots marching towards the prize */
function strip(level){const s=setOf(level),d=el('div','lw-strip'),n=setStars(s);d.append(el('div','lw-slots',Array.from({length:NEED},(_,i)=>`<i class="${i<n?'on':''}" style="animation-delay:${i*.04}s">${STAR}</i>`).join('')),prizePic(s));return d;}
function praise(level,r){const left=NEED-setStars(setOf(level));return r.newPrize?'':r.stars===3?(left?['Three stars!',moreStars(left),prizeName(setOf(level))+'!']:['Three stars!']):r.stars?[`You got ${r.stars} ${r.stars===1?'star':'stars'}. Play again to get all three!`]:['Play again, and listen carefully, to win stars!'];}
function celebrate(s,then){const o=el('div','lw-full lw-cel'),c=el('div','lw-rain',Array.from({length:40},(_,i)=>`<i style="left:${(i*37)%100}%;background:${COL[i%6]};animation-delay:${(i*.13)%2.600}s;animation-duration:${2.400+(i%5)*.4}s"></i>`).join(''));const p=el('div','lw-bigpic');p.append(prizePic(s));const b=el('button','lw-ok','<svg viewBox="0 0 24 24"><path d="M4 13l5 5L20 6" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>');b.setAttribute('aria-label','Yay');
  o.append(c,el('h2','','You won!'),p,el('p','lw-show','Show your grown-up'),b);o.setAttribute('role','dialog');document.body.append(o);say(['You did it! You got all the stars!','You won',prizeName(s)+'!','Go and show your grown up!']);b.onclick=()=>{o.remove();hush();if(then)then();};}

/* ==================== GROWN-UPS ==================== */
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function grownups(){hush();const a=R(6,9),b=R(6,9),o=el('div','lw-full lw-up');o.setAttribute('role','dialog');document.body.append(o);let v='';
  const gate=()=>{o.innerHTML=`<div class="lw-box lw-gate"><h2>For grown-ups</h2><p>What is ${a} × ${b}?</p><output>${v||'&nbsp;'}</output><div class="lw-pad">${[1,2,3,4,5,6,7,8,9,'Close',0,'Clear'].map(x=>`<button data-k="${x}">${x}</button>`).join('')}</div></div>`;};gate();
  o.onclick=e=>{const k=e.target.closest('[data-k]');if(!k)return;const x=k.dataset.k;if(x==='Close')return close();if(x==='Clear')v='';else v+=x;if(+v===a*b)return panel();if(v.length>=2&&+v!==a*b&&v.length>=String(a*b).length){v='';}gate();};
  const close=()=>{o.remove();if(G.changed)G.changed();};let open=null,msg='';
  function panel(){o.onclick=act;const st=Object.keys(KINDS).filter(k=>db.stat[k]);
    o.innerHTML=`<div class="lw-box"><header><h2>Prizes and learning</h2><button class="lw-x" data-a="close">Done</button></header>
    <p>Each level asks 3 questions and each right answer is a star. All 15 stars in a set of 5 levels win that set’s prize.</p>${msg?`<p class="lw-msg">${msg}</p>`:''}
    <h3>Prizes in this game</h3><div class="lw-sets">${Array.from({length:sets()},(_,s)=>{const w=db.won[id(s)];return`<div class="lw-set" data-s="${s}"><button class="lw-thumb" data-a="pick" aria-label="Change prize"></button><div><b>Levels ${s*SET+1} to ${s*SET+SET}</b><span>${esc(prizeName(s))}</span><span>${setStars(s)} of ${NEED} stars${w?(w.given?' · prize given':' · won '+w.on):''}</span></div><div class="lw-acts"><button data-a="pick">Change</button>${w&&!w.given?'<button data-a="give" class="main">Prize given</button>':''}${w&&w.given?'<button data-a="redo">Win it again</button>':''}</div>
      ${open===s?`<div class="lw-choose">${Object.entries(PRIZES).map(([k,p])=>`<button data-p="${k}" class="${prizeKey(s)===k?'on':''}" aria-label="${p[0]}">${p[1]}<small>${p[0].replace(/^(a|an) /,'')}</small></button>`).join('')}<label class="${prizeKey(s)==='photo'?'on':''}"><input type="file" accept="image/*" data-photo><span>+</span><small>your photo</small></label><label class="lw-name">What to call it out loud<input type="text" maxlength="40" value="${esc(prizeName(s))}" data-name></label></div>`:''}</div>`;}).join('')}</div>
    <h3>Question level</h3><div class="lw-seg">${[[-1,'Easier'],[0,'Normal'],[1,'Harder']].map(([n,t])=>`<button data-e="${n}" class="${(db.ease||0)===n?'on':''}">${t}</button>`).join('')}</div>
    <h3>How the learning is going</h3>${st.length?`<div class="lw-stats">${st.map(k=>{const[r,t]=db.stat[k];return`<div><span>${KINDS[k].name}</span><i><b style="width:${r/t*100}%"></b></i><span>${r} of ${t} right</span></div>`;}).join('')}</div>`:'<p>Nothing yet. Results appear after the first questions.</p>'}
    <h3>Levels</h3><div class="lw-acts"><button data-a="all">${db.all[G.game]?'Lock levels again':'Open all levels'}</button></div>
    <p class="lw-small">Stars, prizes and photos are kept only on this device, in this browser.</p>${noted?`<p class="lw-small">${esc(noted)}</p>`:''}</div>`;
    o.querySelectorAll('.lw-set').forEach(x=>x.querySelector('.lw-thumb').append(prizePic(+x.dataset.s)));
    const ph=o.querySelector('[data-photo]');if(ph)ph.onchange=()=>photo(ph.files[0],open);const nm=o.querySelector('[data-name]');if(nm)nm.onchange=()=>{db.label[id(open)]=nm.value.trim();if(!nm.value.trim())delete db.label[id(open)];store();};}
  function keep(){const y=o.scrollTop;panel();o.scrollTop=y;}
  function act(e){const t=e.target.closest('button');if(!t)return;const s=+(t.closest('[data-s]')||{dataset:{}}).dataset.s,k=t.dataset;msg='';
    if(k.a==='close')return close();if(k.a==='pick')open=open===s?null:s;if(k.a==='give')db.won[id(s)].given=true;if(k.a==='redo'){delete db.won[id(s)];for(let i=s*SET;i<(s+1)*SET;i++)delete mine()[i];}
    if(k.a==='all')db.all[G.game]=!db.all[G.game];if(k.p){db.prize[id(s)]=k.p;delete db.label[id(s)];delete db.photo[id(s)];open=null;}if(k.e)db.ease=+k.e;if(!store())msg='This could not be saved on this device.';keep();}
  function photo(f,s){if(!f)return;const r=URL.createObjectURL(f),i=new Image();i.onload=()=>{const c=document.createElement('canvas'),n=320,m=Math.min(i.width,i.height);c.width=c.height=n;c.getContext('2d').drawImage(i,(i.width-m)/2,(i.height-m)/2,m,m,0,0,n,n);URL.revokeObjectURL(r);db.photo[id(s)]=c.toDataURL('image/jpeg',.82);db.prize[id(s)]='photo';if(!db.label[id(s)])db.label[id(s)]='your prize';msg=store()?'':'That photo could not be saved on this device.';keep();};i.onerror=()=>{msg='That picture could not be opened.';keep();};i.src=r;}}
function gear(){const b=el('button','lw-gear','Grown-ups');b.type='button';b.onclick=grownups;return b;}

const css=el('style');css.textContent=`
.lw-pips{display:flex;gap:3px}.lw-pips i{display:block}.lw-pips svg{width:34px;height:34px;display:block;fill:#d9cfe0}.lw-pips .on svg{fill:#ffc21a;animation:lwpop .5s}
@keyframes lwpop{0%{transform:scale(0) rotate(-90deg)}65%{transform:scale(1.5)}}
#lw-ban{position:absolute;z-index:20;left:50%;top:calc(92px + env(safe-area-inset-top,0px));transform:translateX(-50%);background:#fff;border:7px solid #ffc21a;border-radius:34px;padding:10px 20px;box-shadow:0 8px 0 #0003;max-width:min(92vw,820px);animation:lwin .35s;cursor:pointer;font:inherit}
@keyframes lwin{0%{transform:translate(-50%,-60px) scale(.6);opacity:0}}
#lw-ban .lw-q{display:flex;align-items:center;justify-content:center;gap:6px}#lw-ban canvas{height:clamp(66px,14vmin,124px);width:auto;max-width:64vw;min-width:0;flex:0 1 auto;display:block}
#lw-ban.yes{border-color:#1fb85a;background:#d9ffe5}#lw-ban.no{border-color:#2a8cff}
.lw-pic,.lw-pic svg{display:block;width:100%;height:100%}
.lw-prize{position:relative;display:block;width:100%;aspect-ratio:1;border:0;border-radius:24%;padding:9%;cursor:pointer;font:inherit;background:linear-gradient(to top,#ffd23f var(--p),#fff3c9 var(--p));box-shadow:inset 0 0 0 4px #ffae00}
.lw-prize img{width:100%;height:100%;object-fit:cover;border-radius:18%;display:block}
.lw-prize .lw-n{position:absolute;left:50%;bottom:-9px;transform:translateX(-50%);background:#3a1d5c;color:#fff;border-radius:99px;padding:2px 9px;font-size:16px;line-height:1.3;display:flex;align-items:center;white-space:nowrap;font-style:normal}
.lw-n small{font-size:.8em;opacity:.8}.lw-n svg{width:15px;height:15px;fill:#ffc21a;margin-left:3px}.lw-prize.won .lw-n{background:#1fb85a}.lw-prize.won .lw-n svg{width:20px;height:20px;margin:0;fill:none}
.lw-prize.hop{animation:lwhop .5s}@keyframes lwhop{30%{transform:scale(1.14) rotate(-5deg)}65%{transform:scale(1.05) rotate(4deg)}}
.lw-strip{display:flex;align-items:center;gap:14px;justify-content:center;max-width:100%}.lw-strip>.lw-pic,.lw-strip>img{width:104px;height:104px;flex:none;border-radius:20px;object-fit:cover;animation:lwhop 1s .6s}
.lw-slots{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}.lw-slots svg{width:30px;height:30px;display:block;fill:#cfc4d8}.lw-slots .on svg{fill:#ffc21a}.lw-slots .on{animation:lwpop .4s backwards}
.lw-full,.lw-full *,.lw-prize,.lw-strip *{box-sizing:border-box}
.lw-full{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;font-style:normal;touch-action:pan-y}
.lw-cel{justify-content:center;gap:min(22px,2.5vh);background:#ffd23f;color:#3a1d5c;overflow:hidden;text-align:center}.lw-cel h2{font-size:clamp(60px,14vmin,130px);margin:0;line-height:1;position:relative}.lw-bigpic{width:min(52vmin,440px);height:min(52vmin,440px);position:relative;background:#fff;border-radius:22%;padding:26px;box-shadow:0 12px 0 #d99a00;animation:lwhop 1s infinite}
.lw-bigpic img{width:100%;height:100%;object-fit:cover;border-radius:18%}.lw-show{font-size:clamp(22px,4vmin,34px);margin:0;position:relative}
.lw-ok{width:110px;height:110px;border-radius:50%;background:#1fb85a;border:0;box-shadow:0 8px 0 #128a41;display:grid;place-items:center;cursor:pointer;position:relative}.lw-ok svg{width:62px}
.lw-rain{position:absolute;inset:0;overflow:hidden;pointer-events:none}.lw-rain i{position:absolute;top:-30px;width:18px;height:26px;border-radius:4px;animation:lwrain 3s linear infinite}@keyframes lwrain{to{transform:translateY(112vh) rotate(700deg)}}
.lw-gear{position:absolute;z-index:5;right:calc(14px + env(safe-area-inset-right,0px));top:calc(14px + env(safe-area-inset-top,0px));background:#fffffff0;color:#3a1d5c;border:0;border-radius:99px;min-height:46px;padding:0 18px;font:inherit;font-style:normal;font-size:17px;cursor:pointer;pointer-events:auto}
.lw-up{background:#f4f1f8;color:#241a33;overflow-y:auto;overscroll-behavior:contain;font:500 17px/1.45 -apple-system,system-ui,"Segoe UI",Roboto,sans-serif;display:block;padding:calc(20px + env(safe-area-inset-top,0px)) 16px calc(40px + env(safe-area-inset-bottom,0px));-webkit-overflow-scrolling:touch}
.lw-box{max-width:760px;margin:0 auto}.lw-box h2{font-size:30px;margin:0;font-weight:800;text-align:left}.lw-box h3{font-size:20px;margin:30px 0 10px}.lw-box p{margin:8px 0;max-width:62ch}.lw-box header{display:flex;justify-content:space-between;align-items:center;gap:12px}
.lw-box button{font:inherit;font-weight:650;color:inherit;background:#fff;border:1.500px solid #cfc5dc;border-radius:12px;min-height:44px;padding:0 16px;cursor:pointer}.lw-box button.main,.lw-box .lw-x,.lw-box .lw-seg .on{background:#5a2fa0;color:#fff;border-color:#5a2fa0}
.lw-set{display:grid;grid-template-columns:76px minmax(0,1fr) auto;gap:14px;align-items:center;background:#fff;border-radius:18px;padding:12px;margin-bottom:10px}.lw-set>div:nth-child(2) *{display:block}.lw-set span{color:#5c5170}.lw-box .lw-thumb{width:76px;height:76px;padding:4px;border:0;background:none}.lw-thumb img{width:100%;height:100%;object-fit:cover;border-radius:12px}
.lw-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}h3+.lw-acts{justify-content:flex-start}.lw-choose{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:8px}.lw-choose>button,.lw-choose>label:not(.lw-name){height:112px;padding:8px 4px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;background:#faf8fc;border:2px solid #e2daec;border-radius:12px;cursor:pointer}.lw-choose .on{border-color:#5a2fa0!important;background:#efe6ff!important}.lw-choose svg{width:62px;height:62px}.lw-choose small{font-size:13px;line-height:1.15;text-align:center;font-weight:600}.lw-choose label span{font-size:44px;line-height:60px;color:#5a2fa0}.lw-choose [type=file]{position:absolute;opacity:0;width:1px;height:1px}
.lw-name{grid-column:1/-1;font-weight:650}.lw-name input{display:block;width:100%;font:inherit;font-size:17px;padding:10px 12px;margin-top:4px;border:1.500px solid #cfc5dc;border-radius:12px;-webkit-user-select:text;user-select:text;background:#fff;color:inherit}
.lw-seg{display:flex;gap:8px}.lw-stats>div{display:grid;grid-template-columns:minmax(0,1.200fr) minmax(0,1.500fr) auto;gap:12px;align-items:center;margin:8px 0}.lw-stats i{height:14px;background:#e2daec;border-radius:9px;overflow:hidden}.lw-stats b{display:block;height:100%;background:#1fa056}.lw-small{font-size:15px;color:#5c5170}.lw-msg{background:#ffe3e3;padding:10px 14px;border-radius:10px}
.lw-gate{max-width:340px;text-align:center;padding-top:6vh}.lw-gate h2{text-align:center}.lw-gate p{font-size:24px}.lw-gate output{display:block;font-size:40px;font-weight:800;height:58px}.lw-pad{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.lw-box .lw-pad button{min-height:66px;font-size:22px;padding:0}
@media(max-width:640px),(max-height:520px){.lw-gear{min-height:36px;font-size:13px;padding:0 12px;top:calc(4px + env(safe-area-inset-top,0px));right:8px}#lw-ban{top:calc(70px + env(safe-area-inset-top,0px));border-width:5px;padding:6px 12px}.lw-pips svg{width:22px;height:22px}.lw-slots svg{width:20px;height:20px}.lw-strip>.lw-pic,.lw-strip>img{width:70px;height:70px}.lw-set{grid-template-columns:60px minmax(0,1fr)}.lw-box .lw-thumb{width:60px;height:60px}.lw-set .lw-acts{grid-column:1/-1}.lw-prize .lw-n{font-size:12px;padding:1px 6px}.lw-n svg{width:11px;height:11px}}
.lw-err{position:fixed;z-index:99;left:12px;right:12px;bottom:12px;background:#fff;color:#241a33;border-radius:16px;padding:14px 18px;font:500 16px/1.4 -apple-system,system-ui,sans-serif;display:flex;gap:12px;align-items:center;flex-wrap:wrap;box-shadow:0 6px 24px #0005}.lw-err button{font:inherit;min-height:44px;padding:0 18px;border-radius:10px;border:0;background:#5a2fa0;color:#fff;margin-left:auto}
@media(prefers-reduced-motion:reduce){.lw-rain{display:none}}`;
document.head.append(css);
/* games block touch scrolling, the grown-ups' screen needs it */
for(const n of['touchstart','touchmove','pointerdown'])window.addEventListener(n,e=>{if(e.target.closest&&e.target.closest('.lw-up'))e.stopPropagation();},{capture:true,passive:true});
addEventListener('click',prime,{capture:true});   // a click counts as a real tap on iPads, pointerdown does not
/* if a tap on a button never turns into a click, press the button anyway */
let downOn=null,clicked=0;
addEventListener('pointerdown',e=>{downOn=e.target.closest&&e.target.closest('button');},{capture:true});
addEventListener('click',()=>{clicked=Date.now();},{capture:true});
addEventListener('pointerup',e=>{const b=e.target.closest&&e.target.closest('button');if(b&&b===downOn&&!b.disabled&&e.pointerType==='touch'){const t=Date.now();setTimeout(()=>{if(clicked<t&&b.isConnected)b.click();},600);}downOn=null;},{capture:true});
addEventListener('pagehide',hush);

/* if something does break, say so on the screen instead of doing nothing */
let told=false,noted='';
function trouble(m){if(told)return;told=true;const d=el('div','lw-err');d.append(el('b','','The game hit a problem'),el('span','',esc(m).slice(0,400)));const b=el('button','','Reload');b.onclick=()=>location.reload();d.append(b);(document.body||document.documentElement).append(d);}
addEventListener('error',e=>{if(e.message&&e.message!=='Script error.')trouble(e.message+' (line '+e.lineno+')');});
function lines(){const L=new Set(YES.concat(['Tap punch and kick to fight!','Tap the shield to block!','Tap the right answer!','Your super power is ready!','You won the fight!','Good try. The answer is:','Look at the pattern. What comes next?','Three stars!','You won','You did it! You got all the stars!','Go and show your grown up!','Play again, and listen carefully, to win stars!','You got 1 star. Play again to get all three!','You got 2 stars. Play again to get all three!'])),a=x=>L.add(x);
  for(const[e,p,o]of THINGS){a(`Count the ${p}. How many?`);a(`Which one has the most ${p}?`);a(`Which one has the fewest ${p}?`);a(`The ${o}.`);for(let n=1;n<=10;n++)a(many(n,e));}
  for(let n=0;n<=20;n++){a(`Find the number ${n}.`);a(`Number ${n}.`);}for(let n=1;n<=17;n++){a(`${n}, ${n+1}, ${n+2}. What comes next?`);a(`${n}, ${n+1}, ${n+2}, ${n+3}.`);}for(let n=1;n<=7;n++){a(`${n} is the most.`);a(`${n} is the fewest.`);}
  for(const l in WORDS)for(const[,w]of WORDS[l]){a(`Find the letter ${l}. ${l} is for ${w}.`);a(`${l} is for ${w}.`);a(`What letter does ${w} start with?`);a(`${w} starts with ${l}.`);}for(const s of SHAPES){a(`Find the ${s}.`);a(`The ${s}.`);}
  for(let b=1;b<=5;b++){a(`And ${b} more. How many altogether?`);a(`Take away ${b}. How many are left?`);for(let n=1;n<=9;n++){if(n+b<=10)a(`${n} and ${b} make ${n+b}.`);if(n>b&&n<=6)a(`${n} take away ${b} is ${n-b}.`);}}
  for(const[[,w],g]of RHYME){a(`What rhymes with ${w}?`);for(const[,x]of g){a(x+'.');a(`${w} rhymes with ${x}.`);}}for(let n=1;n<=15;n++)a(moreStars(n));for(const p in PRIZES)a(PRIZES[p][0]+'!');a('your prize!');return[...L];}
window.LW={note(t){noted=t;},SET,PER,NEED,init(o){Object.assign(G,o);},begin,ask,prepare,show,answer,finish,praise,stars,setStars,setOf,sets,prizeButton,prizeName,strip,celebrate,grownups,gear,card,say,hush,hide,pips,
  mute(m){quiet=m;if(m)hush();},allOpen:()=>!!db.all[G.game],pause(){hush();},_db:()=>db,_kinds:KINDS,_tiers:TIERS,_lines:lines,_clips:()=>clips};
})();
