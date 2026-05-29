document.addEventListener('DOMContentLoaded', () => {
    const APP_SCRIPT_URL_KEY = 'caja_app_script_url';
    let SCRIPT_URL = localStorage.getItem(APP_SCRIPT_URL_KEY);
    
    // Elementos Base
    const modal = document.getElementById('config-modal');
    const inputUrl = document.getElementById('script-url');
    const btnSaveUrl = document.getElementById('btn-save-url');
    const btnConfig = document.getElementById('btn-config');
    
    const viewRegistrar = document.getElementById('view-registrar');
    const viewHistorial = document.getElementById('view-historial');
    const tabRegistrar = document.getElementById('tab-registrar');
    const tabHistorial = document.getElementById('tab-historial');
    
    // Formulario
    const form = document.getElementById('movimiento-form');
    const inputConcepto = document.getElementById('concepto');
    const inputMonto = document.getElementById('monto');
    const btnSubmit = document.getElementById('btn-submit');
    const successMessage = document.getElementById('success-message');
    const btnNewRecord = document.getElementById('btn-new-record');
    
    // Historial
    const movimientosList = document.getElementById('movimientos-list');
    const btnRefresh = document.getElementById('btn-refresh');

    // --- NUEVO: LÓGICA DE BOTONES DE TIPO ---
    const btnSelectIngreso = document.getElementById('btn-select-ingreso');
    const btnSelectSalida = document.getElementById('btn-select-salida');
    const inputTipoOculto = document.getElementById('tipo-movimiento');

    function seleccionarTipo(tipo) {
        inputTipoOculto.value = tipo;
        
        if (tipo === 'Ingreso') {
            btnSelectIngreso.classList.add('active');
            btnSelectSalida.classList.remove('active');
        } else {
            btnSelectSalida.classList.add('active');
            btnSelectIngreso.classList.remove('active');
        }
    }

    btnSelectIngreso.addEventListener('click', () => seleccionarTipo('Ingreso'));
    btnSelectSalida.addEventListener('click', () => seleccionarTipo('Salida'));
    // ----------------------------------------

    // Inicialización URL
    if (!SCRIPT_URL) {
        modal.classList.add('active');
    }

    btnSaveUrl.addEventListener('click', () => {
        const url = inputUrl.value.trim();
        if (url) {
            SCRIPT_URL = url;
            localStorage.setItem(APP_SCRIPT_URL_KEY, url);
            modal.classList.remove('active');
        }
    });

    btnConfig.addEventListener('click', () => {
        inputUrl.value = SCRIPT_URL || '';
        modal.classList.add('active');
    });

    // Enviar Formulario
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!SCRIPT_URL) {
            alert('Primero configura la URL del script.');
            return modal.classList.add('active');
        }

        const data = {
            accion: 'registrar_movimiento',
            tipo: inputTipoOculto.value, // Toma el valor del campo oculto
            concepto: inputConcepto.value.trim(),
            monto: parseFloat(inputMonto.value)
        };

        const originalBtnText = btnSubmit.innerHTML;
        btnSubmit.disabled = true;
        btnSubmit.innerHTML = '<div class="spinner" style="width:20px;height:20px;margin:0;border-width:2px"></div>';

        try {
            await fetch(SCRIPT_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
            
            form.style.display = 'none';
            successMessage.style.display = 'block';

        } catch (error) {
            console.error('Error:', error);
            alert('Hubo un error al registrar el movimiento.');
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.innerHTML = originalBtnText;
        }
    });

    // Botón para registrar otro
    btnNewRecord.addEventListener('click', () => {
        successMessage.style.display = 'none';
        form.style.display = 'block';
        inputConcepto.value = '';
        inputMonto.value = '';
        seleccionarTipo('Ingreso'); // Resetea a Ingreso por defecto
        inputConcepto.focus();
    });

    // Navegación de pestañas
    tabRegistrar.addEventListener('click', () => {
        tabRegistrar.classList.add('active');
        tabHistorial.classList.remove('active');
        viewRegistrar.style.display = 'block';
        viewHistorial.style.display = 'none';
    });

    tabHistorial.addEventListener('click', () => {
        tabHistorial.classList.add('active');
        tabRegistrar.classList.remove('active');
        viewHistorial.style.display = 'block';
        viewRegistrar.style.display = 'none';
        loadHistorial();
    });

    // Cargar Historial
    async function loadHistorial() {
        if (!SCRIPT_URL) return;
        
        try {
            movimientosList.innerHTML = '<div class="loader" style="padding: 20px 0;"><div class="spinner"></div><p>Cargando movimientos...</p></div>';
            
            const response = await fetch(SCRIPT_URL);
            const result = await response.json();
            
            if (result.status === 'success') {
                renderHistorial(result.data);
            } else {
                throw new Error(result.error);
            }
        } catch (error) {
            console.error('Error:', error);
            movimientosList.innerHTML = `<p style="color: var(--danger); text-align: center;">Error al cargar el historial.</p>`;
        }
    }

    function renderHistorial(movimientos) {
        movimientosList.innerHTML = '';
        if (movimientos.length === 0) {
            movimientosList.innerHTML = '<p style="text-align: center; color: var(--text-muted); padding: 20px;">No hay movimientos registrados.</p>';
            return;
        }

        movimientos.forEach(m => {
            const isIngreso = m['Tipo'] === 'Ingreso';
            const card = document.createElement('div');
            card.className = 'product-card';
            card.style.marginBottom = '12px';
            card.style.borderLeft = `4px solid ${isIngreso ? 'var(--success)' : 'var(--danger)'}`;
            
            card.innerHTML = `
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div>
                        <strong style="font-size: 16px;">${m['Concepto']}</strong>
                        <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">${m['Fecha y Hora']}</div>
                    </div>
                    <div style="text-align: right;">
                        <div style="font-size: 16px; font-weight: 700; color: ${isIngreso ? 'var(--success)' : 'var(--danger)'};">
                            ${isIngreso ? '+' : '-'} S/ ${parseFloat(m['Monto']).toFixed(2)}
                        </div>
                        <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;">${m['Tipo']}</div>
                    </div>
                </div>
            `;
            movimientosList.appendChild(card);
        });
    }

    btnRefresh.addEventListener('click', loadHistorial);
});