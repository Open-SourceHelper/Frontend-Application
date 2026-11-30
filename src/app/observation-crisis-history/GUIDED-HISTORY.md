# Registro guiado y seguimiento de episodios — BC05

El registro ofrece opciones para describir lo observado, lo que ocurrió antes y lo que ayudó. Cada respuesta puede editarse. Los campos opcionales también pueden dejarse vacíos. Las opciones describen observaciones y no determinan una intensidad ni un diagnóstico.

Una alerta cerrada abre el formulario con su fecha, descripción y duración estimada entre creación y cierre. Si no tenía descripción se muestra «Alerta de cuidado cerrada». La persona confirma la intensidad y puede corregir la duración. El episodio conserva el identificador de la alerta para impedir documentarla dos veces.

El formulario conserva las respuestas cuando falla el guardado y permite reintentar. Los contadores se actualizan únicamente tras la confirmación del backend. Las respuestas utilizan los campos existentes `description`, `trigger` y `helped`, con límites de 1000, 255 y 255 caracteres.

Después de confirmar una revisión, el psicólogo puede abrir el siguiente episodio pendiente del paciente seleccionado. El calendario utiliza los mismos episodios persistidos. La revisión de episodios de BC05 es independiente de la confirmación de recepción de alertas de BC03.

## Verificación del 28 de noviembre de 2026

- Pruebas Angular para prellenado de alertas, reinicio del formulario, prevención de doble envío, recuperación de errores y siguiente pendiente.
- Compilación de producción y prueba de navegador con las tres cuentas de evaluación contra Spring Boot local.
- Recorrido de navegador: selección sin escribir, interrupción de red y reintento, documentación de alerta cerrada, lectura del cuidador, revisión profesional y calendario.
- Consulta posterior a la API para confirmar que las respuestas y la revisión se conservan.

Las pruebas locales usan una base H2 aislada. El perfil de evaluación desplegado conserva su configuración PostgreSQL.
