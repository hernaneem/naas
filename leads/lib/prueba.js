export function esPrueba(empresa) {
  return typeof empresa === 'string' && /^PRUEBA(?:$|[^\p{L}])/u.test(empresa.trimStart());
}
