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

La aplicación publicada ofrece cinco bounded contexts conectados a Spring Boot: BC01–BC05. El perfil personal permite consultar y editar nombres, apellidos y teléfono, además de cerrar sesión. El correo y el rol se mantienen sin cambios; la recuperación de contraseña queda aplazada. Los pacientes requieren autorización de la familia.

Se conservan servicios y carpetas del prototipo anterior (`dashboard-reporting`, `subscription-payment`, servicios JSON Server y compatibilidad `public-demo`). No constituyen contextos adicionales de la versión entregada ni habilitan pagos. Las rutas IAM permiten únicamente las secciones integradas. Las propiedades `publicDemo`, `springDemoApi`, `evaluationApi` y el script `configure-render-demo.mjs` conservan nombres de compatibilidad; no permiten entrar sin cuenta. En Render `evaluationApi` apunta a Spring Boot; en local se utiliza el proxy del puerto 8080.

El calendario pertenece a BC05 y representa episodios registrados, no citas médicas. Los resúmenes del historial usan los registros autorizados. La pulsera genera eventos simulados con la pantalla abierta y no utiliza sensores físicos. Los avisos son internos, sin SMS, correo ni push.

### Pendientes del backlog

Se completaron US21 (edición de nombres, apellidos y teléfono de la cuenta), US33 (evidencia visual privada por episodio), US36 (PDF del historial para el psicólogo asignado), US31 (modo visual o sonido suave del temporizador) y US35/US45 (filtros REST y de interfaz por fechas, tipo, intensidad y revisión).

Por decisión del equipo, quedan aplazadas US20 (recuperación de contraseña por correo) y US49 (proveedor externo de notificaciones de crisis). No hay sensores físicos ni módulo de citas.

Las imágenes de BC05 se adjuntan desde Ver detalles del episodio y se conservan en la base de datos: cinco PNG/JPEG de hasta 2 MB y 12 megapíxeles por episodio. El PDF aplica los filtros de Buscar en el historial y admite hasta 1000 episodios por descarga. Los avisos de BC04 requieren mantener abierta la página; el sonido se habilita mediante una acción del usuario y puede depender del navegador. No funciona como alarma del sistema en segundo plano.

La [verificación de entrega](https://github.com/Open-SourceHelper/Backend-Application/blob/main/docs/release-verification.md) relaciona los commits con las pruebas y respuestas de la API.

## Guías y publicación de pautas

Guías prácticas ofrece un catálogo general con pasos para usar rutinas, consultar pautas y registrar observaciones. Se requiere acceso al perfil seleccionado; las guías generales no se asignan individualmente a un niño. Las pautas sí son individuales: el profesional guarda un borrador y después utiliza Publicar pauta para compartirlo. La familia invita a cuidadores, que aceptan desde Mis vinculaciones; autoriza directamente a cuentas registradas de psicología, con posibilidad de retirar el acceso.
## Inicio de sesión y acciones sobre pautas

El ingreso normal completa la autenticación sin consultar dos veces los perfiles: cada pantalla inicial obtiene y selecciona sus perfiles autorizados. El retorno a una ruta interna conserva la preselección necesaria. El historial IAM consulta los datos directamente en los endpoints autorizados, evitando consultas previas repetidas; un rechazo 401/403 sigue impidiendo mostrar el historial.

Al abrir el formulario se envía una sola solicitud anónima a /health para iniciar antes el servicio si está suspendido; se cancela al salir. No es un proceso periódico para mantener el servicio despierto. Este ajuste no elimina la suspensión del plan Free de Render ni garantiza un tiempo fijo de ingreso. El algoritmo y el costo de protección de contraseñas permanecen sin cambios.

La interfaz permite editar, publicar o archivar una pauta únicamente a su profesional autor. El backend conserva su propia comprobación de autorización.

## Plantillas editables de pautas (BC04)

Psicología → Orientaciones y rutinas → Pautas clínicas muestra el nombre del paciente seleccionado y tres estructuras de redacción: organización de una rutina, anticipación de un cambio de actividad y seguimiento de observaciones. Al seleccionar una se completan título e indicaciones; si ya hay texto se solicita confirmar su reemplazo.

El profesional debe adaptar y confirmar la revisión del borrador antes de guardarlo. Cualquier edición posterior vuelve a exigir esa confirmación. La selección no envía una pauta a la API ni la publica: Guardar borrador utiliza el endpoint existente y Publicar pauta sigue siendo una acción separada. Familia y cuidadores autorizados consultan únicamente pautas publicadas.

Son bases para redactar, no tratamientos validados, diagnósticos ni recomendaciones clínicas automáticas. Se conserva la escritura manual. Las plantillas no requieren un nuevo endpoint, tabla ni credenciales de Render; se guardan como pautas individuales usando las comprobaciones de IAM y autorización existentes. El rediseño adicional del historial por rol permanece pendiente.
## Idiomas y catálogo visual de actividades

Sin una preferencia guardada, la interfaz comienza en inglés. El selector conserva español para visitas posteriores y actualiza el idioma del documento. Los textos escritos por usuarios mantienen su contenido original; el selector traduce las etiquetas de navegación y formularios.

Al editar una rutina, **Find visual support in ARASAAC** permite buscar entre actividades generales predefinidas. Elegir un resultado descarga un PNG y lo guarda mediante el endpoint autorizado existente de apoyos visuales. Las consultas al catálogo no incluyen datos del niño ni credenciales de Kinemo. Si falla el catálogo, se conserva la carga de una imagen propia.

Pictogramas: Sergio Palao, ARASAAC, Gobierno de Aragón, licencia CC BY-NC-SA. Este uso es académico y no comercial. Las imágenes mantienen atribución en el catálogo y en su nombre de archivo; cualquier uso comercial debe revisar las condiciones y permisos del titular: https://arasaac.org/terms-of-use.

Verificación del cierre TB2: 85 pruebas de frontend y compilación `build:render` correctas. Se comprobó en navegador el cambio de idioma, el guardado de un pictograma, las plantillas del profesional y el historial/calendario con perfiles ficticios en H2 local. El presupuesto de CSS de historial conserva un aviso de tamaño que no impide la compilación.
