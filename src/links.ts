// Each release has a static page for link previews. Page turns share one
// history entry so Back closes the booklet in a single step.
const home=document.body.dataset.home!;
const online=location.protocol!=='file:';
const share=document.querySelector<HTMLButtonElement>('#share')!;
const status=document.querySelector<HTMLOutputElement>('#share-status')!;
const field=document.querySelector<HTMLInputElement>('#share-url')!;
const books=Array.from(document.querySelectorAll<HTMLElement>('.book'));
let timer=0;
share.hidden=!online;

export function linkedBook(){
  return online ? books.findIndex(b=>b.dataset.path===location.pathname.replace(/\/?$/,'/')) : -1;
}

function resetShare(){
  clearTimeout(timer);
  field.hidden=status.hidden=true;
}

export function showLink(i:number){
  resetShare();
  if(!online)return;
  const title=books[i].querySelector('h3')!.textContent+' — Kazusa';
  const path=books[i].dataset.path!;
  document.title=title;
  if(linkedBook()<0)history.pushState({book:true},'',path);
  else if(linkedBook()!==i)history.replaceState(history.state,'',path);
}

export function closeLink(){
  resetShare();
  if(!online)return;
  document.title='Kazusa | Official Website';
  if(linkedBook()<0)return;
  if(history.state?.book)history.back();
  else history.replaceState(null,'',home+'#music');
}

share.onclick=async()=>{
  resetShare();
  const i=linkedBook();
  if(i<0)return;
  const url=new URL(books[i].dataset.path!,location.origin).href;
  if(navigator.share){
    try{await navigator.share({title:document.title,url});return}
    catch(error){if(error instanceof Error && error.name==='AbortError')return}
  }
  if(i!==linkedBook())return;
  try{
    await navigator.clipboard.writeText(url);
    if(i!==linkedBook())return;
    status.hidden=false;
    status.textContent='リンクをコピーしました';
    timer=window.setTimeout(resetShare,2000);
  } catch {
    field.value=url;
    field.hidden=false;
    field.focus();
    field.select();
  }
};
field.onblur=resetShare;
