<?php
// Only approved, aggregate public summaries live here. No access to the private log.
declare(strict_types=1);

function journal_path(string $host): string {
    return __DIR__.'/.research/public-'.($host==='staging.universalmind.tv'?'staging':'live').'.php';
}
function public_key(string $id): string {
    return substr(hash('sha256','crimson-public-'.$id),0,24);
}
function public_text($text,int $max): bool {
    return is_string($text) && trim($text)!=='' && preg_match_all('/./us',$text)<=$max
        && !preg_match('~[<>@\\\\\x00-\x1f\x7f]|^\s*[=+\-]|://|www\.|/(?:Users|Volumes|private|home|var|tmp)/|[0-9a-f]{24,}~iu',$text);
}
function public_limits(): array {
    return ['question'=>220,'progress'=>1000,'limit'=>600,'next'=>420];
}
function public_prefix(): string {
    return "<?php http_response_code(404); exit; ?>\n";
}
function approved_summaries(string $host): array {
    $file=journal_path($host);
    if (!is_file($file)) return [];
    $saved=file_get_contents($file);
    $prefix=public_prefix();
    if (!$saved || substr($saved,0,strlen($prefix))!==$prefix) throw new RuntimeException();
    $items=json_decode((string)base64_decode(substr($saved,strlen($prefix)),true),true,5,JSON_THROW_ON_ERROR);
    if (!is_array($items)) throw new RuntimeException();
    foreach ($items as $key=>$entry) {
        if (!is_array($entry) || ($entry['id']??'')!==$key || !preg_match('/^[0-9a-f]{24}$/D',$key)
            || !preg_match('/^\d{4}-\d{2}-\d{2}$/D',$entry['date']??'')
            || !in_array($entry['stage']??0,[1,2,3,4],true)
            || !in_array($entry['type']??'',['Plan','Observation','Comparison','Decision','Correction','Limitation'],true)
            || count($entry)!==8) throw new RuntimeException();
        foreach (public_limits() as $k=>$max) if (!public_text($entry[$k]??null,$max)) throw new RuntimeException();
    }
    return $items;
}
