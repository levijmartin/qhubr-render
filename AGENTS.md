# Project guidance

The deployable dashboard is index.html, css/style.css, and js/*.js.
Use npm run check, npm test, and npm run build before committing.
Render publishes dist only. Never copy telemetry, private references, .env files,
or Python hardware-control tools into dist. Python utilities are optional and
not part of deployment. Do not enable hardware control as part of web hosting.
Keep the existing numerical limitations and simulated/concept labels visible.
Do not claim formal scientific validation from smoke tests.
