<?php

declare(strict_types=1);

/**
 * Front controller de la API (§5.3 del AGENTS.md).
 *
 * Único archivo expuesto por el servidor: recibe todo, enruta y devuelve JSON.
 * No contiene lógica de negocio ni SQL — solo andamio HTTP.
 */

use CamperLog\Config\Config;
use CamperLog\Core\HttpException;
use CamperLog\Core\Request;
use CamperLog\Core\Response;
use CamperLog\Core\Router;

require __DIR__ . '/../vendor/autoload.php';

Config::load(__DIR__ . '/../.env');

// Preflight CORS: se resuelve antes de enrutar, sin gastar una ruta.
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    Response::send(null, 204);
}

$router = new Router();

// ── Rutas ─────────────────────────────────────────────────────────────
// Aquí se registrarán los endpoints del contrato §4.4:
// auth → users → vehicle/documents → trips/routes → expenses → …

$router->add('GET', '/api/health', static function (): array {
    return [
        'status' => 'ok',
        'php' => PHP_VERSION,
        'time' => gmdate(DATE_ATOM),
    ];
});

// ── Dispatch ──────────────────────────────────────────────────────────
try {
    $router->dispatch(Request::fromGlobals());
} catch (HttpException $exception) {
    Response::error(
        $exception->errorCode(),
        $exception->getMessage(),
        $exception->status(),
        $exception->fields(),
    );
} catch (Throwable $exception) {
    // Se registra el detalle en el log, jamás se filtra al cliente (§4.2).
    error_log(sprintf(
        '[%s] %s in %s:%d',
        gmdate(DATE_ATOM),
        $exception->getMessage(),
        $exception->getFile(),
        $exception->getLine(),
    ));

    Response::error('INTERNAL_ERROR', 'Error interno del servidor.', 500);
}
