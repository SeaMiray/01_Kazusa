const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(.19,.78,.22,1)';
const active = new Set<Animation>();

function play(el:Element, frames:Keyframe[], duration:number, delay=0, easing=ease) {
  const anim=el.animate(frames,{duration,delay,easing,fill:'backwards'});
  active.add(anim);
  anim.onfinish=anim.oncancel=()=>active.delete(anim);
  return anim;
}
reduced.addEventListener('change',()=>{
  if(reduced.matches) for(const anim of active) anim.finish();
});

const stop = (nodes:Element[])=>nodes.forEach(n=>n.getAnimations().forEach(anim=>{
  if(active.has(anim)) anim.cancel();
}));
export function shiftLabel(picks:HTMLElement[],release:HTMLElement,from:number,to:number,direction:number) {
  if(reduced.matches||!picks[to].offsetWidth) return;
  const bar=picks[to].querySelector('.indicator')!;
  const distance=picks[from].offsetLeft-picks[to].offsetLeft;
  stop([bar]);
  play(bar,[{transform:'translateX('+distance+'px)'},{transform:'none'}],430);
  release.querySelectorAll('h3,.note').forEach((node,i)=>{
    stop([node]);
    play(node,[{opacity:0,transform:'translateY('+direction*12+'px)'},{opacity:1,transform:'none'}],390,i*40);
  });
}

let flight:Animation|undefined;
let leaf:HTMLElement|undefined;
export function clearFlight(){
  flight?.cancel();
  flight=undefined;
  leaf?.remove();
  leaf=undefined;
  document.querySelector('.flying-cover')?.remove();
  document.querySelectorAll<HTMLElement>('dialog .book').forEach(b=>{
    stop(Array.from(b.children));
    b.querySelector<HTMLElement>('.sleeve')?.style.removeProperty('opacity');
  });
}

// Only the header can be pulled down. Keep the track list free to scroll.
export function enablePullDown(dialog:HTMLDialogElement) {
  const head=dialog.querySelector<HTMLElement>('.book-head')!;
  const handle=head.querySelector<HTMLButtonElement>('.pull')!;
  const narrow=matchMedia('(max-width:740px)');
  let pointer=-1,start=0,offset=0,lastY=0,lastTime=0,velocity=0;
  let motion:Animation|undefined;
  function reset(){
    motion?.cancel();
    motion=undefined;
    pointer=-1;
    dialog.style.removeProperty('--shade');
    dialog.style.removeProperty('translate');
  }
  head.addEventListener('pointerdown',e=>{
    if(!narrow.matches || !e.isPrimary || e.button!==0 || (e.target as Element).closest('button:not(.pull),input'))return;
    reset();
    pointer=e.pointerId;
    start=lastY=e.clientY;
    lastTime=e.timeStamp;
    velocity=offset=0;
    (e.target===handle?handle:head).setPointerCapture(pointer);
  });
  handle.onclick=()=>{if(!motion && offset<5)dialog.close()};
  head.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer)return;
    if(!offset && e.clientY-start<5)return;
    if(!offset)clearFlight();
    const dt=e.timeStamp-lastTime;
    if(dt>0)velocity=.4*velocity+.6*(e.clientY-lastY)/dt;
    lastY=e.clientY;
    lastTime=e.timeStamp;
    offset=Math.max(0,lastY-start);
    if(reduced.matches)return;
    dialog.style.translate='0 '+offset+'px';
    dialog.style.setProperty('--shade',String(Math.max(.1,1-offset/dialog.clientHeight)));
  });
  function release(e:PointerEvent){
    if(e.pointerId!==pointer)return;
    pointer=-1;
    const speed=e.timeStamp-lastTime<90 ? velocity : 0;
    const dismiss=e.type==='pointerup' && offset>25 && offset+speed*100>Math.min(135,dialog.clientHeight*.18);
    const finish=()=>{reset();if(dismiss && dialog.open)dialog.close()};
    if(!offset || reduced.matches){finish();return}
    const target=dismiss?dialog.clientHeight:0;
    dialog.style.setProperty('--shade',dismiss?'0':'1');
    motion=play(dialog,[{translate:'0 '+offset+'px'},{translate:'0 '+target+'px'}],
      dismiss?230:310,0,dismiss?'cubic-bezier(.34,.1,.55,1)':ease);
    const current=motion;
    current.addEventListener('finish',()=>{
      if(current!==motion)return;
      if(dismiss)dialog.dataset.pulled='';
      finish();
    });
  }
  head.addEventListener('pointerup',release);
  head.addEventListener('pointercancel',release);
  head.addEventListener('lostpointercapture',release);
  dialog.addEventListener('close',reset);
  narrow.addEventListener('change',reset);
}
export function openSleeve(dialog:HTMLDialogElement,source:HTMLElement,book:HTMLElement){
  if(reduced.matches)return;
  const target=book.querySelector<HTMLElement>('.front .sleeve')!;
  const to=target.getBoundingClientRect();
  const start=source.getBoundingClientRect();
  const spread=getComputedStyle(book).display==='grid';
  const [left,right]=Array.from(book.children);
  if(spread) {
    play(left,[{transform:'perspective(1550px) rotateY(68deg)',opacity:0},{transform:'none',opacity:1}],600);
    play(right,[{transform:'perspective(1550px) rotateY(-83deg)',opacity:0},{transform:'none',opacity:1}],690,45);
  } else {
    play(right,[{opacity:0,transform:'translateY(-16px)'},{opacity:1,transform:'none'}],480,115);
  }
  if(!start.width||start.bottom<0||start.top>innerHeight||!to.width)return;
  const copy=document.createElement('img');
  copy.className='flying-cover';
  copy.alt='';
  copy.src=target.querySelector('img')!.src;
  const dx=start.left-to.left,dy=start.top-to.top;
  Object.assign(copy.style,{left:to.left+'px',top:to.top+'px',width:to.width+'px',height:to.height+'px'});
  target.style.opacity='0';
  dialog.append(copy);
  const ratio=start.width/to.width;
  const pose=(x:number,y:number,scale:number,angle:number)=>
    'perspective(1300px) translate3d('+x+'px,'+y+'px,0) rotateY('+angle+'deg) scale('+scale+')';
  const anim=play(copy,[
    {transform:pose(dx,dy,ratio,0)},
    {transform:pose(dx*.51,dy*.46-12,ratio*.47+.57,-12),offset:.42},
    {transform:pose(0,0,1,0)}
  ],590,0,'cubic-bezier(.25,.54,.16,1)');
  flight=anim;
  anim.addEventListener('finish',()=>{
    if(anim!==flight)return;
    target.style.removeProperty('opacity');
    copy.remove();flight=undefined;
  });
}

// Two faces of the moving leaf. The old page remains visible on the near
// side until it passes the spine, then the incoming print faces the reader.
export function turnPage(oldBook:HTMLElement,book:HTMLElement,side:number) {
  if(reduced.matches)return;
  if(getComputedStyle(book).display!=='grid'){
    const sleeve=book.querySelector('.front .sleeve')!;
    stop([sleeve]);
    play(sleeve,[
      {opacity:.14,transform:'perspective(720px) rotateY('+(-side*78)+'deg)'},
      {opacity:1,transform:'perspective(720px) rotateY(0)'}
    ],485);
    return;
  }
  const wrap=document.createElement('div');
  wrap.className='leaf';
  wrap.inert=true;
  wrap.setAttribute('aria-hidden','true');
  const still=oldBook.children[side>0?0:1].cloneNode(true) as HTMLElement;
  const near=oldBook.children[side>0?1:0].cloneNode(true) as HTMLElement;
  const far=book.children[side>0?0:1].cloneNode(true) as HTMLElement;
  wrap.append(still,near,far);
  for(const node of wrap.querySelectorAll('[data-related]'))node.removeAttribute('data-related');
  Object.assign(wrap.style,{top:book.offsetTop+'px',height:book.offsetHeight+'px'});
  book.parentElement!.append(wrap);
  leaf=wrap;
  const rotate=(a:number)=>'perspective(1600px) rotateY('+a+'deg)';
  const curve='cubic-bezier(.35,.01,.15,1)';
  play(near,[{transform:rotate(0)},{transform:rotate(-180*side)}],670,0,curve);
  const anim=play(far,[{transform:rotate(180*side)},{transform:rotate(0)}],670,0,curve);
  anim.addEventListener('finish',()=>{wrap.remove();if(leaf===wrap)leaf=undefined});
}
