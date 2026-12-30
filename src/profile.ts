// Move the edge of the print faster than the scene behind it. Keep the
// position continuous across the last/first seam and on interrupted swipes.
function photoEssay(figure: HTMLElement) {
  const view=figure.querySelector<HTMLButtonElement>('.viewfinder')!;
  const prints=Array.from(view.querySelectorAll<HTMLElement>('.print'));
  const images=prints.map(print=>print.querySelector('img')!);
  const labels=figure.querySelectorAll<HTMLElement>('.print-label');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const count=prints.length;
  const wrap=(i:number)=>((i%count)+count)%count;
  let position=0, target=0, frame=0;

  function paint(value:number){
    position=value;
    prints.forEach((print,i)=>{
      const distance=wrap(i-value+count/2)-count/2;
      const amount=Math.abs(distance);
      print.style.visibility=amount<1?'visible':'hidden';
      if(amount>=1)return;
      print.style.transform='translate3d('+distance*102+'%,0,0)';
      images[i].style.translate=-distance*76+'%';
      print.style.setProperty('--shade',String(Math.min(1,amount*4)));
    });
  }

  function settle(next:number,speed=0){
    cancelAnimationFrame(frame);
    target=next;
    const focusLabel=!!figure.querySelector('.print-label :focus');
    prints.forEach((print,i)=>{
      const hidden=i!==wrap(next);
      print.setAttribute('aria-hidden',String(hidden));
      labels[i].hidden=hidden;
    });
    if(focusLabel)(labels[wrap(next)].querySelector('button')??view).focus({preventScroll:true});
    const from=position;
    if(reduced.matches||from===next){paint(next);return}
    // Start the incoming image at the edge before the next browser paint.
    paint(from);
    const start=performance.now();
    const duration=Math.max(220,Math.min(740,740*Math.sqrt(Math.abs(next-from)))/(1+speed*.45));
    const step=(now:number)=>{
      const t=Math.min(1,Math.max(0,(now-start)/duration));
      paint(next+(from-next)*(1-t)**3);
      frame=t<1?requestAnimationFrame(step):0;
    };
    frame=requestAnimationFrame(step);
  }

  let holdTimer=0,held=false;
  function startHold(){
    clearTimeout(holdTimer);
    held=dragged=false;
    holdTimer=window.setTimeout(()=>{
      held=true;
      view.classList.add('holding');
    },260);
  }
  function endHold(){
    clearTimeout(holdTimer);
    view.classList.remove('holding');
  }
  let pointer=-1, start=0, origin=0, dragged=false;
  let sampleX=0, sampleTime=0, velocity=0;
  function advance(delta:number){
    if(pointer!==-1||view.classList.contains('holding'))return;
    settle(target+delta);
  }
  figure.querySelectorAll<HTMLButtonElement>('[data-wind]').forEach(button=>{
    button.onclick=()=>advance(Number(button.dataset.wind));
  });
  figure.addEventListener('keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowRight','ArrowLeft'].includes(e.key))return;
    e.preventDefault();
    advance(e.key==='ArrowRight'?1:-1);
  });
  view.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    pointer=e.pointerId;
    start=sampleX=e.clientX;
    sampleTime=e.timeStamp;
    startHold();
    velocity=0;
    view.setPointerCapture(pointer);
  });
  view.addEventListener('pointermove',e=>{
    if(e.pointerId!==pointer)return;
    const dx=start-e.clientX;
    if(!dragged){
      if(Math.abs(dx)<7)return;
      cancelAnimationFrame(frame);
      endHold();
      origin=position;
      dragged=true;
    }
    const dt=e.timeStamp-sampleTime;
    if(dt>0)velocity=.35*velocity+.65*(sampleX-e.clientX)/dt;
    sampleX=e.clientX;
    sampleTime=e.timeStamp;
    if(!reduced.matches)paint(origin+Math.max(-1,Math.min(1,dx/view.clientWidth)));
  });
  function finish(e:PointerEvent){
    if(e.pointerId!==pointer)return;
    pointer=-1;
    endHold();
    if(!dragged)return;
    const dx=start-e.clientX;
    const speed=e.timeStamp-sampleTime<85?velocity:0;
    const projected=dx+Math.max(-1,Math.min(1,speed))*105;
    const commit=e.type==='pointerup'&&Math.abs(dx)>16&&Math.abs(projected)>Math.min(90,view.clientWidth*.23);
    settle(Math.round(origin)+(commit?Math.sign(projected):0),Math.abs(speed));
  }
  view.addEventListener('pointerup',finish);
  view.addEventListener('pointercancel',finish);
  view.addEventListener('lostpointercapture',finish);
  view.oncontextmenu=e=>{if(held && pointer!==-1)e.preventDefault()};
  // Keyboard users can hold Space to inspect the original print.
  view.onkeydown=e=>{
    if(e.code!=='Space'||e.repeat)return;
    startHold();
  };
  view.onkeyup=e=>{
    if(e.code!=='Space')return;
    if(held)e.preventDefault();
    endHold();
  };
  view.onblur=endHold;
  view.onclick=e=>{
    if((!dragged&&!held)||!e.detail)advance(1);
    dragged=false;
  };
  reduced.addEventListener('change',()=>settle(target));
}
document.querySelectorAll<HTMLElement>('#profile figure').forEach(photoEssay);
