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
