// Standard Bluetooth Heart Rate Service. RR timings are reported as received.
export function decodeHeart(view){
  if(view.byteLength<2)throw Error('Incomplete notification')
  const flags=view.getUint8(0)
  let i=1
  const hr=flags&1?view.getUint16(i,true):view.getUint8(i)
  i+=(flags&1?2:1)+(flags&8?2:0)
  const rr=[]
  if(flags&16)for(;i<view.byteLength;i+=2)rr.push(1000*view.getUint16(i,true)/1024)
  return {hr,rr,contact:flags&4?!!(flags&2):null}
}
export async function connectStrap(signal,receive,disconnected,other=null){
  const device=await navigator.bluetooth.requestDevice({filters:[{services:['heart_rate']}]})
  signal.throwIfAborted()
  if(other&&device.id===other.id)throw Error('Choose separate devices for the watch and strap.')
  let ch
  function read(e){
    try{receive(decodeHeart(e.target.value))}
    catch{receive(null)}
  }
  function close(){
    device.removeEventListener('gattserverdisconnected',disconnected)
    ch?.removeEventListener('characteristicvaluechanged',read)
    if(device.gatt.connected)device.gatt.disconnect()
  }
  signal.addEventListener('abort',close,{once:true})
  try{
    const server=await device.gatt.connect()
    signal.throwIfAborted()
    const service=await server.getPrimaryService('heart_rate')
    ch=await service.getCharacteristic('heart_rate_measurement')
    signal.throwIfAborted()
    device.addEventListener('gattserverdisconnected',disconnected)
    ch.addEventListener('characteristicvaluechanged',read)
    await ch.startNotifications()
    signal.throwIfAborted()
    return device
  }catch(e){close();throw e}
}
