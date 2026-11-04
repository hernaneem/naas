import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { siguientePaso, esPrueba } from '../leads/lib/siguiente-paso.js';
import { calcularCorreo1Sale, sumarHabiles, esHabil } from '../leads/lib/horario.js';
import { manejarReloj as manejarRelojReal } from '../leads/lib/reloj.js';
import { crearConsultorDeLeads, crearLectorDeComentarios, crearComentarista } from '../leads/lib/notion.js';
import { crearClienteMoni } from '../leads/lib/moni.js';

const ahora = new Date('2026-11-03T16:05:00-06:00');
const fila = (cambios = {}) => ({ url: 'https://notion.test/row-secret', empresa: 'Acme', correo: 'persona@example.com', estado: 'Nuevo', paso: '', pasoHechoEl: null, recibido: '2026-11-03T16:03:00-06:00', ...cambios });
const config = { secreto: 'cron-secret', activa: true, desde: '2026-11-03T00:00:00-06:00', moniUrl: 'https://moni.test', moniClave: 'moni-key', soloPrueba: false };
const manejarReloj = (entrada, dependencias = {}) => manejarRelojReal(entrada, {
  consultarLeads: async () => [],
  pedirPaso: async () => {},
  leerComentarios: async () => [],
  comentar: async () => {},
  hernanNotionId: 'test-user',
  ...dependencias,
});

describe('siguientePaso y horario', () => {
  test('calendario hábil excluye descansos obligatorios y suma días hábiles', () => {
    for (const fecha of ['2027-01-01','2027-02-01','2027-03-15','2027-05-01','2026-09-16','2026-11-16','2026-12-25']) assert.equal(esHabil(new Date(`${fecha}T12:00:00-06:00`)), false, fecha);
    assert.equal(esHabil(new Date('2030-10-01T12:00:00-06:00')), false);
    assert.equal(esHabil(new Date('2026-10-01T12:00:00-06:00')), true);
    assert.equal(sumarHabiles(new Date('2026-11-06T12:00:00-06:00'), 2), '2026-11-10');
    assert.equal(sumarHabiles(new Date('2026-11-13T12:00:00-06:00'), 1), '2026-11-17');
  });
  test('secuencia calcula correo_1 y plazos en días hábiles', () => {
    const previo = (paso, hecho, recibido, ahora) => { const d=new Date(ahora); const tic=Math.ceil(d.getTime()/300000)*300000+20000; return siguientePaso(fila({ paso, pasoHechoEl: hecho, ...(recibido ? { recibido } : {}) }), new Date(tic)); };
    const casos=[
      ['aviso','2026-11-03T16:03:00-06:00','2026-11-03T16:03:00-06:00','2026-11-03T16:33:00-06:00','correo_1','2026-11-03T16:33:00-06:00'],
      ['correo_1','2026-11-06T08:00:00-06:00',null,'2026-11-10T16:33:00-06:00','correo_2','2026-11-10T16:33:00-06:00'],
      ['correo_2','2026-11-13T10:00:00-06:00',null,'2026-11-17T08:00:00-06:00','llamada','2026-11-17T08:00:00-06:00'],
      ['llamada','2026-11-17T10:00:00-06:00',null,'2026-11-19T16:33:00-06:00','correo_3','2026-11-19T16:33:00-06:00'],
      ['correo_3','2026-11-19T08:00:00-06:00',null,'2026-11-20T08:00:00-06:00','whatsapp','2026-11-20T08:00:00-06:00'],
      ['whatsapp','2026-11-20T08:00:00-06:00',null,'2026-11-23T16:33:00-06:00','correo_4','2026-11-23T16:33:00-06:00'],
    ];
    for (const [paso,hecho,recibido,cuando,siguiente] of casos) {
      assert.deepEqual(previo(paso,hecho,recibido,cuando), { paso:siguiente,tipo:'paso',cuando,intento:'primero' });
      const d=new Date(cuando).getTime();
      assert.equal(previo(paso,hecho,recibido,new Date(Math.ceil(d/300000)*300000-300000).toISOString()),null);
      assert.equal(previo(paso,hecho,recibido,new Date(Math.ceil(d/300000)*300000+5*60_000).toISOString()),null);
    }
    for (const paso of ['correo_4','detenida']) assert.equal(previo(paso,'2026-11-20T08:00:00-06:00',null,'2026-11-23T08:00:00-06:00'), null);
    assert.equal(previo('correo_1', null, null, ahora).intento, 'atorado');
  });
  test('modo PRUEBA acelera plazos sin calendario y respeta ventanas de seis minutos', () => {
    assert.deepEqual(siguientePaso(fila({ empresa:'PRUEBA demo', recibido:'2026-11-07T23:00:00-06:00' }), new Date('2026-11-07T23:00:00-06:00')), { paso:'aviso', tipo:'nuevo', cuando:'2026-11-07T23:00:00-06:00', intento:'primero' });
    assert.deepEqual(siguientePaso(fila({ empresa:'PRUEBA demo', recibido:'2026-11-07T23:00:00-06:00', paso:'aviso', pasoHechoEl:'2026-11-07T23:00:00-06:00' }), new Date('2026-11-07T23:05:20-06:00')), { paso:'correo_1', tipo:'paso', cuando:'2026-11-07T23:02:00-06:00', intento:'primero' });
    assert.deepEqual(siguientePaso(fila({ empresa:'PRUEBA demo', recibido:'2026-11-07T23:00:00-06:00', paso:'correo_1', pasoHechoEl:'2026-11-07T23:03:00-06:00' }), new Date('2026-11-07T23:15:20-06:00')), { paso:'correo_2', tipo:'paso', cuando:'2026-11-07T23:13:00-06:00', intento:'primero' });
    assert.equal(siguientePaso(fila({ empresa:'PRUEBA demo', paso:'correo_1', pasoHechoEl:null }), ahora).intento, 'atorado');
  });
  test('intentos conservan ventanas de reintento pero se limitan a ranuras de cinco minutos', () => {
    const base = new Date('2026-11-03T16:05:00-06:00');
    const caso = (min, sec=20) => siguientePaso(fila({recibido:'2026-11-03T16:05:00-06:00'}), new Date(base.getTime()+min*60_000+sec*1000));
    assert.equal(caso(0).intento,'primero');
    assert.equal(caso(5),null);
    assert.equal(caso(30).intento,'reintento');
    assert.equal(caso(35),null);
    assert.equal(caso(60).intento,'atorado');
  });
  test('intentos se alinean a una sola ranura de tic de cinco minutos', () => {
    const filaCon = (cuando) => fila({ paso:'aviso', pasoHechoEl:null, recibido:cuando });
    const casilla = (hora) => new Date(`2026-11-03T${hora}-06:00`);
    assert.equal(siguientePaso(filaCon('2026-11-03T07:30:00-06:00'),casilla('08:00:20')).intento,'primero');
    assert.equal(siguientePaso(filaCon('2026-11-03T07:30:00-06:00'),casilla('08:05:20')),null);
    assert.equal(siguientePaso(filaCon('2026-11-03T07:32:00-06:00'),casilla('08:00:20')),null);
    assert.equal(siguientePaso(filaCon('2026-11-03T07:32:00-06:00'),casilla('08:05:20')).intento,'primero');
    const retry=fila({empresa:'PRUEBA',recibido:'2026-11-03T07:30:00-06:00',paso:'correo_1',pasoHechoEl:'2026-11-03T07:30:00-06:00'});
    assert.equal(siguientePaso(retry,casilla('08:10:20')).intento,'reintento');
    assert.equal(siguientePaso(retry,casilla('08:15:20')),null);
    const retryDos=fila({empresa:'PRUEBA',recibido:'2026-11-03T07:30:00-06:00',paso:'aviso',pasoHechoEl:'2026-11-03T08:00:00-06:00'});
    assert.equal(siguientePaso(retryDos,casilla('08:35:20')).intento,'reintento');
    assert.equal(siguientePaso(retryDos,casilla('08:40:20')),null);
    assert.equal(siguientePaso(fila({recibido:'2026-11-03T16:05:00-06:00'}),new Date('2026-11-05T12:00:00-06:00')).intento,'atorado');
  });
  test('esPrueba exige PRUEBA como palabra exacta', () => {
    for (const nombre of ['PRUEBA 1 Acme',' PRUEBA-Acme','PRUEBA']) assert.equal(esPrueba(nombre),true);
    for (const nombre of ['Pruebas Industriales','PRUEBAS SA','prueba acme']) assert.equal(esPrueba(nombre),false);
  });
  test('fecha de solo día se interpreta a medianoche CDMX y aviso sin fecha continúa', () => {
    const hecho=fila({paso:'correo_1',pasoHechoEl:'2026-11-03'});
    assert.equal(siguientePaso(hecho,new Date('2026-11-05T16:35:20-06:00')).cuando,'2026-11-05T16:33:00-06:00');
    assert.equal(siguientePaso(fila({paso:'aviso',pasoHechoEl:null}),new Date('2026-11-03T16:35:20-06:00')).paso,'correo_1');
  });
  test('correo_2 después de correo_1 hecho antes de las 6:00 CDMX conserva el día local', () => {
    const f = fila({ paso: 'correo_1', pasoHechoEl: '2026-11-06T05:30:00-06:00' });
    assert.equal(siguientePaso(f, new Date('2026-11-10T16:35:20-06:00')).cuando, '2026-11-10T16:33:00-06:00');
  });
  test('Corresponde la hora del Correo 1 aunque haya pasado a las 8:00 por la noche', () => {
    const recibida='2026-11-03T20:50:00-06:00';
    const correo1='2026-11-04T08:00:00-06:00';
    assert.deepEqual(siguientePaso(fila({recibido:recibida,paso:'aviso',pasoHechoEl:recibida}), new Date(correo1)), {paso:'correo_1',tipo:'paso',cuando:correo1,intento:'primero'});
    assert.deepEqual(siguientePaso(fila({recibido:recibida,paso:'correo_1',pasoHechoEl:'2026-11-04T08:00:00-06:00'}), new Date('2026-11-06T08:00:00-06:00')), {paso:'correo_2',tipo:'paso',cuando:'2026-11-06T08:00:00-06:00',intento:'primero'});
  });
  test('fila nueva dentro de la ventana pide aviso y conserva recibido como cuando', () => {
    assert.deepEqual(siguientePaso(fila(), ahora), { paso: 'aviso', tipo: 'nuevo', cuando: '2026-11-03T16:03:00-06:00', intento:'primero' });
  });
  test('aviso fuera de ventana antes de cuando no se pide', () => assert.equal(siguientePaso(fila({ recibido: '2026-11-03T16:06:00-06:00' }), ahora), null));
  test('aviso seis minutos después ya no se pide', () => assert.equal(siguientePaso(fila({ recibido: '2026-11-03T15:59:00-06:00' }), ahora), null));
  test('Descartado y Contactado no piden pasos', () => {
    for (const estado of ['Descartado', 'Contactado']) assert.equal(siguientePaso(fila({ estado }), ahora), null);
  });
  test('Paso correo_1 sin fecha se considera atorado', () => assert.equal(siguientePaso(fila({ paso: 'correo_1', pasoHechoEl: null }), ahora).intento, 'atorado'));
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
    assert.equal((await manejarReloj({ autorizacion: 'Bearer cron-secret', ahora, config: { ...config, secreto: '' } }, { consultarLeads: async () => { consultas++; }, pedirPaso: async () => {} })).status, 401);
    assert.equal(consultas, 0);
  });
  test('apagado y SECUENCIA_DESDE inválida responden inactivo sin llamadas', async () => {
    let llamadas = 0;
    for (const cambios of [{ activa: false }, { desde: '' }]) {
      const r = await manejarReloj({ autorizacion: 'Bearer cron-secret', ahora, config: { ...config, ...cambios } }, { consultarLeads: async () => { llamadas++; }, pedirPaso: async () => { llamadas++; } });
      assert.deepEqual(r.body, { ok: true, activa: false });
    }
    assert.equal(llamadas, 0);
  });
  test('modo solo prueba filtra reales y desde filtra Recibido en memoria', async () => {
    const filas=[fila({empresa:'PRUEBA 1',correo:'test@example.com'}),fila({recibido:'2026-11-02T16:00:00-06:00',correo:'old@example.com'}),fila({empresa:'Real',correo:'real@example.com'})];
    let pedidos=[];
    await manejarReloj({autorizacion:'Bearer cron-secret',ahora,config:{...config,soloPrueba:true}}, {consultarLeads:async()=>filas,pedirPaso:async p=>pedidos.push(p),leerComentarios:async()=>[],comentar:async()=>{}});
    assert.equal(pedidos.length,1);
  });
  test('configuración Moni incompleta devuelve 500 sin llamar dependencias externas', async () => {
    const errores=[]; const original=console.error; console.error=(...args)=>errores.push(args.join(' '));
    try {
      const r=await manejarReloj({autorizacion:'Bearer cron-secret',ahora,config:{...config,moniUrl:''}},{consultarLeads:async()=>{throw Error('no debe llamarse');},pedirPaso:async()=>{throw Error('no');},leerComentarios:async()=>[],comentar:async()=>{}});
      assert.equal(r.status,500); assert.deepEqual(r.body,{ok:false,error:'configuracion'}); assert.equal(errores.length,1);
    } finally { console.error=original; }
  });
  test('fila nueva vigente produce el payload exacto esperado por Moni', async () => {
    const pedidos = [];
    const r = await manejarReloj({ autorizacion: 'Bearer cron-secret', ahora, config }, { consultarLeads: async () => [fila()], pedirPaso: async (payload) => pedidos.push(payload) });
    assert.equal(r.status, 200);
    assert.deepEqual(pedidos, [{ tipo: 'nuevo', url: 'https://notion.test/row-secret', correo_1_sale: '2026-11-03T16:33:00-06:00' }]);
    assert.deepEqual(r.body, { ok: true, activa: true, pedidos: 1, atorados: 0, fallidos: 0, omitidos: 0 });
  });
  test('aviso nuevo en modo PRUEBA agenda correo_1 dos minutos después de Recibido', async () => {
    const pedidos=[];
    await manejarReloj({autorizacion:'Bearer cron-secret',ahora:new Date('2026-11-07T23:00:00-06:00'),config},{consultarLeads:async()=>[fila({empresa:'PRUEBA demo',recibido:'2026-11-07T23:00:00-06:00'})],pedirPaso:async p=>pedidos.push(p)});
    assert.deepEqual(pedidos,[{tipo:'nuevo',url:'https://notion.test/row-secret',correo_1_sale:'2026-11-07T23:02:00-06:00'}]);
  });
  test('reintento conserva payload; atorado comenta una vez e informa el resumen', async () => {
    const pedidos=[], comentarios=[];
    const f = fila({ paso:'aviso', pasoHechoEl:'2026-11-03T15:33:00-06:00' });
    const deps={ consultarLeads:async()=>[f], pedirPaso:async p=>pedidos.push(p), leerComentarios:async()=>[], comentar:async (...args)=>comentarios.push(args), hernanNotionId:'1f5d872b-594c-8192-a44e-0002e66a5e3e' };
    const primero=await manejarReloj({autorizacion:'Bearer cron-secret',ahora:new Date('2026-11-03T16:35:20-06:00'),config},deps);
    assert.equal(primero.body.pedidos,1); assert.deepEqual(pedidos[0],{tipo:'paso',paso:'correo_1',url:f.url});
    const reintento=await manejarReloj({autorizacion:'Bearer cron-secret',ahora:new Date('2026-11-03T17:05:20-06:00'),config},deps);
    assert.equal(reintento.body.pedidos,1); assert.deepEqual(pedidos[1],pedidos[0]);
    const atorado=await manejarReloj({autorizacion:'Bearer cron-secret',ahora:new Date('2026-11-03T17:33:00-06:00'),config},deps);
    assert.equal(atorado.body.atorados,1); assert.equal(comentarios.length,1);
    assert.equal(comentarios[0][1], '⏰ Paso atorado: correo_1. Lleva más de 60 minutos sin hacerse; el Reloj ya no lo va a pedir.');
    assert.equal(comentarios[0][2], '1f5d872b-594c-8192-a44e-0002e66a5e3e');
  });
  test('un comentario previo del mismo paso evita duplicar el aviso; otro paso no lo evita', async () => {
    const f=fila({ paso:'aviso', pasoHechoEl:'2026-11-03T15:33:00-06:00' });
    for (const [texto, esperado] of [['⏰ Paso atorado: correo_1. ya avisado',0],['⏰ Paso atorado: llamada. otro paso',1]]) {
      let comentarios=0;
      await manejarReloj({autorizacion:'Bearer cron-secret',ahora:new Date('2026-11-03T17:33:00-06:00'),config}, {
        consultarLeads:async()=>[f], pedirPaso:async()=>{}, leerComentarios:async()=>[texto], comentar:async()=>{comentarios++;}, hernanNotionId:'user',
      });
      assert.equal(comentarios,esperado);
    }
  });
  test('fallo al leer o crear comentario suma fallidos y no detiene otros atorados', async () => {
    const filas=[fila({id:'primero',paso:'aviso',pasoHechoEl:'2026-11-03T15:33:00-06:00'}),fila({id:'segundo',url:'https://notion.test/other',correo:'otra@example.com',paso:'aviso',pasoHechoEl:'2026-11-03T15:33:00-06:00'})];
    let creados=0;
    const r=await manejarReloj({autorizacion:'Bearer cron-secret',ahora:new Date('2026-11-03T17:33:00-06:00'),config},{consultarLeads:async()=>filas,pedirPaso:async()=>{},leerComentarios:async(id)=>{if(id==='primero') throw Error('notion 500'); return [];},comentar:async()=>{creados++;throw Error('notion 400');},hernanNotionId:'user'});
    assert.equal(r.body.fallidos,2); assert.equal(creados,1);
  });
  test('limita cinco avisos por tic y omite revisar atorados de más de catorce días', async () => {
    const filas=Array.from({length:6},(_,i)=>fila({id:`missing-${i}`,correo:`m${i}@example.com`,paso:'correo_1',pasoHechoEl:null}));
    filas.push(fila({id:'antiguo',correo:'viejo@example.com',paso:'correo_1',pasoHechoEl:'2026-10-01T08:00:00-06:00'}));
    let leidos=0,creados=0;
    const r=await manejarReloj({autorizacion:'Bearer cron-secret',ahora,config},{consultarLeads:async()=>filas,pedirPaso:async()=>{},leerComentarios:async()=>{leidos++;return[];},comentar:async()=>{creados++;},hernanNotionId:'user'});
    assert.equal(r.body.atorados,5); assert.equal(leidos,5); assert.equal(creados,5);
  });
  test('fallos de Moni registran solo status o nombre de error', async () => {
    const logs=[]; const original=console.error; console.error=(...args)=>logs.push(args.join(' '));
    try {
      await manejarReloj({autorizacion:'Bearer cron-secret',ahora,config},{consultarLeads:async()=>[fila()],pedirPaso:async()=>{throw Error('moni 429 https://secret.test token');},leerComentarios:async()=>[],comentar:async()=>{}});
      assert.deepEqual(logs,['moni 429']);
    } finally { console.error=original; }
  });
  test('el tope pide diez de doce filas vencidas y procesa primero las más atrasadas', async () => {
    const filas = Array.from({ length: 12 }, (_, i) => fila({ url: `https://notion.test/${i}`, correo:`persona${i}@example.com`, recibido: new Date(ahora.getTime() - (i + 1) * 25_000).toISOString() }));
    const urls = [];
    const r = await manejarReloj({ autorizacion: 'Bearer cron-secret', ahora, config }, { consultarLeads: async () => filas, pedirPaso: async ({ url }) => urls.push(url) });
    assert.equal(r.body.pedidos, 10);
    assert.equal(r.body.omitidos, 1);
    assert.equal(urls[0], 'https://notion.test/10');
  });
  test('fallo de un paso se cuenta y no frena las filas restantes', async () => {
    const filas = [fila({correo:'uno@example.com'}), fila({ url: 'https://notion.test/second', correo:'dos@example.com', recibido: '2026-11-03T16:04:00-06:00' })];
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
  test('deduplica correo sin distinguir mayúsculas ni espacios y envía cuerpo de paso exacto', async () => {
    const pedidos=[];
    const r=await manejarReloj({ autorizacion:'Bearer cron-secret', ahora:new Date('2026-11-03T16:35:20-06:00'), config }, { consultarLeads:async()=>[fila({correo:'Ana@Example.com ', recibido:'2026-11-03T16:02:00-06:00',paso:'aviso',pasoHechoEl:'2026-11-03T16:02:00-06:00'}),fila({url:'https://notion.test/second',correo:'ana@example.com',recibido:'2026-11-03T16:03:00-06:00',paso:'aviso'})], pedirPaso:async p=>pedidos.push(p) });
    assert.deepEqual(pedidos,[{tipo:'paso',paso:'correo_1',url:'https://notion.test/row-secret'}]);
    assert.equal(r.body.pedidos,1);
  });
  test('filas sin correo no se agrupan', async () => {
    const pedidos=[];
    await manejarReloj({ autorizacion:'Bearer cron-secret', ahora, config }, { consultarLeads:async()=>[fila({correo:'',url:'https://notion.test/one'}),fila({correo:'',url:'https://notion.test/two',recibido:'2026-11-03T16:04:00-06:00'})], pedirPaso:async p=>pedidos.push(p) });
    assert.equal(pedidos.length,2);
  });
  test('pasos disponibles en el mismo tic se inician en paralelo', async () => {
    const empieza=[];
    let resolver;
    const primero=new Promise(resolve=>{resolver=resolve;});
    const filas=Array.from({length:10},(_,i)=>fila({url:`https://notion.test/${i}`,correo:`persona${i}@example.com`,recibido:new Date(ahora.getTime()-i*1000).toISOString()}));
    const tarea=manejarReloj({autorizacion:'Bearer cron-secret',ahora,config},{consultarLeads:async()=>filas,pedirPaso:async()=>{empieza.push(true); if(empieza.length===1) await primero;}});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(empieza.length,10);
    resolver();
    await tarea;
  });
});

describe('clientes de Notion y Moni', () => {
  test('lector de comentarios pagina con GET, block_id, cursor y encabezados', async () => {
    const solicitudes=[];
    const leer=crearLectorDeComentarios({token:'notion-secret',fetch:async(url,init)=>{solicitudes.push({url:String(url),init});return {ok:true,json:async()=>solicitudes.length===1?{results:[{rich_text:[{plain_text:'texto'}]}],has_more:true,next_cursor:'sig'}:{results:[{rich_text:[{plain_text:'otro'}]}],has_more:false}};}});
    assert.deepEqual(await leer('page id'),['texto','otro']);
    assert.equal(solicitudes[0].init.method,'GET'); assert.equal(new URL(solicitudes[0].url).searchParams.get('block_id'),'page id');
    assert.equal(new URL(solicitudes[1].url).searchParams.get('start_cursor'),'sig');
    assert.deepEqual(solicitudes[0].init.headers,{Authorization:'Bearer notion-secret','Notion-Version':'2022-06-28'});
  });
  test('comentar envía POST con texto y mención rich_text al final', async () => {
    let solicitud;
    const comentar=crearComentarista({token:'notion-secret',fetch:async(...args)=>{solicitud=args;return {ok:true,status:200};}});
    await comentar('page','⏰ Paso atorado: correo_1. aviso','user-id');
    assert.equal(solicitud[0],'https://api.notion.com/v1/comments'); assert.equal(solicitud[1].method,'POST');
    assert.deepEqual(JSON.parse(solicitud[1].body),{parent:{page_id:'page'},rich_text:[{type:'text',text:{content:'⏰ Paso atorado: correo_1. aviso'}},{type:'mention',mention:{type:'user',user:{id:'user-id'}}}]});
    assert.equal(solicitud[1].headers['Notion-Version'],'2022-06-28'); assert.ok(solicitud[1].signal instanceof AbortSignal);
  });
  test('lector pagina, filtra desde SECUENCIA_DESDE y normaliza propiedades vacías', async () => {
    const solicitudes = [];
    const pagina = (id, cursor = null) => ({ id, url: `https://notion.test/${id}`, created_time: '2026-11-03T10:00:00.000Z', properties: { Empresa: { title: [] }, Correo: { email: null }, Estado: { status: null }, Paso: { select: null }, 'Paso hecho el': { date: null }, 'Fila CRM': { url: null } }, ...(cursor ? { has_more: true, next_cursor: cursor } : { has_more: false }) });
    const consultar = crearConsultorDeLeads({ token: 'notion-secret', databaseId: 'db', desde: '2026-11-03T00:00:00-06:00', fetch: async (url, init) => { solicitudes.push({ url, init }); return { ok: true, json: async () => solicitudes.length === 1 ? { results: [pagina('1', 'cursor')], has_more: true, next_cursor: 'cursor' } : { results: [pagina('2')], has_more: false } }; } });
    const filas = await consultar();
    assert.equal(solicitudes.length, 2);
    assert.match(solicitudes[0].url, /databases\/db\/query$/);
    assert.deepEqual(JSON.parse(solicitudes[0].init.body).filter, { timestamp: 'created_time', created_time: { on_or_after: '2026-11-03T00:00:00-06:00' } });
    assert.equal(JSON.parse(solicitudes[1].init.body).start_cursor, 'cursor');
    assert.deepEqual(filas[0], { id: '1', url: 'https://notion.test/1', empresa: '', correo: '', estado: '', paso: '', pasoHechoEl: null, recibido: '2026-11-03T10:00:00.000Z' });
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
