<?php
declare(strict_types=1);
// CLI-only tests, without a portal login, any network or actual CRM data.
if (PHP_SAPI!=='cli' && !defined('MATRIX_TEST_RUNTIME'))exit;
$_SERVER['HTTP_HOST']='staging.universalmind.tv';
define('UM_MATRIX_CONNECTION',true);
require dirname(__DIR__,2).'/invest/matrix/connection.php';
require dirname(__DIR__,2).'/invest/matrix/toolkit.php';
function check_mcp(bool $result,string $label):void {
    if (!$result)throw new Exception($label);
    echo "PASS $label\n";
}
$tools=matrix_tools();
foreach($tools as $key=>$tool) {
    $write=in_array($key,MATRIX_WRITES,true);
    check_mcp($tool['annotations']['readOnlyHint']===!$write && $tool['annotations']['destructiveHint']===$write &&
        $tool['securitySchemes'][0]['scopes']===($write?['matrix.read','matrix.write']:['matrix.read']),$key.' permissions');
}
check_mcp(connect_scope('matrix.write matrix.read')===MATRIX_EDIT && connect_scope('matrix.write')===null &&
    connect_scope('matrix.read admin')===null && connect_scope(['matrix.read'])===null,'scopes');
$schema=$tools['update_opportunity']['inputSchema'];
$req=['id'=>'fixture','revision'=>2,'patch'=>['date'=>'2026-12-30','action'=>'Call','owner'=>'Jo','done'=>false]];
check_mcp(matrix_valid($req,$schema),'typed partial update');
foreach([['stage'=>5],['revision'=>9],['committed'=>-1],['approved'=>true],['done'=>'false'],['action'=>[]],['phaseAmounts'=>[[1,0]]]] as $bad) {
    $req['patch']=$bad;check_mcp(!matrix_valid($req,$schema),'reject '.key($bad));
}
check_mcp(!matrix_valid(['id'=>'fixture','patch'=>['owner'=>'Jo']],$schema),'require revision');
check_mcp(!matrix_eligible(['workflow'=>['held'=>true]])&&!matrix_eligible(['artist'=>['stop'=>true]]),'holds and contact stops');
check_mcp(matrix_redact(['a'=>['b'=>'test@example.invalid']])['a']['b']==='[private]','contact privacy');
foreach(MATRIX_WRITES as $name){
    try{matrix_execute($name,[],['scope'=>MATRIX_SCOPE]);throw new Exception('Unexpected edit');}
    catch(MatrixRecordError $e){check_mcp($e->getCode()===403,$name.' read-only denial');}
}
$db=new PDO('sqlite::memory:');
$db->exec('CREATE TABLE grants(digest TEXT PRIMARY KEY,kind TEXT,subject TEXT,proof TEXT,challenge TEXT,until INTEGER,family TEXT,scope TEXT)');
$actor=['subject'=>'fixture','proof'=>'fixture','scope'=>MATRIX_EDIT];
$code=connect_issue($db,'code',$actor,'challenge',90,'test');
$grant=connect_read($db,'code',$code);
check_mcp($grant['scope']===MATRIX_EDIT && !connect_read($db,'access',$code),'code scope and type binding');
$expired=connect_issue($db,'access',$actor,'',-1,'test');
check_mcp(!connect_read($db,'access',$expired),'access expiry');
