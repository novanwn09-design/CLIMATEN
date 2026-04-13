// ======================== MODO TESTEO ========================
let MODO_TEST = true;  // Cambia a false para usar fechas reales
let fechaSimulada = null;

function obtenerFechaActual() {
    if (!MODO_TEST) {
        return new Date().toISOString().slice(0,10);
    }
    if (fechaSimulada === null) {
        fechaSimulada = new Date();
    }
    return fechaSimulada.toISOString().slice(0,10);
}

function incrementarFechaTest() {
    if (!MODO_TEST) return;
    fechaSimulada.setDate(fechaSimulada.getDate() + 1);
}

// ======================== INICIALIZACIÓN ========================
const sintomasLista = [
    "Bochornos", "Insomnio", "Fatiga", "Cambios de humor",
    "Sequedad vaginal", "Dolores musculares", "Irregularidad menstrual"
];

let registroHoy = { bienestar: null, sintomas: {} };
let charts = { sintomas: null, bienestar: null };

// ======================== PERFIL ========================
function cargarPerfil() {
    const perfil = JSON.parse(localStorage.getItem("climaten_perfil") || "null");
    if (perfil && perfil.nombre) {
        document.getElementById("perfil-contenido").style.display = "none";
        document.getElementById("perfil-minimizado").style.display = "flex";
        document.getElementById("minimizar-perfil").style.display = "block";
        document.getElementById("resumen-perfil").innerHTML = `${perfil.nombre}, ${perfil.edad} años · FSH: ${perfil.fsh === "positivo" ? "Positiva" : perfil.fsh === "negativo" ? "Negativa" : "Pendiente"}`;
        document.getElementById("nombre-usuario").innerText = perfil.nombre;
        document.getElementById("nombre-plan").innerText = perfil.nombre;
        document.getElementById("saludo-personal").innerHTML = `Hola ${perfil.nombre} · Acompañamiento en tu transición`;
        
        if (MODO_TEST) {
            const testIndicator = document.createElement("div");
            testIndicator.id = "test-indicator";
            testIndicator.style.position = "fixed";
            testIndicator.style.bottom = "10px";
            testIndicator.style.right = "10px";
            testIndicator.style.backgroundColor = "#EB347A";
            testIndicator.style.color = "white";
            testIndicator.style.padding = "4px 12px";
            testIndicator.style.borderRadius = "20px";
            testIndicator.style.fontSize = "0.7rem";
            testIndicator.style.zIndex = "999";
            testIndicator.innerText = "🧪 MODO TEST · Cada guardado = día nuevo";
            document.body.appendChild(testIndicator);
        }
        return true;
    }
    return false;
}

function guardarPerfil() {
    const nombre = document.getElementById("nombre").value.trim();
    if (!nombre) { alert("Cuéntanos cómo quieres que te llamemos"); return false; }
    const edad = document.getElementById("edad").value;
    const menstruacion = document.getElementById("ultima-menstruacion").value;
    const fsh = document.querySelector('input[name="fsh"]:checked')?.value;
    if (!edad || !menstruacion || !fsh) { alert("Completa todos los datos"); return false; }
    const perfil = { nombre, edad, menstruacion, fsh };
    localStorage.setItem("climaten_perfil", JSON.stringify(perfil));
    
    if (MODO_TEST) {
        localStorage.removeItem("climaten_dias");
        fechaSimulada = new Date();
        registroHoy = { bienestar: null, sintomas: {} };
    }
    
    location.reload();
    return true;
}

function minimizarPerfil() {
    document.getElementById("perfil-contenido").style.display = "none";
    document.getElementById("perfil-minimizado").style.display = "flex";
    document.getElementById("minimizar-perfil").style.display = "block";
}

function editarPerfil() {
    localStorage.removeItem("climaten_perfil");
    if (MODO_TEST) localStorage.removeItem("climaten_dias");
    location.reload();
}

// ======================== RENDERIZAR SÍNTOMAS (CORREGIDO) ========================
function renderizarSintomas() {
    const grid = document.getElementById("sintomas-grid");
    if (!grid) return;
    grid.innerHTML = "";
    
    sintomasLista.forEach(sintoma => {
        // Asegurar que existe valor (0 por defecto)
        if (registroHoy.sintomas[sintoma] === undefined) {
            registroHoy.sintomas[sintoma] = 0;
        }
        
        const intensidadActual = registroHoy.sintomas[sintoma];
        const intensidadTexto = ["◉ Leve", "◉◉ Moderado", "◉◉◉ Intenso"][intensidadActual];
        const div = document.createElement("div");
        div.className = `sintoma-item ${intensidadActual > 0 ? "seleccionado" : ""}`;
        div.innerHTML = `${sintoma} <span class="intensidad">${intensidadTexto}</span>`;
        
        div.addEventListener("click", (e) => {
            e.stopPropagation();
            // Ciclar: 0 -> 1 -> 2 -> 0
            let nueva = (intensidadActual + 1) % 3;
            registroHoy.sintomas[sintoma] = nueva;
            renderizarSintomas(); // Re-renderizar
        });
        
        grid.appendChild(div);
    });
}

// ======================== GUARDADO (CORREGIDO: limpia y avanza) ========================
function guardarRegistroHoy() {
    const fecha = obtenerFechaActual();
    const almacen = JSON.parse(localStorage.getItem("climaten_dias") || "{}");
    
    // Verificar si hay datos para guardar
    const tieneBienestar = registroHoy.bienestar !== null;
    const tieneSintomas = Object.values(registroHoy.sintomas).some(v => v > 0);
    
    if (!tieneBienestar && !tieneSintomas) {
        mostrarToast("⚠️ Registra al menos un síntoma o tu bienestar", "#A98FBC");
        return;
    }
    
    // Guardar copia actual
    almacen[fecha] = {
        bienestar: registroHoy.bienestar,
        sintomas: { ...registroHoy.sintomas }
    };
    localStorage.setItem("climaten_dias", JSON.stringify(almacen));
    
    mostrarToast(`✓ Guardado: ${fecha}`, "#672F8F");
    
    // LIMPIAR registro actual para el siguiente día
    registroHoy = { bienestar: null, sintomas: {} };
    
    // Inicializar todos los síntomas en 0 para el nuevo día
    sintomasLista.forEach(sintoma => {
        registroHoy.sintomas[sintoma] = 0;
    });
    
    // Avanzar fecha en modo test
    if (MODO_TEST) {
        incrementarFechaTest();
        const nuevaFecha = obtenerFechaActual();
        mostrarToast(`📅 Nuevo día: ${nuevaFecha}`, "#E2548B");
        
        // Actualizar indicador visual
        const indicator = document.getElementById("test-indicator");
        if (indicator) {
            indicator.innerText = `🧪 TEST · Día actual: ${nuevaFecha}`;
        }
    }
    
    // Actualizar toda la interfaz
    actualizarUIDesdeRegistro();
    actualizarFraseInteligente();
    actualizarPlanBienestar();
    actualizarGraficas();
}

function mostrarToast(mensaje, color) {
    const toast = document.createElement("div");
    toast.innerText = mensaje;
    toast.style.position = "fixed";
    toast.style.bottom = "20px";
    toast.style.left = "50%";
    toast.style.transform = "translateX(-50%)";
    toast.style.backgroundColor = color;
    toast.style.color = "white";
    toast.style.padding = "10px 20px";
    toast.style.borderRadius = "40px";
    toast.style.fontSize = "0.85rem";
    toast.style.zIndex = "999";
    toast.style.fontWeight = "500";
    toast.style.boxShadow = "0 4px 12px rgba(0,0,0,0.2)";
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 2000);
}

function actualizarUIDesdeRegistro() {
    // Resetear botones de bienestar visualmente
    document.querySelectorAll(".emoji-btn").forEach(btn => {
        btn.style.background = "";
        if (btn.dataset.bienestar === registroHoy.bienestar) {
            btn.style.background = "#DD7FA8";
        }
    });
    renderizarSintomas();
}

// ======================== FRASE INTELIGENTE ========================
function obtenerSintomaFrecuenteCuandoMal() {
    const almacen = JSON.parse(localStorage.getItem("climaten_dias") || "{}");
    let conteo = {};
    for (let [fecha, reg] of Object.entries(almacen)) {
        if (reg.bienestar === "mal" && reg.sintomas) {
            for (let [sint, inten] of Object.entries(reg.sintomas)) {
                if (inten >= 1) conteo[sint] = (conteo[sint] || 0) + 1;
            }
        }
    }
    let maxSint = null, maxVal = 0;
    for (let [sint, val] of Object.entries(conteo)) if (val > maxVal) { maxVal = val; maxSint = sint; }
    return maxSint;
}

function actualizarFraseInteligente() {
    const perfil = JSON.parse(localStorage.getItem("climaten_perfil") || "{}");
    const nombre = perfil.nombre || "amiga";
    const sintomaTop = obtenerSintomaFrecuenteCuandoMal();
    const fraseDiv = document.getElementById("frase-bienestar");
    if (sintomaTop && registroHoy.bienestar === "mal") {
        fraseDiv.innerHTML = `✨ ${nombre}, los días que estás “Mal”, el síntoma más frecuente es <strong>${sintomaTop}</strong>. No estás sola.`;
    } else if (sintomaTop) {
        fraseDiv.innerHTML = `📊 ${nombre}, en días difíciles suele aparecer ${sintomaTop}. ¿Te identificas?`;
    } else {
        const totalDias = Object.keys(JSON.parse(localStorage.getItem("climaten_dias") || "{}")).length;
        if (totalDias > 0) {
            fraseDiv.innerHTML = `💜 ${nombre}, ya tienes ${totalDias} días registrados. Sigue así, los patrones aparecerán.`;
        } else {
            fraseDiv.innerHTML = `💜 ${nombre}, registra cómo te sientes. Con el tiempo verás tus patrones.`;
        }
    }
}

// ======================== PLAN DE BIENESTAR ========================
function obtenerSintomaTopUltimosDias(dias = 7) {
    const almacen = JSON.parse(localStorage.getItem("climaten_dias") || "{}");
    const fechas = Object.keys(almacen).sort().reverse().slice(0, dias);
    let conteo = {};
    for (let fecha of fechas) {
        const reg = almacen[fecha];
        if (reg && reg.sintomas) {
            for (let [sint, inten] of Object.entries(reg.sintomas)) {
                if (inten >= 1) conteo[sint] = (conteo[sint] || 0) + 1;
            }
        }
    }
    let maxSint = null, maxVal = 0;
    for (let [sint, val] of Object.entries(conteo)) if (val > maxVal) { maxVal = val; maxSint = sint; }
    return maxSint;
}

function planPorSintoma(sintoma) {
    const planes = {
        "Bochornos": "💧 Toma agua fresca. Compresa en la nuca. Respira lento 1 minuto.",
        "Insomnio": "🌙 Respiración 4-7-8: inhala 4s, retén 7s, exhala 8s. 4 veces.",
        "Fatiga": "🚶 Camina 2 minutos dentro de casa. Movimiento mínimo.",
        "Cambios de humor": "📝 Escribe: 'Hoy me siento ______ porque ______'. Solo para ti.",
        "Sequedad vaginal": "💧 Bebe agua ahora. Programa recordatorio en 3 horas.",
        "Dolores musculares": "🧘 Estiramiento suave de cuello y espalda: 3x10 segundos.",
        "Irregularidad menstrual": "📅 Anota fecha de último sangrado. Guárdalo para tu médico."
    };
    return planes[sintoma] || "🌿 Siéntate 3 minutos en silencio. Tu cuerpo está trabajando.";
}

function actualizarPlanBienestar() {
    const perfil = JSON.parse(localStorage.getItem("climaten_perfil") || "{}");
    const nombre = perfil.nombre || "amiga";
    const sintomaTop = obtenerSintomaTopUltimosDias(7);
    const planDiv = document.getElementById("plan-contenido");
    if (sintomaTop) {
        planDiv.innerHTML = `<strong>🔁 ${nombre}, tu síntoma más repetido esta semana: ${sintomaTop}</strong><br><br>✨ Acción de 3 minutos:<br>${planPorSintoma(sintomaTop)}`;
    } else {
        const totalDias = Object.keys(JSON.parse(localStorage.getItem("climaten_dias") || "{}")).length;
        if (totalDias >= 3) {
            planDiv.innerHTML = `⭐ ${nombre}, ya tienes ${totalDias} días. Sigue registrando para ver tu patrón principal.`;
        } else {
            planDiv.innerHTML = `⭐ ${nombre}, registra al menos 3 días diferentes para recibir un plan personalizado.`;
        }
    }
}

// ======================== GRÁFICAS (CORREGIDAS) ========================
function obtenerFechasUltimosDias(dias = 7) {
    let fechas = [];
    for (let i = dias - 1; i >= 0; i--) {
        let d = new Date();
        d.setDate(d.getDate() - i);
        fechas.push(d.toISOString().slice(0,10));
    }
    return fechas;
}

function dibujarGraficaSintomas() {
    const ctx = document.getElementById('graficaSintomas')?.getContext('2d');
    if (!ctx) return;
    if (charts.sintomas) charts.sintomas.destroy();
    
    const almacen = JSON.parse(localStorage.getItem("climaten_dias") || "{}");
    const fechas = obtenerFechasUltimosDias(7);
    const etiquetas = fechas.map(d => d.slice(5,10));
    
    const datasets = sintomasLista.map((sint, idx) => {
        const colores = ['#E2548B', '#672F8F', '#A98FBC', '#DD7FA8', '#B72E84', '#C6A4C5', '#875DA1'];
        const data = fechas.map(fecha => {
            const registro = almacen[fecha];
            return registro?.sintomas?.[sint] ?? null;
        });
        return {
            label: sint,
            data: data,
            borderColor: colores[idx],
            backgroundColor: colores[idx] + '20',
            borderWidth: 2,
            tension: 0.2,
            fill: false,
            pointRadius: 4,
            pointHoverRadius: 6
        };
    });
    
    charts.sintomas = new Chart(ctx, {
        type: 'line',
        data: { labels: etiquetas, datasets: datasets },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            scales: {
                y: { 
                    min: 0, 
                    max: 2, 
                    ticks: { 
                        stepSize: 1,
                        callback: (val) => ['Leve', 'Moderado', 'Intenso'][val]
                    },
                    title: { display: true, text: 'Intensidad' }
                }
            },
            plugins: { 
                legend: { position: 'bottom', labels: { font: { size: 9 } } },
                tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${['Leve', 'Moderado', 'Intenso'][ctx.raw]}` } }
            }
        }
    });
}

function dibujarGraficaBienestar() {
    const ctx = document.getElementById('graficaBienestar')?.getContext('2d');
    if (!ctx) return;
    if (charts.bienestar) charts.bienestar.destroy();
    
    const almacen = JSON.parse(localStorage.getItem("climaten_dias") || "{}");
    const fechas = obtenerFechasUltimosDias(7);
    const etiquetas = fechas.map(d => d.slice(5,10));
    const valores = fechas.map(fecha => {
        const b = almacen[fecha]?.bienestar;
        return b === "bien" ? 2 : b === "regular" ? 1 : b === "mal" ? 0 : null;
    });
    
    // Calcular tendencia
    let mensaje = "⚖️ Registra más días para ver tu tendencia.";
    const valoresValidos = valores.filter(v => v !== null);
    if (valoresValidos.length >= 4) {
        const primeros = valores.slice(0,3).filter(v => v !== null);
        const ultimos = valores.slice(4,7).filter(v => v !== null);
        if (primeros.length && ultimos.length) {
            const promPrimero = primeros.reduce((a,b) => a+b, 0) / primeros.length;
            const promUltimo = ultimos.reduce((a,b) => a+b, 0) / ultimos.length;
            if (promUltimo > promPrimero + 0.3) mensaje = "📈 ¡Tu bienestar general está mejorando! 💜";
            else if (promUltimo < promPrimero - 0.3) mensaje = "📉 Tu bienestar ha bajado. Revisa tu plan de 3 minutos.";
            else mensaje = "⚖️ Tu bienestar se mantiene estable. ¡Sigue así!";
        }
    }
    document.getElementById("frase-tendencia").innerHTML = mensaje;
    
    charts.bienestar = new Chart(ctx, {
        type: 'line',
        data: {
            labels: etiquetas,
            datasets: [{
                label: 'Bienestar general',
                data: valores,
                borderColor: '#E2548B',
                backgroundColor: '#E2548B20',
                borderWidth: 3,
                pointRadius: 6,
                pointBackgroundColor: '#672F8F',
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: { 
                    min: 0, 
                    max: 2, 
                    ticks: { 
                        stepSize: 1, 
                        callback: (val) => ['😣 Mal', '😐 Regular', '😊 Bien'][val] 
                    } 
                }
            },
            plugins: {
                tooltip: { callbacks: { label: (ctx) => ['Mal', 'Regular', 'Bien'][ctx.raw] } }
            }
        }
    });
}

function actualizarGraficas() { 
    dibujarGraficaSintomas(); 
    dibujarGraficaBienestar(); 
}

// ======================== REPORTE IMPRIMIBLE ========================
function generarReporte() {
    const perfil = JSON.parse(localStorage.getItem("climaten_perfil") || "{}");
    const almacen = JSON.parse(localStorage.getItem("climaten_dias") || "{}");
    const fechas = Object.keys(almacen).sort().reverse().slice(0, 14);
    
    let texto = `CLIMATEN · REPORTE PARA MÉDICO\n\n`;
    texto += `Nombre: ${perfil.nombre || "No registrado"}\n`;
    texto += `Edad: ${perfil.edad || "—"}\n`;
    texto += `FSH: ${perfil.fsh === "positivo" ? "Positiva" : perfil.fsh === "negativo" ? "Negativa" : "Pendiente"}\n`;
    texto += `Última menstruación: ${perfil.menstruacion || "—"}\n`;
    texto += `\n--- REGISTROS ---\n`;
    
    for (let fecha of fechas) {
        const reg = almacen[fecha];
        texto += `\n${fecha}: `;
        if (reg) {
            texto += `Bienestar: ${reg.bienestar || "?"} | `;
            const sintActivos = Object.entries(reg.sintomas || {})
                .filter(([_, v]) => v > 0)
                .map(([k, v]) => `${k}(${["leve","mod","intenso"][v]})`)
                .join(", ");
            texto += sintActivos || "Sin síntomas";
        }
    }
    
    texto += `\n\nSíntoma más frecuente última semana: ${obtenerSintomaTopUltimosDias(7) || "Sin datos"}`;
    texto += `\n\nFirma del médico: ___________________________`;
    
    const div = document.getElementById("reporte-contenido");
    div.innerText = texto;
    div.classList.add("reporte-visible");
    div.classList.remove("reporte-oculto");
    
    if (confirm("¿Imprimir este reporte?")) window.print();
}

// ======================== EVENTOS ========================
function setupEventos() {
    document.getElementById("guardar-perfil")?.addEventListener("click", guardarPerfil);
    document.getElementById("minimizar-perfil")?.addEventListener("click", minimizarPerfil);
    document.getElementById("editar-perfil")?.addEventListener("click", editarPerfil);
    document.getElementById("guardar-dia")?.addEventListener("click", guardarRegistroHoy);
    document.getElementById("generar-reporte")?.addEventListener("click", generarReporte);
    
    document.querySelectorAll(".emoji-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            registroHoy.bienestar = btn.dataset.bienestar;
            actualizarUIDesdeRegistro();
        });
    });
    
    document.querySelectorAll(".encuesta-opcion").forEach(btn => {
        btn.addEventListener("click", () => {
            localStorage.setItem("climaten_encuesta", JSON.stringify({ respuesta: btn.dataset.encuesta, fecha: new Date() }));
            const gracias = document.getElementById("gracias-encuesta");
            gracias.style.display = "block";
            setTimeout(() => gracias.style.display = "none", 3000);
        });
    });
}

// ======================== INICIALIZACIÓN ========================
function init() {
    setupEventos();
    
    // Inicializar síntomas en 0
    sintomasLista.forEach(sintoma => {
        if (registroHoy.sintomas[sintoma] === undefined) {
            registroHoy.sintomas[sintoma] = 0;
        }
    });
    
    if (!cargarPerfil()) {
        document.getElementById("perfil-contenido").style.display = "block";
    }
    
    actualizarUIDesdeRegistro();
    setTimeout(() => { 
        actualizarGraficas(); 
        actualizarPlanBienestar();
        actualizarFraseInteligente();
    }, 100);
}

init();