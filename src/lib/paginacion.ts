type ParametrosBusqueda = Record<string, string | string[] | undefined>;

export const REGISTROS_POR_PAGINA = 10;

export function paginaValida(valor: string | undefined, totalPaginas: number): number {
  const pagina = Number(valor);
  if (!Number.isInteger(pagina) || pagina < 1) return 1;
  return Math.min(pagina, Math.max(1, totalPaginas));
}

export function hrefPagina(
  ruta: string,
  parametros: ParametrosBusqueda,
  pagina: number,
  clavePagina = "pagina",
): string {
  const busqueda = new URLSearchParams();
  for (const [clave, valor] of Object.entries(parametros)) {
    if (clave === clavePagina || valor === undefined) continue;
    for (const item of Array.isArray(valor) ? valor : [valor]) {
      busqueda.append(clave, item);
    }
  }
  if (pagina > 1) busqueda.set(clavePagina, String(pagina));
  const query = busqueda.toString();
  return query ? `${ruta}?${query}` : ruta;
}
