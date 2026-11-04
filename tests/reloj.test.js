import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { siguientePaso } from '../leads/lib/siguiente-paso.js';
import { calcularCorreo1Sale } from '../leads/lib/horario.js';
import { manejarReloj } from '../leads/lib/reloj.js';
import { crearConsultorDeLeads } from '../leads/lib/notion.js';
import { crearClienteMoni } from '../leads/lib/moni.js';

const ahora = new Date('2026-11-03T16:05:00-06:00');
const fila = (cambios = {}) => ({ url: 'https://notion.test/row-secret', empresa: 'Acme', correo: 'persona@example.com', estado: 'Nuevo', paso: '', pasoHechoEl: null, recibido: '2026-11-03T16:03:00-06:00', ...cambios });
const config = { CRON_SECRET: 'cron-secret', SECUENCIA_ACTIVA: '1', SECUENCIA_DESDE: '2026-11-03T00:00:00-06:00' };

describe('siguientePaso y horario', () => {
  test('fila nueva dentro de la ventana pide aviso y conserva recibido como cuando', () => {
    assert.deepEqual(siguientePaso(fila(), ahora), { paso: 'aviso', tipo: 'nuevo', cuando: '2026-11-03T16:03:00-06:00' });
  });
  test('aviso fuera de ventana antes de cuando no se pide', () => assert.equal(siguientePaso(fila({ recibido: '2026-11-03T16:06:00-06:00' }), ahora), null));
  test('aviso seis minutos después ya no se pide', () => assert.equal(siguientePaso(fila({ recibido: '2026-11-03T15:59:00-06:00' }), ahora), null));
  test('Descartado y Contactado no piden pasos', () => {
    for (const estado of ['Descartado', 'Contactado']) assert.equal(siguientePaso(fila({ estado }), ahora), null);
  });
  test('Paso lleno no pide otro paso en este ticket', () => assert.equal(siguientePaso(fila({ paso: 'aviso' }), ahora), null));
  test('correo_1_sale a las 10:00 queda a las 10:30', () => assert.equal(calcularCorreo1Sale(new Date('2026-11-03T10:00:00-06:00')), '2026-11-03T10:30:00-06:00'));
  test('correo_1_sale a las 7:10 se ajusta a las 8:00 del mismo día', () => assert.equal(calcularCorreo1Sale(new Date('2026-11-03T07:10:00-06:00')), '2026-11-03T08:00:00-06:00'));
  test('correo_1_sale a las 20:50 se ajusta a las 8:00 del día siguiente', () => assert.equal(calcularCorreo1Sale(new Date('2026-11-03T20:50:00-06:00')), '2026-11-04T08:00:00-06:00'));
  test('correo_1_sale que cae exactamente a las 21:00 se conserva en el borde inclusivo', () => assert.equal(calcularCorreo1Sale(new Date('2026-11-03T20:30:00-06:00')), '2026-11-03T21:00:00-06:00'));
});

describe('manejarReloj', () => {
  test('sin autorización o autorización equivocada responde 401 sin consultar Notion', async () => {
    let consultas = 0;
    for (const autorizacion of [undefined, 'Bearer wrong']) {
      const r = await manejarReloj({ autorizacion, ahora, config }, { consultarLeads: async () => { consultas++; }, pedirPaso: async () => {} });
      assert.equal(r.status, 401);
    }
    assert.equal((await manejarReloj({ autorizacion: 'Bearer cron-secret', ahora, config: { ...config, CRON_SECRET: '' } }, { consultarLeads: async () => { consultas++; }, pedirPaso: async () => {} })).status, 401);
    assert.equal(consultas, 0);
  });
  test('apagado y SECUENCIA_DESDE inválida responden inactivo sin llamadas', async () => {
    let llamadas = 0;
    for (const cambios of [{ SECUENCIA_ACTIVA: '0' }, { SECUENCIA_DESDE: '' }]) {
      const r = await manejarReloj({ autorizacion: 'Bearer cron-secret', ahora, config: { ...config, ...cambios } }, { consultarLeads: async () => { llamadas++; }, pedirPaso: async () => { llamadas++; } });
      assert.deepEqual(r.body, { ok: true, activa: false });
    }
    assert.equal(llamadas, 0);
  });
  test('fila nueva vigente produce el payload exacto esperado por Moni', async () => {
    const pedidos = [];
    const r = await manejarReloj({ autorizacion: 'Bearer cron-secret', ahora, config }, { consultarLeads: async () => [fila()], pedirPaso: async (payload) => pedidos.push(payload) });
    assert.equal(r.status, 200);
    assert.deepEqual(pedidos, [{ tipo: 'nuevo', url: 'https://notion.test/row-secret', correo_1_sale: '2026-11-03T16:33:00-06:00' }]);
    assert.deepEqual(r.body, { ok: true, activa: true, pedidos: 1, fallidos: 0, omitidos: 0 });
  });
  test('el tope pide diez de doce filas vencidas y procesa primero las más atrasadas', async () => {
    const filas = Array.from({ length: 12 }, (_, i) => fila({ url: `https://notion.test/${i}`, recibido: new Date(ahora.getTime() - (i + 1) * 25_000).toISOString() }));
    const urls = [];
    const r = await manejarReloj({ autorizacion: 'Bearer cron-secret', ahora, config }, { consultarLeads: async () => filas, pedirPaso: async ({ url }) => urls.push(url) });
    assert.equal(r.body.pedidos, 10);
    assert.equal(r.body.omitidos, 2);
    assert.equal(urls[0], 'https://notion.test/11');
  });
  test('fallo de un paso se cuenta y no frena las filas restantes', async () => {
    const filas = [fila(), fila({ url: 'https://notion.test/second', recibido: '2026-11-03T16:04:00-06:00' })];
    let intentos = 0;
    const r = await manejarReloj({ autorizacion: 'Bearer cron-secret', ahora, config }, { consultarLeads: async () => filas, pedirPaso: async () => { intentos++; if (intentos === 1) throw new Error('secret persona@example.com'); } });
    assert.deepEqual([r.body.pedidos, r.body.fallidos], [1, 1]);
  });
  test('respuesta y log no contienen correo ni URL de filas', async () => {
    const original = console.log;
    const logs = [];
    console.log = (...args) => logs.push(args.join(' '));
    try {
      const r = await manejarReloj({ autorizacion: 'Bearer cron-secret', ahora, config }, { consultarLeads: async () => [fila()], pedirPaso: async () => {} });
      const salida = JSON.stringify(r.body) + logs.join(' ');
      assert.equal(logs.length, 1);
      assert.ok(!salida.includes('persona@example.com'));
      assert.ok(!salida.includes('https://notion.test/row-secret'));
    } finally { console.log = original; }
  });
  test('fallo de Notion responde 502 con resumen sin datos personales', async () => {
    const r = await manejarReloj({ autorizacion: 'Bearer cron-secret', ahora, config }, { consultarLeads: async () => { throw new Error('notion 500 secret persona@example.com'); }, pedirPaso: async () => {} });
    assert.equal(r.status, 502);
    assert.deepEqual(r.body, { ok: false, error: 'notion' });
    assert.ok(!JSON.stringify(r.body).includes('persona@example.com'));
  });
});

describe('clientes de Notion y Moni', () => {
  test('lector pagina, filtra desde SECUENCIA_DESDE y normaliza propiedades vacías', async () => {
    const solicitudes = [];
    const pagina = (id, cursor = null) => ({ id, url: `https://notion.test/${id}`, created_time: '2026-11-03T10:00:00.000Z', properties: { Empresa: { title: [] }, Correo: { email: null }, Estado: { status: null }, Paso: { select: null }, 'Paso hecho el': { date: null }, 'Fila CRM': { url: null } }, ...(cursor ? { has_more: true, next_cursor: cursor } : { has_more: false }) });
    const consultar = crearConsultorDeLeads({ token: 'notion-secret', databaseId: 'db', desde: '2026-11-03T00:00:00-06:00', fetch: async (url, init) => { solicitudes.push({ url, init }); return { ok: true, json: async () => solicitudes.length === 1 ? { results: [pagina('1', 'cursor')], has_more: true, next_cursor: 'cursor' } : { results: [pagina('2')], has_more: false } }; } });
    const filas = await consultar();
    assert.equal(solicitudes.length, 2);
    assert.match(solicitudes[0].url, /databases\/db\/query$/);
    assert.deepEqual(JSON.parse(solicitudes[0].init.body).filter, { timestamp: 'created_time', created_time: { on_or_after: '2026-11-03T00:00:00-06:00' } });
    assert.equal(JSON.parse(solicitudes[1].init.body).start_cursor, 'cursor');
    assert.deepEqual(filas[0], { url: 'https://notion.test/1', empresa: '', correo: '', estado: '', paso: '', pasoHechoEl: null, recibido: '2026-11-03T10:00:00.000Z' });
  });
  test('cliente Moni manda POST, headers y cuerpo exactos', async () => {
    let solicitud;
    const pedir = crearClienteMoni({ url: 'https://grok.test/hook', key: 'moni-secret', fetch: async (...args) => { solicitud = args; return { ok: true, status: 204 }; } });
    await pedir({ tipo: 'nuevo', url: 'https://notion.test/row', correo_1_sale: '2026-11-03T10:30:00-06:00' });
    assert.equal(solicitud[1].method, 'POST');
    assert.deepEqual(solicitud[1].headers, { Authorization: 'Bearer moni-secret', 'Content-Type': 'application/json' });
    assert.equal(solicitud[1].body, '{"tipo":"nuevo","url":"https://notion.test/row","correo_1_sale":"2026-11-03T10:30:00-06:00"}');
    assert.ok(solicitud[1].signal instanceof AbortSignal);
  });
  test('error del cliente Moni se resume sin filtrar la llave', async () => {
    const pedir = crearClienteMoni({ url: 'https://grok.test/hook', key: 'moni-secret', fetch: async () => ({ ok: false, status: 500, text: async () => 'moni-secret persona@example.com' }) });
    await assert.rejects(pedir({ tipo: 'nuevo', url: 'x', correo_1_sale: 'y' }), (error) => { assert.equal(error.message, 'moni 500'); assert.ok(!error.message.includes('moni-secret')); return true; });
  });
});
