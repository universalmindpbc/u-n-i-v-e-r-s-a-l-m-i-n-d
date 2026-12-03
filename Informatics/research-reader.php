<?php
// Public, read-only representations of the approved research. No provider detection.
declare(strict_types=1);
header('X-Content-Type-Options: nosniff');
$directory = __DIR__ . '/exports/research/';
$index = json_decode(file_get_contents($directory . 'index-map.json'), true);
function research_escape($value): string { return htmlspecialchars((string)$value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); }
function research_values(string $name): array {
    $values = [];
    foreach (explode('&', $_SERVER['QUERY_STRING'] ?? '') as $pair) {
        $bits = explode('=', $pair, 2);
        if (urldecode($bits[0]) === $name) $values[] = urldecode($bits[1] ?? '');
    }
    return array_values(array_filter($values, static fn($v) => $v !== ''));
}
function research_param(string $name): string { $values = research_values($name); return $values[0] ?? ''; }
function research_normalize(string $value): string {
    $value = function_exists('mb_strtolower') ? mb_strtolower($value, 'UTF-8') : strtolower($value);
    $value = preg_replace(['/interleukin[\s-]*6|il[\s-]+6/u','/oxytocin receptor/u','/serotonin transporter/u','/glucocorticoid receptor/u'], ['il6','oxtr','slc6a4','nr3c1'], $value);
    return trim(preg_replace('/[^\p{L}\p{N}+]+/u', ' ', $value));
}
$collection = research_param('collection');
$chapter = research_param('chapter');
$record = research_param('record');
$key = 'index'; $title = 'Universal Research'; $reading = $index['reading']; $downloads = $index['downloads'];
$canonical = '/informatics/research/';
foreach ($index['collections'] as $book) {
    if ($book['id'] !== $collection) continue;
    $key = $collection . '/index'; $title = $book['title'] . ' research'; $reading = $book['reading']; $downloads = $book['downloads'];
    $canonical .= '?collection=' . rawurlencode($collection);
    foreach ($book['chapters'] as $entry) if ((string)$entry['number'] === $chapter) {
        $key = $entry['key']; $title = $entry['title']; $reading = $entry['reading']; $downloads = $entry['downloads'];
        $canonical .= '&chapter=' . $entry['number']; break;
    }
    break;
}
if ($record !== '' && isset($index['records'][$record])) {
    $entry = $index['records'][$record]; $key = $entry['key']; $title = $entry['title']; $reading = $entry['reading']; $downloads = $entry['downloads'];
    $canonical = '/informatics/research/?collection=all&record=' . rawurlencode($entry['id']);
}
$format = research_param('format');
$html = file_get_contents($directory . $key . '.fragment.html');
$filterKeys = ['query','topic','journal','category','physiology','target','gene','condition','community','age','kind','period','trust','jadad'];
$activeFilters = array_filter($filterKeys, static fn($name) => count(research_values($name)) > 0);
if ($record === '' && ($activeFilters || research_param('view') === 'search' || $collection === 'all')) {
    $rows = json_decode(file_get_contents($directory . 'search.json'), true);
    $matches = array_values(array_filter($rows, static function($r) use ($collection) {
        if ($collection !== '' && $collection !== 'all' && !in_array($collection, $r['collections'], true)) return false;
        foreach (['category'=>'categories','physiology'=>'categories','target'=>'targets','gene'=>'targets','condition'=>'conditions','age'=>'ageGroups'] as $param=>$field) {
            $values = research_values($param); if ($values && !array_intersect($values, $r[$field] ?? [])) return false;
        }
        $topics = research_values('topic'); if ($topics && !array_intersect($topics, array_column($r['topics'] ?? [], 'key'))) return false;
        $journals = research_values('journal'); if ($journals && !array_intersect($journals, [$r['journalKey'] ?? '', 'family:' . ($r['publisherFamily'] ?? '')])) return false;
        $trust = research_values('trust'); if ($trust && !in_array((string)$r['trustScore'], $trust, true)) return false;
        $kinds = research_values('kind'); if ($kinds && !array_intersect($kinds, $r['studyKinds'])) return false;
        $jadad = research_values('jadad'); if ($jadad && !array_intersect($jadad, $r['jadadFilters'])) return false;
        $periods = research_values('period');
        if ($periods && !(in_array('recent',$periods,true) && $r['year'] >= 2022 && $r['year'] <= 2026) && !(in_array('older',$periods,true) && $r['year'] && $r['year'] < 2022)) return false;
        $communities = research_values('community');
        if ($communities) {
            $found = false;
            foreach ($r['communityMatches'] ?? [] as $match) if (in_array($match['categoryId'], $communities, true) && ($match['relation'] !== 'related' || research_param('related') === '1')) $found = true;
            if (!$found) return false;
        }
        foreach (array_filter(explode(' ', research_normalize(research_param('query')))) as $word) if (strpos($r['search'], $word) === false) return false;
        return true;
    }));
    usort($matches, static function($a,$b) {
        if (research_param('sort') === 'title') return strcasecmp($a['title'],$b['title']);
        if (research_param('sort') === 'newest') return ($b['year'] ?? 0) <=> ($a['year'] ?? 0);
        return ($a['priority'] <=> $b['priority']) ?: (($b['year'] ?? 0) <=> ($a['year'] ?? 0)) ?: strcasecmp($a['title'],$b['title']);
    });
    $title = 'Research search';
    $kept = [];
    foreach (explode('&', $_SERVER['QUERY_STRING'] ?? '') as $pair) {
        $parts = explode('=', $pair, 2); $name = urldecode($parts[0]);
        if (in_array($name, array_merge($filterKeys,['collection','view','sort','related']), true)) $kept[] = rawurlencode($name) . '=' . rawurlencode(urldecode($parts[1] ?? ''));
    }
    $canonical = '/informatics/research/' . ($kept ? '?' . implode('&',$kept) : '?collection=all');
    $reading = $canonical . '&reading=1';
    $downloads = ['json'=>$canonical . '&format=json','csv'=>$canonical . '&format=csv','text'=>$canonical . '&format=text'];
    $html = '<p>' . count($matches) . ' matching publication records. Open a publication for its complete approved record and study-design assessment.</p>';
    foreach ($matches as $r) {
        $html .= '<article class="search-paper"><h2><a href="' . research_escape($r['reading']) . '">' . research_escape($r['title']) . '</a></h2><p>' . research_escape($r['design']) . '</p><p>Paper Trust Factor: ' . ($r['trustScore'] ? (int)$r['trustScore'] . ' of 3' : 'No qualifying study-design score recorded') . '</p><p>' . research_escape($r['summary']) . '</p></article>';
    }
}
if ($format !== '') {
    $formats = ['json'=>['json','application/json; charset=utf-8'],'csv'=>['csv','text/csv; charset=utf-8'],'text'=>['txt','text/plain; charset=utf-8'],'txt'=>['txt','text/plain; charset=utf-8']];
    if (!isset($formats[$format])) { http_response_code(400); exit('Unknown research format.'); }
    [$extension,$mime] = $formats[$format];
    header('Content-Type: ' . $mime);
    header('Content-Disposition: inline; filename="universal-research-' . str_replace('/', '-', $key) . '.' . $extension . '"');
    if (!isset($matches)) { readfile($directory . $key . '.' . $extension); exit; }
    $metadata = ['schema'=>$index['schema'],'title'=>$title,'version'=>$index['version'],'updatedAt'=>$index['updatedAt'],'url'=>'https://universalmind.tv'.$canonical,'recordCount'=>count($matches),'trustLegend'=>$index['trustLegend'],'rights'=>$index['rights']];
    $flags = JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE;
    if ($extension === 'json') {
        echo '{"metadata":' . json_encode($metadata,$flags) . ',"records":[';
        foreach ($matches as $n=>$row) {
            $pack = json_decode(file_get_contents($directory . $row['key'] . '.json'),true);
            if ($n) echo ','; echo json_encode($pack['records'][0],$flags);
        }
        echo ']}'; exit;
    }
    if ($extension === 'csv') {
        $out = fopen('php://output','w'); fputcsv($out,['id','title','trust_score','record_json']);
        foreach ($matches as $row) {
            $pack = json_decode(file_get_contents($directory . $row['key'] . '.json'),true);
            $values=[$row['id'],$row['title'],$row['trustScore'],json_encode($pack['records'][0],$flags)];
            fputcsv($out,array_map(static fn($v)=>preg_match('/^[\s]*[=+@-]/',(string)$v)?"'".$v:$v,$values));
        }
        fclose($out); exit;
    }
    echo $title . "\nhttps://universalmind.tv" . $canonical . "\n" . count($matches) . " publication records\n\n";
    foreach ($matches as $row) { readfile($directory . $row['key'] . '.txt'); echo "\n\n"; }
    exit;
}
$access = '<nav class="research-access-links" aria-label="Research formats"><a href="' . research_escape($reading) . '">Read or print this research</a><a href="/informatics/read/">LLM wiki</a><a href="' . research_escape($downloads['json']) . '">JSON</a><a href="' . research_escape($downloads['csv']) . '">CSV</a><a href="' . research_escape($downloads['text']) . '">Text for AI</a></nav>';
$embedded = research_param('embedded') === '1';
$readingMode = research_param('reading') === '1';
$template = file_get_contents(__DIR__ . ($readingMode ? '/read/research/index.html' : ($embedded ? '/library.html' : '/chapters/research.html')));
$template = preg_replace('~<title>.*?</title>~s', '<title>' . research_escape($title) . ' · Universal Informatics</title>', $template, 1);
$template = preg_replace('~<link\b[^>]*rel="canonical"[^>]*>~', '<link rel="canonical" href="https://universalmind.tv' . research_escape($canonical) . '">', $template, 1);
$meta = '<link rel="alternate" type="application/json" href="' . research_escape($downloads['json']) . '"><link rel="alternate" type="text/csv" href="' . research_escape($downloads['csv']) . '"><link rel="alternate" type="text/plain" href="' . research_escape($downloads['text']) . '"><link rel="help" href="/informatics/read/"><link rel="stylesheet" href="research-sharing.css?v=20261203-2">';
if ($readingMode) {
    $document = '<main class="research-reading-document"><h1>' . research_escape($title) . '</h1>' . $access . $html . '</main>';
    $template = preg_replace_callback('~<main\b[^>]*>.*?</main>~s', static fn() => $document, $template, 1);
} elseif ($embedded) {
    $template = str_replace('<p id="loading-status" role="status">Loading research…</p>', $html, $template);
} else {
    $template = preg_replace('~<noscript>.*?</noscript>~s', '', $template);
    $meta .= '<script>document.documentElement.classList.add("research-enhanced")</script>';
    $document = '<main id="research-readable" class="research-reading-document"><p class="eyebrow">Universal Informatics</p><h1>' . research_escape($title) . '</h1>' . $access . '<p class="research-trust-key">' . research_escape($index['trustLegend']['chapter']) . '</p>' . $html . $access . '</main>';
    $template = preg_replace_callback('~(<body\b[^>]*>)~', static fn($match) => $match[1] . $document, $template, 1);
}
$template = str_replace('</head>', $meta . '</head>', $template);
header('Content-Type: text/html; charset=utf-8');
echo $template;
