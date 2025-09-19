// api.js: funciones de acceso a MockAPI usando Fetch (vanilla)
const API = (() => {
  const BASE = window.APP_CONFIG.API_URL;

  // Util: construcción de query params
  const buildQuery = (params = {}) => {
    const usp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') usp.append(k, v);
    });
    return usp.toString() ? `?${usp.toString()}` : '';
  };

  // GET con paginación / filtros
  const list = async ({ page=1, limit=10, name, search, sortBy='date', order='desc' } = {}) => {
    // MockAPI permite ?page, ?limit, ?sortBy, ?order y filtros por campo
    const params = { page, limit, sortBy, order };
    if (name) params.name = name;
    // "search" simple: intentamos filtrar client-side tras traer página
    const url = `${BASE}${buildQuery(params)}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Error al listar');
    const data = await res.json();
    if (search && search.trim()) {
      const q = search.toLowerCase();
      return data.filter(r =>
        String(r.name||'').toLowerCase().includes(q) ||
        String(r.ip||'').toLowerCase().includes(q) ||
        String(r.id||'').toLowerCase().includes(q)
      );
    }
    return data;
  };

  // COUNT total (MockAPI retorna X-Total-Count al usar paginación)
  const count = async () => {
    const url = `${BASE}?page=1&limit=1`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Error al contar');
    res.headers.get('X-Total-Count'); // a veces MockAPI lo expone
    return Number(res.headers.get('X-Total-Count') || 0);
  };

  const get = async (id) => {
    const res = await fetch(`${BASE}/${id}`);
    if (!res.ok) throw new Error('No encontrado');
    return res.json();
  };

  const create = async (payload) => {
    const res = await fetch(BASE, {
      method: 'POST',
      headers: { 'Content-Type':'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Error al crear');
    return res.json();
  };

  const update = async (id, payload) => {
    const res = await fetch(`${BASE}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type':'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('Error al actualizar');
    return res.json();
  };

  const remove = async (id) => {
    const res = await fetch(`${BASE}/${id}`, { method:'DELETE' });
    if (!res.ok) throw new Error('Error al eliminar');
    return true;
  };

  // Historial por dispositivo (últimos N)
  const lastNByName = async (name, n=10) => {
    const url = `${BASE}?name=${encodeURIComponent(name)}&sortBy=date&order=desc&page=1&limit=${n}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Error historial');
    return res.json();
  };

  // Muestra (para gráfico) últimos M (p.e. 50)
  const recentByName = async (name, m=50) => {
    const url = `${BASE}?name=${encodeURIComponent(name)}&sortBy=date&order=desc&page=1&limit=${m}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Error recientes');
    return res.json();
  };

  return { list, count, get, create, update, remove, lastNByName, recentByName };
})();
