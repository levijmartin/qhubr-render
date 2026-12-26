import { mkdir, copyFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
export const root = fileURLToPath(new URL('../', import.meta.url));
export async function build() {
  const dist = new URL('../dist/', import.meta.url);
  await rm(dist, { recursive: true, force: true });
  for (const dir of ['css', 'js', 'data', 'h200']) await mkdir(new URL(dir + '/', dist), { recursive: true });
  for (const file of ['index.html', '404.html', 'css/style.css', 'js/engine.js', 'js/app.js', 'h200/lab.html', 'h200/lab.js', 'h200/lab-core.js', 'h200/style.css', 'h200/lab.css', 'h200/chip-background.svg', 'h200/holo.css', 'h200/holo.js'])
    await copyFile(new URL('../' + file, import.meta.url), new URL(file, dist));
  console.log('Built dist: dashboard only; no GPU telemetry, Python, or private references.');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await build();
