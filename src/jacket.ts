// The curl is a moving fold in the plane of the sleeve. The printed reverse
// reflects about that fold. Its text is printed from the other side of the sheet.
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const rack=document.querySelector<HTMLElement>('.rack')!;
const canvas=rack.querySelector('canvas')!;
const ctx=canvas.getContext('2d');
const liner=document.createElement('canvas');
const back=liner.getContext('2d');
const paper=rack.querySelector<HTMLImageElement>('.paper-source')!;
const clamp=(x:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
let frame=0,progress=0,direction=1,bias=0;
let front:HTMLImageElement;
let below:HTMLImageElement;
let source:HTMLElement|undefined;
let printPending=false;
let inputFrame=0;
let edge:CanvasGradient;
let linerCard:HTMLElement|undefined;

function printBack(card:HTMLElement){
  if(!back)return;
  const n=liner.width;
  back.fillStyle='#272624';
  back.fillRect(0,0,n,n);
  if(paper.naturalWidth){
    const grain=back.createPattern(paper,'repeat');
    if(grain){back.fillStyle=grain;back.globalAlpha=.09;back.fillRect(0,0,n,n);back.globalAlpha=1}
  }
  back.save();
  back.scale(n/1000,n/1000);
  const tracks:string[]=JSON.parse(card.dataset.tracks||'[]');
  back.textAlign='left';
  back.fillStyle='#d0cdc6';
  back.font='400 55px Anton, sans-serif';
  back.fillText('KAZUSA',88,170);
  const step=Math.min(54,525/tracks.length);
  tracks.forEach((track,i)=>{
    const row=498+(i-(tracks.length-1)/2)*step;
    back.font='500 16px "IBM Plex Mono", monospace';
    back.fillStyle='#aaa7a0';
    back.fillText(String(i+1).padStart(2,'0'),88,row);
    back.font='500 22px "Inter Tight Variable", sans-serif';
    back.fillStyle='#d0cdc6';
    back.fillText(track,132,row,680);
  });
  back.font='500 17px "IBM Plex Mono", monospace';
  back.fillStyle='#aaa7a0';
  back.fillText('K U M A M O T O     /     J A P A N',88,862);
  back.restore();
}

function start(old:HTMLElement,next:HTMLElement,side:number){
  if(!ctx||!back||reduce.matches||!rack.offsetWidth)return false;
  if(!frame&&source===old&&side===direction&&below===next.querySelector('img'))return true;
  resetFold();
  front=old.querySelector('img')!;
  below=next.querySelector('img')!;
  if(!front.naturalWidth||!below.naturalWidth)return false;
  source=old;
  direction=side;
  const n=Math.min(1240,Math.ceil(rack.clientWidth*Math.max(1.5,devicePixelRatio)));
  if(canvas.width!==n||canvas.height!==n){
    canvas.width=canvas.height=liner.width=liner.height=n;
    linerCard=undefined;
    edge=ctx.createLinearGradient(0,0,n,0);
    edge.addColorStop(0,'#ffffff35');edge.addColorStop(.006,'#0007');
    edge.addColorStop(.011,'#fff1');edge.addColorStop(.03,'#0007');
    edge.addColorStop(.033,'#ffffff35');edge.addColorStop(.041,'#0000');
  }
  printPending=linerCard!==old;
  canvas.hidden=false;
  return true;
}

function draw(amount:number){
  if(!ctx||!source)return;
  progress=clamp(amount);
  if(printPending){
    printBack(source);
    linerCard=source;
    printPending=false;
  }
  const n=canvas.width;
  const a=bias;
  const x=direction*Math.cos(a),y=Math.sin(a);
  const distance=(.5-progress)*(Math.abs(x)+Math.abs(y))*n;
  const cx=n*.5+x*distance,cy=n*.5+y*distance;
  const t=x*cx+y*cy;
  const bend=Math.sin(progress*Math.PI);
  ctx.clearRect(0,0,n,n);
  ctx.drawImage(below,0,0,n,n);
  ctx.fillStyle=edge;ctx.fillRect(0,0,n,n);
  const shadow=ctx.createLinearGradient(cx,cy,cx+x*n*.22,cy+y*n*.22);
  shadow.addColorStop(0,'rgba(0,0,0,'+(.18+.58*bend)+')');
  shadow.addColorStop(.22,'rgba(0,0,0,'+(.09+.24*bend)+')');
  shadow.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=shadow;ctx.fillRect(0,0,n,n);
  // Clip to the paper in front of the fold line.
  ctx.save();
  ctx.beginPath();
  for(const [u,v] of [[0,-2],[0,2],[-2,2],[-2,-2]]){
    ctx.lineTo(cx+n*(x*u-y*v),cy+n*(y*u+x*v));
  }
  ctx.closePath();ctx.clip();
  ctx.drawImage(front,0,0,n,n);
  ctx.fillStyle=edge;ctx.fillRect(0,0,n,n);
  const span=n*(.055+.115*bend);
  const gradient=ctx.createLinearGradient(cx,cy,cx-x*span,cy-y*span);
  gradient.addColorStop(0,'rgba(255,250,238,.53)');
  gradient.addColorStop(.025,'rgba(255,248,227,.29)');
  gradient.addColorStop(.21,'rgba(255,247,230,.07)');
  gradient.addColorStop(.65,'rgba(0,0,0,.11)');
  gradient.addColorStop(1,'rgba(0,0,0,0)');
  ctx.save();
  ctx.transform(1-2*x*x,-2*x*y,-2*x*y,1-2*y*y,2*x*t,2*y*t);
  ctx.translate(n,0);ctx.scale(-1,1);
  ctx.shadowColor='#000b';ctx.shadowBlur=Math.min(25,span*.32);
  ctx.shadowOffsetX=-x*span*.14;
  ctx.drawImage(liner,0,0,n,n);
  ctx.restore();
  ctx.fillStyle=gradient;ctx.fillRect(0,0,n,n);
  ctx.restore();
}

export function resetFold(){
  cancelAnimationFrame(frame);
  cancelAnimationFrame(inputFrame);inputFrame=0;
  frame=0;progress=0;source=undefined;
  canvas.hidden=true;
  delete rack.dataset.under;
  rack.style.removeProperty('--lift');
}
reduce.addEventListener('change',resetFold);
window.addEventListener('resize',resetFold);

function settle(end:number,ms:number,speed=0){
  cancelAnimationFrame(frame);
  cancelAnimationFrame(inputFrame);inputFrame=0;
  const initial=progress,angle=bias,time=performance.now();
  // Continue at the release velocity and brake to rest on the stack.
  const velocity=clamp(speed*ms/rack.clientWidth,0,2.5*Math.abs(end-initial));
  function tick(now:number){
    const p=clamp((now-time)/ms);
    if(p>=1){resetFold();return}
    const smooth=p*p*(3-2*p);
    // Let the diagonal crease straighten as the sleeve comes to rest.
    bias=angle*(1-.86*smooth);
    draw(initial+(end-initial)*smooth+Math.sign(end-initial)*velocity*p*(1-p)*(1-p));
    frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
}

export function follow(cards:HTMLElement[],current:number,dx:number,dy:number,gripX:number,gripY:number){
  const side=dx<0?1:-1;
  if(!start(cards[current],cards[(current+side+cards.length)%cards.length],side))return;
  rack.dataset.under=String(side);
  const w=rack.clientWidth;
  const travel=clamp(Math.abs(dx)/w,0,1.5);
  const lift=1-Math.exp(-travel*9);
  const vertical=clamp(dy/w,-.32,.32);
  // A paper fold bisects the path of the held point. Ease the grip in
  // from the outer edge so a touch near the middle never opens it at once.
  const inset=clamp(side>0?1-gripX:gripX,0,.48);
  const slope=clamp((gripY-.5)*.36-vertical/(travel+.16),-.42,.42)*lift;
  const depth=travel*.5+inset*(1-Math.exp(-travel/(.08+inset*.52)));
  const height=clamp(gripY+vertical*.5);
  bias=Math.atan(slope);
  progress=clamp((depth+Math.max(0,slope)-height*slope)/(1+Math.abs(slope)));
  rack.style.setProperty('--lift',String(lift));
  if(!inputFrame)inputFrame=requestAnimationFrame(()=>{
    inputFrame=0;
    draw(progress);
  });
}

export function releaseDrag(speed=0){
  if(source&&!frame)settle(0,clamp(195+progress*350-speed*65,150,430),speed);
  delete rack.dataset.under;
  rack.style.removeProperty('--lift');
}

export function turn(cards:HTMLElement[],from:number,to:number,side:number,speed:number){
  const held=!!rack.dataset.under;
  if(!start(cards[from],cards[to],side))return;
  if(!held)bias=.28;
  settle(1,held?clamp(195+370*(1-progress)-speed*110,190,510):690,held?speed:0);
}

// Highlights and pitch follow a mouse only. A touch starts a page turn directly.
const hover=matchMedia('(hover:hover) and (pointer:fine)');
function flatten(){
  for(const key of ['--pitch','--yaw','--gloss'])rack.style.removeProperty(key);
}
rack.addEventListener('pointermove',e=>{
  if(!hover.matches||reduce.matches||e.buttons||e.pointerType!=='mouse')return;
  const rect=rack.getBoundingClientRect();
  const u=clamp((e.clientX-rect.left)/rect.width);
  const v=clamp((e.clientY-rect.top)/rect.height);
  rack.style.setProperty('--pitch',(v-.5)*-6+'deg');
  rack.style.setProperty('--yaw',(u-.5)*7+'deg');
  rack.style.setProperty('--gloss',120-u*140+'%');
});
rack.addEventListener('pointerleave',flatten);
rack.addEventListener('pointerdown',flatten);
reduce.addEventListener('change',flatten);
