// reserva-servicio.js
// Lógica compartida por los 4 formularios de reserva (estimulacion, formativa, recreativa, adultos).
// Al elegir sucursal, se muestra un CALENDARIO con las fechas reales que tienen clase.
// Al elegir un día del calendario, aparecen las horas disponibles ese día como chips.
// La edad se valida EN VIVO mientras la persona escribe, además de validarse al enviar.

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('formReserva');
    if (!form) return;

    const servicio = form.dataset.servicio;
    const selectSucursal = document.getElementById('selectSucursal');
    const horarioContainer = document.getElementById('horarioContainer');
    const msg = document.getElementById('reservaMsg');

    // Input oculto que terminará llevando el horario_id elegido (lo lee solicitudes_api.php)
    let horarioIdInput = form.querySelector('input[name="horario_id"]');
    if (!horarioIdInput) {
        horarioIdInput = document.createElement('input');
        horarioIdInput.type = 'hidden';
        horarioIdInput.name = 'horario_id';
        form.appendChild(horarioIdInput);
    }

    // ------------------------------------------------------------
    // Construcción del calendario dentro de #horarioContainer
    // ------------------------------------------------------------
    const calendarioHtml = `
        <div class="calendario-wrap">
            <div class="calendario-header">
                <button type="button" class="calendario-nav" id="calPrev" aria-label="Mes anterior">‹</button>
                <span class="calendario-mes" id="calMesLabel"></span>
                <button type="button" class="calendario-nav" id="calNext" aria-label="Mes siguiente">›</button>
            </div>
            <div class="calendario-dias-semana">
                <span>Lu</span><span>Ma</span><span>Mi</span><span>Ju</span><span>Vi</span><span>Sa</span><span>Do</span>
            </div>
            <div class="calendario-grid" id="calGrid"></div>
            <div class="calendario-leyenda"><span class="punto"></span> Días con clase disponible</div>
        </div>
        <div class="form-group" id="horasDelDiaWrap" style="display:none; margin-top:0.9rem;">
            <label>Elige la hora <span class="required-mark">*</span></label>
            <div class="horas-dia-grid" id="horasDiaGrid"></div>
        </div>
        <p class="calendario-vacio-msg" id="calVacioMsg" style="display:none;">Elige una sucursal para ver las fechas disponibles.</p>
    `;
    horarioContainer.innerHTML = '<legend>Elige fecha y hora</legend>' + calendarioHtml;

    const calGrid = document.getElementById('calGrid');
    const calMesLabel = document.getElementById('calMesLabel');
    const calPrev = document.getElementById('calPrev');
    const calNext = document.getElementById('calNext');
    const horasDiaWrap = document.getElementById('horasDelDiaWrap');
    const horasDiaGrid = document.getElementById('horasDiaGrid');
    const calVacioMsg = document.getElementById('calVacioMsg');

    const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

    let sucursalActual = '';
    let horariosDisponibles = []; // todos los horarios futuros para esa sede+servicio
    let fechasConClase = new Set(); // strings YYYY-MM-DD
    let mesVisible = new Date();
    mesVisible.setDate(1);
    let fechaSeleccionada = null;
    let horarioSeleccionadoId = null;

    function pad(n) { return String(n).padStart(2, '0'); }
    function fechaToStr(d) { return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }
    function hoyStr() { return fechaToStr(new Date()); }

    selectSucursal.addEventListener('change', () => {
        sucursalActual = selectSucursal.value;
        fechaSeleccionada = null;
        horarioSeleccionadoId = null;
        horarioIdInput.value = '';
        horasDiaWrap.style.display = 'none';

        if (!sucursalActual) {
            horarioContainer.classList.remove('visible');
            return;
        }
        horarioContainer.classList.add('visible');
        cargarHorariosDeLaSede();
    });

    async function cargarHorariosDeLaSede() {
        calVacioMsg.style.display = 'block';
        calVacioMsg.textContent = 'Cargando fechas disponibles...';
        calGrid.innerHTML = '';
        try {
            const params = new URLSearchParams({ accion: 'listar_disponibles', servicio, sucursal: sucursalActual });
            const resp = await fetch('horarios_api.php?' + params.toString());
            const data = await resp.json();

            horariosDisponibles = Array.isArray(data) ? data : [];
            fechasConClase = new Set(horariosDisponibles.map(h => h.fecha));

            if (horariosDisponibles.length === 0) {
                calVacioMsg.textContent = 'No hay fechas disponibles en esta sucursal por ahora.';
                return;
            }

            calVacioMsg.style.display = 'none';
            // Arranca mostrando el mes de la primera fecha disponible
            const primeraFecha = horariosDisponibles[0].fecha.split('-');
            mesVisible = new Date(parseInt(primeraFecha[0]), parseInt(primeraFecha[1]) - 1, 1);
            pintarCalendario();
        } catch (err) {
            calVacioMsg.style.display = 'block';
            calVacioMsg.textContent = 'No se pudieron cargar las fechas. Intenta de nuevo.';
        }
    }

    function pintarCalendario() {
        const anio = mesVisible.getFullYear();
        const mes = mesVisible.getMonth();
        calMesLabel.textContent = `${MESES[mes]} ${anio}`;

        const primerDiaSemana = (new Date(anio, mes, 1).getDay() + 6) % 7; // 0 = lunes
        const diasEnMes = new Date(anio, mes + 1, 0).getDate();
        const hoy = hoyStr();

        let celdas = '';
        for (let i = 0; i < primerDiaSemana; i++) {
            celdas += `<span class="calendario-dia vacio"></span>`;
        }
        for (let dia = 1; dia <= diasEnMes; dia++) {
            const fechaObj = new Date(anio, mes, dia);
            const fechaStr = fechaToStr(fechaObj);
            const tieneClase = fechasConClase.has(fechaStr);
            const esPasado = fechaStr < hoy;
            const esHoy = fechaStr === hoy;
            const esSeleccionado = fechaStr === fechaSeleccionada;

            let clases = 'calendario-dia';
            if (esPasado || !tieneClase) clases += ' sin-clase';
            if (tieneClase && !esPasado) clases += ' con-clase';
            if (esHoy) clases += ' hoy';
            if (esSeleccionado) clases += ' seleccionado';

            const disabledAttr = (esPasado || !tieneClase) ? 'disabled' : '';
            celdas += `<button type="button" class="${clases}" data-fecha="${fechaStr}" ${disabledAttr}>${dia}</button>`;
        }
        calGrid.innerHTML = celdas;

        calGrid.querySelectorAll('.calendario-dia.con-clase').forEach(btn => {
            btn.addEventListener('click', () => seleccionarFecha(btn.dataset.fecha));
        });

        const fechasOrdenadas = [...fechasConClase].sort();
        const primerMesConClase = fechasOrdenadas[0] ? fechasOrdenadas[0].slice(0,7) : null;
        const ultimoMesConClase = fechasOrdenadas[fechasOrdenadas.length-1] ? fechasOrdenadas[fechasOrdenadas.length-1].slice(0,7) : null;
        const mesActualStr = `${anio}-${pad(mes+1)}`;
        calPrev.disabled = !primerMesConClase || mesActualStr <= primerMesConClase;
        calNext.disabled = !ultimoMesConClase || mesActualStr >= ultimoMesConClase;
    }

    calPrev.addEventListener('click', () => {
        mesVisible.setMonth(mesVisible.getMonth() - 1);
        pintarCalendario();
    });
    calNext.addEventListener('click', () => {
        mesVisible.setMonth(mesVisible.getMonth() + 1);
        pintarCalendario();
    });

    function seleccionarFecha(fechaStr) {
        fechaSeleccionada = fechaStr;
        horarioSeleccionadoId = null;
        horarioIdInput.value = '';
        pintarCalendario();
        pintarHorasDelDia(fechaStr);
    }

    function pintarHorasDelDia(fechaStr) {
        const horasDeEseDia = horariosDisponibles.filter(h => h.fecha === fechaStr);
        if (horasDeEseDia.length === 0) {
            horasDiaWrap.style.display = 'none';
            return;
        }
        horasDiaWrap.style.display = 'block';
        horasDiaGrid.innerHTML = horasDeEseDia.map(h => {
            const cuposRestantes = h.cupo_maximo - h.ocupados;
            const lleno = cuposRestantes <= 0;
            return `<button type="button" class="hora-chip ${lleno ? 'lleno' : ''}" data-id="${h.id}" ${lleno ? 'disabled' : ''}>
                ${h.hora_inicio.slice(0,5)}<span class="cupos-tag">${lleno ? '(sin cupo)' : '(' + cuposRestantes + ' cupos)'}</span>
            </button>`;
        }).join('');

        horasDiaGrid.querySelectorAll('.hora-chip:not(.lleno)').forEach(chip => {
            chip.addEventListener('click', () => {
                horasDiaGrid.querySelectorAll('.hora-chip').forEach(c => c.classList.remove('seleccionada'));
                chip.classList.add('seleccionada');
                horarioSeleccionadoId = chip.dataset.id;
                horarioIdInput.value = horarioSeleccionadoId;
            });
        });
    }

    // ------------------------------------------------------------
    // Validación de edad EN VIVO (mensajes de rango por servicio)
    // ------------------------------------------------------------
    const rangosEdad = {
        estimulacion: { unidad: 'meses', min: 5,  max: 36, texto: 'Este horario es para bebés y niños de 5 meses a 3 años.' },
        recreativa:   { unidad: 'años',  min: 3,  max: 5,  texto: 'Este horario es para niños de 3 a 5 años.' },
        formativa:    { unidad: 'años',  min: 6,  max: 12, texto: 'Este horario es para niños de 6 a 12 años.' },
        adultos:      { unidad: 'años',  min: 13, max: 99, texto: 'Este horario es para jóvenes y adultos desde los 13 años.' }
    };
    const rango = rangosEdad[servicio];

    const edadAnios  = document.getElementById('edadAnios');
    const edadMeses  = document.getElementById('edadMeses');
    const edadHidden = document.getElementById('edadHidden');
    const edadSimple = form.querySelector('input[name="edad"]');

    function crearFeedbackEdad(despuesDe) {
        const p = document.createElement('p');
        p.className = 'edad-feedback';
        p.id = 'edadFeedback';
        despuesDe.insertAdjacentElement('afterend', p);
        return p;
    }

    function marcarInvalido(input, invalido) {
        const grupo = input.closest('.form-group');
        if (!grupo) return;
        grupo.classList.toggle('input-invalido', invalido);
    }

    if (servicio === 'estimulacion' && edadAnios && edadMeses) {
        const feedback = crearFeedbackEdad(edadAnios.closest('.form-row') || edadAnios);
        function validarEdadEnVivo() {
            const totalMeses = (parseInt(edadAnios.value, 10) || 0) * 12 + (parseInt(edadMeses.value, 10) || 0);
            const huboInput = edadAnios.value !== '' || edadMeses.value !== '';
            if (!huboInput) {
                feedback.classList.remove('show');
                marcarInvalido(edadAnios, false);
                marcarInvalido(edadMeses, false);
                return;
            }
            if (totalMeses < rango.min || totalMeses > rango.max) {
                feedback.textContent = `⚠ ${rango.texto} No puedes continuar con esta edad.`;
                feedback.className = 'edad-feedback show fuera-rango';
                marcarInvalido(edadAnios, true);
                marcarInvalido(edadMeses, true);
            } else {
                feedback.textContent = '✓ Edad dentro del rango permitido.';
                feedback.className = 'edad-feedback show en-rango';
                marcarInvalido(edadAnios, false);
                marcarInvalido(edadMeses, false);
            }
        }
        edadAnios.addEventListener('input', validarEdadEnVivo);
        edadMeses.addEventListener('input', validarEdadEnVivo);
    } else if (rango && edadSimple) {
        const feedback = crearFeedbackEdad(edadSimple);
        function validarEdadEnVivo() {
            if (edadSimple.value === '') {
                feedback.classList.remove('show');
                marcarInvalido(edadSimple, false);
                return;
            }
            const valor = parseInt(edadSimple.value, 10);
            if (isNaN(valor) || valor < rango.min || valor > rango.max) {
                feedback.textContent = `⚠ ${rango.texto} No puedes continuar con esta edad.`;
                feedback.className = 'edad-feedback show fuera-rango';
                marcarInvalido(edadSimple, true);
            } else {
                feedback.textContent = '✓ Edad dentro del rango permitido.';
                feedback.className = 'edad-feedback show en-rango';
                marcarInvalido(edadSimple, false);
            }
        }
        edadSimple.addEventListener('input', validarEdadEnVivo);
    }

    // ------------------------------------------------------------
    // Método de pago: muestra el total según la opción elegida
    // ------------------------------------------------------------
    const totalAPagar = document.getElementById('totalAPagar');
    const preciosPago = { instalaciones: 12.99, transferencia: 6.99 };
    form.querySelectorAll('input[name="metodo_pago"]').forEach(radio => {
        radio.addEventListener('change', () => {
            if (totalAPagar) {
                totalAPagar.textContent = `Total a pagar: $${preciosPago[radio.value].toFixed(2)}`;
            }
        });
    });

    // ------------------------------------------------------------
    // Envío del formulario
    // ------------------------------------------------------------
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        msg.textContent = '';
        msg.className = 'form-msg';

        if (servicio === 'estimulacion' && edadAnios && edadMeses && edadHidden) {
            const totalMeses = (parseInt(edadAnios.value, 10) || 0) * 12 + (parseInt(edadMeses.value, 10) || 0);
            if (totalMeses < rango.min || totalMeses > rango.max) {
                msg.textContent = `${rango.texto} Coloca la edad correcta para continuar.`;
                msg.classList.add('error');
                return;
            }
            edadHidden.value = totalMeses;
        } else if (rango) {
            const edadInput = form.querySelector('input[name="edad"]');
            const valor = parseInt(edadInput.value, 10);
            if (isNaN(valor) || valor < rango.min || valor > rango.max) {
                msg.textContent = `${rango.texto} Coloca la edad correcta para continuar.`;
                msg.classList.add('error');
                return;
            }
        }

        if (!horarioIdInput.value) {
            msg.textContent = 'Elige una fecha y una hora en el calendario antes de enviar.';
            msg.classList.add('error');
            return;
        }

        const formData = new FormData(form);
        formData.set('accion', 'crear');
        formData.set('servicio', servicio);
        formData.set('horario_id', horarioIdInput.value);

        try {
            const resp = await fetch('solicitudes_api.php', { method: 'POST', body: formData });
            const data = await resp.json();

            if (data.error) {
                msg.textContent = data.error;
                msg.classList.add('error');
            } else {
                msg.textContent = '¡Solicitud enviada! Redirigiendo a tu página de pago...';
                msg.classList.add('exito');
                const boton = form.querySelector('button[type="submit"]');
                if (boton) boton.disabled = true;
                setTimeout(() => {
                    window.location.href = 'pago.php?id=' + data.solicitud_id;
                }, 1200);
            }
        } catch (err) {
            msg.textContent = 'Ocurrió un error al enviar tu reserva. Intenta de nuevo.';
            msg.classList.add('error');
        }
    });
});
