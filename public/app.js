const paths = {
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9.2 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 3h.01',
 history:'M3 4v6h6M3.5 10a9 9 0 1 1 .5 6M12 7v5l3 2',
 link:'M10 13a5 5 0 0 0 7.4.4l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.4-.4l-3 3a5 5 0 0 0 7 7l1.8-1.8',
 upload:'M12 16V3m-5 5 5-5 5 5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
 download:'M12 3v13m-5-5 5 5 5-5M3 15v4q0 2 2 2h14q2 0 2-2v-4',
 paste:'M9 5H6q-2 0-2 2v13q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-3M9 3h6v4H9z',
 sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 down:'M6 9l6 6 6-6', arrow:'M3 12h17m-7-7 7 7-7 7',
 shield:'M12 2q4 3 9 3v6q0 7-9 11-9-4-9-11V5q5 0 9-3Zm-4 10 3 3 5-6',
 close:'M5 5l14 14M5 19 19 5', check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7 12l3 3 7-7'
}
const $ = id => document.getElementById(id)
for(const icon of document.querySelectorAll('i')){
 const key=icon.dataset.icon
 const size=({arrow:22,shield:17,paste:16,down:17,help:17,history:18,check:40})[key]||20
 icon.innerHTML='<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'
}
let upload=false, request, entries=[]
try { entries=JSON.parse(localStorage.riffHistory||'[]') } catch {}
function save(){
 try {localStorage.riffHistory=JSON.stringify(entries)} catch {}
}
const modal=document.querySelector('dialog')
function openDialog(help){
 modal.querySelector('h2').textContent=help?'How it works':'Conversion history'
 $('guide').hidden=!help
 $('recent').hidden=help
 $('clear').hidden=!entries.length
 $('list').replaceChildren()
 if(!entries.length) $('list').textContent='Your converted tracks will appear here.'
 for(const {name,date,rate} of entries){
  const row=document.createElement('div'), info=document.createElement('p')
  row.textContent=name
  info.textContent=rate+' kbps · '+new Date(date).toLocaleString()
  row.append(info)
  $('list').append(row)
 }
 modal.showModal()
}
$('history').onclick=()=>openDialog(false)
$('help').onclick=()=>openDialog(true)
$('close').onclick=()=>modal.close()
$('clear').onclick=()=>{ entries=[]; save(); openDialog(false) }
function error(message=''){
 $('error').hidden=!message
 $('error').textContent=message
}
function tab(isFile){
 upload=isFile
 $('linkTab').setAttribute('aria-pressed',!upload)
 $('fileTab').setAttribute('aria-pressed',upload)
 $('linkPanel').hidden=upload
 $('url').disabled=upload
 $('filePanel').hidden=!upload
 error()
}
$('fileTab').onclick=()=>tab(true)
$('linkTab').onclick=()=>tab(false)
$('bitrate').onchange=()=>$('rate').textContent=$('bitrate').value+' kbps'
$('paste').onclick=async()=>{
 $('url').focus()
 try { $('url').value=(await navigator.clipboard.readText()).trim();error() }
 catch { error('Clipboard access is unavailable. Paste directly into the link field.') }
}
$('url').oninput=()=>error()
$('file').onchange=()=>{
 $('filename').textContent=$('file').files[0]?.name||'Drop an audio or video file here'
 error()
}
for(const event of ['dragover','dragleave','drop']){
 $('filePanel').addEventListener(event,()=>$('filePanel').classList.toggle('drag',event==='dragover'))
}
function view(id){
 for(const panel of ['converter','progress','result']) $(panel).hidden=panel!==id
 error()
}
const player=document.querySelector('audio')
let readyFile
$('saveIOS').onclick=async()=>{
 error()
 try { await navigator.share({files:[readyFile]}) }
 catch(e){ if(e.name!=='AbortError') error('Open Riff in Safari and tap Download MP3.') }
}
$('cancel').onclick=()=>request.abort()
$('reset').onclick=()=>{
 readyFile=null
 player.pause()
 URL.revokeObjectURL(player.src)
 player.removeAttribute('src')
 $('download').removeAttribute('href')
 $('url').value=$('file').value=''
 $('file').onchange()
 view('converter')
}
$('converter').onsubmit=async event=>{
 event.preventDefault()
 const data=new FormData(),rate=$('bitrate').value
 data.append('bitrate',rate)
 if(upload){
  const file=$('file').files[0]
  if(!file) return error('Choose a file to convert.')
  if(file.size>50*1024**2) return error('Choose a file under 50 MB.')
  data.append('file',file)
 } else {
  if(!$('url').value.trim()) return error('Paste a YouTube Music or YouTube link first.')
  data.append('url',$('url').value.trim())
 }
 $('status').textContent=upload?'Converting your file…':'Importing and converting your track…'
 view('progress')
 request=new AbortController()
 try {
  const response=await fetch('/convert',{method:'POST',body:data,signal:request.signal})
  if(!response.ok){
   const info=await response.json().catch(()=>({}))
   view('converter')
   return error(info.error||'Conversion failed. Try a smaller file or a different track.')
  }
  const audio=await response.blob()
  if(!audio.size||audio.type!=='audio/mpeg') throw Error()
  const name=decodeURIComponent(response.headers.get('X-Track-Name'))
  $('track').textContent=name+' · '+rate+' kbps · '+(audio.size/1048576).toFixed(2)+' MB'
  $('download').download=name
  player.src=$('download').href=URL.createObjectURL(audio)
  readyFile=new File([audio],name,{type:'audio/mpeg'})
  let shareable=false
  try{shareable=Boolean(navigator.share && navigator.canShare?.({files:[readyFile]}))}catch{}
  $('saveIOS').hidden=$('iosHelp').hidden=!shareable
  entries=[{name,date:Date.now(),rate},...entries].slice(0,30)
  save()
  view('result')
  $('result').scrollIntoView({block:'nearest'})
 }catch(e){
  view('converter')
  if(e.name!=='AbortError') error('Could not finish the request. Check your connection and try again.')
 }
}
const compact=matchMedia('(max-width: 380px)')
function fitPlaceholder(){
 $('url').placeholder=compact.matches?'Paste music link':'Paste a YouTube Music link'
}
compact.addEventListener('change',fitPlaceholder)
fitPlaceholder()
