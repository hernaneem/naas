import { manejarReloj } from '../lib/reloj.js';
import { crearConsultorDeLeads } from '../lib/notion.js';
import { crearClienteMoni } from '../lib/moni.js';

export const maxDuration = 60;

export async function GET(request) {
  const config = {
    CRON_SECRET: process.env.CRON_SECRET,
    SECUENCIA_ACTIVA: process.env.SECUENCIA_ACTIVA,
    SECUENCIA_DESDE: process.env.SECUENCIA_DESDE,
  };
  const resultado = await manejarReloj({
    autorizacion: request.headers.get('authorization'),
    ahora: new Date(),
    config,
  }, {
    consultarLeads: crearConsultorDeLeads({
      token: process.env.NOTION_TOKEN,
      databaseId: process.env.NOTION_DATABASE_ID,
      desde: process.env.SECUENCIA_DESDE,
      fetch,
    }),
    pedirPaso: crearClienteMoni({
      url: process.env.GROK_WEBHOOK_URL,
      key: process.env.GROK_WEBHOOK_KEY,
      fetch,
    }),
  });
  return new Response(JSON.stringify(resultado.body), { status: resultado.status, headers: resultado.headers });
}
