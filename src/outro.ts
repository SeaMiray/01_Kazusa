const footer=document.querySelector<HTMLElement>('#links')!;
const sources=footer.querySelector<HTMLElement>('.sources')!;
const networks=footer.querySelector<HTMLElement>('.networks')!;
const credits=footer.querySelector<HTMLButtonElement>('.credits')!;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

function showCredits(show:boolean) {
  networks.hidden=show;
  sources.hidden=!show;
  credits.setAttribute('aria-expanded',String(show));
}
credits.onclick=()=>{
  showCredits(!!sources.hidden);
  if(!sources.hidden){
    const title=sources.querySelector('h2')!;
    title.focus({preventScroll:true});
    if(title.getBoundingClientRect().top<66)title.scrollIntoView({block:'start'});
  }
};
footer.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!sources.hidden){
    showCredits(false);
    credits.focus({preventScroll:true});
  }
});
new IntersectionObserver(([entry])=>{
  if(!entry.isIntersecting&&!sources.hidden)showCredits(false);
}).observe(footer);
document.querySelectorAll('a[href="#links"]').forEach(link=>link.addEventListener('click',()=>showCredits(false)));

// The four dividers act like damped strings with fixed ends. Each stroke
// starts under the pointer, then releases into a short, silent vibration.
function stringFor(link:HTMLAnchorElement){
  const path=link.querySelector('.string path')!;
  let frame=0;
  function rest(){
    cancelAnimationFrame(frame);
    frame=0;
    path.setAttribute('d','M0 16H600');
  }
  function pluck(fraction:number, direction:number){
    if(reduced.matches)return;
    cancelAnimationFrame(frame);
    const x=600*Math.min(.9,Math.max(.1,fraction));
    const start=performance.now();
    const update=(now:number)=>{
      const t=Math.max(0,now-start)/1000;
      if(t>.95||document.hidden||networks.hidden){rest();return}
      const displacement=direction*13*Math.exp(-5.3*t)*Math.sin(23*t);
      const y=16+displacement;
      path.setAttribute('d',`M0 16 Q${x*.74} ${y} ${x} ${y} Q${x+(600-x)*.26} ${y} 600 16`);
      frame=requestAnimationFrame(update);
    };
    frame=requestAnimationFrame(update);
  }
  link.addEventListener('pointerenter',e=>{
    const rect=link.getBoundingClientRect();
    pluck((e.clientX-rect.left)/rect.width,e.clientY<rect.top+rect.height/2?1:-1);
  });
  link.addEventListener('focus',()=>{if(link.matches(':focus-visible'))pluck(.5,1)});
  reduced.addEventListener('change',rest);
  return pluck;
}
const rows=Array.from(networks.querySelectorAll('a'));
const strings=rows.map(stringFor);
let previous:HTMLAnchorElement|undefined;
networks.addEventListener('touchstart',e=>{
  previous=(e.target as Element).closest('a')??undefined;
},{passive:true});
networks.addEventListener('touchmove',e=>{
  const touch=e.touches[0];
  const row=rows.find(link=>{
    const rect=link.getBoundingClientRect();
    return touch.clientY>=rect.top&&touch.clientY<=rect.bottom;
  });
  if(row&&row!==previous){
    const rect=row.getBoundingClientRect();
    strings[rows.indexOf(row)]((touch.clientX-rect.left)/rect.width,1);
  }
  previous=row;
},{passive:true});

// Return from the last image to the front cover through black.
export function returnToCover(go:()=>void){
  if(reduced.matches||!document.startViewTransition){go();return}
  const root=document.documentElement;
  root.classList.add('homecoming');
  const transition=document.startViewTransition(go);
  transition.finished.finally(()=>root.classList.remove('homecoming'));
}
