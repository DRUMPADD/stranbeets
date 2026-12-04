// =================================
// CONFIGURACION THINGSPEAK
// =================================

const CHANNEL_ID = "3604044";

// Si el canal es publico, deja esto vacio.
// Para canal privado, coloca tu Read API Key.
const READ_API_KEY = "LXSD8L6LSU6LM7NE";

// =================================
// MAPA GPS
// =================================

const mapa = L.map('map').setView([20.53, -97.46], 14);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
}).addTo(mapa);

let marcador = null;

// =================================
// GRAFICA
// =================================

const grafica = new Chart(
    document.getElementById('grafica'),
    {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Humedad del suelo (%)',
                data: [],
                borderColor: '#16804a',
                backgroundColor: 'rgba(22,128,74,0.15)',
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    min: 0,
                    max: 100
                }
            }
        }
    }
);

// =================================
// LEER THINGSPEAK
// =================================

async function cargarDatos() {

    const estado = document.getElementById('estado');

    estado.textContent = 'Consultando datos...';

    try {

        let url =
            'https://api.thingspeak.com/channels/' + CHANNEL_ID + '/feeds.json?results=30';

        if (READ_API_KEY) {
            url += '&api_key=' + READ_API_KEY;
        }

        const respuesta = await fetch(url);

        if (!respuesta.ok) {
            throw new Error('Error HTTP ' + respuesta.status);
        }

        const datos = await respuesta.json();

        if (!datos.feeds || datos.feeds.length === 0) {
            throw new Error('Todavia no hay mediciones');
        }

        const ultimo = datos.feeds[datos.feeds.length - 1];

        // Mostrar sensores

        document.getElementById('suelo').textContent =
            ultimo.field1 !== null ? ultimo.field1 + ' %' : '-- %';

        document.getElementById('humedad').textContent =
            ultimo.field3 !== null ? ultimo.field3 + ' %' : '-- %';

        document.getElementById('temperatura').textContent =
            ultimo.field4 !== null ? ultimo.field4 + ' °C' : '-- °C';

        document.getElementById('gas').textContent =
            ultimo.field5 !== null ? ultimo.field5 : '--';

        document.getElementById('fecha').textContent =
            new Date(ultimo.created_at).toLocaleString('es-MX');

        // GPS

        const lat = Number(ultimo.field6);
        const lon = Number(ultimo.field7);

        if (
            ultimo.field6 && ultimo.field7 &&
            Number.isFinite(lat) && Number.isFinite(lon) &&
            Math.abs(lat) <= 90 && Math.abs(lon) <= 180 &&
            !(lat === 0 && lon === 0)
        ) {

            document.getElementById('latitud').textContent =
                lat.toFixed(6);

            document.getElementById('longitud').textContent =
                lon.toFixed(6);

            if (marcador) {
                marcador.setLatLng([lat, lon]);
            } else {
                marcador = L.marker([lat, lon]).addTo(mapa);
            }

            marcador.bindPopup('AGROBEEST - Ultima ubicacion');
            mapa.setView([lat, lon], 16);
        }

        // Grafica historica

        const feeds = datos.feeds;

        grafica.data.labels = feeds.map(f =>
            new Date(f.created_at).toLocaleTimeString('es-MX')
        );

        grafica.data.datasets[0].data = feeds.map(f =>
            f.field1 === null ? null : Number(f.field1)
        );

        grafica.update();

        estado.textContent = 'Datos recibidos correctamente';

    } catch (error) {

        estado.textContent = 'Error: ' + error.message;

        console.error(error);
    }
}

// Actualizar cada 20 segundos

cargarDatos();
setInterval(cargarDatos, 20000);