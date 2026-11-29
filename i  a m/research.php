<?php
declare(strict_types=1);

// Existing study sessions retain their scan URL and measurement settings.
if (($_GET['study'] ?? '') === '1') {
    require __DIR__ . '/heart-check.php';
    exit;
}

// Everyday check-ins have a dedicated route; retain existing handoff parameters.
$query = $_SERVER['QUERY_STRING'] ?? '';
header('Cache-Control: no-store, max-age=0');
header('Location: heart-check.php' . ($query !== '' ? '?' . $query : ''), true, 302);
exit;
