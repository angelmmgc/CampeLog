<?php

declare(strict_types=1);

namespace CamperLog\Core;

/**
 * Único punto de salida HTTP del backend.
 *
 * Todo dato que sale de la API pasa por aquí para garantizar:
 *  - cabeceras CORS (frontend en :8000, API en :8080 — ver §4 del AGENTS.md)
 *  - formato de éxito  { "data": ... }
 *  - formato de error  { "error": { code, message, fields? } }
 */
final class Response
{
    /** @var array<string, string> */
    private const CORS_HEADERS = [
        'Access-Control-Allow-Origin' => '*',
        'Access-Control-Allow-Methods' => 'GET, POST, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers' => 'Content-Type, Authorization',
        'Access-Control-Max-Age' => '86400',
    ];

    private function __construct()
    {
    }

    /** Envía la respuesta y termina la ejecución. */
    public static function send(mixed $data, int $status = 200): never
    {
        http_response_code($status);

        header('Content-Type: application/json; charset=utf-8');
        foreach (self::CORS_HEADERS as $name => $value) {
            header($name . ': ' . $value);
        }

        // 204 y 204-like no llevan cuerpo.
        if ($status === 204 || $data === null) {
            exit;
        }

        echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        exit;
    }

    /** Envuelve el dato en { "data": ... } — formato de éxito de §4.2. */
    public static function data(mixed $data, int $status = 200): never
    {
        self::send(['data' => $data], $status);
    }

    /** Genera la respuesta de error en el formato { "error": ... } de §4.2. */
    public static function error(string $code, string $message, int $status, array $fields = []): never
    {
        $error = ['code' => $code, 'message' => $message];
        if ($fields !== []) {
            $error['fields'] = $fields;
        }

        self::send(['error' => $error], $status);
    }
}
