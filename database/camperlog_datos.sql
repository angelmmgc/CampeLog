\set ON_ERROR_STOP on

-- ============================================================================
-- CamperLog - Script de insercion de datos iniciales
-- Ejecutar despues de camperlog_bd.sql:
--   psql -U postgres -d camperlog -f camperlog_datos.sql
-- Incluye al menos 5 registros por tabla operativa y cubre todas las
-- relaciones. Los nombres, correos, vehiculos, viajes y categorias siguen
-- los datos de ejemplo de camperlogV4/js/data/mock.js. Las fechas de
-- vencimiento se calculan respecto a CURRENT_DATE.
-- ============================================================================

BEGIN;

SET search_path TO camperlog, public;

-- Roles de la aplicacion (al menos dos: administrador y usuario estandar).
INSERT INTO roles (id, nombre, descripcion) VALUES
    (1, 'administrador', 'Control total del sistema: usuarios, roles, incidencias, configuracion y exportacion.'),
    (2, 'usuario',       'Gestiona su vehiculo, viajes, gastos, mantenimientos, averias e incidencias.'),
    (3, 'visitante',     'Solo paginas publicas: inicio, acerca de y registro.');

INSERT INTO permisos (id, codigo, descripcion) VALUES
    (1,  'viajes.leer',           'Consultar viajes y rutas.'),
    (2,  'viajes.escribir',       'Iniciar, editar y finalizar viajes.'),
    (3,  'gastos.escribir',       'Anadir, modificar y eliminar gastos.'),
    (4,  'mantenimiento.escribir','Registrar mantenimientos.'),
    (5,  'averias.escribir',      'Registrar averias.'),
    (6,  'documentos.leer',       'Consultar documentos del vehiculo.'),
    (7,  'usuarios.gestionar',    'Gestionar usuarios y roles.'),
    (8,  'datos.exportar',        'Exportar informes y datos.'),
    (9,  'incidencias.crear',     'Abrir incidencias de soporte.'),
    (10, 'incidencias.gestionar', 'Gestionar el ciclo de incidencias.');

-- Relacion N:M: un rol tiene muchos permisos y un permiso puede estar en
-- varios roles. La tabla intermedia usa clave primaria compuesta.
-- Administrador: 10 permisos. Usuario: 7 permisos. Total: 17 asignaciones.
INSERT INTO rol_permisos (rol_id, permiso_id) VALUES
    (1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6), (1, 7), (1, 8), (1, 9), (1, 10),
    (2, 1), (2, 2), (2, 3), (2, 4), (2, 5), (2, 6), (2, 9);

INSERT INTO usuarios
    (id, rol_id, nombre, email, password_hash, created_at, estado)
VALUES
    (1, 1, 'Ángel Martín', 'angel@example.com', crypt('CamperLog2026!', gen_salt('bf', 10)), now() - INTERVAL '318 days', 'Activo'),
    (2, 2, 'Lucía Romero', 'lucia@example.com', crypt('CamperLog2026!', gen_salt('bf', 10)), now() - INTERVAL '301 days', 'Activo'),
    (3, 2, 'Diego Salas',  'diego@example.com', crypt('CamperLog2026!', gen_salt('bf', 10)), now() - INTERVAL '252 days', 'Activo'),
    (4, 2, 'Marta Ibáñez', 'marta@example.com', crypt('CamperLog2026!', gen_salt('bf', 10)), now() - INTERVAL '238 days', 'Pendiente'),
    (5, 2, 'Pablo Ferrer', 'pablo@example.com', crypt('CamperLog2026!', gen_salt('bf', 10)), now() - INTERVAL '189 days', 'Activo');

INSERT INTO vehiculos
    (id, usuario_id, marca, modelo, matricula, anio, dimensiones, mma, km_actual)
VALUES
    (1, 1, 'Fiat',      'Ducato Adria Coral', '1234 LMN', 2019, '6,99 x 2,30 x 2,90 m', 3500.00, 84312.0),
    (2, 2, 'Fiat',      'Ducato Motorhome',   '5678 DEF', 2020, '5,99 x 2,05 x 2,60 m', 3500.00, 61240.5),
    (3, 3, 'Mercedes',  'Sprinter Camper',    '9012 GHI', 2019, '5,91 x 2,02 x 2,65 m', 3880.00, 78510.0),
    (4, 4, 'Renault',   'Master Camper',      '3456 JKL', 2021, '5,75 x 2,07 x 2,55 m', 3500.00, 45980.0),
    (5, 5, 'Ford',      'Transit Custom',     '7890 MNO', 2023, '5,45 x 2,03 x 2,45 m', 3200.00, 21340.0);

INSERT INTO viajes
    (id, vehiculo_id, nombre, destino, inicio, fin, km, finalizado, notas, creado)
VALUES
    (1, 1, 'Picos de Europa', 'Asturias y Cantabria', '2026-10-24', '2026-10-27', 612.0, TRUE,  'Ruta por los Lagos de Covadonga y el desfiladero de La Hermida.', now() - INTERVAL '30 days'),
    (2, 1, 'Cabo de Gata',    'Almería',             '2026-09-02', '2026-09-09', 894.5, TRUE,  'Ocho días entre calas y el Parque Natural.', now() - INTERVAL '60 days'),
    (3, 2, 'Valle del Jerte', 'Cáceres',             '2026-08-15', '2026-08-17', 318.0, TRUE,  'Escapada de fin de semana entre cerezos y gargantas.', now() - INTERVAL '90 days'),
    (4, 3, 'Costa da Morte',  'A Coruña y Lugo',     '2026-07-20', '2026-07-28', 764.0, TRUE,  'Costa, faros y pueblos marineros.', now() - INTERVAL '110 days'),
    (5, 1, 'Sierra de Gredos','Ávila',               '2026-11-12', '2026-11-16', 56.3,  FALSE, 'Tres días de senderismo y rutas cortas por la sierra.', now() - INTERVAL '10 days'),
    (6, 5, 'Delta del Ebro',  'Tarragona',           '2026-12-05', '2026-12-09', 0.0,   FALSE, 'Vacaciones de diciembre entre arrozales y la desembocadura.', now() - INTERVAL '2 days');

INSERT INTO rutas (id, viaje_id, inicio, fin, km) VALUES
    (1, 1, '2026-10-24 08:40:00', '2026-10-24 12:05:00', 168.0),
    (2, 1, '2026-10-25 09:15:00', '2026-10-25 12:20:00', 154.0),
    (3, 2, '2026-09-02 08:20:00', '2026-09-02 12:30:00', 284.0),
    (4, 2, '2026-09-04 09:10:00', '2026-09-04 12:50:00', 268.0),
    (5, 3, '2026-08-15 09:30:00', '2026-08-15 12:10:00', 186.0),
    (6, 4, '2026-07-20 08:00:00', '2026-07-20 13:15:00', 342.0);

INSERT INTO posiciones_gps (ruta_id, marca_tiempo, latitud, longitud, precision_m) VALUES
    (1, '2026-10-24 08:40:00+00', 40.351700, -3.876500, 8.00),
    (1, '2026-10-24 10:20:00+00', 41.210300, -4.732100, 6.50),
    (2, '2026-10-25 09:15:00+00', 43.181200, -4.721000, 9.00),
    (2, '2026-10-25 11:40:00+00', 43.355600, -4.510800, 7.25),
    (3, '2026-09-02 08:20:00+00', 36.845700, -2.398600, 5.00),
    (3, '2026-09-02 11:05:00+00', 36.938400, -2.137200, 6.00),
    (5, '2026-08-15 09:30:00+00', 40.112300, -5.814500, 11.00),
    (6, '2026-07-20 08:00:00+00', 43.142700, -8.943100, 7.50);

INSERT INTO gastos (id, viaje_id, categoria, importe, fecha, nota) VALUES
    (1, 1, 'Combustible', 168.00, '2026-10-24', 'Repostaje en Cangas de Onís.'),
    (2, 1, 'Camping',      72.00, '2026-10-24', 'Camping La Viorna.'),
    (3, 1, 'Peajes',       18.00, '2026-10-25', ''),
    (4, 1, 'Comida',       28.00, '2026-10-26', 'Comida en Potes.'),
    (5, 2, 'Combustible', 210.00, '2026-09-02', 'Depósito de ida.'),
    (6, 2, 'Camping',     180.00, '2026-09-03', 'Camping junto al parque.'),
    (7, 3, 'Camping',      45.00, '2026-08-15', 'Camping en el valle.'),
    (8, 5, 'Supermercado', 24.00, '2026-11-13', 'Avituallamiento para la sierra.');

INSERT INTO mantenimientos
    (id, vehiculo_id, tipo, fecha, km, estado, taller, coste, notas)
VALUES
    (1, 1, 'Revisión',      '2026-03-12', 80100.0, 'Hecho',      'Talleres Norte', 180.00, 'Revisión anual.'),
    (2, 1, 'Cambio de aceite','2026-06-18', 81900.0, 'Hecho',    'Talleres Norte', 96.50,  'Filtros incluidos.'),
    (3, 2, 'Frenos',        '2026-05-04', 59800.0, 'Hecho',      'Auto Sur',      240.00, 'Pastillas delanteras.'),
    (4, 3, 'Revisión',      '2026-09-22', 78000.0, 'Pendiente',  'Camper Center', NULL,   'Aviso en el dashboard.'),
    (5, 4, 'Neumáticos',    '2026-10-03', 45000.0, 'Pendiente',  'Neumáticos Ya', 380.00, 'Cuatro ruedas.'),
    (6, 5, 'Revisión',      '2026-11-02', 21000.0, 'Hecho',      'Ford Servicio', 150.00, 'Primera revisión.');

INSERT INTO averias
    (id, vehiculo_id, descripcion, fecha, km, estado, taller, coste, notas)
VALUES
    (1, 1, 'Fuga leve en la tubería de agua', '2026-07-14', 83000.0, 'Reparada', 'Camper Center', 75.00, 'Conexión sustituida.'),
    (2, 2, 'Batería auxiliar no carga',       '2026-08-01', 60400.0, 'Reparada', 'Auto Sur',      130.00, 'Alternador revisado.'),
    (3, 3, 'Calefacción con error interno',   '2026-09-28', 78200.0, 'Abierta',  'Camper Center', NULL,   'Pendiente de diagnóstico.'),
    (4, 4, 'Cerradura lateral bloqueada',     '2026-10-11', 45200.0, 'Abierta',  NULL,            NULL,   'Revisar en próxima visita.'),
    (5, 5, 'Sensor de parking intermitente', '2026-11-08', 21200.0, 'Reparada', 'Ford Servicio', 60.00,  'Sensor limpiado.');

INSERT INTO documentos
    (id, vehiculo_id, nombre, tipo, vence, notas)
VALUES
    (1, 1, 'Seguro',       'Seguro',  (CURRENT_DATE + INTERVAL '45 days')::date,  'Renovación pendiente.'),
    (2, 1, 'ITV',          'ITV',     (CURRENT_DATE + INTERVAL '120 days')::date, 'Próxima revisión.'),
    (3, 2, 'Seguro',       'Seguro',  (CURRENT_DATE + INTERVAL '210 days')::date, 'Al corriente.'),
    (4, 2, 'Permiso de circulación', 'Permiso', NULL, 'Documento original en la guantera.'),
    (5, 3, 'ITV',          'ITV',     (CURRENT_DATE + INTERVAL '30 days')::date,  'Aviso en el panel.'),
    (6, 5, 'Seguro',       'Seguro',  (CURRENT_DATE + INTERVAL '300 days')::date, 'Al corriente.');

INSERT INTO incidencias
    (id, usuario_id, titulo, descripcion, estado, prioridad, creado)
VALUES
    (1, 1, 'No se guarda el viaje', 'Al intentar guardar un viaje nuevo se queda cargando.', 'Abierta',  'Alta',  now() - INTERVAL '1 day'),
    (2, 2, 'Error al subir el seguro', 'El archivo del seguro no se adjunta desde el móvil.', 'En curso', 'Media', now() - INTERVAL '3 days'),
    (3, 3, 'Los km no coinciden', 'El total del viaje no coincide con la suma de rutas.', 'Resuelta', 'Baja',  now() - INTERVAL '7 days'),
    (4, 4, 'Aviso de ITV duplicado', 'Aparecen dos avisos para la misma revisión.', 'Abierta',  'Media', now() - INTERVAL '10 days'),
    (5, 5, 'Fallo al exportar', 'La exportación CSV se queda sin descargar.', 'En curso', 'Alta',  now() - INTERVAL '12 days');

-- Se ajustan las secuencias de las columnas identidad tras la carga con ids
-- explicítos, para que los siguientes INSERT automaticos no choquen.
SELECT setval(pg_get_serial_sequence('camperlog.roles','id'),          (SELECT MAX(id) FROM camperlog.roles));
SELECT setval(pg_get_serial_sequence('camperlog.permisos','id'),       (SELECT MAX(id) FROM camperlog.permisos));
SELECT setval(pg_get_serial_sequence('camperlog.usuarios','id'),       (SELECT MAX(id) FROM camperlog.usuarios));
SELECT setval(pg_get_serial_sequence('camperlog.vehiculos','id'),      (SELECT MAX(id) FROM camperlog.vehiculos));
SELECT setval(pg_get_serial_sequence('camperlog.viajes','id'),         (SELECT MAX(id) FROM camperlog.viajes));
SELECT setval(pg_get_serial_sequence('camperlog.rutas','id'),          (SELECT MAX(id) FROM camperlog.rutas));
SELECT setval(pg_get_serial_sequence('camperlog.gastos','id'),         (SELECT MAX(id) FROM camperlog.gastos));
SELECT setval(pg_get_serial_sequence('camperlog.mantenimientos','id'), (SELECT MAX(id) FROM camperlog.mantenimientos));
SELECT setval(pg_get_serial_sequence('camperlog.averias','id'),        (SELECT MAX(id) FROM camperlog.averias));
SELECT setval(pg_get_serial_sequence('camperlog.documentos','id'),     (SELECT MAX(id) FROM camperlog.documentos));
SELECT setval(pg_get_serial_sequence('camperlog.incidencias','id'),    (SELECT MAX(id) FROM camperlog.incidencias));

ANALYZE;

COMMIT;

\echo 'CamperLog: datos iniciales cargados y secuencias sincronizadas.'
