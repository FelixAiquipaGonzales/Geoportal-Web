// Boundary definition
var boundary = [-81.3899688720703, -18.4412956237793, -68.5886001586914, 0.0298568718135357];

// Map Initialization
var map = L.map('map', {
    center: [(boundary[1] + boundary[3]) / 2, (boundary[0] + boundary[2]) / 2],
    zoom: 6,
    zoomControl: false // We will add it manually to position it better if needed
});

// Add Zoom Control to top right
L.control.zoom({
    position: 'topright'
}).addTo(map);

// Base Layers
var baseLayers = {
    'Streets': L.tileLayer.provider('OpenStreetMap.Mapnik'),
    'OpenTopoMap': L.tileLayer.provider('OpenTopoMap'),
    'EsriWorldPhysical': L.tileLayer.provider('Esri.WorldPhysical'),
    'EsriWorldImagery': L.tileLayer.provider('Esri.WorldImagery')
};

// Set default base layer
baseLayers['Streets'].addTo(map);

// WMS Layers
var wmsLayers = [
    {
        name: "Departamentos",
        url: 'http://idesep.senamhi.gob.pe:80/geoserver/g_00_02/wms',
        layers: 'g_00_02:00_02_002_03_000_000_0000_00_00',
        group: "Carto Base",
        visible: false
    },
    {
        name: "Provincias",
        url: 'http://idesep.senamhi.gob.pe:80/geoserver/g_00_02/wms',
        layers: 'g_00_02:00_02_003_03_000_000_0000_00_00',
        group: "Carto Base",
        visible: false
    },
    {
        name: "UV-48 Hrs",
        url: 'http://idesep.senamhi.gob.pe:80/geoserver/g_03_04/wms',
        layers: 'g_03_04:03_04_001_03_001_513_0000_00_00',
        group: "Radiacion UV",
        visible: false
    },
    {
        name: "UV-72 Hrs",
        url: 'http://idesep.senamhi.gob.pe:80/geoserver/g_03_04/wms',
        layers: 'g_03_04:03_04_002_03_001_513_0000_00_00',
        group: "Radiacion UV",
        visible: false
    },
    {
        name: "Zonales",
        url: 'http://localhost/geoserver/carto_base/wms',
        layers: 'carto_base:dz',
        group: "Zonales Dir",
        visible: false
    }
];

// Store layer instances
var layerInstances = {};

// Scale Control
L.control.scale({
    position: 'bottomleft',
    metric: true,
    imperial: false,
    maxWidth: 200
}).addTo(map);

// MiniMap
var miniMapLayer = L.tileLayer.provider('OpenStreetMap.Mapnik');
var miniMap = new L.Control.MiniMap(miniMapLayer, {
    toggleDisplay: true,
    minimized: false,
    position: 'bottomright'
}).addTo(map);

// Mouse Coordinates
map.on('mousemove', function (e) {
    var lat = e.latlng.lat.toFixed(4);
    var lng = e.latlng.lng.toFixed(4);
    document.getElementById('coordinates-display').innerHTML = `Lat: ${lat} | Lon: ${lng} (WGS-84)`;
});

// Sidebar Logic
const sidebar = document.getElementById('sidebar');
const sidebarToggle = document.getElementById('sidebar-toggle');
const closeSidebar = document.getElementById('close-sidebar');

sidebarToggle.addEventListener('click', () => {
    sidebar.classList.add('active');
});

closeSidebar.addEventListener('click', () => {
    sidebar.classList.remove('active');
});

// Generate Base Layer Controls with Accordion
const baseLayersList = document.getElementById('base-layers-list');

// Crear accordion para mapas base
const baseAccordion = document.createElement('div');
baseAccordion.className = 'accordion-section';

const baseAccordionHeader = document.createElement('div');
baseAccordionHeader.className = 'accordion-header';
baseAccordionHeader.innerHTML = '<i class="fa-solid fa-map"></i> Mapas Base <i class="fa-solid fa-chevron-down accordion-icon"></i>';

const baseAccordionContent = document.createElement('div');
baseAccordionContent.className = 'accordion-content active';

Object.keys(baseLayers).forEach((name, index) => {
    const item = document.createElement('div');
    item.className = 'layer-item';

    const header = document.createElement('div');
    header.className = 'layer-header';

    const label = document.createElement('label');
    label.className = 'layer-label';

    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'base-layer';
    radio.checked = name === 'Streets'; // Default
    radio.addEventListener('change', () => {
        // Guardar referencias a las capas WMS activas
        const activeLayers = [];
        wmsLayers.forEach(layerConfig => {
            const layer = layerInstances[layerConfig.name];
            if (layer && map.hasLayer(layer)) {
                activeLayers.push(layer);
                map.removeLayer(layer);
            }
        });
        
        // Remove all base layers
        Object.values(baseLayers).forEach(layer => map.removeLayer(layer));
        
        // Add selected base layer
        baseLayers[name].addTo(map);
        
        // Re-agregar las capas WMS activas encima del nuevo mapa base
        activeLayers.forEach(layer => {
            layer.addTo(map);
            layer.bringToFront();
        });
        
        // Update MiniMap
        miniMap.changeLayer(L.tileLayer.provider(name === 'Streets' ? 'OpenStreetMap.Mapnik' : (name === 'OpenTopoMap' ? 'OpenTopoMap' : (name === 'EsriWorldPhysical' ? 'Esri.WorldPhysical' : 'Esri.WorldImagery'))));
    });

    label.appendChild(radio);
    label.appendChild(document.createTextNode(name));
    header.appendChild(label);
    item.appendChild(header);
    baseAccordionContent.appendChild(item);
});

baseAccordion.appendChild(baseAccordionHeader);
baseAccordion.appendChild(baseAccordionContent);
baseLayersList.appendChild(baseAccordion);

// Accordion toggle functionality for base layers
baseAccordionHeader.addEventListener('click', () => {
    baseAccordionContent.classList.toggle('active');
    baseAccordionHeader.classList.toggle('active');
});

// Generate Overlay Controls with Accordion
const overlayLayersList = document.getElementById('overlay-layers-list');
const legendContainer = document.getElementById('legend-container');

// Group layers
const groupedLayers = {};
wmsLayers.forEach(l => {
    if (!groupedLayers[l.group]) groupedLayers[l.group] = [];
    groupedLayers[l.group].push(l);
});

// Iconos para cada grupo
const groupIcons = {
    'Radiacion UV': 'fa-sun',
    'Carto Base': 'fa-layer-group',
    'Zonales Dir': 'fa-map-marked-alt'
};

Object.keys(groupedLayers).forEach((groupName, groupIndex) => {
    // Crear accordion para cada grupo
    const groupAccordion = document.createElement('div');
    groupAccordion.className = 'accordion-section';

    const groupAccordionHeader = document.createElement('div');
    groupAccordionHeader.className = 'accordion-header';
    const icon = groupIcons[groupName] || 'fa-layer-group';
    groupAccordionHeader.innerHTML = `<i class="fa-solid ${icon}"></i> ${groupName} <i class="fa-solid fa-chevron-down accordion-icon"></i>`;

    const groupAccordionContent = document.createElement('div');
    groupAccordionContent.className = 'accordion-content';
    // Abrir el primer grupo por defecto
    if (groupIndex === 0) {
        groupAccordionContent.classList.add('active');
        groupAccordionHeader.classList.add('active');
    }

    groupedLayers[groupName].forEach(layerConfig => {
        // Create WMS Layer instance
        const layer = L.tileLayer.wms(layerConfig.url, {
            layers: layerConfig.layers,
            format: 'image/png',
            transparent: true,
            tiled: true,
            opacity: 1.0
        });

        layerInstances[layerConfig.name] = layer;

        const item = document.createElement('div');
        item.className = 'layer-item';

        // Header (Checkbox + Name)
        const header = document.createElement('div');
        header.className = 'layer-header';

        const label = document.createElement('label');
        label.className = 'layer-label';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.addEventListener('change', (e) => {
            if (e.target.checked) {
                layer.addTo(map);
                updateLegend();
                updateMapCursor();
            } else {
                map.removeLayer(layer);
                updateLegend();
                updateMapCursor();
            }
        });

        label.appendChild(checkbox);
        label.appendChild(document.createTextNode(layerConfig.name));
        header.appendChild(label);

        // Controls (Opacity)
        const controls = document.createElement('div');
        controls.className = 'layer-controls';

        const opacityControl = document.createElement('div');
        opacityControl.className = 'opacity-control';

        const slider = document.createElement('input');
        slider.type = 'range';
        slider.min = 0;
        slider.max = 1;
        slider.step = 0.1;
        slider.value = 1;
        slider.className = 'opacity-slider';
        slider.addEventListener('input', (e) => {
            layer.setOpacity(e.target.value);
        });

        opacityControl.appendChild(document.createTextNode('Opacidad'));
        opacityControl.appendChild(slider);
        controls.appendChild(opacityControl);

        item.appendChild(header);
        item.appendChild(controls);
        groupAccordionContent.appendChild(item);
    });

    groupAccordion.appendChild(groupAccordionHeader);
    groupAccordion.appendChild(groupAccordionContent);
    overlayLayersList.appendChild(groupAccordion);

    // Accordion toggle functionality
    groupAccordionHeader.addEventListener('click', () => {
        groupAccordionContent.classList.toggle('active');
        groupAccordionHeader.classList.toggle('active');
    });
});

// Update Legend Function
function updateLegend() {
    legendContainer.innerHTML = '';
    let hasLegend = false;

    wmsLayers.forEach(layerConfig => {
        const layer = layerInstances[layerConfig.name];
        if (map.hasLayer(layer)) {
            hasLegend = true;
            const legendUrl = `${layerConfig.url}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetLegendGraphic&FORMAT=image/png&LAYER=${layerConfig.layers}`;

            const div = document.createElement('div');
            div.style.marginBottom = '15px';

            const title = document.createElement('strong');
            title.innerText = layerConfig.name;
            title.style.display = 'block';
            title.style.marginBottom = '5px';
            title.style.fontSize = '0.85rem';

            const img = document.createElement('img');
            img.src = legendUrl;
            img.className = 'legend-img';

            div.appendChild(title);
            div.appendChild(img);
            legendContainer.appendChild(div);
        }
    });

    if (!hasLegend) {
        legendContainer.innerHTML = '<p class="empty-legend">Active capas para ver la leyenda.</p>';
    }
}

// Update Map Cursor Function
function updateMapCursor() {
    const hasActiveLayers = wmsLayers.some(l => map.hasLayer(layerInstances[l.name]));
    const mapElement = document.getElementById('map');
    
    if (hasActiveLayers) {
        mapElement.classList.add('has-queryable-layers');
    } else {
        mapElement.classList.remove('has-queryable-layers');
    }
}

// GetFeatureInfo Implementation
map.on('click', function (e) {
    // We only query visible WMS layers
    const visibleLayers = wmsLayers.filter(l => map.hasLayer(layerInstances[l.name]));

    if (visibleLayers.length === 0) return;

    // Variable para controlar si se mostró el popup de carga
    let loadingPopup = null;
    
    // Mostrar popup de carga solo después de un pequeño delay
    // Si la respuesta es rápida, no se mostrará
    const loadingTimeout = setTimeout(() => {
        loadingPopup = L.popup()
            .setLatLng(e.latlng)
            .setContent('<div style="text-align:center;"><i class="fa-solid fa-spinner fa-spin"></i> Consultando datos...</div>')
            .openOn(map);
    }, 200);

    // Helper to convert horizontal table to vertical format
    const convertTableToVertical = (htmlText) => {
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlText, 'text/html');
        const tables = doc.querySelectorAll('table');
        
        tables.forEach(table => {
            const headers = Array.from(table.querySelectorAll('th')).map(th => th.textContent.trim());
            const rows = Array.from(table.querySelectorAll('tbody tr'));
            
            // Si la tabla tiene estructura típica, convertirla a vertical
            if (headers.length > 0 && rows.length > 0) {
                let verticalHTML = '<table class="vertical-table">';
                
                rows.forEach(row => {
                    const cells = Array.from(row.querySelectorAll('td'));
                    cells.forEach((cell, index) => {
                        if (headers[index]) {
                            verticalHTML += `
                                <tr>
                                    <th>${headers[index]}</th>
                                    <td>${cell.textContent.trim()}</td>
                                </tr>`;
                        }
                    });
                });
                
                verticalHTML += '</table>';
                table.outerHTML = verticalHTML;
            }
        });
        
        return doc.body.innerHTML;
    };

    // Helper to fetch info
    const fetchInfo = async (layerConfig) => {
        const layer = layerInstances[layerConfig.name];
        const url = getFeatureInfoUrl(map, layer, e.latlng, {
            'info_format': 'text/html'
        });

        console.log(`Requesting GFI for ${layerConfig.name}:`, url);

        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

            const text = await response.text();

            // Validación más estricta: verificar que hay contenido útil
            const parser = new DOMParser();
            const doc = parser.parseFromString(text, 'text/html');
            const tables = doc.querySelectorAll('table');
            
            // Verificar que hay al menos una tabla con contenido
            let hasValidData = false;
            tables.forEach(table => {
                const rows = table.querySelectorAll('tbody tr');
                if (rows.length > 0) {
                    // Verificar que al menos una fila tiene datos (no vacía)
                    rows.forEach(row => {
                        const cells = row.querySelectorAll('td');
                        cells.forEach(cell => {
                            if (cell.textContent.trim() !== '') {
                                hasValidData = true;
                            }
                        });
                    });
                }
            });

            // Solo procesar si hay datos válidos
            if (hasValidData && text.length > 50) {
                const verticalContent = convertTableToVertical(text);
                
                // Verificar que después de la conversión aún hay contenido
                if (verticalContent.trim().length > 0) {
                    return `<div class="layer-info-block">
                                <h5>${layerConfig.name}</h5>
                                <div class="popup-data">${verticalContent}</div>
                            </div>`;
                }
            }
        } catch (err) {
            console.error(`Error fetching GFI for ${layerConfig.name}:`, err);
        }
        return '';
    };

    Promise.all(visibleLayers.map(fetchInfo)).then(results => {
        // Cancelar el timeout del popup de carga si aún no se ha mostrado
        clearTimeout(loadingTimeout);
        
        // Cerrar el popup de carga si se mostró
        if (loadingPopup) {
            map.closePopup(loadingPopup);
        }
        
        // Filter out empty results
        const validResults = results.filter(r => r !== '');

        if (validResults.length > 0) {
            const finalContent = `<div class="popup-scroll-container">${validResults.join('<hr class="popup-divider">')}</div>`;
            const popup = L.popup()
                .setLatLng(e.latlng)
                .setContent(finalContent)
                .openOn(map);
        }
        // Si no hay resultados, no mostrar ningún popup
    });
});

function getFeatureInfoUrl(map, layer, latlng, params) {
    var point = map.latLngToContainerPoint(latlng, map.getZoom()),
        size = map.getSize(),

        // We use the map bounds in EPSG:4326 for simplicity if the server supports it.
        // Most WMS 1.1.1 servers support EPSG:4326.
        bounds = map.getBounds().toBBoxString(); // returns minx,miny,maxx,maxy

    var defaultParams = {
        request: 'GetFeatureInfo',
        service: 'WMS',
        srs: 'EPSG:4326',
        styles: '',
        version: layer.wmsParams.version,
        format: layer.wmsParams.format,
        bbox: bounds,
        height: size.y,
        width: size.x,
        layers: layer.wmsParams.layers,
        query_layers: layer.wmsParams.layers,
        info_format: 'text/html'
    };

    params = L.Util.extend(defaultParams, params || {});

    params[params.version === '1.3.0' ? 'i' : 'x'] = Math.round(point.x);
    params[params.version === '1.3.0' ? 'j' : 'y'] = Math.round(point.y);

    // Handle WMS 1.3.0 axis order for EPSG:4326 (Lat, Lon)
    if (params.version === '1.3.0' && params.srs === 'EPSG:4326') {
        var b = map.getBounds();
        // miny,minx,maxy,maxx
        params.bbox = b.getSouth() + "," + b.getWest() + "," + b.getNorth() + "," + b.getEast();
    }

    return layer._url + L.Util.getParamString(params, layer._url, true);
}
