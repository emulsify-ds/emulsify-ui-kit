<?php

declare(strict_types=1);

use Twig\Environment;
use Twig\Markup;

require_once __DIR__ . '/markup-props.php';

/** Render the Twig.js fixtures through an initialized PHP Twig environment. */
function render_twig_cases(
    Environment $twig,
    string $machineName,
    string $casesPath,
    string $resultsPath,
    string $platform,
): void {
    $cases = json_decode(file_get_contents($casesPath), true, 512, JSON_THROW_ON_ERROR);
    if (!$cases || !array_is_list($cases)) {
        throw new RuntimeException('Expected a nonempty array of render cases.');
    }

    $results = [];
    $failures = 0;
    foreach ($cases as $case) {
        $component = $case['component'];
        $label = $case['label'];
        try {
            $props = render_markup_props($case, static fn (string $html) => new Markup($html, 'UTF-8'));
            $html = $twig->render($case['template'] ?? "$machineName:$component", $props);
            $results[] = ['component' => $component, 'label' => $label, 'html' => $html];
        } catch (Throwable $error) {
            fwrite(STDERR, "{$component} [{$label}]: {$error->getMessage()}\n");
            $failures++;
        }
    }

    printf("Twig PHP %s with %s rendered %d/%d cases.\n", Environment::VERSION, $platform, count($results), count($cases));
    if ($failures) {
        exit(1);
    }
    $json = json_encode($results, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    if (file_put_contents($resultsPath, $json . "\n") === false) {
        throw new RuntimeException("Could not write the $platform render results.");
    }
}
