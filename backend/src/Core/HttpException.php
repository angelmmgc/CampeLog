<?php

declare(strict_types=1);

namespace CamperLog\Core;

use RuntimeException;

/**
 * Excepción de negocio/HTTP que ya conoce su código, su status y sus campos.
 *
 * La lanza cualquier capa (Controller, Service, Middleware) y la traduce a JSON
 * el front controller siguiendo el formato de errores de §4.2 del AGENTS.md.
 */
final class HttpException extends RuntimeException
{
    /** @param array<string, string> $fields errores por campo, para validaciones */
    public function __construct(
        private readonly string $errorCode,
        string $message,
        private readonly int $status,
        private readonly array $fields = [],
    ) {
        parent::__construct($message);
    }

    /** @param array<string, string> $fields */
    public static function validation(string $message, array $fields = []): self
    {
        return new self('VALIDATION_ERROR', $message, 400, $fields);
    }

    public static function unauthenticated(string $message = 'Debes iniciar sesión para acceder a este recurso.'): self
    {
        return new self('UNAUTHENTICATED', $message, 401);
    }

    public static function forbidden(string $message = 'No tienes permiso para realizar esta acción.'): self
    {
        return new self('FORBIDDEN', $message, 403);
    }

    public static function notFound(string $message = 'Recurso no encontrado.'): self
    {
        return new self('NOT_FOUND', $message, 404);
    }

    public static function methodNotAllowed(string $message, array $allowed = []): self
    {
        $fields = $allowed === [] ? [] : ['allowed' => implode(', ', $allowed)];

        return new self('METHOD_NOT_ALLOWED', $message, 405, $fields);
    }

    public static function conflict(string $message): self
    {
        return new self('CONFLICT', $message, 409);
    }

    public static function internal(string $message = 'Error interno del servidor.'): self
    {
        return new self('INTERNAL_ERROR', $message, 500);
    }

    public function errorCode(): string
    {
        return $this->errorCode;
    }

    public function status(): int
    {
        return $this->status;
    }

    /** @return array<string, string> */
    public function fields(): array
    {
        return $this->fields;
    }
}
