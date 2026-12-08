<?php

declare(strict_types=1);

namespace CamperLog\Core;

/**
 * Enrutador propio (sin framework).
 *
 * Soporta rutas con parámetros ( /api/trips/:id ) y distingue:
 *   404  → ninguna ruta coincide con el path
 *   405  → la ruta existe pero no admite ese método HTTP
 *
 * Contrato del handler: recibe (Request, array $params) y devuelve el payload
 * que se enviará como { "data": ... } con status 200. Si necesita otro status,
 * llama él mismo a Response::send() / Response::data() y no devuelve nada.
 */
final class Router
{
    /** @var array<string, array<string, callable>> patrón => método => handler */
    private array $routes = [];

    public function add(string $method, string $pattern, callable $handler): void
    {
        $this->routes[$pattern][strtoupper($method)] = $handler;
    }

    public function dispatch(Request $request): void
    {
        $path = $request->path();
        $method = $request->method();
        $allowed = [];

        foreach ($this->routes as $pattern => $handlers) {
            $params = self::match($pattern, $path);
            if ($params === null) {
                continue;
            }

            foreach ($handlers as $routeMethod => $handler) {
                $allowed[] = $routeMethod;

                if ($routeMethod !== $method) {
                    continue;
                }

                $result = $handler($request, $params);

                // null → el handler ya envió su propia respuesta (201, 204…).
                if (is_array($result)) {
                    Response::data($result);
                }

                return;
            }
        }

        if ($allowed !== []) {
            Response::error(
                'METHOD_NOT_ALLOWED',
                sprintf(
                    'Método %s no permitido en %s. Métodos admitidos: %s.',
                    $method,
                    $path,
                    implode(', ', $allowed),
                ),
                405,
            );
        }

        Response::error('NOT_FOUND', 'Recurso no encontrado.', 404);
    }

    /** @return array<string, string>|null parámetros, o null si no coincide */
    private static function match(string $pattern, string $path): ?array
    {
        $patternSegments = self::segments($pattern);
        $pathSegments = self::segments($path);

        if (count($patternSegments) !== count($pathSegments)) {
            return null;
        }

        $params = [];
        foreach ($patternSegments as $index => $segment) {
            if (str_starts_with($segment, ':')) {
                $key = substr($segment, 1);
                if ($key === '' || $pathSegments[$index] === '') {
                    return null;
                }
                $params[$key] = $pathSegments[$index];
                continue;
            }

            if ($segment !== $pathSegments[$index]) {
                return null;
            }
        }

        return $params;
    }

    /** @return list<string> */
    private static function segments(string $path): array
    {
        return array_values(array_filter(explode('/', $path), static fn (string $s): bool => $s !== ''));
    }
}
