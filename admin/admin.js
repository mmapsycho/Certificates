const $=id=>document.getElementById(id);
let data,sha,cfg;
const say=t=>$('msg').textContent=t;
async function api(path,opt={}){
 const r=await fetch(`https://api.github.com/repos/${cfg.owner}/${cfg.repo}/contents/${path}`,{...opt,cache:'no-store',headers:{Authorization:'Bearer '+cfg.token,Accept:'application/vnd.github+json'}});
 if(!r.ok)throw new Error(r.status===401?'The token is wrong or expired.':r.status===404?'Repository or file not found, or the token has no access.':r.status===409?'The site changed elsewhere. Reload this page and try again.':'GitHub error '+r.status+'. Check the token has Contents: Read and write.');
 return r.json();
}
const enc=s=>{let b='';new TextEncoder().encode(s).forEach(x=>b+=String.fromCharCode(x));return btoa(b)};
const dec=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g,'')),c=>c.charCodeAt(0)));
async function load(){
 say('Loading…');
 const f=await api('courses.json');sha=f.sha;data=JSON.parse(dec(f.content));
 $('name').value=data.name;$('heading').value=data.heading;
 $('login').hidden=true;$('editor').hidden=false;render();say('');
}
async function shrink(file){
 const img=await createImageBitmap(file),k=Math.min(1,1600/Math.max(img.width,img.height));
 const c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;
 const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
 return c.toDataURL('image/jpeg',.86);
}
function render(){
 $('list').textContent='';
 data.courses.forEach((c,i)=>{
  const d=document.createElement('div');d.className='card';
  if(c.preview||c.image){const im=document.createElement('img');im.src=c.preview||'../'+c.image;im.alt='';d.append(im)}
  for(const [k,label] of [['title','Course name'],['provider','Provider'],['date','Date']]){
   const l=document.createElement('label'),n=document.createElement('input');l.textContent=label;n.value=c[k];n.oninput=()=>c[k]=n.value;l.append(n);d.append(l);
  }
  const p=document.createElement('label'),f=document.createElement('input');p.textContent=c.image||c.preview?'Replace photo':'Add photo';f.type='file';f.accept='image/*';
  f.onchange=async()=>{if(!f.files[0])return;try{c.preview=await shrink(f.files[0]);render()}catch{say('That file could not be read. Use a JPG or PNG.')}};
  p.append(f);d.append(p);
  const btn=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=fn;d.append(b)};
  const move=j=>{if(j<0||j>=data.courses.length)return;[data.courses[i],data.courses[j]]=[data.courses[j],data.courses[i]];render()};
  btn('Move up',()=>move(i-1));btn('Move down',()=>move(i+1));
  let sure=false;
  btn('Delete',e=>{if(!sure){sure=true;e.target.textContent='Tap again to delete';return}data.courses.splice(i,1);render()});
  $('list').append(d);
 });
}
$('go').onclick=async()=>{
 cfg={owner:$('owner').value.trim(),repo:$('repo').value.trim(),token:$('token').value.trim()};
 try{await load();($('keep').checked?localStorage:sessionStorage).setItem('cfg',JSON.stringify(cfg))}catch(e){say(e.message)}
};
$('add').onclick=()=>{data.courses.push({title:'',provider:'',date:'',image:''});render();$('list').lastChild.scrollIntoView()};
$('out').onclick=()=>{localStorage.removeItem('cfg');sessionStorage.removeItem('cfg');location.reload()};
$('save').onclick=async()=>{
 $('save').disabled=true;
 try{
  data.name=$('name').value;data.heading=$('heading').value;
  for(const c of data.courses){
   if(!c.preview)continue;
   say('Uploading photo…');
   const path=`images/${Date.now()}.jpg`;
   await api(path,{method:'PUT',body:JSON.stringify({message:'Add certificate photo',content:c.preview.split(',')[1]})});
   c.image=path;delete c.preview;
  }
  say('Saving…');
  const r=await api('courses.json',{method:'PUT',body:JSON.stringify({message:'Update courses',sha,content:enc(JSON.stringify(data,null,2))})});
  sha=r.content.sha;render();say('Saved. The site updates in a minute or two.');
 }catch(e){say(e.message)}
 $('save').disabled=false;
};
if(location.hostname.endsWith('.github.io')){$('owner').value=location.hostname.split('.')[0];$('repo').value=location.pathname.split('/')[1]==='admin'?location.hostname:location.pathname.split('/')[1]}
const saved=localStorage.getItem('cfg')||sessionStorage.getItem('cfg');
if(saved){cfg=JSON.parse(saved);load().catch(e=>say(e.message))}
