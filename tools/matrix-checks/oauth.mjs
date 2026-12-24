// Run from the site root with INVESTOR_PRIVATE_DIR and the existing @php-wasm test runtime.
// Runs entirely in the PHP virtual filesystem. Never contacts a remote site or database.
import path from 'node:path';
import {PHP} from '@php-wasm/universal';import {loadNodeRuntime} from '@php-wasm/node';
import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const php=new PHP(await loadNodeRuntime('8.3',{emscriptenOptions:{processId:1}}));
const root='/work/invest', dir=root+'/matrix';
for(const f of ['/work',root,dir,root+'/.private','/work/tools','/work/tools/matrix-checks']) php.mkdir(f);
for(const f of ['../room-auth.php','../../tools/matrix-checks/mcp.php',...fs.readdirSync('invest/matrix').filter(f=>f.endsWith('.php'))])php.writeFile(dir+'/'+f,fs.readFileSync('invest/matrix/'+f));
const run=async(code,extra={})=>{const r=await php.run({code:'<?php ini_set("log_errors","1");'+code,...extra}); if(r.errors)console.log('runtime',r.errors.slice(-400));return r;};
const r=await run('define("MATRIX_TEST_RUNTIME",true); require "/work/tools/matrix-checks/mcp.php";');
console.log(r.text);assert.ok(r.text.includes('PASS access expiry'));
const host='staging.universalmind.tv',base='https://'+host+'/invest/matrix',resource=base+'/mcp.php';
const identity='test-access',hash='a'.repeat(64),matrix=crypto.createHmac('sha256',hash).update(identity).digest('hex');
const config={host,invites:{[identity]:{pathway:'people',expires:2100000000,email:'test@example.invalid',permissions:['feature:participation','feature:matrix'],matrix:{salt:'0'.repeat(48),hash}}}};
php.writeFile(root+'/.private/invitations.json',JSON.stringify(config));
const literal=v=>"json_decode(base64_decode('"+Buffer.from(JSON.stringify(v)).toString('base64')+"'),true)";
const ver=crypto.randomBytes(48).toString('base64url'),client_id='https://chatgpt.com/oauth/client.json',redirect_uri='https://chatgpt.com/connector_platform_oauth_redirect';
const params={client_id,redirect_uri,resource,scope:'matrix.read matrix.write',response_type:'code',state:'test-state',code_challenge_method:'S256',code_challenge:crypto.createHash('sha256').update(ver).digest('base64url')};
let sid;
async function request(file,query={},form=null,bearer='',rpc=null){
 const method=(form||rpc)?'POST':'GET',uri='/invest/matrix/'+file+'?'+new URLSearchParams(query);
 const vars={HTTP_HOST:host,REQUEST_METHOD:method,SCRIPT_NAME:'/invest/matrix/'+file,HTTP_ORIGIN:'https://'+host,REQUEST_URI:uri,QUERY_STRING:uri.split('?')[1],CONTENT_TYPE:rpc?'application/json':'application/x-www-form-urlencoded',HTTP_AUTHORIZATION:bearer?'Bearer '+bearer:''};
 const init=sid?'$_COOKIE["UM_INVESTOR"]="'+sid+'";':'';
 const r=await run('$_SERVER='+literal(vars)+';$_GET='+literal(query)+';$_POST='+literal(form||{})+';'+init+'require "'+dir+'/'+file+'";',{method,body:new TextEncoder().encode(rpc?JSON.stringify(rpc):'')});return r;
}
const initial=await run('session_name("UM_INVESTOR"); session_start(); $_SESSION='+literal({invite:identity,csrf:'fixture',matrix,expires:2100000000})+'; $_SESSION["last_seen"]=time();echo session_id();session_write_close(); $db=new PDO("sqlite:/work/invest/.private/matrix-authorisations.sqlite");$db->exec("CREATE TABLE grants(digest TEXT PRIMARY KEY,kind TEXT,subject TEXT,proof TEXT,challenge TEXT,until INTEGER,family TEXT)");');
sid=initial.text;
const post=(p,form)=>request('consent.php',p,{csrf:'fixture',...form});
const exchange=(args)=>request('oauth.php',{},{client_id,redirect_uri,resource,grant_type:'authorization_code',code_verifier:ver,...args});
const rpc=(token,name,args={})=>request('mcp.php',{},null,token,{jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}});
async function issue(scope,allow){
 const p={...params,scope};
 const consent=await request('consent.php',p);assert.equal(consent.httpStatusCode,200);assert.ok(consent.text.includes('value="'+allow+'"'),consent.text.slice(-220));
 const cb=await post(p,{allow});assert.equal(cb.httpStatusCode,303,cb.text.slice(-120));
 const url=new URL(cb.headers.location[0]);assert.equal(url.searchParams.get('state'),'test-state');assert.equal(url.searchParams.get('iss'),base);return url.searchParams.get('code');
}
const code=await issue('matrix.read matrix.write','edit');
assert.equal((await exchange({code,code_verifier:'x'.repeat(48)})).httpStatusCode,400);
const token=(await exchange({code})).json;assert.equal(token.scope,params.scope);
assert.equal((await exchange({code})).httpStatusCode,400);
console.log('PASS read/write consent, original SQLite schema upgrade, PKCE, code replay');
const read=await issue('matrix.read','yes');
assert.equal((await exchange({code:read,scope:params.scope})).httpStatusCode,400);
const limited=(await exchange({code:read})).json;
assert.equal((await rpc(limited.access_token,'save_grant')).httpStatusCode,403);
assert.equal((await exchange({grant_type:'refresh_token',refresh_token:limited.refresh_token,scope:params.scope})).httpStatusCode,400);
console.log('PASS no scope upgrade, read-only denied');
const next=(await exchange({grant_type:'refresh_token',refresh_token:token.refresh_token})).json;
assert.equal(next.scope,params.scope);
assert.equal((await rpc(token.access_token,'fetch')).httpStatusCode,401);
assert.equal((await exchange({grant_type:'refresh_token',refresh_token:token.refresh_token})).httpStatusCode,400);
assert.equal((await rpc(next.access_token,'update_opportunity')).json.result.structuredContent.status,422);
console.log('PASS rotated access, refresh replay, write authorisation and validation');

// Use only synthetic records. Exercise the signed released funding_save method with a memory-backed SQL stand-in.
const release='b'.repeat(40),content=root+'/.private/releases/'+release+'/content';
for(const seg of [root+'/.private/releases',root+'/.private/releases/'+release,content]) php.mkdir(seg);
php.writeFile(root+'/private-release.json',JSON.stringify({commit:release}));
const store=fs.readFileSync(path.join(process.env.INVESTOR_PRIVATE_DIR,'content/funding-store.php'),'utf8');
const source=store.slice(0,store.indexOf('// The web process'))+store.slice(store.indexOf('function funding_rows('));
assert.ok(source.includes('function funding_save('));
const initialRow={profile:{short:'Fixture',source:'',alignment:'Test',name:'Fixture',sector:'Test',route:''},brief:{},artist:null,research:{},workflow:{amount:0,committed:0,received:0,owner:'Unassigned',via:'',instrument:'Gift',relationship:'Unknown',action:'',held:false,bucket:'People',stage:0,done:false,include:false,revision:0,shows:0,date:''}};
php.writeFile('/fixture.json',JSON.stringify({rows:{sample:initialRow,held:{...initialRow,workflow:{...initialRow.workflow,held:true}},stop:{...initialRow,artist:{stop:true}}}}));
php.writeFile(content+'/funding-store.php',source+`
function funding_private():array{return json_decode(file_get_contents('/fixture.json'),true);}
function funding_sql(string $sql,array $params=[],bool $private=false): array {
  if(!$private||!str_contains($sql,'INSERT INTO universal_mind.opportunities'))throw new Exception();
  $d=funding_private();[$id,$rev,$text]=$params;
  if($d['rows'][$id]['workflow']['revision']!==$rev-1)return [];
  $d['rows'][$id]['workflow']=json_decode($text,true);
  file_put_contents('/fixture.json',json_encode($d));
  return [['revision'=>$rev]];
}
`);
const active=next.access_token,runTool=async(name,args)=>{const z=await rpc(active,name,args);assert.equal(z.httpStatusCode,200);return z.json.result.structuredContent;};
assert.equal((await runTool('search',{query:'Fixture'})).results.length,1);
const patch={stage:2,owner:'Jo',action:'Check the introduction',date:'2026-12-30',committed:2000,received:1000,phaseAmounts:[[2000,1000],[0,0],[0,0],[0,0],[0,0]]};
const update=(revision,patch,id='sample')=>runTool('update_opportunity',{id,revision,patch});
assert.equal((await update(0,patch,'held')).status,404);
assert.equal((await update(0,patch,'stop')).status,404);
assert.equal((await update(0,{...patch,via:'held'})).status,404);
assert.equal((await update(0,{...patch,received:2001})).status,422);
assert.equal((await update(0,{...patch,date:'2026-02-31'})).status,422);
assert.equal((await update(0,patch)).revision,1);
assert.equal((await update(0,patch)).status,409);
let fresh=await runTool('fetch',{id:'sample'});
assert.equal(fresh.revision,1);assert.equal(JSON.parse(fresh.text).owner,'Jo');
assert.equal((await update(1,{received:500})).status,422);
assert.equal((await update(1,{done:true})).revision,2);
assert.equal((await runTool('funding_plan',{})).sources.People.received,1000);
console.log('PASS bearer workflow save/readback, holds, stops, stale edits, allocations, totals and dates');
config.invites[identity].permissions=['feature:participation'];
php.writeFile(root+'/.private/invitations.json',JSON.stringify(config));
assert.equal((await rpc(active,'search',{query:''})).httpStatusCode,401);
config.invites[identity].permissions.push('feature:matrix');
php.writeFile(root+'/.private/invitations.json',JSON.stringify(config));
console.log('PASS loss of Matrix permissions immediately invalidates bearer use');
const manage={manage:'1'};assert.ok((await request('consent.php',manage)).text.includes('Disconnect ChatGPT'));
assert.equal((await post(manage,{disconnect:'yes'})).httpStatusCode,303);
assert.equal((await rpc(next.access_token,'fetch')).httpStatusCode,401);
assert.equal((await exchange({grant_type:'refresh_token',refresh_token:next.refresh_token})).httpStatusCode,400);
console.log('PASS disconnect revoked both credentials');
php.exit();
