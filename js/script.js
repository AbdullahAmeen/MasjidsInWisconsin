// ---------- Map and basemaps ----------
var map = L.map('map', {zoomControl: false});

function link(url, text) {
    return '<a href="' + url + '" target="_blank" rel="noopener">' + text + '</a>';
}

var googleMap = L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
    minZoom: 2,
    maxZoom: 20,
    subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
    attribution: 'Data Source: ' + link('https://www.google.com/maps', 'Google Map')
}).addTo(map);

var openStreetMap = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    minZoom: 2,
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: 'Data Source: &copy; ' + link('https://www.openstreetmap.org/copyright', 'OpenStreetMap') + ' contributors'
});

var esriStreets = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
    minZoom: 2,
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: 'Data Source: ' + link('https://www.esri.com', 'Esri') + ', HERE, Garmin, USGS, OpenStreetMap contributors'
});

var esriImagery = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    minZoom: 2,
    maxZoom: 20,
    maxNativeZoom: 19,
    attribution: 'Data Source: ' + link('https://www.esri.com', 'Esri') + ', Maxar, Earthstar Geographics, GIS User Community'
});

map.attributionControl.addAttribution('Mapped By: Abdullah Ameen');
L.control.zoom({position: 'topright'}).addTo(map);
L.control.scale({position: 'topleft'}).addTo(map);


// ---------- Masjid data ----------
// The photo and website are stored as HTML in the data file, so take the addresses out of it
var masjids = masjidsinwisconsin.features.map(function(feature) {
    var p = feature.properties;
    var image = /src="img\/([^"]+)\.PNG"/i.exec(p.Image);
    var website = /href="([^"]+)"/.exec(p.Prayertime);
    var place = p.Address.split(',').map(function(part) { return part.trim(); });
    return {
        name: p.MasjidName,
        address: p.Address,
        city: place[place.length - 2] + ', ' + place[place.length - 1].slice(0, 2),
        phone: p.Contact,
        photo: image ? 'img/small/' + image[1] + '.jpg' : 'img/Masjid.png',
        website: website ? website[1] : '',
        id: p.MasjidName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        latlng: L.latLng(feature.geometry.coordinates[1], feature.geometry.coordinates[0])
    };
});
masjids.sort(function(a, b) { return a.name.localeCompare(b.name); });


// ---------- Markers ----------
function pin(size, chosen) {
    return L.divIcon({
        className: 'pin' + (chosen ? ' chosen' : ''),
        html: '<img src="img/Masjid.png" alt="">',
        iconSize: [size, size]
    });
}
var normalPin = pin(42, false);
var chosenPin = pin(56, true);

var markers = L.markerClusterGroup({
    showCoverageOnHover: false,
    maxClusterRadius: 45,
    disableClusteringAtZoom: 13,
    iconCreateFunction: function(cluster) {
        return L.divIcon({className: 'group', html: String(cluster.getChildCount()), iconSize: [44, 44]});
    }
});

masjids.forEach(function(masjid) {
    masjid.marker = L.marker(masjid.latlng, {icon: normalPin, alt: masjid.name, title: ''});
    masjid.marker.bindTooltip(masjid.name, {direction: 'top', offset: [0, -20]});
    masjid.marker.on('click', function() { choose(masjid, false); });
    markers.addLayer(masjid.marker);
});
map.addLayer(markers);

function showAll() {
    map.fitBounds(markers.getBounds(), {padding: [30, 30]});
}

L.Control.ShowAll = L.Control.extend({
    onAdd: function() {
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
            showAll();
        });
        return bar;
    }
});
new L.Control.ShowAll({position: 'topright'}).addTo(map);

L.control.layers({
    'Google Map': googleMap,
    'OpenStreetMap': openStreetMap,
    'Esri Streets': esriStreets,
    'Esri Satellite': esriImagery
}, null, {position: 'topright'}).addTo(map);


// ---------- List ----------
var panel = document.querySelector('.panel');
var listView = document.getElementById('list-view');
var list = document.getElementById('list');
var detail = document.getElementById('detail');
var search = document.getElementById('search');
var statusLine = document.getElementById('status');
var near = document.getElementById('near');
var chosen = null;      // the masjid shown in the panel
var here = null;        // the visitor's location, after "Near me"
var listScroll = 0;

// Make an element with a class and text
function make(tag, className, text) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
}

function miles(masjid) {
    return here.distanceTo(masjid.latlng) / 1609.344;
}

function showList() {
    var words = search.value.trim().toLowerCase().split(/\s+/);
    var found = masjids.filter(function(masjid) {
        var text = (masjid.name + ' ' + masjid.address).toLowerCase();
        return words.every(function(word) { return text.indexOf(word) !== -1; });
    });
    if (here) found.sort(function(a, b) { return miles(a) - miles(b); });

    list.innerHTML = '';
    found.forEach(function(masjid) {
        var button = make('button');
        button.type = 'button';
        var photo = make('img');
        photo.loading = 'lazy';
        photo.alt = '';
        photo.src = masjid.photo;
        var text = make('span', 'words');
        text.append(make('b', '', masjid.name), make('span', 'city', masjid.city));
        button.append(photo, text);
        if (here) button.append(make('span', 'miles', miles(masjid).toFixed(1) + ' mi'));
        button.addEventListener('click', function() { choose(masjid, true); });
        var item = make('li');
        item.append(button);
        list.append(item);
    });

    statusLine.textContent = !found.length ? 'No masjid found. Try a city, such as Madison.'
        : found.length + (found.length === 1 ? ' masjid' : ' masjids') + (here ? ', nearest first' : '');
}

search.addEventListener('input', showList);
search.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && list.querySelector('button')) list.querySelector('button').click();
});


// ---------- Prayer times ----------
var zone = 'America/Chicago';

// Calendar day in Wisconsin, wherever the visitor is; "add" moves it by days
function wisconsinDay(add) {
    var parts = new Date().toLocaleDateString('en-CA', {timeZone: zone}).split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2] + add);
}

function prayerTimes(masjid, add) {
    var place = new adhan.Coordinates(masjid.latlng.lat, masjid.latlng.lng);
    return new adhan.PrayerTimes(place, wisconsinDay(add), adhan.CalculationMethod.NorthAmerica());
}

function clock(time) {
    return time.toLocaleTimeString('en-US', {timeZone: zone, hour: 'numeric', minute: '2-digit'});
}

function timesTable(masjid) {
    var rows = [['Fajr', 'fajr'], ['Sunrise', 'sunrise'], ['Dhuhr', 'dhuhr'], ['Asr', 'asr'], ['Maghrib', 'maghrib'], ['Isha', 'isha']];
    var today = prayerTimes(masjid, 0);
    var now = new Date();
    var next = rows.filter(function(row) { return row[1] !== 'sunrise' && today[row[1]] > now; })[0];
    var table = make('table', 'times');
    rows.forEach(function(row) {
        var line = table.insertRow();
        var head = make('th', '', row[0]);
        head.scope = 'row';
        line.append(head);
        line.insertCell().textContent = clock(today[row[1]]);
        if (row === next) {
            line.className = 'next';
            head.append(make('small', '', 'Next'));
        }
    });
    if (!next) {        // after Isha: the next prayer is tomorrow's Fajr
        var line = table.insertRow();
        line.className = 'next';
        var head = make('th', '', 'Fajr tomorrow');
        head.scope = 'row';
        head.append(make('small', '', 'Next'));
        line.append(head);
        line.insertCell().textContent = clock(prayerTimes(masjid, 1).fajr);
    }
    return table;
}


// ---------- One masjid ----------
function action(text, url, className) {
    var a = make('a', className, text);
    a.href = url;
    if (url.indexOf('tel:') !== 0) {
        a.target = '_blank';
        a.rel = 'noopener';
    }
    return a;
}

function share(masjid, button) {
    var url = location.href.split('#')[0] + '#' + masjid.id;
    if (navigator.share) {
        navigator.share({title: masjid.name, text: masjid.name + ', ' + masjid.address, url: url}).catch(function() {});
    } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function() {
            button.textContent = 'Link copied';
            setTimeout(function() { button.textContent = 'Share'; }, 2000);
        }, function() { window.prompt('Copy this link', url); });
    } else {
        window.prompt('Copy this link', url);
    }
}

function drawDetail(masjid) {
    detail.innerHTML = '';
    var back = make('button', 'back', '\u2190 All masjids');
    back.type = 'button';
    back.addEventListener('click', closeDetail);

    var photo = make('img', 'photo');
    photo.src = masjid.photo;
    photo.alt = 'Photo of ' + masjid.name;

    var body = make('div', 'body');
    body.append(make('h2', '', masjid.name), make('p', '', masjid.address));
    if (here) body.append(make('p', 'note', miles(masjid).toFixed(1) + ' miles from you, in a straight line'));

    var actions = make('div', 'actions');
    actions.append(action('Directions', 'https://www.google.com/maps/dir/?api=1&destination=' +
        encodeURIComponent(masjid.name + ', ' + masjid.address), 'main'));
    actions.append(action('Call ' + masjid.phone, 'tel:' + masjid.phone.replace(/[^0-9+]/g, '')));
    if (masjid.website) actions.append(action('Website', masjid.website));
    var shareButton = make('button', '', 'Share');
    shareButton.type = 'button';
    shareButton.addEventListener('click', function() { share(masjid, shareButton); });
    actions.append(shareButton);

    var qibla = adhan.Qibla(new adhan.Coordinates(masjid.latlng.lat, masjid.latlng.lng));
    body.append(actions,
        make('h3', '', 'Prayer start times today'),
        make('p', 'date', new Date().toLocaleDateString('en-US', {timeZone: zone, weekday: 'long', month: 'long', day: 'numeric'})),
        timesTable(masjid),
        make('p', 'note', 'Calculated for this location with the ISNA method and standard Asr. ' +
            'Iqamah and Jumu\u2019ah times are set by the masjid, so please check with them.'),
        make('p', 'note', 'Qibla: ' + Math.round(qibla) + '\u00b0 from true north (northeast)'));
    detail.append(back, photo, body);
}

function choose(masjid, move) {
    if (chosen) chosen.marker.setIcon(normalPin).setZIndexOffset(0);
    else listScroll = panel.scrollTop;
    chosen = masjid;
    masjid.marker.setIcon(chosenPin).setZIndexOffset(1000);
    drawDetail(masjid);
    listView.hidden = true;
    detail.hidden = false;
    panel.scrollTop = 0;
    detail.focus({preventScroll: true});
    if (move) map.setView(masjid.latlng, Math.max(map.getZoom(), 15));
    history.replaceState(null, '', '#' + masjid.id);
}

function closeDetail() {
    if (!chosen) return;
    var last = chosen;
    chosen.marker.setIcon(normalPin).setZIndexOffset(0);
    chosen = null;
    detail.hidden = true;
    listView.hidden = false;
    panel.scrollTop = listScroll;
    history.replaceState(null, '', location.pathname + location.search);
    // put the keyboard back where it was in the list
    Array.prototype.some.call(list.querySelectorAll('button'), function(button) {
        if (button.querySelector('b').textContent !== last.name) return false;
        button.focus({preventScroll: true});
        return true;
    });
}

document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') closeDetail();
});

// Keep the "Next" prayer right while the page stays open
setInterval(function() {
    var table = detail.querySelector('.times');
    if (!chosen || !table) return;
    table.replaceWith(timesTable(chosen));
    detail.querySelector('.date').textContent =
        new Date().toLocaleDateString('en-US', {timeZone: zone, weekday: 'long', month: 'long', day: 'numeric'});
}, 60000);


// ---------- Near me ----------
var hereDot = null;

near.addEventListener('click', function() {
    if (!navigator.geolocation) {
        statusLine.textContent = 'This browser can\u2019t share your location. Search for your city instead.';
        return;
    }
    near.disabled = true;
    statusLine.textContent = 'Finding your location\u2026';
    navigator.geolocation.getCurrentPosition(function(position) {
        near.disabled = false;
        here = L.latLng(position.coords.latitude, position.coords.longitude);
        if (hereDot) hereDot.remove();
        hereDot = L.circleMarker(here, {radius: 9, color: 'white', weight: 3, fillColor: '#1a73e8', fillOpacity: 1})
            .bindTooltip('You are here').addTo(map);
        search.value = '';
        showList();
        panel.scrollTop = 0;
        var nearest = masjids.slice().sort(function(a, b) { return miles(a) - miles(b); }).slice(0, 3);
        map.fitBounds(L.latLngBounds([here].concat(nearest.map(function(m) { return m.latlng; }))), {padding: [50, 50], maxZoom: 14});
    }, function(error) {
        near.disabled = false;
        statusLine.textContent = error.code === 1
            ? 'Location is blocked. Allow it in your browser, or search for your city.'
            : 'Your location wasn\u2019t found. Search for your city instead.';
    }, {timeout: 15000, maximumAge: 60000});
});


// ---------- Start ----------
showAll();
showList();

// Open the masjid named in a shared link
function openFromLink() {
    var wanted = location.hash.slice(1);
    var masjid = masjids.filter(function(m) { return m.id === wanted; })[0];
    if (masjid && masjid !== chosen) choose(masjid, true);
}
window.addEventListener('hashchange', openFromLink);
openFromLink();
