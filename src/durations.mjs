import {readFileSync,writeFileSync} from 'node:fs'
// Old libavformat 58 can count the AAC priming delay twice. Only align
// simple MP4 headers whose edit lists both specify the intended length.
export function alignDurations(file,expected){
  const buf=readFileSync(file)
  const find=(box,kind)=>{
    const entries=[]
    for(let i=box.start;i+8<=box.end;){
      const size=buf.readUInt32BE(i)
      if(size<8||i+size>box.end)break
      if(buf.toString('ascii',i+4,i+8)===kind)entries.push({start:i+8,end:i+size})
      i+=size
    }
    return entries
  }
  const [moov]=find({start:0,end:buf.length},'moov')
  if(!moov)return
  const [header]=find(moov,'mvhd')
  if(!header||buf[header.start]!==0||buf.readUInt32BE(header.start+12)!==1000)return
  const fields=[]
  for(const track of find(moov,'trak')){
    const [edits]=find(track,'edts'), [head]=find(track,'tkhd')
    if(!edits||!head||buf[head.start]!==0)return
    const [list]=find(edits,'elst')
    if(!list||buf[list.start]!==0||buf.readUInt32BE(list.start+4)!==1||buf.readUInt32BE(list.start+8)!==expected)return
    fields.push(head.start+20)
  }
  if(fields.length!==2)return
  fields.push(header.start+16)
  const diff=fields.map(i=>buf.readUInt32BE(i)-expected)
  if(diff.every(n=>n===0||n===21||n===22)&&diff.some(n=>n>0)){
    fields.forEach(i=>buf.writeUInt32BE(expected,i))
    writeFileSync(file,buf)
  }
}
