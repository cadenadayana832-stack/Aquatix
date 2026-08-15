function escapeHtml(str){
    if(str === null || str === undefined) return "";
    return String(str).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

function mostrarMsg(elId, texto, ok){
    const el = document.getElementById(elId);
    el.textContent = texto;
    el.className = "form-msg " + (ok ? "exito" : "error");
    setTimeout(() => { el.textContent = ""; el.className = "form-msg"; }, 4000);
}

function formatHora(h){ return h ? h.slice(0,5) : ""; }

function formatFecha(f, dia){
    if (!f) return "";
    const [anio, mes, d] = f.split("-");
    return `${d}/${mes}/${anio} (${dia})`;
}

function cargarDisponibles(){
    fetch("horarios_api.php?accion=listar_disponibles")
    .then(r => r.json())
    .then(data => {
        const tbody = document.querySelector("#tablaDisponibles tbody");
        if(!Array.isArray(data) || !data.length){
            tbody.innerHTML = "<tr><td colspan='7'>No hay horarios disponibles por el momento.</td></tr>";
            return;
        }
        tbody.innerHTML = data.map(h => {
            const lleno = h.ocupados >= h.cupo_maximo;
            return `
            <tr>
                <td>${escapeHtml(h.sede_nombre)}</td>
                <td>${formatFecha(h.fecha, h.dia_semana)}</td>
                <td>${formatHora(h.hora_inicio)} - ${formatHora(h.hora_fin)}</td>
                <td>${escapeHtml(h.actividad_nombre)}</td>
                <td>${escapeHtml(h.docente_nombre)}</td>
                <td>${h.ocupados} / ${h.cupo_maximo}</td>
                <td>
                    <button class="btn-mini ${lleno ? '' : 'btn-ok'}" ${lleno ? 'disabled' : ''} onclick="agendar(${h.id})">
                        ${lleno ? 'Sin cupo' : 'Agendar'}
                    </button>
                </td>
            </tr>`;
        }).join("");
    });
}

function agendar(horarioId){
    const datos = new FormData();
    datos.append("accion", "crear");
    datos.append("horario_id", horarioId);

    fetch("reservas_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if(res.exitoso){
            mostrarMsg("reservaMsg", res.mensaje, true);
            cargarDisponibles();
            cargarMisReservas();
        } else {
            mostrarMsg("reservaMsg", res.error || "No se pudo agendar.", false);
        }
    });
}

function cargarMisReservas(){
    fetch("reservas_api.php?accion=mis_reservas")
    .then(r => r.json())
    .then(data => {
        const tbody = document.querySelector("#tablaMisReservas tbody");
        if(!Array.isArray(data) || !data.length){
            tbody.innerHTML = "<tr><td colspan='6'>Todavía no has agendado ninguna clase.</td></tr>";
            return;
        }
        tbody.innerHTML = data.map(r => `
            <tr>
                <td>${formatFecha(r.fecha, r.dia_semana)}</td>
                <td>${formatHora(r.hora_inicio)} - ${formatHora(r.hora_fin)}</td>
                <td>${escapeHtml(r.actividad_nombre)}</td>
                <td>${escapeHtml(r.docente_nombre)}</td>
                <td><span class="badge badge-${r.estado_reserva === 'confirmada' ? 'activo' : 'inactivo'}">${r.estado_reserva}</span></td>
                <td>
                    ${r.estado_reserva === 'confirmada'
                        ? `<button class="btn-mini btn-danger" onclick="cancelar(${r.reserva_id})">Cancelar</button>`
                        : ''}
                </td>
            </tr>
        `).join("");
    });
}

function cancelar(reservaId){
    if(!confirm("¿Cancelar esta clase?")) return;
    const datos = new FormData();
    datos.append("accion", "cancelar");
    datos.append("reserva_id", reservaId);
    fetch("reservas_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(() => { cargarDisponibles(); cargarMisReservas(); });
}

cargarDisponibles();
cargarMisReservas();
