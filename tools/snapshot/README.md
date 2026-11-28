# Foto estática de GovStocks (artefacto para compartir)

Genera una copia de la app que funciona sin servidor, con los datos fijos de un día y **sin las operaciones del Senado** (sus condiciones son de solo uso personal).

Publicada el 28-11-2026 en: https://claude.ai/artifact/59vhPL7Dh5WVnNHCi5sERp (privada; se comparte desde el botón Share de claude.ai).

## Cómo regenerarla

1. Arranca la app (`Start GovStocks.bat`) y espera a que terminen todas las barras de carga.
2. En otra ventana de PowerShell, arranca el receptor (acepta un solo envío y se cierra):

   ```powershell
   & ".\tools\snapshot\receive.ps1" -Out ".\snapshot-out\snapshot.json"
   ```

3. En la consola del navegador de la app (F12), pega el contenido de `export.js`.
4. Construye la página:

   ```powershell
   node .\tools\snapshot\build.js .\app\index.html .\snapshot-out\snapshot.json .\snapshot-out\govstocks-snapshot
   ```

5. Opcional, para verla en local: `node .\tools\snapshot\serve.js .\snapshot-out\govstocks-snapshot` y abre http://localhost:8791.
6. Publica `snapshot-out\govstocks-snapshot\index.html` junto con `data.json` en el mismo artefacto (pídeselo a Claude pasando el enlace de arriba).

`build.js` modifica una copia de `app/index.html`: quita las librerías de PDF/ZIP, carga `data.json` en lugar de descargar los datos, fija la fecha, oculta lo del Senado y desactiva la actualización en vivo. Si cambias mucho `app/index.html`, puede que alguno de sus reemplazos deje de encontrar el texto; el script avisa con `not found`.

La carpeta `snapshot-out/` no se sube a git (datos de ~7 MB).
