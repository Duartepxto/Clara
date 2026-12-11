// Coloured initials used for processes, apps and startup entries.
const tones=['#2570e6','#7a52e0','#1d8c5e','#b4620f','#0f8592','#c23b2e','#5d6d8a','#c2307a'];
const vendors=new Set(['adobe','microsoft','google','maxon','blackmagic','nvidia','amd','intel','lenovo','epic','autodesk','apple','mozilla','jetbrains']);
export function monogram(name){
 const words=String(name||'?').replace(/\.lnk$/i,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(' ').filter(Boolean);
 const word=(words.length>1&&vendors.has(words[0].toLowerCase())?words[1]:words[0])||'?';
 const two=Array.from(word).slice(0,2),joined=two.join('');
 return two.length>1&&joined===joined.toLocaleUpperCase('pt-PT')?joined:(two[0]||'?').toLocaleUpperCase('pt-PT')+(two[1]||'').toLocaleLowerCase('pt-PT');
}
export function tone(name){let h=0;for(const c of String(name||''))h=(h*31+c.codePointAt(0))>>>0;return tones[h%tones.length]}
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function avatar(name,cls='live-avatar'){return `<i class="${cls}" aria-hidden="true" style="--tone:${tone(name)}">${escape(monogram(name))}</i>`}
