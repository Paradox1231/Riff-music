importScripts('lame.all.js')

onmessage = ({data:{left,right,rate,trim}}) => {
  let start=0, end=left.length
  if(trim){
    const quiet = i => Math.max(Math.abs(left[i]),right ? Math.abs(right[i]) : 0)<0.0005
    while(start<end && quiet(start)) start++
    if(start===end) return postMessage({error:'The tab was silent. Check that audio sharing was on, or choose your own file.'})
    while(end>start && quiet(end-1)) end--
    // Leave a small margin around the first and last audible samples.
    start=Math.max(0,start-4410)
    end=Math.min(left.length,end+4410)
  }
  const encoder=new lamejs.Mp3Encoder(right?2:1,44100,rate)
  const chunks=[]
  const pcm = (channel,offset) => Int16Array.from(
    channel.subarray(offset,Math.min(end,offset+1152)),
    value => Math.max(-32768, Math.min(32767, Math.round(value*32768)))
  )
  for(let i=start, n=0;i<end;i+=1152,n++){
    const bytes=encoder.encodeBuffer(pcm(left,i),right?pcm(right,i):undefined)
    if(bytes.length) chunks.push(bytes)
    if(n%80===0) postMessage({percent:Math.floor(100*(i-start)/(end-start))})
  }
  chunks.push(encoder.flush())
  postMessage({audio:new Blob(chunks,{type:'audio/mpeg'})})
}
