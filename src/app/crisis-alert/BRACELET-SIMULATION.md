# Pulsera simulada

Esta versión conserva el formulario SOS y agrega dos escenarios de prueba:

1. Iniciar simulación: genera automáticamente un evento después de cinco segundos.
2. Probar fallo de 1 s: el evento ocurre durante una desconexión y no se transmite. Tras reconectar, sigue siendo necesaria la intervención manual.

Solo se ejecuta un evento por inicio. Puede cancelarse y no continúa al salir de la pantalla. Si se pulsa SOS antes del evento, se cancela el envío automático pendiente. No se reintenta automáticamente un evento fallido.

El backend debe incluir POST /api/v1/crisis-alerts/simulated-bracelet-events. El modo de desarrollo con JSON Server conserva su propio adaptador de prueba. La página de alertas tiene fondo blanco.

Para probar con Spring Boot: npm start, abrir /backend-local, seleccionar Familia o Cuidador y abrir Alertas de cuidado. Cerrar cualquier alerta abierta antes de iniciar otra simulación.

Pruebas: npm test -- --watch=false --browsers=ChromeHeadless y npm run build. Las pruebas comprueban los temporizadores, la contingencia, la cancelación al salir y el bloqueo de envíos simultáneos.
