# Pulsera simulada y SOS manual

La simulación educativa conserva el SOS manual. No usa sensores físicos.

- Iniciar simulación: genera un evento de prueba en cinco segundos y solicita una alerta autenticada.
- Probar fallo de 1 s: registra una desconexión, una señal no transmitida y la reconexión. Se utiliza SOS manual para registrar la contingencia.
- Cancelar simulación: detiene el evento pendiente y registra la detención.
- Pulsar SOS manual antes de los cinco segundos cancela el evento automático pendiente.
- El backend evita dos alertas abiertas para el mismo niño.

## Uso actual

Iniciar sesión en /login con una cuenta registrada. Abrir Alertas de cuidado y elegir el niño por su nombre. La cuenta debe ser familiar o cuidadora con acceso vigente. Una cuenta sin perfiles necesita registrar un niño o revisar Mis vinculaciones.

El backend expone POST /api/v1/crisis-alerts/simulated-bracelet-events y autentica mediante JWT de IAM. El cuidador o familiar responsable se obtiene de la sesión, sin introducir IDs manualmente. La versión normal no depende de JSON Server ni de /backend-local.

El historial permite comprobar cuándo se detuvo o perdió conexión la pulsera. El psicólogo autorizado recibe un aviso prioritario; su confirmación es independiente del seguimiento y cierre de la alerta.

Los eventos se generan mientras la pantalla permanece abierta. No se reintenta automáticamente una señal perdida; la intervención manual sigue disponible.
