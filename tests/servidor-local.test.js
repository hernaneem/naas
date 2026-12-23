// Servidor estático local (ticket #33): imita a Vercel para revisar el sitio sin publicarlo.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crearServidor, resolverArchivo } from '../herramientas/servidor-local.mjs';

let raiz;
let servidor;
let base;

before(async () => {
  raiz = mkdtempSync(join(tmpdir(), 'sitio-'));
  writeFileSync(join(raiz, 'index.html'), '<h1>inicio</h1>');
  writeFileSync(join(raiz, 'precios.html'), '<h1>precios</h1>');
  writeFileSync(join(raiz, '404.html'), '<h1>no está</h1>');
  writeFileSync(join(raiz, 'secreto.txt'), 'dentro');
  writeFileSync(join(raiz, '.vercelignore'), 'oculto');
  mkdirSync(join(raiz, 'fuentes'));
  writeFileSync(join(raiz, 'fuentes', 'a.woff2'), 'x');
  writeFileSync(join(raiz, 'logo.svg'), '<svg/>');
  writeFileSync(join(raiz, 'foto.avif'), 'x');
  writeFileSync(join(raiz, 'foto.webp'), 'x');
  servidor = crearServidor(raiz);
  await new Promise((r) => servidor.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${servidor.address().port}`;
});

after(() => {
  servidor.close();
  rmSync(raiz, { recursive: true, force: true });
});

test('/ sirve index.html y /precios sirve precios.html (direcciones limpias)', async () => {
  const inicio = await fetch(`${base}/`);
  assert.equal(inicio.status, 200);
  assert.equal(await inicio.text(), '<h1>inicio</h1>');
  const precios = await fetch(`${base}/precios?x=1`);
  assert.equal(precios.status, 200);
  assert.equal(await precios.text(), '<h1>precios</h1>');
});

test('una ruta inexistente da 404 con la página 404.html', async () => {
  const r = await fetch(`${base}/no-existe`);
  assert.equal(r.status, 404);
  assert.equal(await r.text(), '<h1>no está</h1>');
});

test('sin 404.html responde un 404 simple', async () => {
  const sola = mkdtempSync(join(tmpdir(), 'sitio-sin404-'));
  const s = crearServidor(sola);
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  try {
    const r = await fetch(`http://127.0.0.1:${s.address().port}/x`);
    assert.equal(r.status, 404);
    assert.equal(await r.text(), 'No encontrado');
  } finally { s.close(); rmSync(sola, { recursive: true, force: true }); }
});

test('sirve los tipos MIME correctos', async () => {
  const tipos = { '/fuentes/a.woff2': 'font/woff2', '/logo.svg': 'image/svg+xml', '/foto.avif': 'image/avif', '/foto.webp': 'image/webp', '/secreto.txt': 'text/plain; charset=utf-8' };
  for (const [ruta, esperado] of Object.entries(tipos)) {
    const r = await fetch(`${base}${ruta}`);
    assert.equal(r.status, 200, ruta);
    assert.equal(r.headers.get('content-type'), esperado, ruta);
  }
});

test('no sale de la raíz ni sirve archivos ocultos', async () => {
  assert.equal(resolverArchivo(raiz, '/../../etc/passwd'), null);
  assert.equal(resolverArchivo(raiz, '/%2e%2e/%2e%2e/etc/passwd'), null);
  assert.equal(resolverArchivo(raiz, '/secreto.txt\0.html'), null);
  assert.equal(resolverArchivo(raiz, '/.vercelignore'), null);
  assert.equal(resolverArchivo(raiz, '/%zz'), null);
  const r = await fetch(`${base}/.vercelignore`);
  assert.equal(r.status, 404);
});
