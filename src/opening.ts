// Two studio flags cast a strip of light across the portrait. The flags
// move perpendicular to the strip, so tracing along it keeps the light still.
const top=document.querySelector<HTMLElement>('#top')!;
const print=top.querySelector<HTMLElement>('.frame')!;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let pointer:number|undefined;
let idle=0;

function restore(){
  clearTimeout(idle);
  idle=0;
  pointer=undefined;
  top.classList.remove('directing','lit');
  print.style.removeProperty('--offset');
}

function direct(e:PointerEvent){
  if(!e.isPrimary||reduced.matches||document.hidden)return;
  const held=pointer===e.pointerId;
  if(!held&&e.pointerType!=='mouse')return;
  const box=print.getBoundingClientRect();
  const x=e.clientX-box.left-box.width/2;
  const y=e.clientY-box.top-box.height/2;
  // tan(52deg) is the slope of the beam in opening.css.
  const distance=(1.28*x-y)/(1.28*box.width+box.height);
  const offset=Math.max(-1,Math.min(1,distance*2))*(held?12:3.8);
  top.classList.toggle('directing',held);
  top.classList.add('lit');
  print.style.setProperty('--offset',offset+'%');
  clearTimeout(idle);
  if(!held)idle=window.setTimeout(restore,1250);
}

print.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0||reduced.matches)return;
  pointer=e.pointerId;
  print.setPointerCapture(pointer);
  direct(e);
});
print.addEventListener('pointermove',direct);
print.addEventListener('pointerleave',()=>{if(pointer===undefined)restore()});
for(const type of ['pointerup','pointercancel','lostpointercapture'] as const){
  print.addEventListener(type,e=>{if(pointer===e.pointerId)restore()});
}
window.addEventListener('blur',restore);
document.addEventListener('visibilitychange',restore);
reduced.addEventListener('change',restore);

// The entrance is only for direct visits to the cover. Deep links and
// restored scroll positions should not replay it below the fold.
if((location.hash&&location.hash!=='#top')||(location.protocol!=='file:'&&location.pathname!==document.body.dataset.home)||scrollY>top.offsetHeight){
  top.classList.add('still');
}
export function fadeCover(){
  if(idle||pointer!==undefined)restore();
}
