function texto(valor) {
  return valor ? [{ text: { content: valor } }] : [];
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
    const comentarios = [];
    let cursor;
    do {
      const url = new URL('https://api.notion.com/v1/comments');
      url.searchParams.set('block_id', pageId);
      if (cursor) url.searchParams.set('start_cursor', cursor);
      const respuesta = await fetchNativo(url, { method: 'GET', headers: { Authorization: `Bearer ${token}`, 'Notion-Version': '2022-06-28' }, signal: AbortSignal.timeout(8000) });
      if (!respuesta.ok) throw new Error(`notion ${respuesta.status}`);
      const resultado = await respuesta.json();
      comentarios.push(...(resultado.results ?? []));
      cursor = resultado.has_more ? resultado.next_cursor : null;
    } while (cursor);
    return comentarios;
  };
}

export function crearComentarista({ token, fetch: fetchNativo }) {
  return async (pageId, contenido, userId) => {
    const respuesta = await fetchNativo('https://api.notion.com/v1/comments', {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' },
      body: JSON.stringify({ parent: { page_id: pageId }, rich_text: [{ type: 'text', text: { content: contenido } }, { type: 'mention', mention: { user: { id: userId } } }] }),
      signal: AbortSignal.timeout(8000),
    });
    if (!respuesta.ok) throw new Error(`notion ${respuesta.status}`);
  };
}

export function crearCreadorDeLeads({ token, databaseId, fetch: fetchNativo }) {
  return async (lead) => {
    const respuesta = await fetchNativo('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ parent: { database_id: databaseId }, properties: propiedadesNotion(lead) }),
      signal: AbortSignal.timeout(8000), // si Notion no responde, el formulario muestra el error en vez de quedarse esperando
    });
    if (respuesta.ok) return;
    let codigo = '';
    try {
      const error = await respuesta.json();
      if (typeof error?.code === 'string') codigo = ` ${error.code}`;
    } catch {
      // La respuesta de error puede no incluir JSON.
    }
    throw new Error(`notion ${respuesta.status}${codigo}`);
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
    const filas = [];
    let cursor;
    do {
      const cuerpo = {
        filter: { timestamp: 'created_time', created_time: { on_or_after: desde } },
        ...(cursor ? { start_cursor: cursor } : {}),
      };
      const respuesta = await fetchNativo(`https://api.notion.com/v1/databases/${databaseId}/query`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Notion-Version': '2022-06-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(cuerpo),
        signal: AbortSignal.timeout(8000),
      });
      if (!respuesta.ok) {
        let codigo = '';
        try {
          const error = await respuesta.json();
          if (typeof error?.code === 'string') codigo = ` ${error.code}`;
        } catch { /* La respuesta de error puede no incluir JSON. */ }
        throw new Error(`notion ${respuesta.status}${codigo}`);
      }
      const resultado = await respuesta.json();
      filas.push(...(resultado.results ?? []).map(normalizarFila));
      cursor = resultado.has_more ? resultado.next_cursor : null;
    } while (cursor);
    return filas;
  };
}
