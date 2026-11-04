export function crearClienteMoni({ url, key, fetch: fetchNativo }) {
  return async (payload) => {
    const respuesta = await fetchNativo(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    });
    if (!respuesta.ok) throw new Error(`moni ${respuesta.status}`);
  };
}
