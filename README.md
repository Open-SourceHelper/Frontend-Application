# Kinemo Frontend

Aplicación Angular conectada a Spring Boot mediante registro e inicio de sesión IAM.

## Ejecutar localmente

Requisitos: Node.js y la API de Kinemo ejecutándose en el puerto 8080.

    npm ci
    npm start

Abra http://localhost:4200. El proxy local dirige /api/v1 al backend. Si se generó previamente public/kinemo-runtime.json para otro entorno, ejecute el configurador sin las variables de Render para volver al proxy local:

    node scripts/configure-render-demo.mjs

En PowerShell, elimine KINEMO_EVALUATION_API_BASE del entorno de esa terminal antes de ejecutar el configurador cuando quiera utilizar el proxy local.

## Primer uso

1. Pulse Crear cuenta y registre sus datos, correo, contraseña y rol.
2. Inicie sesión con esa cuenta. No hay tres credenciales predeterminadas.
3. La familia registra el perfil infantil.
4. Invita al cuidador desde Red de cuidado; el cuidador acepta en Mis vinculaciones.
5. La familia autoriza la cuenta del psicólogo desde Mis vinculaciones.

Mis vinculaciones permite elegir el perfil que se utilizará en las otras secciones. El psicólogo consulta los pacientes autorizados con sus nombres, episodios, calendario y pautas. Los nuevos usuarios empiezan sin pacientes ni datos de ejemplo.

El frontend envía las contraseñas únicamente al registro o al inicio de sesión. Conserva el JWT en sessionStorage para mantener la sesión al recargar la misma pestaña, comprueba la sesión restaurada con el backend y la borra al cerrar sesión o recibir un 401. No guarda contraseñas.

## Render

Configure KINEMO_EVALUATION_API_BASE con el origen HTTPS de su backend.

    npm ci && npm run build:render

Directorio de publicación: dist/frontend-application-OP/browser.

La compilación genera public/kinemo-runtime.json a partir de las variables de Render. Esa configuración contiene solamente direcciones públicas; nunca claves JWT, contraseñas ni credenciales de base de datos.

Configure una reescritura /* → /index.html para las rutas de Angular.

El backend debe tener IAM_JWT_SECRET, conexión PostgreSQL y EVAL_FRONTEND_ORIGIN con el origen exacto de este frontend. Actualice primero el backend y después el frontend.

## Comprobaciones

    npm run build
    npm test -- --watch=false --browsers=ChromeHeadless

Se incluyen pruebas de registro, JWT, cierre de sesión, restauración de sesión, formularios y los módulos BC03–BC05.

## Versión actual y código histórico

La aplicación publicada ofrece cinco bounded contexts conectados a Spring Boot: BC01–BC05. El perfil personal muestra los datos de la cuenta y permite cerrar sesión; todavía no permite editarlos ni recuperar contraseñas. Los pacientes requieren autorización de la familia.

Se conservan servicios y carpetas del prototipo anterior (`dashboard-reporting`, `subscription-payment`, servicios JSON Server y compatibilidad `public-demo`). No constituyen contextos adicionales de la versión entregada ni habilitan pagos. Las rutas IAM permiten únicamente las secciones integradas. Las propiedades `publicDemo`, `springDemoApi`, `evaluationApi` y el script `configure-render-demo.mjs` conservan nombres de compatibilidad; no permiten entrar sin cuenta. En Render `evaluationApi` apunta a Spring Boot; en local se utiliza el proxy del puerto 8080.

El calendario pertenece a BC05 y representa episodios registrados, no citas médicas. Los resúmenes del historial usan los registros autorizados. La pulsera genera eventos simulados con la pantalla abierta y no utiliza sensores físicos. Los avisos son internos, sin SMS, correo ni push.

### Pendientes del backlog

US20 recuperación de contraseña; US21 edición del perfil personal; US33 evidencia visual de episodios; US36 exportación PDF del historial; US49 proveedor externo de notificaciones. US31 (aviso sonoro del temporizador) y US35/US45 (filtros completos y contrato de consultas) están parciales. Subir imágenes a actividades de BC04 no equivale a adjuntar evidencia a episodios de BC05.

La [verificación de entrega](https://github.com/Open-SourceHelper/Backend-Application/blob/main/docs/release-verification.md) relaciona los commits con las pruebas y respuestas de la API.
