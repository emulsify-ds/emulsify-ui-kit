<?php

declare(strict_types=1);

use Emulsify\Twig\EmulsifyKit;
use Twig\Environment;
use Twig\Error\LoaderError;
use Twig\Loader\ArrayLoader;

if ($argc !== 2) {
    fwrite(STDERR, "Usage: php tests/adapters/twig.php /path/to/vendor/autoload.php\n");
    exit(2);
}
require $argv[1];
require dirname(__DIR__, 2) . '/src/adapters/twig/EmulsifyKit.php';

function same(mixed $expected, mixed $actual, string $case): void
{
    if ($expected !== $actual) {
        throw new RuntimeException("$case: expected " . var_export($expected, true) . ', got ' . var_export($actual, true));
    }
}

function rejects(callable $action, string $reason): void
{
    try {
        $action();
    } catch (LoaderError $error) {
        if (str_contains($error->getMessage(), $reason)) {
            return;
        }
        throw $error;
    }
    throw new RuntimeException("Expected loader error: $reason.");
}

$root = dirname(__DIR__, 2);
$map = EmulsifyKit::componentMap($root);
same('navigation/main/main.twig', $map['main'], 'Nested components use schema basenames');
$pages = new ArrayLoader(['page.twig' => '{{ include("harbor:cta", {cta__text: text, cta__url: "/"}, with_context: false) }}']);
$twig = new Environment($pages, ['autoescape' => 'html']);
EmulsifyKit::register($twig, $root, 'harbor', ['cta' => $map['cta'], 'icon' => $map['icon']]);
$loader = $twig->getLoader();
same(false, $loader->exists('harbor:main'), 'A cached map replaces discovery');
same(false, $loader->exists('other:cta'), 'Another project');
same(false, $loader->exists('harbor:../cta'), 'IDs are never filenames');
rejects(fn () => $twig->load('harbor:missing'), 'harbor:missing');
foreach ([
    'harbor:cta' => 'src/components/cta/cta.twig',
    '@components/accordion/_accordion-item.twig' => 'src/components/accordion/_accordion-item.twig',
    '@base/_url.twig' => 'src/base/_url.twig',
    '@layout/grid/grid.twig' => 'src/layout/grid/grid.twig',
    '@assets/icons/check.svg' => 'assets/icons/check.svg',
] as $name => $file) {
    same(realpath("$root/$file"), $loader->getSourceContext($name)->getPath(), $name);
    same(true, $loader->isFresh($name, filemtime("$root/$file") + 1), "$name freshness");
}
same($loader->getCacheKey('@components/cta/cta.twig'), $loader->getCacheKey('harbor:cta'), 'Same template');
$page = $twig->render('page.twig', ['text' => 'Visit <home> & stay']);
same(true, str_contains($page, 'Visit &lt;home&gt; &amp; stay'), 'Host templates still load and escape text');

$render = static fn (string $source, array $context = []) => $twig->createTemplate($source)->render($context);
same(
    'class="card__title card__title--blue card__title--0 _2xl p-2" id="title"',
    $render('{{ add_attributes({class: bem("title", [["blue", "blue"], null, false, 0], "card", ["2xl p:2", "--p-2--"]), id: "title"}) }}'),
    'BEM classes flatten, normalize and deduplicate in order'
);
same(
    'title="&lt;Save&gt;" class="item list__link list__link--active"',
    $render('{{ bem({baseClass: "", block: "list", element: "link", modifiers: ["active"], attributes: {title: "<Save>", class: "item"}}) }}'),
    'Object form and mixed attributes'
);
same(
    'class="existing more" id="new"|class="last"',
    $render('{{ add_attributes({class: "more existing", id: "new"}) }}|{{ bem("last") }}',
        ['attributes' => ['class' => 'existing', 'id' => 'old']]),
    'Consume caller attributes only once'
);
same(
    'class="first extra" data-id="1"|',
    $render('{{ bem("first") }}|{{ add_attributes() }}', ['attributes' => ['class' => 'extra', 'data-id' => 1]]),
    'BEM also consumes context attributes once'
);
same(
    'class="foo bar" disabled data-empty="" data-list="" data-count="0" aria-label="A &amp; &quot;B&quot; &lt;C&gt; \'D\'" x:y="a b true"',
    $render('{% set safe = add_attributes(props) %}{{ safe }}', ['props' => [
        'class' => 'class="foo bar foo"', 'disabled' => true, 'hidden' => false, 'id' => null,
        'data-empty' => '', 'data-list' => [], 'data-count' => 0, 'aria-label' => 'A & "B" <C> \'D\'',
        'x:y' => ['a', [null, false, 'b', true]], '_keys' => 'ignored',
        'bad name' => 'x', 'x" hidden="x' => 'x', 'bad=key' => 'x', '1bad' => 'x', 'bad/>' => 'x',
        'onClick' => 'x', 'title' => ['key' => 'value'],
    ]]),
    'Attribute values escape exactly once and malformed names never reach HTML'
);
same('', $render('{{ add_attributes({ class: [], title: null }) }}'), 'Omit an empty class list');
same('', $render('{{ add_attributes(missing) }}'), 'An absent attribute map is empty');
same('class="_0" tabindex="0"', $render('{{ add_attributes({class: [0, "0"], tabindex: 0}) }}'), 'Zero values');

// Broken or ambiguous installs must fail before a component is chosen.
$temp = sys_get_temp_dir() . '/kit-twig-' . bin2hex(random_bytes(8));
$directory = "$temp/src/components";
try {
    mkdir("$directory/one", 0700, true);
    mkdir("$directory/two");
    touch("$directory/one/card.component.yml");
    rejects(fn () => EmulsifyKit::componentMap($temp), 'Missing component template');
    touch("$directory/one/card.twig");
    touch("$directory/two/card.component.yml");
    touch("$directory/two/card.twig");
    rejects(fn () => EmulsifyKit::componentMap($temp), 'Duplicate component ID');
} finally {
    foreach (glob("$directory/*/*") as $file) {
        unlink($file);
    }
    foreach (["$directory/one", "$directory/two", $directory, "$temp/src", $temp] as $folder) {
        rmdir($folder);
    }
}
printf("Standalone adapter checks passed with PHP %s and Twig %s.\n", PHP_VERSION, Environment::VERSION);
