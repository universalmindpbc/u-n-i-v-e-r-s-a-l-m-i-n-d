// Read-only local MCP over stdio. No network, arbitrary paths or individual data.
import {createInterface} from 'node:readline'
import {group} from '../../Informatics/lab/session.js'
const tool={
  name:'crimson_simulation_window',
  description:'Review a synthetic cohort of 100 listeners at a track time. Simulated values only. No participant records.',
  annotations:{readOnlyHint:true,openWorldHint:false},
  inputSchema:{type:'object',additionalProperties:false,required:['trackSeconds'],properties:{
    trackSeconds:{type:'number',minimum:0,exclusiveMaximum:540},radiusSeconds:{type:'number',minimum:1,maximum:120},
    wavelengthNm:{type:'integer',minimum:400,maximum:700,multipleOf:10},alignment:{type:'string',enum:['song','tap','heart','shuffle']}
  }}
}
function reply(method,params){
  if(method==='initialize')return {protocolVersion:['2025-11-25','2025-06-18','2025-03-26','2024-11-05'].includes(params.protocolVersion)?params.protocolVersion:'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'crimson-simulation',version:'1.0.0'}}
  if(method==='ping')return {}
  if(method==='tools/list')return {tools:[tool]}
  if(method!=='tools/call'||params.name!==tool.name)throw Error('Unknown tool or method')
  const a=params.arguments||{}
  const {trackSeconds:t,radiusSeconds:r=5,wavelengthNm:nm=580,alignment:align='song'}=a
  if(!Number.isFinite(t)||t<0||t>=540||!Number.isFinite(r)||r<1||r>120||!Number.isInteger(nm)||nm%10||nm<400||nm>700||
    !['song','tap','heart','shuffle'].includes(align)||Object.keys(a).some(k=>!Object.hasOwn(tool.inputSchema.properties,k)))throw Error('Invalid window')
  const data={source:'simulation',participants:100,trackSeconds:t,sessionSeconds:t+30,radiusSeconds:r,wavelengthNm:nm,alignment:align,
    units:{eeg:'µV',ecg:'mV',hr:'bpm',estimated:'relative',measured:'relative'},rows:group(t+30,align,r,(nm-400)/10)}
  return {content:[{type:'text',text:JSON.stringify(data)}],structuredContent:data}
}
for await(const line of createInterface({input:process.stdin})){
  let request
  try{
    request=JSON.parse(line)
    if(request?.id===undefined)continue
    console.log(JSON.stringify({id:request.id,jsonrpc:'2.0',result:reply(request.method,request.params||{})}))
  }catch{
    console.log(JSON.stringify({id:request?.id??null,jsonrpc:'2.0',error:{code:request?-32602:-32700,message:'Invalid request'}}))
  }
}
