import { manejarReloj } from '../lib/reloj.js';
import { crearConsultorDeLeads, crearLectorDeComentarios, crearComentarista } from '../lib/notion.js';
import { crearClienteMoni } from '../lib/moni.js';

const HERNAN_NOTION_ID = '1f5d872b-594c-8192-a44e-0002e66a5e3e';

export async function GET(request) {
  const desde = process.env.SECUENCIA_DESDE;
  const config = {
    secreto: process.env.CRON_SECRET,
    activa: process.env.SECUENCIA_ACTIVA === '1',
    desde,
    soloPrueba: process.env.SECUENCIA_SOLO_PRUEBA === '1',
    moniUrl: process.env.GROK_WEBHOOK_URL,
    moniClave: process.env.GROK_WEBHOOK_KEY,
  };
  const resultado = await manejarReloj({
    autorizacion: request.headers.get('authorization'),
    ahora: new Date(),
    config,
  }, {
    consultarLeads: crearConsultorDeLeads({
      token: process.env.NOTION_TOKEN,
      databaseId: process.env.NOTION_DATABASE_ID,
      desde,
      fetch,
    }),
    pedirPaso: crearClienteMoni({
      url: process.env.GROK_WEBHOOK_URL,
      key: process.env.GROK_WEBHOOK_KEY,
      fetch,
    }),
    leerComentarios: crearLectorDeComentarios({ token: process.env.NOTION_TOKEN, fetch }),
    comentar: crearComentarista({ token: process.env.NOTION_TOKEN, fetch }),
    hernanNotionId: HERNAN_NOTION_ID,
  });
  return new Response(JSON.stringify(resultado.body), { status: resultado.status, headers: resultado.headers });
}
