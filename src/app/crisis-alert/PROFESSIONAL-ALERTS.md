# Historial de pulsera y aviso prioritario

## Prueba con dos sesiones

1. Ejecutar Spring Boot con el perfil local y Angular con su proxy.
2. Abrir dos ventanas independientes de la aplicación. En una, elegir Familia; en otra, Psicóloga.
3. En la sesión familiar, abrir Alertas de cuidado. En la profesional, permanecer en Historial de episodios u otra sección.
4. Iniciar la simulación. A los cinco segundos se crea la alerta; la sesión profesional la obtiene en su siguiente consulta, cada dos segundos.
5. Comprobar que el aviso bloquea el resto de la página y no se cierra con Escape o clic exterior.
6. Pulsar Revisar alerta para consultar los detalles y el historial de la pulsera. Confirmar revisión y continuar registra la revisión y permite continuar.
7. La familia sigue siendo responsable de atender y cerrar la alerta por separado.

## Historial

Cancelar la simulación registra Pulsera detenida. Probar fallo de 1 s registra desconexión, evento no transmitido y reconexión. El historial permanece al recargar la página. Una detención no genera automáticamente una crisis.

Los eventos se envían con UUID para evitar duplicados al reintentar. Si falla el registro se muestra un aviso y Reintentar registro. El servidor asigna la fecha y el responsable; la interfaz no afirma que un evento se guardó si no recibió confirmación.

## Sesiones y permisos

La bandeja profesional consulta solo los niños que el backend reconoce como asignados. Cambiar de cuenta o cerrar la sesión detiene el sondeo anterior. La revisión se almacena por alerta y profesional. Las alertas sin revisar siguen pendientes aunque la familia ya haya cerrado la crisis.

El modo local conserva datos en memoria mientras el backend está encendido. Reiniciarlo elimina los datos de prueba. El historial permanente entre reinicios corresponde al despliegue de evaluación con PostgreSQL.

## Verificación

Las pruebas del frontend cubren eventos de la pulsera, revisión obligatoria, errores de confirmación, aislamiento de sesiones y recuperación de red. La validación de navegador se ejecuta con familia y psicólogo en contextos separados, incluyendo vista móvil. Los cambios permanecen en feature/bc03-crisis-alert-management hasta su aprobación.
