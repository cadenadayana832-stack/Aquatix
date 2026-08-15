function escapeHtmlDash(str){
    if(str === null || str === undefined) return "";
    return String(str).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

const PALETA = ['#0369a1', '#38bdf8', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#ef4444'];

function cargarDashboard(){
    fetch("dashboard_api.php")
    .then(r => r.json())
    .then(data => {
        if (data.error) return;

        // ----- KPIs -----
        document.getElementById("kpiClientes").textContent     = data.kpis.clientes;
        document.getElementById("kpiReservas").textContent     = data.kpis.reservas_activas;
        document.getElementById("kpiSolicitudes").textContent  = data.kpis.solicitudes_pendientes;
        document.getElementById("kpiSedes").textContent        = data.kpis.sedes_activas;
        document.getElementById("kpiDocentes").textContent     = data.kpis.docentes_activos;
        document.getElementById("kpiHorarios").textContent     = data.kpis.horarios_activos;

        // ----- Reservas por actividad (barras) -----
        new Chart(document.getElementById("chartReservasActividad"), {
            type: 'bar',
            data: {
                labels: data.reservas_por_actividad.map(r => r.nombre),
                datasets: [{
                    label: 'Reservas confirmadas',
                    data: data.reservas_por_actividad.map(r => r.total),
                    backgroundColor: PALETA[0],
                    borderRadius: 6
                }]
            },
            options: {
                plugins: { legend: { display: false } },
                scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
            }
        });

        // ----- Solicitudes por estado (dona) -----
        new Chart(document.getElementById("chartSolicitudesEstado"), {
            type: 'doughnut',
            data: {
                labels: data.solicitudes_por_estado.map(s => s.estado),
                datasets: [{
                    data: data.solicitudes_por_estado.map(s => s.total),
                    backgroundColor: PALETA
                }]
            },
            options: { plugins: { legend: { position: 'bottom' } } }
        });

        // ----- Solicitudes por sede (barras horizontales) -----
        new Chart(document.getElementById("chartSolicitudesSede"), {
            type: 'bar',
            data: {
                labels: data.solicitudes_por_sede.map(s => s.nombre),
                datasets: [{
                    label: 'Solicitudes',
                    data: data.solicitudes_por_sede.map(s => s.total),
                    backgroundColor: PALETA[2],
                    borderRadius: 6
                }]
            },
            options: {
                indexAxis: 'y',
                plugins: { legend: { display: false } },
                scales: { x: { beginAtZero: true, ticks: { precision: 0 } } }
            }
        });

        // ----- Accesos últimos 7 días (líneas) -----
        new Chart(document.getElementById("chartAccesos"), {
            type: 'line',
            data: {
                labels: data.accesos_7_dias.map(a => a.dia),
                datasets: [
                    { label: 'Exitosos', data: data.accesos_7_dias.map(a => a.exitosos), borderColor: PALETA[2], backgroundColor: PALETA[2], tension: 0.3 },
                    { label: 'Fallidos',  data: data.accesos_7_dias.map(a => a.fallidos), borderColor: PALETA[6], backgroundColor: PALETA[6], tension: 0.3 }
                ]
            },
            options: {
                plugins: { legend: { position: 'bottom' } },
                scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
            }
        });

        // ----- Tabla de ocupación por sede -----
        const tbody = document.querySelector("#tablaOcupacion tbody");
        if (!data.ocupacion_por_sede.length) {
            tbody.innerHTML = "<tr><td colspan='4'>Sin datos todavía.</td></tr>";
        } else {
            tbody.innerHTML = data.ocupacion_por_sede.map(o => `
                <tr>
                    <td>${escapeHtmlDash(o.nombre)}</td>
                    <td>${o.cupo_total}</td>
                    <td>${o.ocupados}</td>
                    <td>
                        <div class="barra-ocupacion">
                            <div class="barra-ocupacion-fill" style="width:${Math.min(o.porcentaje, 100)}%"></div>
                        </div>
                        <small>${o.porcentaje}%</small>
                    </td>
                </tr>
            `).join("");
        }
    });
}

cargarDashboard();
