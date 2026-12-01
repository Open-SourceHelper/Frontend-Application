# BC03: alertas integradas con cuentas IAM

## Preparar los perfiles

1. Ejecutar el backend y el frontend actuales. Entrar desde /login; no se utiliza /backend-local ni cuentas compartidas.
2. Registrar una cuenta familiar y otra de psicología. La familia registra el perfil infantil.
3. En Mis vinculaciones, la familia autoriza el correo de la cuenta profesional.
4. Si participa un cuidador, la familia lo invita y el cuidador acepta desde su cuenta.
5. Abrir dos ventanas independientes e iniciar sesión con cada cuenta.

## Flujo de alertas

La pantalla Alertas de cuidado consulta /children/accessible y muestra nombres. Solo permite elegir un perfil autorizado; conserva el perfil elegido en los otros módulos. Una cuenta sin niños ve un estado vacío con enlaces para registrar o revisar vinculaciones, sin consultar alertas con IDs de ejemplo.

Iniciar simulación genera un evento a los cinco segundos. Probar fallo de 1 s registra desconexión, señal no transmitida y reconexión; permanece disponible el SOS manual. No puede cambiarse de niño durante una simulación, un envío o una contingencia pendiente.

La cuenta de psicología recibe las alertas de sus pacientes mediante consultas cada dos segundos. El aviso muestra el nombre autorizado y bloquea la navegación hasta abrir el detalle y confirmar la revisión. Seleccionar otro paciente o editar el perfil de la misma cuenta no reinicia la bandeja ni elimina el bloqueo. Confirmar revisión no cierra la crisis.

## Persistencia y límites

El historial registra inicio, detención, desconexión, señal perdida, reconexión y envío confirmado. Se usan UUID para no duplicar eventos al reintentar. Las fechas y responsables los determina el backend. Una operación que falla muestra un mensaje y una opción de reintento.

La base local normal se guarda en data/kinemo y conserva los datos entre reinicios. Las pruebas automatizadas se ejecutan con una base temporal separada. No se utilizan sensores reales ni notificaciones externas.

## Verificación

Ejecutar npm test -- --watch=false --browsers=ChromeHeadless y npm run build. Se comprueban la selección IAM, perfiles vacíos, aislamiento de sesiones, historial, revisión obligatoria y recuperación de red. La validación del navegador registra cuentas, crea perfiles, autoriza al psicólogo y acepta una invitación antes de probar BC03.

Los cambios se conservan en feature/bc03-crisis-alert-management hasta su revisión.

## Repetir el recorrido en navegador

Usar una API local aislada con base temporal y un frontend conectado al mismo origen permitido por CORS. No ejecutar esta prueba contra Render ni contra cuentas personales.

La herramienta de navegador es opcional: npm install --no-save --package-lock=false playwright. Si no se utiliza un Chrome ya instalado, instalar el navegador de Playwright con npx playwright install chromium.

Definir BC03_TEST_FRONTEND con el origen HTTP local del frontend; por defecto se utiliza http://127.0.0.1:14212. CHROME_BIN puede apuntar al ejecutable local de Chrome. Ejecutar node scripts/verify-bc03-iam.mjs.

El recorrido crea cuentas ficticias con correos únicos y contraseñas aleatorias en memoria, acepta una invitación y autoriza un profesional. No utiliza credenciales predeterminadas. Guarda el resultado y capturas en artifacts/bc03-browser, carpeta excluida de Git. La prueba comprueba las transiciones del selector antes de continuar para evitar resultados dependientes de sus animaciones.
