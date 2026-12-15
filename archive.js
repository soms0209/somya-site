/* Archive reader, simplified (fork of ../work-machine/machine.js, fifth pass).
   Kept: hand-inked drawing, case files, reels, lamp, lever, slide-change switch.
   Removed: focus and advance knobs, page counter, drawers, record slot and card flight, hanging tag.
   The glass is the video screen; the title, one line and two actions sit on a typed label plate on the console.
   ArchiveReader.mount(host, projects, {onOpen, renderScreen}) -> {select(i), next(), current()} */
(function(){
const NS='http://www.w3.org/2000/svg';
const INK='#34302a',LEAD='#4b463e';
/* sketch-first: the paper shows through. Washes are faint tints, the form comes from line, hatching and grain. */
const C={hood:'#e9ece4',hoodDk:'#e2e6dc',desk:'#e6e9df',cab:'#e4e8de',base:'#e0ddd3',baseTop:'#e7e4db',cream:'#f6f3eb',
  brass:'#ece0bf',red:'#eed3c9',
  /* the parts you can touch carry the page's own colours, a step stronger than the washes */
  tFocus:'#eea58f',tAdv:'#f0cd72',tLever:'#a9bd8a',tPull:'#a8c4d2',bezel:'#e7e9e3',glass:'#f8f6f0',reel:'#f1ede3',win:'#ebe8df',film:'#6b665d',drawer:'#eae7dd'};
const W=900,H=900;
/* the glass, and the HTML screen laid over it (viewBox units) */

/* ---- deterministic randomness and a soft wobble ---- */
const rng=seed=>{let s=(seed*2654435761)>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};};
let probe=null;
const sampler=()=>{if(probe)return probe;const s=document.createElementNS(NS,'svg');s.setAttribute('width','0');s.setAttribute('height','0');
  s.style.cssText='position:absolute;left:-9999px;top:0;visibility:hidden';document.body.appendChild(s);probe=document.createElementNS(NS,'path');s.appendChild(probe);return probe;};
const P=(x,y)=>x.toFixed(1)+' '+y.toFixed(1);
/* points along a path with a slow sideways wobble; open paths can overshoot their ends along the tangent */
function pts(d,amp,seed,from,to,closed){const pe=sampler();pe.setAttribute('d',d);const L=pe.getTotalLength();if(!L)return [];
  const r=rng(seed),f1=1.5+r()*2.5,f2=4+r()*6,f3=9+r()*9,p1=r()*6.3,p2=r()*6.3,p3=r()*6.3,n=Math.max(8,Math.round(L*(to-from)/4.5)),o=[];
  const at=t=>{if(closed){const lt=((t%1)+1)%1*L;return pe.getPointAtLength(lt);}
    if(t<0||t>1){const e=t<0?0:L,q=pe.getPointAtLength(e),q2=pe.getPointAtLength(t<0?Math.min(L,1):Math.max(0,L-1)),dx=q.x-q2.x,dy=q.y-q2.y,dl=Math.hypot(dx,dy)||1,ex=(t<0?-t:t-1)*L;
      return {x:q.x+dx/dl*ex,y:q.y+dy/dl*ex};}return pe.getPointAtLength(t*L);};
  for(let i=0;i<=n;i++){const t=from+(to-from)*i/n,a=at(t),b=at(t+.8/L);let nx=-(b.y-a.y),ny=b.x-a.x;const nl=Math.hypot(nx,ny)||1;nx/=nl;ny/=nl;
    const w=amp*(.55*Math.sin(t*f1*6.283+p1)+.3*Math.sin(t*f2*6.283+p2)+.15*Math.sin(t*f3*6.283+p3));o.push([a.x+nx*w,a.y+ny*w,nx,ny,(i/n)]);}
  return o;}
const line=o=>o.map((q,i)=>(i?'L':'M')+P(q[0],q[1])).join('');
/* a pen line with pressure: a thin filled ribbon that swells and thins along its length and tapers where the pen lands and lifts */
function ribbon(o,w,seed,taper){const r=rng(seed+5),f=2+r()*4,ph=r()*6.3,g=7+r()*8,ph2=r()*6.3,L=[],R=[];
  o.forEach(([x,y,nx,ny,u])=>{let k=.5+.42*Math.sin(u*f*6.283+ph)+.18*Math.sin(u*g*6.283+ph2);k=Math.max(.28,k);
    if(taper){const e=Math.min(u,1-u);k*=Math.max(.18,Math.min(1,e/.09))**.7;}const h=w*k/2;L.push(P(x+nx*h,y+ny*h));R.push(P(x-nx*h,y-ny*h));});
  return 'M'+L.join('L')+'L'+R.reverse().join('L')+'Z';}
let SEED=1;
/* a shape: an uneven wash of colour (slightly off register), then the pen: one pressured line, one lighter second
   pass that starts and stops a little off, and now and then a faint third, looser one */
function ink(d,{fill='none',w=2,closed=true,amp=1,cls='',op=1}={}){const s=SEED++,r=rng(s*7);let o='';
  if(fill!=='none'){const fp=pts(d,amp*2.6,s+300,0,1,closed);o+=`<path class="wm-fill ${cls}" d="${line(fp)}Z" fill="${fill}" transform="translate(${(r()*2.4-1.2).toFixed(1)} ${(r()*2-.5).toFixed(1)})"/>`;}
  const m=closed?pts(d,amp*1.3,s,r()*.2,1.03+r()*.2,true):pts(d,amp*1.3,s,-.02-.03*r(),1.02+.03*r(),false);
  o+=`<path class="wm-rib ${cls}" d="${ribbon(m,w*1.15,s,!closed)}" fill="${INK}" opacity="${op}"/>`;
  const st=closed?r()*.4:-.03-.04*r(),en=closed?st+.75+r()*.3:1+.03+.04*r();
  o+=`<path class="wm-pen ${cls}" d="${line(pts(d,amp*2.4,s+91,st,en,closed))}" fill="none" stroke="${LEAD}" stroke-width="${(w*.42).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" opacity="${(.55*op).toFixed(2)}" pathLength="1"/>`;
  if(w>1.4&&r()<.4)o+=`<path class="wm-pen ${cls}" d="${line(pts(d,amp*4,s+177,closed?r():0.05,closed?r()+.5:.8,closed))}" fill="none" stroke="${LEAD}" stroke-width=".6" stroke-linecap="round" opacity="${(.28*op).toFixed(2)}" pathLength="1"/>`;
  return o;}
/* pencil cross-hatching: short, slightly bent strokes in uneven runs, each angle wandering a little, in three pressures,
   over a faint rubbed graphite tone, all clipped to a region */
let HID=0;
function hatch(clipD,{angles=[45],gap=7,op=.32,box=[0,0,W,H],pfx='wm',eo=false}={}){const id=pfx+'h'+(HID++),r=rng(HID*13+7);const B=['','',''];
  const [x0,y0,x1,y1]=box,cx=(x0+x1)/2,cy=(y0+y1)/2,R=Math.hypot(x1-x0,y1-y0)/2+10;
  for(const a0 of angles){for(let k=-R;k<=R;k+=gap*(.75+r()*.5)){const a=(a0+(r()-.5)*6)*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),ox=cx-sa*k,oy=cy+ca*k;
      let u=-R*(.85+r()*.2);const end=R*(.85+r()*.2);
      while(u<end){const len=14+r()*46,v=Math.min(end,u+len),bend=(r()-.5)*2.2,mu=(u+v)/2;
        B[r()<.3?0:r()<.7?1:2]+=`M${P(ox+ca*u,oy+sa*u)}Q${P(ox+ca*mu-sa*bend,oy+sa*mu+ca*bend)} ${P(ox+ca*v,oy+sa*v)}`;u=v+(r()<.7?1+r()*3:5+r()*9);}}}
  return `<clipPath id="${id}"><path d="${clipD}"${eo?' clip-rule="evenodd"':''}/></clipPath><g class="wm-hatch" clip-path="url(#${id})"><path d="${clipD}"${eo?' fill-rule="evenodd"':''} fill="${LEAD}" opacity="${(op*.13).toFixed(3)}"/>`+
    B.map((d,j)=>d?`<path d="${d}" fill="none" stroke="${LEAD}" stroke-width="${[.55,.75,1.05][j]}" stroke-linecap="round" opacity="${(op*[.6,.95,1.3][j]).toFixed(3)}"/>`:'').join('')+`</g>`;}
const rr=(x,y,w,h,r)=>`M${x+r} ${y}H${x+w-r}Q${x+w} ${y} ${x+w} ${y+r}V${y+h-r}Q${x+w} ${y+h} ${x+w-r} ${y+h}H${x+r}Q${x} ${y+h} ${x} ${y+h-r}V${y+r}Q${x} ${y} ${x+r} ${y}Z`;
const circ=(x,y,r)=>`M${x-r} ${y}A${r} ${r} 0 1 0 ${x+r} ${y}A${r} ${r} 0 1 0 ${x-r} ${y}Z`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* split a title into two lines of similar length */
const two=t=>{const w=t.split(' ');let best=[t,''],bd=1e9;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),b=w.slice(i).join(' '),d=Math.abs(a.length-b.length);if(d<bd){bd=d;best=[a,b];}}return best;};
/* ---------------- a case file: a record sheet in a slim archival jacket ---------------- */
const wrap=(t,n)=>{const o=[];let l='';t.split(' ').forEach(w=>{if(l&&(l+' '+w).length>n){o.push(l);l=w;}else l=l?l+' '+w:w;});if(l)o.push(l);return o.slice(0,2);};
function folderSvg(p,i){SEED=200+i*40;HID=1000+i*100;const tl=wrap(p.title,14);let s='';
  /* the jacket's back, with its numbered tab */
  s+=ink('M12 40L118 40L128 12L196 12L206 40L210 40L210 266L12 266Z',{fill:p.color,w:1.8});
  s+=`<text x="162" y="32" text-anchor="middle" class="wm-ftab">Nº ${esc(p.no)}</text>`;
  /* the record itself: a typed sheet with a turned corner; it slides up when the file is on screen */
  const sh='M26 52L176 46L196 64L200 248L30 254Z';
  s+=`<g class="wm-paper">`+ink(sh,{fill:C.cream,w:1.5})+ink('M176 46L178 64L196 64',{closed:false,w:1.1})+
    tl.map((l,k)=>`<text class="wm-flabel" x="38" y="${86+k*23}">${esc(l)}</text>`).join('')+`<text class="wm-fsub" x="38" y="${86+tl.length*23+6}">${esc(p.ctx||'')}</text>`+
    `<g class="wm-on" transform="rotate(-6 140 166)"><rect x="80" y="152" width="112" height="26" rx="3" fill="none" stroke="#b5513b" stroke-width="1.6" opacity=".85"/><text x="136" y="170" class="wm-stamp" text-anchor="middle">ON SCREEN</text></g></g>`;
  /* the jacket's front pocket, with its typed label and a string tie */
  const fr='M6 182L214 176L212 268L8 270Z';s+=ink(fr,{fill:p.color,w:2})+hatch(fr,{angles:[38],gap:6,op:.18,box:[4,172,216,272],pfx:'wf'+i});
  s+=ink('M24 198L160 194L161 224L25 228Z',{fill:C.cream,w:1.3})+`<text x="34" y="217" class="wm-ftype">CASE FILE ${esc(p.no)}</text>`;
  s+=ink(circ(188,212,7),{w:1.3})+ink(circ(188,212,2.2),{w:1})+ink('M188 219Q180 238 194 252Q202 258 198 266',{closed:false,w:1,op:.8});
  return `<svg class="wm-fsvg" viewBox="0 0 220 280" aria-hidden="true">${s}</svg>`;}

/* ---------------- the reader, simplified ----------------
   One big glass (the video), a console shelf that carries the label plate, a low cabinet with the reel window,
   the lever on the right. Nothing else asks to be operated. */
const GL={x:72,y:128,w:756,h:408,r:14},SC={x:78,y:134,w:744,h:396};
const PLATE={x:52,y:574,w:796,h:100};
const RL=[[372,766],[528,766]],LV=[876,770];
function readerSvg(){SEED=11;HID=0;let s='';
  /* plinth */
  const bf='M18 862L882 862L890 898L10 898Z';s+=ink(bf,{fill:C.base,w:2.4})+hatch(bf,{angles:[62,-28],gap:5,op:.34,box:[8,858,892,900]});
  s+=ink('M42 846L858 846L882 862L18 862Z',{fill:C.baseTop,w:2});
  /* cabinet with the reel window and two plates */
  const cab='M50 688L850 688L858 846L42 846Z';s+=ink(cab,{fill:C.cab,w:2.5});
  s+=hatch('M818 688L850 688L852 734L820 734Z',{angles:[50,-40],gap:5,op:.32,box:[812,684,856,738]})+hatch('M822 812L855 812L858 846L824 846Z',{angles:[50,-40],gap:5,op:.32,box:[816,808,860,848]});
  s+=hatch('M42 834L858 834L858 846L42 846Z',{angles:[0],gap:2.8,op:.3,box:[40,832,860,848]});
  s+=ink(rr(274,702,352,128,18),{fill:C.win,w:2})+hatch(rr(274,702,352,128,18),{angles:[45],gap:7,op:.2,box:[274,702,626,830]});
  s+=ink('M372 716L528 716',{closed:false,w:3,op:.7})+ink('M372 816L450 822L528 816',{closed:false,w:3,op:.7})+ink(circ(450,821,6),{fill:C.brass,w:1.3});
  RL.forEach(([x,y],i)=>{s+=`<g class="wm-reel" data-r="${i}" style="transform-origin:${x}px ${y}px">`+ink(circ(x,y,50),{fill:C.reel,w:2.2})+
    [0,120,240].map(a=>{const t=(a+18)*Math.PI/180,hx=x+Math.cos(t)*28,hy=y+Math.sin(t)*28,hd=`M${hx-11} ${hy}Q${hx} ${hy-13} ${hx+11} ${hy}Q${hx} ${hy+13} ${hx-11} ${hy}Z`;
      return ink(hd,{w:1.3})+hatch(hd,{angles:[45,-45],gap:2.4,op:.5,box:[hx-13,hy-9,hx+13,hy+9]});}).join('')+ink(circ(x,y,40),{w:.8,op:.5})+ink(circ(x,y,10),{fill:C.brass,w:1.5})+`</g>`;});
  s+=ink(rr(86,748,156,26,3),{fill:C.brass,w:1.4})+`<text x="164" y="766" text-anchor="middle" class="wm-plate">ARCHIVE READER</text>`;
  s+=ink(rr(658,748,156,26,3),{fill:C.brass,w:1.4})+`<text x="736" y="766" text-anchor="middle" class="wm-plate">Nº 7 · WORK</text>`;
  [[64,700],[836,700],[60,834],[840,834]].forEach(([x,y])=>{s+=ink(circ(x,y,3.4),{w:1})+ink(`M${x-2} ${y+2}L${x+2} ${y-2}`,{closed:false,w:.8});});
  /* the lever on its own plate, held off the cabinet's side */
  [752,792].forEach(y=>{s+=ink(`M855 ${y}H866`,{closed:false,w:2.2});});
  s+=ink(rr(864,734,24,76,6),{fill:C.desk,w:1.9});
  const [lx,ly]=LV,tx=lx+40,ty=ly-66,ux=.855,uy=.518,rod=`M${P(lx-ux*5,ly-uy*5)}L${P(tx-ux*3.2,ty-uy*3.2)}L${P(tx+ux*3.2,ty+uy*3.2)}L${P(lx+ux*5,ly+uy*5)}Z`;
  s+=`<g class="wm-lever" style="transform-origin:${lx}px ${ly}px">`+ink(rod,{fill:C.tLever,w:1.5,amp:.35})+ink(circ(tx+3,ty-5,12.5),{fill:C.tLever,w:1.9,amp:.6})+
    `<path d="M${tx-3} ${ty-11}q4-4 9-2" stroke="#fbf8f0" stroke-width="2" stroke-linecap="round" fill="none" opacity=".8"/></g>`;
  s+=ink(circ(lx,ly,10),{fill:C.brass,w:1.8})+ink(circ(lx,ly,2.6),{w:1});
  /* console shelf: the label plate is HTML laid over this cream card */
  const dk='M22 562L878 562L888 684L12 684Z';s+=ink(dk,{fill:C.desk,w:2.3})+hatch('M12 672L888 672L888 684L12 684Z',{angles:[0],gap:2.8,op:.34,box:[10,670,890,686]});
  s+=ink(rr(PLATE.x,PLATE.y,PLATE.w,PLATE.h,6),{fill:C.cream,w:1.6});
  [[PLATE.x+12,PLATE.y+12],[PLATE.x+PLATE.w-12,PLATE.y+12],[PLATE.x+12,PLATE.y+PLATE.h-12],[PLATE.x+PLATE.w-12,PLATE.y+PLATE.h-12]].forEach(([x,y])=>{s+=ink(circ(x,y,2.6),{w:.8});});
  /* the head: the glass is nearly all of it */
  const hood='M30 558L38 96Q40 56 90 52L330 46Q450 24 570 46L810 52Q860 56 862 96L870 558Z';
  s+=ink(hood,{fill:C.hood,w:2.7})+hatch('M832 68Q860 76 862 96L870 558L842 558Z',{angles:[52,-38],gap:5,op:.34,box:[828,60,872,560]});
  const bz=rr(56,112,788,440,26),gl=rr(GL.x,GL.y,GL.w,GL.h,GL.r);
  s+=ink(bz,{fill:C.bezel,w:2.3})+hatch(bz+gl,{angles:[45,-45],gap:4.6,op:.28,box:[56,112,844,552],eo:true});
  s+=ink(gl,{fill:'#f3f1ec',w:1.6});
  const vis='M44 92Q450 56 856 92L848 112Q450 80 52 112Z';s+=ink(vis,{fill:C.hoodDk,w:2})+hatch(vis,{angles:[-30],gap:4,op:.3,box:[40,56,860,114]});
  /* lamp */
  s+=`<circle class="wm-glow" cx="130" cy="30" r="30" fill="#f2cf7c" opacity="0"/>`;
  s+=ink(rr(112,40,36,8,2),{fill:C.brass,w:1.5})+ink('M116 40Q130 10 144 40Z',{fill:C.cream,w:1.6,cls:'wm-bulb'});
  const sil='M30 558L38 96Q40 56 90 52L330 46Q450 24 570 46L810 52Q860 56 862 96L870 558Z M12 562L888 562L888 684L12 684Z M42 688L858 688L858 846L42 846Z M10 846L890 846L890 898L10 898Z';
  s+=`<filter id="wmGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .29  0 0 0 0 .27  0 0 0 0 .24  0 0 0 2.4 -1.25"/></filter>`+
    `<clipPath id="wmSil"><path d="${sil} ${gl} ${rr(PLATE.x,PLATE.y,PLATE.w,PLATE.h,6)}" clip-rule="evenodd"/></clipPath><rect class="wm-grain" x="0" y="0" width="${W}" height="${H}" filter="url(#wmGrain)" clip-path="url(#wmSil)" opacity=".5"/>`;
  return `<svg class="wm-svg" viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="wm-body">${s}</g></svg>`;}

function mount(host,projects,opt={}){
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const pct=(v,t)=>v/t*100+'%';
  host.classList.add('wm','ar');
  host.innerHTML=`<div class="ar-files" role="group" aria-label="Case files"></div>
    <div class="wm-mach"><div class="wm-shake">${readerSvg()}
      <div class="wm-screen ar-screen" role="region" aria-label="Project preview"><div class="wm-film"></div>
        <button type="button" class="ar-pp" aria-label="Pause preview" aria-pressed="false"><svg viewBox="0 0 24 24" aria-hidden="true"><g class="i-pause"><rect x="6.5" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2"/></g><path class="i-play" d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg></button></div>
      <div class="ar-plate" aria-live="polite"></div>
      <button type="button" class="wm-hot wm-hl ar-lever" aria-label="Pull the lever: next case file"></button>
    </div></div><div class="ar-plate ar-plate-m" aria-live="polite"></div>`;
  const $=q=>host.querySelector(q),svg=$('.wm-svg'),shake=$('.wm-shake'),scr=$('.ar-screen'),film=$('.wm-film'),plate=$('.wm-shake .ar-plate'),plateM=$('.ar-plate-m'),pp=$('.ar-pp');
  Object.assign(scr.style,{left:pct(SC.x,W),top:pct(SC.y,H),width:pct(SC.w,W),height:pct(SC.h,H)});
  Object.assign(plate.style,{left:pct(PLATE.x,W),top:pct(PLATE.y,H),width:pct(PLATE.w,W),height:pct(PLATE.h,H)});
  Object.assign($('.ar-lever').style,{left:pct(862,W),top:pct(680,H),width:pct(80,W),height:pct(112,H)});
  const mach=$('.wm-mach');new ResizeObserver(()=>{const w=mach.getBoundingClientRect().width;if(w){host.style.setProperty('--u',(w/900).toFixed(4)+'px');host.style.setProperty('--k',(w/900).toFixed(4));}}).observe(mach);
  const reels=[...svg.querySelectorAll('.wm-reel')],lever=svg.querySelector('.wm-lever'),glow=svg.querySelector('.wm-glow'),bulb=svg.querySelector('.wm-bulb.wm-fill');
  const A=(el,k,o)=>el&&el.animate&&!reduce.matches?el.animate(k,o):null;
  const btns=projects.map((p,i)=>{const b=document.createElement('button');b.type='button';b.className='wm-file';b.setAttribute('aria-pressed','false');
    b.setAttribute('aria-label',`Case file ${p.no}: ${p.title}, ${p.ctx}`);b.innerHTML=folderSvg(p,i);$('.ar-files').appendChild(b);b.addEventListener('click',()=>select(i,true));return b;});
  let cur=-1,spin=null,playing=!reduce.matches,stopScreen=null;
  function screenFor(p){const cell=document.createElement('div');cell.className='wm-cell ar-cell';
    stopScreen&&stopScreen();stopScreen=opt.renderScreen?opt.renderScreen(cell,p,playing):null;return cell;}
  function setPlate(p){[plate,plateM].forEach(el=>fillPlate(el,p));}
  function fillPlate(plate,p){plate.innerHTML=`<div class="ar-words"><p class="ar-kick">Case file ${esc(p.no)} · ${esc(p.ctx)}</p><h3 class="ar-title">${esc(p.title)}</h3><p class="ar-line">${esc(p.line)}</p></div>
    <div class="ar-acts"><button type="button" class="ar-read">${p.ready?'Read case study':'Coming soon'}</button><button type="button" class="ar-next">Next <span aria-hidden="true">→</span></button></div>`;
    const rd=plate.querySelector('.ar-read');rd.disabled=!p.ready;rd.addEventListener('click',()=>opt.onOpen&&opt.onOpen(p,cur));
    plate.querySelector('.ar-next').addEventListener('click',next);}
  function reelsSpin(){reels.forEach(r=>r.classList.toggle('ar-spin',playing&&!reduce.matches));}
  function select(i,user){if(i===cur||!projects[i])return;const p=projects[i],first=cur<0,dir=i>cur?1:-1;cur=i;
    btns.forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-pressed',String(k===i));});
    setPlate(p);const nf=screenFor(p),old=[...film.children];film.appendChild(nf);
    if(first||!user||reduce.matches){old.forEach(o=>o.remove());reelsSpin();return;}
    /* slide change: the screen dims, the next preview slides in from the side over the old one, the lamp flickers once */
    const d=520,e='cubic-bezier(.3,.7,.2,1)';
    old.forEach(o=>{const a=A(o,[{transform:'translateX(0)',filter:'brightness(1)'},{transform:`translateX(${-14*dir}%)`,filter:'brightness(.55)'}],{duration:d,easing:e,fill:'forwards'});if(a)a.onfinish=()=>o.remove();else o.remove();});
    A(nf,[{transform:`translateX(${100*dir}%)`,filter:'brightness(.9)',boxShadow:`${-8*dir}px 0 18px rgba(0,0,0,.18)`},{transform:'translateX(0)',filter:'brightness(1)',boxShadow:'0 0 0 rgba(0,0,0,0)'}],{duration:d,easing:e});
    A(glow,[{opacity:0},{opacity:.5,offset:.12},{opacity:.08,offset:.22},{opacity:.42,offset:.34},{opacity:0}],{duration:620});
    A(bulb,[{fill:'#e9dfc9'},{fill:'#f4c766',offset:.12},{fill:'#e9dfc9',offset:.22},{fill:'#f4c766',offset:.34},{fill:'#e9dfc9'}],{duration:620});
    reels.forEach((r,n)=>A(r,[{transform:'rotate(0)'},{transform:`rotate(${dir*(n?200:280)}deg)`}],{duration:600,easing:'cubic-bezier(.2,.6,.3,1)'}));
    reelsSpin();}
  function next(){A(lever,[{transform:'rotate(0)'},{transform:'rotate(38deg)',offset:.4},{transform:'rotate(-3deg)',offset:.8},{transform:'rotate(0)'}],{duration:380,easing:'ease-in-out'});
    select((cur+1)%projects.length,true);}
  $('.ar-lever').addEventListener('click',next);
  pp.addEventListener('click',()=>{playing=!playing;pp.setAttribute('aria-pressed',String(!playing));pp.setAttribute('aria-label',playing?'Pause preview':'Play preview');
    const c=film.lastElementChild;if(c&&c._play)c._play(playing);reelsSpin();});
  pp.setAttribute('aria-pressed',String(!playing));pp.setAttribute('aria-label',playing?'Pause preview':'Play preview');
  select(0,false);
  /* draw-in for the homepage scroll (same as the work machine): pen first, then colour, then files, screen and plate */
  const pens=[...svg.querySelectorAll('.wm-pen')],ribs=[...svg.querySelectorAll('.wm-rib')],fills=[...svg.querySelectorAll('.wm-fill,.wm-hatch path,text,.wm-grain')];
  let lastK=-1;
  function setReveal(k){k=Math.max(0,Math.min(1,k));if(k===lastK)return;lastK=k;
    host.style.visibility=k<=0?'hidden':'';host.classList.toggle('wm-live',k>=.98);
    if(reduce.matches){host.style.opacity=String(Math.min(1,k*1.6));pens.forEach(p=>p.style.strokeDashoffset='0');ribs.forEach(p=>p.style.fillOpacity='');host.style.setProperty('--dk',k>=.98?'1':'0');return;}
    host.style.opacity='';const n=pens.length,pk=Math.min(1,k/.62);
    pens.forEach((p,j)=>{const t=Math.max(0,Math.min(1,(pk-j/n*.6)/.4));p.style.strokeDasharray='1';p.style.strokeDashoffset=String(1-t);});
    const gr=svg.querySelector('.wm-grain');if(gr)gr.style.opacity=String(.55*Math.max(0,Math.min(1,(k-.4)/.4)));const m=ribs.length;ribs.forEach((p,j)=>{const t=Math.max(0,Math.min(1,(pk-j/m*.6-.12)/.3));p.style.fillOpacity=t<1?t.toFixed(3):'';});
    const fk=Math.max(0,Math.min(1,(k-.4)/.4)),fv=fk<1?String(fk):'';fills.forEach(f=>{f.style.fillOpacity=fv;f.style.strokeOpacity=fv;});
    host.style.setProperty('--dk',Math.max(0,Math.min(1,(k-.72)/.28)).toFixed(3));}
  return {select:i=>select(i,true),next,current:()=>cur,setPlaying:v=>{if(v!==playing)pp.click();},setReveal,el:host};}
self.ArchiveReader={mount};
})();
