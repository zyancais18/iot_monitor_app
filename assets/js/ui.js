// ui.js: helpers de UI + formatos
const UI = (() => {

  const tzMX = 'America/Mexico_City';

  const formatMX = (isoLike) => {
    try{
      const d = new Date(isoLike);
      return new Intl.DateTimeFormat('es-MX', {
        timeZone: tzMX, year:'numeric', month:'2-digit', day:'2-digit',
        hour:'2-digit', minute:'2-digit', second:'2-digit'
      }).format(d);
    }catch(e){
      return isoLike || '—';
    }
  };

  // Genera la fecha a guardar (ISO real) y luego mostramos en MX
  const nowISO = () => new Date().toISOString();

  // Badges
  const camBadge = (status) => {
    const map = {
      'encendido': 'success',
      'apagado': 'secondary',
      'reposo': 'warning'
    };
    const cls = map[status]?.toString() || 'secondary';
    return `<span class="badge text-bg-${cls}">${status}</span>`;
  };

  const bocinaBadge = (status) => {
    const map = {
      'Reproduciendo': 'primary',
      'En reposo': 'secondary'
    };
    const cls = map[status]?.toString() || 'secondary';
    return `<span class="badge text-bg-${cls}">${status}</span>`;
  };

  const statusPill = (cam, boc) => {
    const txt = `Cam: ${cam} · Boc: ${boc}`;
    return `<span class="badge rounded-pill text-bg-dark">${txt}</span>`;
  };

  return { formatMX, nowISO, camBadge, bocinaBadge, statusPill };
})();
