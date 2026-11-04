function texto(valor) {
  return valor ? [{ text: { content: valor } }] : [];
}

const VERSION_NOTION = '2022-06-28';
async function pedirNotion(fetchNativo, token, url, opciones = {}) {
  const respuesta = await fetchNativo(url, {
    ...opciones,
    headers: { Authorization: `Bearer ${token}`, 'Notion-Version': VERSION_NOTION, ...(opciones.method === 'POST' ? { 'Content-Type': 'application/json' } : {}), ...opciones.headers },
    signal: AbortSignal.timeout(8000),
  });
  if (respuesta.ok) return respuesta;
  let codigo = '';
  try { const error = await respuesta.json(); if (typeof error?.code === 'string') codigo = ` ${error.code}`; } catch { /* Notion no siempre devuelve JSON. */ }
  throw new Error(`notion ${respuesta.status}${codigo}`);
}

async function recorrerPaginas(obtenerPagina) {
  const resultados = [];
  let cursor;
  do {
    const pagina = await obtenerPagina(cursor);
    resultados.push(...(pagina.results ?? []));
    cursor = pagina.has_more ? pagina.next_cursor : null;
  } while (cursor);
  return resultados;
}

export function propiedadesNotion(lead) {
  return {
    Empresa: { title: texto(lead.empresa) },
    Nombre: { rich_text: texto(lead.nombre) },
    Correo: { email: lead.correo },
    WhatsApp: { phone_number: lead.whatsapp },
    Colaboradores: { select: { name: lead.colaboradores } },
    Mensaje: { rich_text: texto(lead.mensaje) },
    Página: { rich_text: texto(lead.pagina) },
    UTM: { rich_text: texto(lead.utm) },
    Estado: { status: { name: 'Nuevo' } },
  };
}

export function crearLectorDeComentarios({ token, fetch: fetchNativo }) {
  return async (pageId) => {
    return recorrerPaginas(async (cursor) => {
      const url = new URL('https://api.notion.com/v1/comments');
      url.searchParams.set('block_id', pageId);
      if (cursor) url.searchParams.set('start_cursor', cursor);
      const respuesta = await pedirNotion(fetchNativo, token, url, { method: 'GET' });
      const resultado = await respuesta.json();
      return { ...resultado, results: (resultado.results ?? []).map((comentario) => (comentario.rich_text ?? []).map((parte) => parte.plain_text ?? parte.text?.content ?? '').join('')) };
    });
  };
}

export function crearComentarista({ token, fetch: fetchNativo }) {
  return async (pageId, contenido, userId) => {
    await pedirNotion(fetchNativo, token, 'https://api.notion.com/v1/comments', {
      method: 'POST',
      body: JSON.stringify({ parent: { page_id: pageId }, rich_text: [{ type: 'text', text: { content: contenido } }, { type: 'mention', mention: { type: 'user', user: { id: userId } } }] }),
    });
  };
}

export function crearCreadorDeLeads({ token, databaseId, fetch: fetchNativo }) {
  return async (lead) => {
    await pedirNotion(fetchNativo, token, 'https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ parent: { database_id: databaseId }, properties: propiedadesNotion(lead) }),
    });
  };
}

function extraerTexto(propiedad, tipo) {
  const partes = propiedad?.[tipo];
  return Array.isArray(partes) ? partes.map((parte) => parte?.plain_text ?? parte?.text?.content ?? '').join('') : '';
}

function normalizarFila(pagina) {
  const propiedades = pagina.properties ?? {};
  return {
    id: pagina.id,
    url: pagina.url ?? '',
    empresa: extraerTexto(propiedades.Empresa, 'title'),
    correo: propiedades.Correo?.email ?? '',
    estado: propiedades.Estado?.status?.name ?? '',
    paso: propiedades.Paso?.select?.name ?? '',
    pasoHechoEl: propiedades['Paso hecho el']?.date?.start ?? null,
    recibido: pagina.created_time,
  };
}

export function crearConsultorDeLeads({ token, databaseId, desde, fetch: fetchNativo }) {
  return async () => {
    return recorrerPaginas(async (cursor) => {
      const cuerpo = {
        filter: { timestamp: 'created_time', created_time: { on_or_after: desde } },
        ...(cursor ? { start_cursor: cursor } : {}),
      };
      const respuesta = await pedirNotion(fetchNativo, token, `https://api.notion.com/v1/databases/${databaseId}/query`, {
        method: 'POST',
        body: JSON.stringify(cuerpo),
      });
      const resultado = await respuesta.json();
      return { ...resultado, results: (resultado.results ?? []).map(normalizarFila) };
    });
  };
}
