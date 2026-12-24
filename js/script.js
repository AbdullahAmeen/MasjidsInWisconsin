// Initiate the leaflet map and set the main view.
var map = L.map('map').setView([43.0672, -89.4211], 11);

// Add the til layer or a base map layer.
var googleSat = L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',{
    minZoom:2,
    maxZoom: 20,
    subdomains:['mt0','mt1','mt2','mt3'],
    attribution:'Data Source: <a href="https://www.google.com/maps" target="_blank" rel="noopener">Google Map</a>' }).addTo(map);

var openStreetMap = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    minZoom: 2,
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: 'Data Source: &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
});

var esriStreets = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    minZoom: 2,
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: 'Data Source: <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>, HERE, Garmin, USGS, OpenStreetMap contributors'
});

var esriImagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    minZoom: 2,
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: 'Data Source: <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>, Maxar, Earthstar Geographics, GIS User Community'
});

map.attributionControl.addAttribution('Mapped By: Abdullah Ameen');

    var masjid = new L.Icon({iconUrl:'img/Masjid.png',
    iconSize: [72, 55],
    popupAnchor: [0, -22],

});

// Add the GeoJason file and read the popup function (masjidata)
var geojason = L.geoJSON(masjidsinwisconsin, {
    onEachFeature:masjidata,
}).addTo(map);


// Add the popup using a function
function masjidata(feature, layer){
    layer.bindPopup("<p class = 'header'>" + feature.properties.MasjidName + "</p>" + 
    "<span class='headings'>Address : </span>" + feature.properties.Address + "<br>"
    + "<a class='directions' target='_blank' rel='noopener' href='https://www.google.com/maps/dir/?api=1&destination="
    + encodeURIComponent(feature.properties.MasjidName + ", " + feature.properties.Address) + "'>Get directions</a><br>"
    + "<span class='headings'>Contact : </span>" + "<a class='phone' href='tel:" + feature.properties.Contact.replace(/[^0-9+]/g, "") + "'>"
    + feature.properties.Contact + "</a><br>"
     + "<span class='headings'>Prayer Time: </span>" + feature.properties.Prayertime + "<br>"
     + "<span class='imagemasjid'></span>" + feature.properties.Image 
     );
//Set the custom Icone for masjids
     layer.setIcon(masjid);
};


  L.Control.textbox = L.Control.extend({
		onAdd: function(map) {
			
		var text = L.DomUtil.create('div');
		text.id = "info_text";
		text.innerHTML = "<span>Masjids or Islamic Centers in Wisconsin</span>"
		return text;
		},

		onRemove: function(map) {
			// Nothing to do here
		}
	});
	L.control.textbox = function(opts) { return new L.Control.textbox(opts);}
	L.control.textbox({ position: 'topright' }).addTo(map);



// Button that shows every masjid at once
L.Control.ShowAll = L.Control.extend({
    onAdd: function(map) {
        var bar = L.DomUtil.create('div', 'leaflet-bar');
        var button = L.DomUtil.create('a', 'show-all', bar);
        button.href = '#';
        button.title = 'Show all masjids';
        button.setAttribute('role', 'button');
        button.setAttribute('aria-label', 'Show all masjids');
        button.innerHTML = '&#8962;';
        L.DomEvent.disableClickPropagation(bar);
        L.DomEvent.on(button, 'click', function(e) {
            L.DomEvent.preventDefault(e);
            map.closePopup();
            map.fitBounds(geojason.getBounds(), {padding: [40, 40]});
        });
        return bar;
    }
});
new L.Control.ShowAll({position: 'topleft'}).addTo(map);


// Search box that lists the masjids by name or city
L.Control.MasjidSearch = L.Control.extend({
    onAdd: function(map) {
        var box = L.DomUtil.create('div', 'masjid-search');
        var input = L.DomUtil.create('input', '', box);
        var list = L.DomUtil.create('div', 'masjid-results', box);
        input.type = 'search';
        input.placeholder = 'Find a masjid or city';
        input.setAttribute('aria-label', 'Find a masjid or city');

        var layers = geojason.getLayers().sort(function(a, b) {
            return a.feature.properties.MasjidName.localeCompare(b.feature.properties.MasjidName);
        });

        function choose(layer) {
            list.innerHTML = '';
            input.value = layer.feature.properties.MasjidName;
            input.blur();
            map.setView(layer.getLatLng(), 15, {animate: false});
            layer.openPopup();
        }

        function show() {
            var text = input.value.trim().toLowerCase();
            list.innerHTML = '';
            layers.forEach(function(layer) {
                var p = layer.feature.properties;
                if ((p.MasjidName + ' ' + p.Address).toLowerCase().indexOf(text) === -1) return;
                var item = L.DomUtil.create('button', '', list);
                item.type = 'button';
                L.DomUtil.create('b', '', item).textContent = p.MasjidName;
                L.DomUtil.create('span', '', item).textContent = p.Address;
                L.DomEvent.on(item, 'click', function() { choose(layer); });
            });
            if (!list.firstChild) L.DomUtil.create('i', '', list).textContent = 'No masjid found';
        }

        L.DomEvent.on(input, 'input', show);
        L.DomEvent.on(input, 'focus', function() { input.select(); show(); });
        L.DomEvent.on(box, 'keydown', function(e) {
            if (e.key === 'Enter' && e.target === input && list.querySelector('button')) list.querySelector('button').click();
            if (e.key === 'Escape') { list.innerHTML = ''; input.blur(); }
        });
        map.on('click movestart', function() { list.innerHTML = ''; });
        // Scrolling the list or clicking in it must not move the map
        L.DomEvent.disableClickPropagation(box);
        L.DomEvent.on(box, 'click', L.DomEvent.stopPropagation);   // the clicked item is already removed from the list
        L.DomEvent.disableScrollPropagation(box);
        return box;
    }
});
new L.Control.MasjidSearch({position: 'topleft'}).addTo(map);


// Smaller icons when zoomed out, so nearby masjids don't cover each other
function sizeIcons() {
    var zoom = map.getZoom();
    var scale = zoom >= 13 ? 1 : zoom >= 11 ? 0.75 : zoom >= 9 ? 0.55 : 0.4;
    if (scale === masjid.scale) return;
    masjid.scale = scale;
    masjid.options.iconSize = [Math.round(72 * scale), Math.round(55 * scale)];
    masjid.options.popupAnchor = [0, Math.round(-22 * scale)];
    geojason.eachLayer(function(layer) { layer.setIcon(masjid); });
}
map.on('zoomend', sizeIcons);
sizeIcons();


// Basemap switcher
L.control.layers({
    'Google Map': googleSat,
    'OpenStreetMap': openStreetMap,
    'Esri Streets': esriStreets,
    'Esri Satellite': esriImagery
}, null, {position: 'topright'}).addTo(map);


// Adding the scale
L.control.scale({imperial: false}).addTo(map);