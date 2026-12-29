// A uniform 16-bit white test field, BT.2100 PQ in a PNG. No photographs.
// Regenerate with node tools/crimson-white.mjs from the repository root.
import {deflateSync,crc32} from 'node:zlib'
function uint(n){
  const b=Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(name,data){
  const payload=Buffer.concat([Buffer.from(name),data])
  return Buffer.concat([uint(data.length),payload,uint(crc32(payload))])
}
export function field(nits){
  const m1=2610/16384,m2=2523/32
  const x=(nits/10000)**m1
  const pq=((3424/4096+(2413/128)*x)/(1+(2392/128)*x))**m2
  const line=Buffer.alloc(1+64*6)
  for(let i=1;i<line.length;i+=2)line.writeUInt16BE(Math.round(65535*pq),i)
  const level=uint(Math.round(nits*10000))
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([uint(64),uint(64),Buffer.from([16,2,0,0,0])])),
    chunk('cICP',Buffer.from([9,16,0,1])),
    chunk('cLLi',Buffer.concat([level,level])),
    chunk('IDAT',deflateSync(Buffer.concat(Array(64).fill(line)),{level:9})),
    chunk('IEND',Buffer.alloc(0))
  ])
}
if(process.argv[1]?.endsWith('/crimson-white.mjs')){
  // Requested twice reference white. Actual output depends on the display.
  console.log('data:image/png;base64,'+field(406).toString('base64'))
}
