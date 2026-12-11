// Native buttons remain tabbable; arrows accelerate the long working lists.
const listSelector='.catalog-entries,.library-inspector-entries,.protection-browse-list';
document.addEventListener('keydown',event=>{
 const list=event.target.closest(listSelector);if(!list||!event.target.closest('button')||!['ArrowUp','ArrowDown','Home','End'].includes(event.key))return;
 const buttons=[...list.querySelectorAll('button:not(:disabled)')],index=buttons.indexOf(event.target.closest('button'));if(index<0)return;
 event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:Math.max(0,Math.min(buttons.length-1,index+(event.key==='ArrowDown'?1:-1)));buttons[next]?.focus();
});
