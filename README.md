# Documentos · Ivaldi

Herramienta: **https://navarromartin.github.io/documentos-ivaldi/**

![Vista previa de la factura verde y la hoja blanca](marca/vista-previa.png)

- **Presupuesto y factura:** en verde Ivaldi, con cálculo de totales y VAT opcional.
- **Hoja blanca:** una hoja con el logo negro en el encabezado. Se pega el texto y listo; si es largo, sigue en otra hoja con su logo.

La herramienta está en castellano y las hojas salen en inglés (Quote, Invoice, VAT).

La vista previa de la hoja se ve siempre mientras se rellena, y se descarga en PDF (A4).

## Descargar el PDF

Pulsa «Descargar PDF» y elige «Guardar como PDF», tamaño A4, sin márgenes. Si el fondo verde no sale, activa «Gráficos de fondo».

## Dónde se guardan los datos

Solo en el navegador de quien lo usa. Nada se sube a este repositorio ni a ningún servidor. «Guardar copia» descarga un archivo para no perderlos o pasarlos a otro ordenador. **No subas ese archivo aquí:** lleva datos de clientes.

## Archivos

- `index.html`, `estilo.css`, `app.js`: la herramienta.
- `hoja.css`: diseño de las hojas A4.
- `marca/`: logo y fondo.
- `plantillas/Ivaldi-blank-page.docx`: la hoja blanca para Word.
- `fonts/`: Inter (licencia SIL Open Font License).

Al cambiar un `.css` o `.js`, sube su número `?v=` en `index.html` para que no se quede la versión antigua en caché.
