# Plantillas editables BC04 — 2 de diciembre de 2026

Fuente de aplicación comprobada: `953b76ca7de33443d439e01844463c789a8a5b61`. Backend compatible y sin modificaciones: `d0b8cc7f5f647af2a8e68ea0c388d7000fed238a`.

## Alcance

Tres estructuras de redacción seleccionables completan título e indicaciones. La interfaz identifica al paciente, confirma el reemplazo de texto existente y exige revisión del profesional antes de guardar una plantilla. Editar después de confirmar vuelve a exigir la revisión. No se guardan ni publican pautas al seleccionar una tarjeta.

Se conservan `POST /api/v1/clinical-guidelines` para crear DRAFT y `PATCH /api/v1/clinical-guidelines/{id}/publish` como acción separada, con IAM y autorización del backend. No se añade una tabla, endpoint ni variable de Render. Las estructuras no son tratamientos validados ni recomendaciones clínicas automáticas. El rediseño adicional del historial por rol permanece pendiente.

## Verificación

- `npm test -- --watch=false --browsers=ChromeHeadless`: **77 SUCCESS**. Siete pruebas nuevas cubren selección, reemplazo confirmado, controles deshabilitados, revisión, payload de creación sin publicación, conservación tras error, restricción de rol y actualización del formulario.
- `npm run build`: correcto. Permanece el aviso CSS anterior de BC05: 7.54 kB, por debajo del límite bloqueante de 8 kB.
- La suite completa conserva mensajes NG0101 de pruebas anteriores; la ejecución anterior de 70 pruebas ya los emitía. La ejecución aislada inicial de las seis pruebas nuevas no los emitió. No se confunden esos mensajes del entorno de pruebas con errores de la página: el recorrido de navegador de esta función no registró errores de consola.
- Se repitió el recorrido existente de **57 solicitudes HTTP correctas**, contra el JAR y H2 aislada en memoria. Las 43 pruebas de backend de la revisión del mismo día corresponden al mismo commit y no se presentan como una nueva ejecución de Maven por este cambio de frontend.
- En navegador local: ingreso profesional IAM, tres tarjetas y nombre del paciente, carga de plantilla, edición, confirmación, guardado DRAFT, recarga conservando el borrador y publicación separada. Una consulta posterior desde familia devolvió el contenido adaptado y PUBLISHED. [Registro saneado](evidence/guideline-template-browser.json).

No se crearon cuentas ni pautas de prueba en PostgreSQL de Render. Los usuarios y registros de la prueba local se descartan al detener la base en memoria. La evidencia de despliegue final se conserva en el repositorio Report; la compilación o el push por sí solos no acreditan que Render esté live.
