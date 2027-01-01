<?php

declare(strict_types=1);

use Emulsify\Twig\EmulsifyKit;
use Twig\Environment;
use Twig\Loader\ArrayLoader;

if ($argc !== 5) {
    fwrite(STDERR, "Usage: php standalone.php <autoload.php> <project> <cases.json> <results.json>\n");
    exit(2);
}

[, $autoload, $project, $casesPath, $resultsPath] = $argv;
require $autoload;
require $project . '/src/adapters/twig/EmulsifyKit.php';
require_once __DIR__ . '/twig-cases.php';

$config = json_decode(file_get_contents($project . '/project.emulsify.json'), true, 512, JSON_THROW_ON_ERROR);
$machineName = $config['project']['machineName'];
$twig = new Environment(new ArrayLoader(), ['autoescape' => 'html']);
EmulsifyKit::register($twig, $project, $machineName);
render_twig_cases($twig, $machineName, $casesPath, $resultsPath, 'the standalone adapter');
