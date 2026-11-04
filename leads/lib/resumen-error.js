export function resumirErrorNotion(error) {
  const mensaje = error instanceof Error ? error.message : String(error);
  const resumen = mensaje.match(/notion\s+(\d{3})(?:\s+([a-z_]+))?/i);
  const nombreError = error instanceof Error && /^[A-Za-z][A-Za-z0-9]*$/.test(error.name) ? error.name : 'Error';
  return resumen ? `notion ${resumen[1]}${resumen[2] ? ` ${resumen[2]}` : ''}` : nombreError;
}
