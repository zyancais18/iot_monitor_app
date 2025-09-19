// main.js: enlaza UI + API + lógica de negocio
(() => {
  const el = (id) => document.getElementById(id);

  // Footer año
  el('year').textContent = new Date().getFullYear();

  // ======== ADMIN (CRUD) ==========
  const tbody = el('recordsTableBody');
  const deviceForm = el('deviceForm');
  const btnResetForm = el('btnResetForm');
  const btnReload = el('btnReload');
  const searchText = el('searchText');
  const pagination = el('pagination');

  // selects que deben poblarse con NAMES
  const nameSel = el('nameSel'); // admin (select existente)
  const ctlName = el('ctlName'); // control
  const monName = el('monName'); // monitoreo

  let currentPage = 1;
  const PAGE_SIZE = 10;

  // ---------- NAMES dinámicos ----------
  const getDistinctNames = async () => {
    // Trae hasta 1000 registros y extrae nombres únicos
    const rows = await API.list({ page: 1, limit: 1000, sortBy: 'name', order: 'asc' });
    const names = [...new Set((rows || []).map(r => (r.name || '').trim()).filter(Boolean))].sort();
    return names;
  };

  const fillNamesSelects = (names = []) => {
    // Admin select (con "Selecciona..."):
    const currentAdmin = nameSel?.value || '';
    const adminOptions = ['<option value="">Selecciona...</option>', ...names.map(n => `<option>${n}</option>`)].join('');
    if (nameSel) {
      nameSel.innerHTML = adminOptions;
      if (names.includes(currentAdmin)) nameSel.value = currentAdmin;
    }

    // Control select:
    const currentCtl = ctlName?.value || '';
    const ctlOptions = names.map(n => `<option>${n}</option>`).join('') || '<option value="">—</option>';
    if (ctlName) {
      ctlName.innerHTML = ctlOptions;
      if (names.includes(currentCtl)) ctlName.value = currentCtl;
    }

    // Monitoreo select:
    const currentMon = monName?.value || '';
    const monOptions = names.map(n => `<option>${n}</option>`).join('') || '<option value="">—</option>';
    if (monName) {
      monName.innerHTML = monOptions;
      if (names.includes(currentMon)) monName.value = currentMon;
    }
  };

  const refreshNames = async () => {
    try {
      const names = await getDistinctNames();
      fillNamesSelects(names);
    } catch (e) {
      console.warn('No se pudieron cargar los nombres de dispositivos:', e);
    }
  };
  // -------------------------------------

  const loadPage = async (page=1) => {
    currentPage = page;
    try {
      const rows = await API.list({
        page, limit: PAGE_SIZE,
        search: searchText.value || ''
      });
      renderTable(rows);
      renderPager();
    } catch (err) {
      console.error(err);
      tbody.innerHTML = `<tr><td colspan="6" class="text-danger">Error cargando datos</td></tr>`;
    }
  };

  const renderTable = (rows=[]) => {
    tbody.innerHTML = rows.map(r => `
      <tr>
        <td>${r.id}</td>
        <td>${r.name || '—'}</td>
        <td>${UI.camBadge(r.StatusCamera || '—')}</td>
        <td>${UI.bocinaBadge(r.StatusBocina || '—')}</td>
        <td><code>${r.ip || '—'}</code></td>
        <td>${UI.formatMX(r.date)}</td>
      </tr>
    `).join('');
  };

  const renderPager = async () => {
    // Intento de total; si no hay header X-Total-Count, omitimos
    pagination.innerHTML = '';
    try {
      const total = await API.count();
      if (!total) return;
      const pages = Math.ceil(total / PAGE_SIZE);
      let html = '';
      for (let p=1;p<=pages;p++){
        html += `<li class="page-item ${p===currentPage?'active':''}">
          <a class="page-link" href="#" data-page="${p}">${p}</a></li>`;
      }
      pagination.innerHTML = html;
    } catch { /* opcional */ }
  };

  pagination.addEventListener('click', (e)=>{
    const a = e.target.closest('a[data-page]');
    if (!a) return;
    e.preventDefault();
    loadPage(Number(a.dataset.page));
  });

  // (Eliminado el listener de Editar/Eliminar: ya no existen esos botones)

  deviceForm.addEventListener('submit', async (e)=>{
    e.preventDefault();

    // Tomar nombre nuevo si se escribió; de lo contrario, el seleccionado
    const nameNew = (el('nameNew').value || '').trim();
    const nameSelVal = nameSel?.value || '';
    const finalName = nameNew || nameSelVal;

    const payload = {
      name: finalName,
      StatusCamera: el('statusCamera').value,
      StatusBocina: el('statusBocina').value,
      ip: el('ip').value,
      date: UI.nowISO()
    };

    const recordId = el('recordId').value;
    if (recordId) {
      await API.update(recordId, payload);
    } else {
      await API.create(payload);
    }
    deviceForm.reset();
    el('recordId').value = '';
    await loadPage(currentPage);
    await refreshNames(); // <- actualizar listas de nombres tras crear/editar
  });

  btnResetForm.addEventListener('click', ()=>{
    deviceForm.reset();
    el('recordId').value = '';
  });

  btnReload.addEventListener('click', async ()=>{
    await loadPage(currentPage);
    await refreshNames(); // opcional pero útil si hubo cambios externos
  });
  searchText.addEventListener('input', ()=> loadPage(1));

  // ======== CONTROL ==========
  const swCamera = el('swCamera');
  const swBocina = el('swBocina');
  const lblCamera = el('lblCamera');
  const lblBocina = el('lblBocina');
  const btnAplicar = el('btnAplicar');

  const updateCtlLabels = () => {
    // Mapeo sencillo: switch camera -> encendido/apagado (reposo no desde switch)
    lblCamera.textContent = swCamera.checked ? 'encendido' : 'apagado';
    lblBocina.textContent = swBocina.checked ? 'Reproduciendo' : 'En reposo';
  };
  swCamera.addEventListener('change', updateCtlLabels);
  swBocina.addEventListener('change', updateCtlLabels);
  updateCtlLabels();

  btnAplicar.addEventListener('click', async ()=>{
    if (!ctlName.value) return;

    const payload = {
      name: ctlName.value,
      StatusCamera: swCamera.checked ? 'encendido' : 'apagado',
      StatusBocina: swBocina.checked ? 'Reproduciendo' : 'En reposo',
      ip: '0.0.0.0', // puedes reemplazar por la IP real si la obtienes del cliente
      date: UI.nowISO()
    };
    // SIEMPRE crear un nuevo registro (histórico)
    await API.create(payload);

    // feedback rápido
    const sb = document.getElementById('summaryBadge');
    sb.textContent = `Último cambio aplicado a ${payload.name}: Cam=${payload.StatusCamera}, Boc=${payload.StatusBocina}`;

    // por si se creó un nombre nuevo en otro lado, refrescamos listas
    await refreshNames();
  });

  // ======== MONITOREO ==========
  const statusBadge = el('statusBadge');
  const last10Body = el('last10Body');
  const REFRESH_MS = 2000;

  let chart;
  const ctx = document.getElementById('statusChart').getContext('2d');
  const buildChart = (countsCam, countsBoc) => {
    const labels = ['encendido','apagado','reposo','Reproduciendo','En reposo'];
    const data = [
      countsCam['encendido']||0,
      countsCam['apagado']||0,
      countsCam['reposo']||0,
      countsBoc['Reproduciendo']||0,
      countsBoc['En reposo']||0
    ];

    if (chart) { chart.destroy(); }
    chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [{ label: 'Conteo últimos 50', data }]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: true } },
        scales: { y: { beginAtZero: true, ticks: { precision:0 } } }
      }
    });
  };

  const refreshMonitor = async () => {
    if (!monName.value) return;
    const name = monName.value;
    // Últimos 10
    const last10 = await API.lastNByName(name, 10);
    last10Body.innerHTML = last10.map((r, idx)=>`
      <tr>
        <td>${idx+1}</td>
        <td>${UI.camBadge(r.StatusCamera)}</td>
        <td>${UI.bocinaBadge(r.StatusBocina)}</td>
        <td><code>${r.ip||'—'}</code></td>
        <td>${UI.formatMX(r.date)}</td>
      </tr>
    `).join('');

    // Estatus actual (primero de la lista ordenada por fecha desc)
    const current = last10[0];
    if (current) {
      statusBadge.className = 'badge rounded-pill text-bg-success';
      statusBadge.innerHTML = UI.statusPill(current.StatusCamera, current.StatusBocina);
    } else {
      statusBadge.className = 'badge rounded-pill text-bg-secondary';
      statusBadge.textContent = 'Sin datos';
    }

    // Gráfico (últimos 50)
    const recent = await API.recentByName(name, 50);
    const countsCam = {};
    const countsBoc = {};
    for (const r of recent) {
      countsCam[r.StatusCamera] = (countsCam[r.StatusCamera]||0) + 1;
      countsBoc[r.StatusBocina] = (countsBoc[r.StatusBocina]||0) + 1;
    }
    buildChart(countsCam, countsBoc);
  };

  monName.addEventListener('change', refreshMonitor);

  // Intervalo de refresco
  setInterval(refreshMonitor, REFRESH_MS);

  // Carga inicial
  (async () => {
    await refreshNames();   // <- poblar selects con nombres reales
    await loadPage(1);
    await refreshMonitor();
  })();

})();
