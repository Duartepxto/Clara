export function enhanceNative(icon){
 const native=window.claraDesktop;if(!native)return;
 document.body.classList.add('is-native');
 document.querySelectorAll('#local-backup-form input[name=source],#local-backup-form input[name=destination],#local-folder-form input[name=source]').forEach(input=>{
  if(input.closest('.native-folder-field'))return;
  const wrap=document.createElement('span');wrap.className='native-folder-field';input.replaceWith(wrap);wrap.append(input);
  const button=document.createElement('button');button.type='button';button.className='icon-btn';button.setAttribute('aria-label','Escolher '+(input.name==='destination'?'pasta de destino':'pasta de origem'));button.innerHTML=icon('folder');button.disabled=input.disabled;
  button.addEventListener('click',async()=>{button.disabled=true;try{const chosen=await native.chooseFolder();if(chosen){input.value=chosen;input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}))}}finally{button.disabled=input.disabled}});wrap.append(button);
 });
}
