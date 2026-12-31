import {follow,releaseDrag,turn,resetFold} from './jacket';
import {shiftLabel,clearFlight,openSleeve,turnPage,enablePullDown} from './motion';
import {linkedBook,showLink,closeLink} from './links';
import {fadeCover} from './opening';
import './glass';
import './profile';
import {returnToCover} from './outro';
const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const all = <T extends HTMLElement = HTMLElement>(selector: string) => Array.from(document.querySelectorAll<T>(selector));
const wrap = (i: number, n: number) => ((i % n) + n) % n;
const count = (n: number) => String(n + 1).padStart(2, '0');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
if (innerWidth > document.documentElement.clientWidth) document.documentElement.style.scrollbarGutter = 'stable';
const header = get('header');
const menu = get('#menu');
const mobile = get('#mobile');
const music = get('#music');
const dialog = get<HTMLDialogElement>('dialog');
const cards = all<HTMLButtonElement>('.case');
const picks = all<HTMLButtonElement>('[data-pick]');
const details = all('.release');
const books = all('.book');
const rack = get('.rack');
let current = 0;

function toggleMenu(open: boolean) {
  mobile.hidden = !open;
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
  document.body.classList.toggle('menu-open', open);
  get('main').inert = get('footer').inert = open;
}
menu.onclick = () => toggleMenu(!!mobile.hidden);
all('nav a, .mark').forEach(link => link.onclick = () => toggleMenu(false));
all<HTMLAnchorElement>('a[href^="#"]').forEach(link => link.addEventListener('click', e => {
  if (e.ctrlKey || e.shiftKey || e.metaKey || e.altKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  e.preventDefault();
  const homecoming=link.classList.contains('back-top');
  const go=()=>{
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    target.tabIndex = -1;
    target.focus({preventScroll:true});
    target.scrollIntoView({behavior:reduced.matches || homecoming ? 'instant' : 'smooth'});
  };
  if(homecoming)returnToCover(go);
  else go();
}));
matchMedia('(max-width: 740px)').addEventListener('change', () => toggleMenu(false));

function select(index: number, animate=true, speed=0) {
  const focusPick = picks.includes(document.activeElement as HTMLButtonElement);
  const focusCard = cards.includes(document.activeElement as HTMLButtonElement);
  const old=current;
  current = wrap(index, cards.length);
  const side=Math.sign(index-old);
  const change=animate && old!==current;
  if(change && !dialog.open) turn(cards,old,current,side,speed);
  if(!animate) resetFold();
  for(const [layer,step] of [['.stack-next',1],['.stack-back',2]] as const){
    const img=get<HTMLImageElement>(layer);
    const art=cards[wrap(current+step,cards.length)].querySelector('img')!;
    if(img.src!==art.src)img.src=art.src;
  }
  if(dialog.open) clearFlight();
  const half = Math.floor(cards.length / 2);
  cards.forEach((card, i) => {
    // Use the nearest side for the incoming jacket, including at the ends.
    const offset = wrap(i - current + half, cards.length) - half;
    card.dataset.offset = String(offset);
    picks[i].setAttribute('aria-pressed', String(i === current));
    card.setAttribute('aria-hidden', String(i !== current));
    card.tabIndex = offset === 0 ? 0 : -1;
    card.setAttribute('aria-label', card.dataset.title +
      (offset === 0 ? ' のトラックリストを開く' : ' を選択'));
    details[i].hidden = current !== i;
    books[i].hidden = current !== i;
  });
  if (focusPick && !dialog.open) picks[current].focus({preventScroll:true});
  const strip = get('.thumbnails');
  const active = picks[current];
  if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({left:active.offsetLeft + (active.offsetWidth - strip.clientWidth)/2,behavior:reduced.matches?'instant':'smooth'});
  if (focusCard && !dialog.open) cards[current].focus({preventScroll:true});
  get('#index').textContent = count(current);
  if (dialog.open) {
    dialog.scrollTop = 0;
    showLink(current);
    if(change) turnPage(books[old],books[current],side);
  } else if(change) shiftLabel(picks,details[current],old,current,side);
}
select(0);

let opener: HTMLElement;
function openBook(i: number, button: HTMLElement, direct=false) {
  opener = button;
  clearFlight();
  select(i,false);
  dialog.querySelector('.film-track')?.classList.remove('film-track');
  if(button.dataset.track!=null){
    books[i].querySelectorAll('li')[Number(button.dataset.track)]?.classList.add('film-track');
  }
  const source=button.querySelector<HTMLElement>('.sleeve, .moon-print') || button.closest('figure')?.querySelector<HTMLElement>('.print[aria-hidden="false"]') || cards[current];
  delete dialog.dataset.pulled;
  dialog.showModal();
  dialog.scrollTop = 0;
  showLink(current);
  if(!direct) openSleeve(dialog,source,books[current]);
}
dialog.addEventListener('scroll',()=>{if(dialog.scrollTop)clearFlight()},{passive:true});
window.addEventListener('resize',()=>{if(dialog.open)clearFlight()});
dialog.onclose = () => {
  if(dialog.open)return;
  clearFlight();
  closeLink();
  const target = opener.closest('.release') ? details[current].querySelector('button')! :
    opener.closest('.rack') ? cards[current] : opener;
  target.focus({preventScroll:true});
};
get('#close').onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target !== dialog) return;
  const box = dialog.getBoundingClientRect();
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) dialog.close();
};
all('[data-open]').forEach(b => b.onclick = () => openBook(Number(b.dataset.open), b));
all('[data-step],[data-page]').forEach(b => b.onclick = () => select(current + Number(b.dataset.step ?? b.dataset.page)));
all('[data-related]').forEach(b => b.onclick = () => {
  select(Number(b.dataset.related));
  get('#close').focus({preventScroll:true});
});
all('[data-mode]').forEach(b => b.onclick = () => {
  resetFold();
  get('#list').hidden = b.dataset.mode !== 'list';
  get('#deck').hidden = !get('#list').hidden;
  if (!get('#deck').hidden) select(current);
  all('[data-mode]').forEach(tab => tab.setAttribute('aria-pressed', String(b === tab)));
});
picks.forEach((pick,i) => pick.onclick = () => select(i));
cards.forEach((card,i) => card.onclick = () => i === current ? openBook(i,card) : select(i));

function syncBook(){
  const i=linkedBook();
  if(i<0){
    if(dialog.open)dialog.close();
    return;
  }
  if(dialog.open)select(i,false);
  else {
    if(!history.state?.book)music.scrollIntoView({behavior:'instant'});
    openBook(i,cards[i],true);
  }
}
window.addEventListener('popstate',syncBook);
syncBook();

function swipe(area: HTMLElement, change:(step:number,speed:number)=>void, drag?:HTMLElement) {
  let startX=0, startY=0, pointer=-1, moved=false, gripX=.5, gripY=.5;
  const samples: {x:number,t:number}[]=[];
  function sample(e:PointerEvent) {
    // Ignore the start of a long drag. A late flick or a pause should matter.
    while(samples.length && e.timeStamp-samples[0].t>95) samples.shift();
    samples.push({x:e.clientX,t:e.timeStamp});
  }
  area.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || (area !== rack && (e.target as Element).closest('a,button,.book-head'))) return;
    if(drag) {
      const rect=drag.getBoundingClientRect();
      gripX=(e.clientX-rect.left)/rect.width;
      gripY=(e.clientY-rect.top)/rect.height;
    }
    startX = e.clientX;
    startY = e.clientY;
    samples.length=0;
    sample(e);
    pointer = e.pointerId;
    moved = false;
  });
  area.addEventListener('pointermove', e => {
    if (pointer !== e.pointerId) return;
    sample(e);
    const x = e.clientX - startX;
    if (!moved && Math.abs(x) > 6 && Math.abs(x) > Math.abs(e.clientY-startY)*1.12) {
      moved = true;
      area.setPointerCapture(pointer);
      area.classList.add('dragging');
    }
    if (moved && drag) follow(cards,current,x,e.clientY-startY,gripX,gripY);
  });
  const finish = (e:PointerEvent) => {
    if (e.pointerId !== pointer) return;
    sample(e);
    const x = e.clientX - startX;
    const speed = e.type==='pointerup' ? Math.sign(x)*(e.clientX-samples[0].x)/Math.max(16,e.timeStamp-samples[0].t) : 0;
    const threshold=drag ? Math.min(75,drag.clientWidth*.25) : 48;
    const projected=Math.abs(x)+Math.max(-1,Math.min(1,speed))*115;
    const commit=moved && e.type==='pointerup' && Math.abs(x)>18 && projected>=threshold;
    if (commit) change(x<0?1:-1,Math.max(0,speed));
    area.classList.remove('dragging');
    if (drag && moved) releaseDrag(Math.max(0,-speed));
    pointer = -1;
  };
  window.addEventListener('pointerup', finish);
  window.addEventListener('pointercancel', finish);
  // A touch initially belongs to the child button until the rack takes over.
  area.addEventListener('lostpointercapture', e=>{if(e.target===area) finish(e)});
  area.addEventListener('click', e => {
    if (moved && e.detail) {e.stopPropagation();e.preventDefault();}
    moved = false;
  },true);
}
swipe(rack,(step,speed)=>select(current+step,true,speed),rack);
swipe(dialog,step=>select(current+step));
enablePullDown(dialog);

window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !mobile.hidden) {toggleMenu(false);menu.focus();return;}
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !mobile.hidden) return;
  const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
  if (!step) return;
  const rect = music.getBoundingClientRect();
  if (dialog.open || (!get('#deck').hidden && (music.contains(document.activeElement) ||
    (rect.top < innerHeight/2 && rect.bottom > innerHeight/2)))) select(current + step);
  else return;
  e.preventDefault();
});

const scene = get('.scene');
const films = all('.film');
const navLinks = all<HTMLAnchorElement>('header nav a');
const sections = navLinks.map(a=>get(a.hash));
let sectionIndex=-1;
let pending = false;
function syncScroll() {
  pending = false;
  const line=innerHeight*.42;
  const frames=sections.map(s=>s.getBoundingClientRect());
  const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
  let index=frames.filter(b=>b.top<=line).length-1;
  if(atEnd)index=frames.length-1;
  if(index!==sectionIndex){
    sectionIndex=index;
    navLinks.forEach((a,i)=> i===index?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
  }
  const video=frames[1];
  if(video.bottom>0 && video.top<innerHeight){
    const amount=(video.top+video.height*.5-innerHeight*.5)/(innerHeight+video.height);
    films.forEach(f=>f.style.setProperty('--drift',reduced.matches?'0px':(-amount*video.height*.048)+'px'));
  }
  header.classList.toggle('pinned', scrollY > 45);
  if(scrollY>45)fadeCover();
  if (scrollY < innerHeight * 1.2){
    const travel=reduced.matches?0:Math.max(scrollY,0);
    scene.style.setProperty('--parallax',travel*.085+'px');
    scene.style.setProperty('--fade',String(Math.min(.88,travel/innerHeight*.95)));
  }
}
reduced.addEventListener('change',syncScroll);
window.addEventListener('resize',syncScroll);
window.addEventListener('scroll', () => {
  if (!pending) {pending = true; requestAnimationFrame(syncScroll);}
},{passive:true});
syncScroll();
const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
  if (entry.isIntersecting) {entry.target.classList.add('seen');reveal.unobserve(entry.target);}
}),{threshold:0.1});
all('.music-heading, #profile article, #profile figure, .nocturne, .networks').forEach(node=>reveal.observe(node));
