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
 $('cleared').textContent=''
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
let lookupVersion=0, pairing=null, savedId=null, resultFile=null
function tab(isFile){
 upload=isFile
 $('linkTab').setAttribute('aria-pressed',!upload)
 $('fileTab').setAttribute('aria-pressed',upload)
 $('linkPanel').hidden=upload
 $('url').disabled=upload
 refreshLink()
}
async function refreshLink(){
 const version=++lookupVersion
 pairing=null
 error()
 $('remember').checked=false
 $('pair').hidden=true
 $('filePanel').hidden=!upload
 $('convert').disabled=false
 $('sourceHelp').hidden=upload||canRecord
 $('action').textContent=upload?'Convert to MP3':canRecord?'Open track':'Find saved MP3'
 $('hint').textContent=upload?'Choose a file on this device. Up to 50 MB and 12 minutes.':canRecord?'Record while your track plays in a shared browser tab. No direct downloads.':'Paste a link to find a saved MP3. New links need your own file once. Riff can’t download audio from YouTube.'
 if(upload||canRecord) return
 const link=trackUrl($('url').value)
 if(!link) return
 const id=new URL(link).searchParams.get('v')
 $('convert').disabled=true
 $('hint').textContent='Looking for a saved MP3 on this device…'
 let track,available=true
 try{ track=await library('get',id) }catch{available=false}
 if(version!==lookupVersion) return
 $('convert').disabled=false
 if(track){
   $('url').blur()
   showResult(new Blob([track.bytes],{type:'audio/mpeg'}),track.name,track.rate,id)
   return
 }
 pairing=id
 $('filePanel').hidden=false
 $('pair').hidden=!available
 $('hint').textContent=available?'No MP3 saved for this link yet. Choose your original audio or video above to convert it.':'Storage is unavailable. Choose your original file to convert it without saving a browser copy.'
 $('action').textContent='Convert to MP3'
}
$('clearFiles').onclick=async()=>{
 if(!confirm('Remove all MP3 copies saved by Riff in this browser? Downloads in Files will stay on your device.')) return
 try {
  await library('clear')
  $('cleared').textContent='Saved MP3 copies removed.'
  savedId=null
  $('forget').hidden=true
  $('saved').textContent=''
 }catch{ $('cleared').textContent='Couldn’t clear this browser’s saved MP3s.' }
}
$('forget').onclick=async()=>{
 if(!savedId) return
 try {
   await library('delete',savedId)
   savedId=null
   $('forget').hidden=true
   $('saved').textContent='Removed from this browser. You can still download this copy.'
 }catch{ error('Couldn’t remove the saved MP3.') }
}
$('saveFile').onclick=async()=>{
 error()
 try{
   await navigator.share({files:[resultFile]})
 }catch(e){
   if(e.name!=='AbortError') error('Sharing is unavailable here. Tap Download MP3 in Safari.')
 }
}
function showResult(audio,name,rate,id=null){
 $('track').textContent=name+' · '+rate+' kbps · '+(audio.size/1048576).toFixed(2)+' MB'
 $('download').download=name
 player.src=$('download').href=URL.createObjectURL(audio)
 resultFile=new File([audio],name,{type:'audio/mpeg'})
 let canShare=false
 try{ canShare=!!(navigator.share && navigator.canShare?.({files:[resultFile]})) }catch{}
 $('saveFile').hidden=$('saveHelp').hidden=!canShare
 savedId=id
 $('forget').hidden=!id
 $('saved').textContent=id?'Saved in this browser for this link.':''
 view('result')
 $('result').scrollIntoView({block:'nearest'})
}
$('fileTab').onclick=()=>tab(true)
$('linkTab').onclick=()=>tab(false)
$('bitrate').onchange=()=>$('rate').textContent=$('bitrate').value+' kbps'
$('paste').onclick=async()=>{
 $('url').focus()
 try { $('url').value=(await navigator.clipboard.readText()).trim();refreshLink() }
 catch { error('Clipboard access is unavailable. Paste directly into the link field.') }
}
$('url').oninput=refreshLink
$('file').onchange=()=>{
 $('filename').textContent=$('file').files[0]?.name||'Audio or video file'
 error()
}
for(const event of ['dragover','dragleave','drop']){
 $('filePanel').addEventListener(event,()=>$('filePanel').classList.toggle('drag',event==='dragover'))
}
function view(id){
 for(const panel of ['converter','progress','result','prepare','recording']) $(panel).hidden=panel!==id
 error()
}
const player=document.querySelector('audio')
$('cancel').onclick=()=>request.abort()
$('reset').onclick=()=>{
 player.pause()
 URL.revokeObjectURL(player.src)
 player.removeAttribute('src')
 $('download').removeAttribute('href')
 $('url').value=$('file').value=''
 $('file').onchange()
 resultFile=null
 savedId=null
 refreshLink()
 view('converter')
}
const compact=matchMedia('(max-width: 380px)')
function fitPlaceholder(){
 $('url').placeholder=matchMedia('(max-width: 480px)').matches?'Paste music link':'Paste a YouTube Music link'
}
compact.addEventListener('change',fitPlaceholder)
fitPlaceholder()

const canRecord=Boolean(navigator.mediaDevices?.getDisplayMedia &&
  window.MediaRecorder && MediaRecorder.isTypeSupported('audio/webm;codecs=opus') &&
  navigator.mediaDevices.getSupportedConstraints?.().displaySurface)
tab(!canRecord)

function trackUrl(value){
  let url
  try {url=new URL(value)} catch {return null}
  if(url.protocol!=='https:' || url.username || url.password) return null
  const host=url.hostname, path=url.pathname.split('/')
  let id
  if(host==='youtu.be') id=path[1]
  else if(['music.youtube.com','www.youtube.com','youtube.com','m.youtube.com'].includes(host)){
    if(url.pathname==='/watch') id=url.searchParams.get('v')
    else if(['shorts','live'].includes(path[1])) id=path[2]
  }
  if(!id || !/^[\w-]{11}$/.test(id)) return null
  return 'https://'+(host==='music.youtube.com'?host:'www.youtube.com')+'/watch?v='+id
}

$('converter').onsubmit=event=>{
  event.preventDefault()
  if(upload||pairing){
    const file=$('file').files[0]
    if(!file) return error('Choose an audio or video file first.')
    if(file.size>50*1024**2) return error('Choose a file under 50 MB.')
    convert(file,file.name.replace(/\.[^.]+$/,''),false)
    return
  }
  if(!canRecord) return error('Paste a link to a single YouTube Music track, or choose Local file.')
  const link=trackUrl($('url').value)
  if(!link) return error('Paste an HTTPS link to one YouTube Music track or YouTube video.')
  $('reopen').href=link
  view('prepare')
  $('reopen').click()
}
$('back').onclick=()=>view('converter')

let live
function release(stream){
  stream?.getTracks().forEach(t=>t.stop())
}
$('share').onclick=async()=>{
  if(live) return
  let stream
  $('share').disabled=$('back').disabled=true
  error()
  try {
    stream=await navigator.mediaDevices.getDisplayMedia({
      video:{displaySurface:'browser'}, audio:{suppressLocalAudioPlayback:false},
      systemAudio:'exclude',surfaceSwitching:'exclude',selfBrowserSurface:'exclude',
      monitorTypeSurfaces:'exclude'
    })
    const video=stream.getVideoTracks()[0], audio=stream.getAudioTracks()[0]
    if(video?.getSettings().displaySurface!=='browser'){
      release(stream)
      return error('Select a browser tab rather than a window or screen.')
    }
    if(!audio){
      release(stream)
      return error('Turn on Share tab audio in the tab picker and try again.')
    }
    // Only the audio track goes to MediaRecorder. Never request a microphone.
    const recorder=new MediaRecorder(new MediaStream([audio]),{
      mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:256000
    })
    const chunks=[]
    let discard=false, failed=false, timer, stopping=false
    const start=Date.now()
    const stop=cancel=>{
      if(stopping) return
      stopping=true
      discard=cancel
      clearInterval(timer)
      if(recorder.state!=='inactive') recorder.stop()
      release(stream)
    }
    recorder.ondataavailable=e=>{if(e.data.size) chunks.push(e.data)}
    recorder.onerror=()=>{ failed=true;stop(true) }
    recorder.onstop=()=>{
      clearInterval(timer)
      release(stream)
      live=null
      if(failed || discard || !chunks.length){
        view('prepare')
        if(failed || !discard) error('No audio recorded. Check your tab and try again.')
        return
      }
      const id=new URL($('reopen').href).searchParams.get('v')
      convert(new Blob(chunks,{type:recorder.mimeType}),'Riff-'+id,true)
    }
    video.onended=audio.onended=()=>stop(false)
    $('discard').onclick=()=>stop(true)
    $('finish').onclick=()=>stop(false)
    $('clock').textContent='0:00'
    recorder.start(1000)
    live=stop
    view('recording')
    timer=setInterval(()=>{
      const elapsed=Math.floor((Date.now()-start)/1000)
      $('clock').textContent=Math.floor(elapsed/60)+':'+String(elapsed%60).padStart(2,'0')
      if(elapsed>=720) stop(false)
    },500)
  } catch(e){
    release(stream)
    error(e.name==='NotAllowedError'?'Sharing canceled. Select your music tab and enable tab audio to record.':'Tab audio is unavailable. Try desktop Chrome or Edge.')
  } finally {
    $('share').disabled=$('back').disabled=false
  }
}
addEventListener('pagehide',()=>live?.(true))

async function convert(file,title,trim){
  view('progress')
  $('status').textContent='Reading audio…'
  const rate=Number($('bitrate').value)
  const keepId=pairing && $('remember').checked ? pairing : null
  const task=request=new AbortController()
  let worker
  const cleanup=()=>{worker?.terminate();worker=null}
  task.signal.onabort=()=>{cleanup();view('converter')}
  function fail(message){
    cleanup()
    if(task.signal.aborted) return
    view('converter')
    error(message)
  }
  try {
    const ctx=new OfflineAudioContext(2,1,44100)
    const buffer=await ctx.decodeAudioData(await file.arrayBuffer())
    if(task.signal.aborted) return
    if(buffer.duration>725) return fail('Choose a track up to 12 minutes long.')
    const left=buffer.getChannelData(0).slice()
    const right=buffer.numberOfChannels>1?buffer.getChannelData(1).slice():null
    worker=new Worker('pages/encoder.js')
    worker.onerror=()=>fail('The MP3 encoder could not start. Refresh and try again.')
    worker.onmessage=async({data})=>{
      if(task.signal.aborted) return
      if(data.error) return fail(data.error)
      if(data.percent!==undefined){
        $('status').textContent='Encoding MP3 · '+data.percent+'%'
        return
      }
      cleanup()
      const audio=data.audio, name=(title||'Track')+'.mp3'
      showResult(audio,name,rate)
      if(keepId){
        const current=resultFile
        try {
          await library('put',keepId,{bytes:await audio.arrayBuffer(),name,rate})
          if(current===resultFile){
            savedId=keepId
            $('forget').hidden=false
            $('saved').textContent='Saved in this browser. Paste this link again to download.'
          }
        } catch {
          if(current===resultFile) $('saved').textContent='Couldn’t keep a browser copy. Download this MP3 now.'
        }
      }
      entries=[{name,date:Date.now(),rate},...entries].slice(0,30)
      save()
    }
    worker.postMessage({left,right,rate,trim},right?[left.buffer,right.buffer]:[left.buffer])
  }catch{
    fail(trim?'No decodable tab audio. Try again with Share tab audio turned on.':'This browser couldn’t decode the file. Try a WAV, M4A or MP3.')
  }
}
