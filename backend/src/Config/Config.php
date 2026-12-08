<?php

declare(strict_types=1);

namespace CamperLog\Config;

/**
 * Cargador mínimo de .env — sin dependencias externas (§5.1 del AGENTS.md).
 *
 * Formato soportado:  CLAVE=valor   (# comentario en la misma línea)
 * Las comillas simples o dobles del valor se eliminan.
 * .env NO se sube al repositorio; solo existe la plantilla .env.example.
 */
final class Config
{
    /** @var array<string, string> */
    private static array $values = [];

    private function __construct()
    {
    }

    public static function load(string $path): void
    {
        if (!is_file($path) || !is_readable($path)) {
            return;
        }

        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
        if ($lines === false) {
            return;
        }

        foreach ($lines as $line) {
            $line = trim($line);

            if ($line === '' || str_starts_with($line, '#')) {
                continue;
            }

            $position = strpos($line, '=');
            if ($position === false) {
                continue;
            }

            $key = trim(substr($line, 0, $position));
            $value = trim(substr($line, $position + 1));

            if ($key === '') {
                continue;
            }

            self::$values[$key] = self::unquote($value);
        }
    }

    public static function get(string $key, ?string $default = null): ?string
    {
        return self::$values[$key] ?? $default;
    }

    public static function int(string $key, ?int $default = null): ?int
    {
        $value = self::$values[$key] ?? null;
        if ($value === null || !is_numeric($value)) {
            return $default;
        }

        return (int) $value;
    }

    public static function bool(string $key, bool $default = false): bool
    {
        $value = self::$values[$key] ?? null;
        if ($value === null) {
            return $default;
        }

        return filter_var($value, FILTER_VALIDATE_BOOLEAN);
    }

    private static function unquote(string $value): string
    {
        if (strlen($value) >= 2) {
            $first = $value[0];
            if (($first === '"' || $first === "'") && str_ends_with($value, $first)) {
                return substr($value, 1, -1);
            }
        }

        return $value;
    }
}
