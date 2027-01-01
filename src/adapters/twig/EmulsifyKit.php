<?php

declare(strict_types=1);

namespace Emulsify\Twig;

use Twig\Environment;
use Twig\Error\LoaderError;
use Twig\Extension\AbstractExtension;
use Twig\Loader\ChainLoader;
use Twig\Loader\FilesystemLoader;
use Twig\Markup;
use Twig\TwigFunction;

/** Register once, before the application loads its first template. */
final class EmulsifyKit extends AbstractExtension
{
    /** @param array<string, string>|null $map Output of componentMap() at install time. */
    public static function register(Environment $twig, string $root, string $machineName, ?array $map = null): void
    {
        $loader = new ComponentLoader($root, $machineName, $map ?? self::componentMap($root));
        $twig->setLoader(new ChainLoader([$twig->getLoader(), $loader]));
        $twig->addExtension(new self());
    }

    /** @return array<string, string> Installed component names to paths relative to src/components. */
    public static function componentMap(string $root): array
    {
        $directory = $root . '/src/components';
        $files = new \RecursiveIteratorIterator(
            new \RecursiveDirectoryIterator($directory, \FilesystemIterator::SKIP_DOTS)
        );
        $map = [];
        foreach ($files as $file) {
            if (!$file->isFile() || !str_ends_with($file->getFilename(), '.component.yml')) {
                continue;
            }
            $id = $file->getBasename('.component.yml');
            $template = $file->getPath() . '/' . $id . '.twig';
            if (isset($map[$id])) {
                throw new LoaderError("Duplicate component ID: $id.");
            }
            if (!is_file($template)) {
                throw new LoaderError("Missing component template: $template.");
            }
            $map[$id] = str_replace('\\', '/', substr($template, strlen($directory) + 1));
        }
        ksort($map);
        return $map;
    }

    public function getFunctions(): array
    {
        $options = ['needs_context' => true, 'is_safe' => ['html']];
        return [
            new TwigFunction('bem', [self::class, 'bem'], $options),
            new TwigFunction('add_attributes', [self::class, 'addAttributes'], $options),
        ];
    }

    public static function bem(
        array &$context,
        mixed $baseClass,
        mixed $modifiers = [],
        ?string $blockname = '',
        mixed $extra = [],
        ?array $attributes = null,
    ): Attributes {
        if (is_array($baseClass)) {
            $options = $baseClass;
            $element = !empty($options['block']) && !empty($options['element']);
            $baseClass = ($options['baseClass'] ?? '') ?: ($options['base_class'] ?? '') ?: ($options['base'] ?? '')
                ?: ($element ? $options['element'] : ($options['block'] ?? ''));
            $blockname = ($options['blockname'] ?? '') ?: ($options['blockName'] ?? '')
                ?: ($element ? $options['block'] : ($options['element'] ?? ''));
            $modifiers = $options['modifiers'] ?? [];
            $extra = $options['extra'] ?? [];
            $attributes = $options['attributes'] ?? [];
        }

        $base = trim((string) $baseClass);
        $block = trim((string) $blockname);
        $classes = [];
        if ($base !== '') {
            $prefix = $block === '' ? $base : "{$block}__{$base}";
            $classes[] = $prefix;
            foreach (Attributes::flatten($modifiers) as $modifier) {
                if ($modifier !== '') {
                    $classes[] = $prefix . '--' . $modifier;
                }
            }
        }
        $bag = new Attributes();
        $bag->merge($attributes);
        $bag->merge(['class' => [$classes, $extra]]);
        $bag->consume($context);
        return $bag;
    }

    public static function addAttributes(array &$context, array|Attributes|null $attributes = null): Markup
    {
        $bag = new Attributes();
        $bag->consume($context);
        $bag->merge($attributes);
        return new Markup((string) $bag, 'UTF-8');
    }
}

/** Resolve only installed IDs. Twig handles namespace paths, freshness and cache keys. */
final class ComponentLoader extends FilesystemLoader
{
    public function __construct(string $root, private string $machineName, private array $map)
    {
        parent::__construct();
        foreach (['components', 'layout', 'base'] as $namespace) {
            $this->addPath("$root/src/$namespace", $namespace);
        }
        $this->addPath("$root/assets", 'assets');
    }

    protected function findTemplate(string $name, bool $throw = true): ?string
    {
        $prefix = $this->machineName . ':';
        if (str_starts_with($name, $prefix)) {
            $id = substr($name, strlen($prefix));
            if (!isset($this->map[$id])) {
                if ($throw) {
                    throw new LoaderError("Unknown component: $name.");
                }
                return null;
            }
            $name = '@components/' . $this->map[$id];
        }
        return parent::findTemplate($name, $throw);
    }
}

/** Keep class tokens separate until the enclosing attribute map is printed. */
final class Attributes implements \Stringable
{
    private array $values = [];

    public static function flatten(mixed $value): \Generator
    {
        if (is_array($value)) {
            foreach ($value as $item) {
                yield from self::flatten($item);
            }
        } elseif ($value === true) {
            yield 'true';
        } elseif (is_string($value) || is_int($value) || is_float($value) || $value instanceof \Stringable) {
            yield $value;
        }
    }

    private function addClasses(mixed $value): void
    {
        if ($value instanceof self) {
            $value = $value->values['class'] ?? [];
        } elseif (is_string($value) && preg_match('/^class=(["\'])(.*?)\1$/D', $value, $match)) {
            $value = $match[2];
        }
        foreach (self::flatten($value) as $list) {
            if ($list === 0 || $list === 0.0) {
                continue;
            }
            foreach (preg_split('/\s+/u', (string) $list, flags: PREG_SPLIT_NO_EMPTY) as $word) {
                $token = trim(preg_replace('/[^_a-zA-Z0-9-]+/', '-', $word), '-');
                if ($token !== '') {
                    $token = preg_replace('/^([0-9])/', '_$1', $token);
                    $this->values['class'][$token] = $token;
                }
            }
        }
    }

    public function consume(array &$context): void
    {
        if (array_key_exists('attributes', $context)) {
            $this->merge($context['attributes']);
            $context['attributes'] = [];
        }
    }

    public function merge(array|self|null $attributes): void
    {
        $values = $attributes instanceof self ? $attributes->values : ($attributes ?? []);
        foreach ($values as $name => $value) {
            $name = trim((string) $name);
            if ($name === '_keys' || !preg_match('/^[A-Za-z_:][A-Za-z0-9:_.-]*$/D', $name)
                || preg_match('/^on[a-z]+$/iD', $name)) {
                continue;
            }
            if ($name === 'class') {
                $this->addClasses($value);
            } elseif ($value === true) {
                $this->values[$name] = true;
            } elseif (is_array($value) && array_is_list($value)) {
                $this->values[$name] = implode(' ', iterator_to_array(self::flatten($value), false));
            } elseif (is_string($value) || is_int($value) || is_float($value) || $value instanceof \Stringable) {
                $this->values[$name] = (string) $value;
            }
        }
    }

    public function __toString(): string
    {
        $parts = [];
        foreach ($this->values as $name => $value) {
            if ($value === true) {
                $parts[] = $name;
                continue;
            }
            $text = $name === 'class' ? implode(' ', $value) : $value;
            $parts[] = $name . '="' . htmlspecialchars($text, ENT_COMPAT | ENT_SUBSTITUTE, 'UTF-8') . '"';
        }
        return implode(' ', $parts);
    }
}
