import {analyse} from './patch-model.js'
self.onmessage=({data:{id,patches,model}})=>{
  try{self.postMessage({id,rows:patches.map(values=>analyse(values,model))})}
  catch{self.postMessage({id})}
}
