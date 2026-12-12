/***
 * APAIT - Proyecto GEE - Grupo Q - Tsunami y licuefacción de Palu (Indonesia)
 * Terremoto Mw 7,5 y tsunami del 28-09-2018
 *
 * Pregunta: ¿qué superficie de la costa de la bahía de Palu quedó dañada por el
 * tsunami y qué superficie desplazaron los deslizamientos por licuefacción
 * (Petobo, Balaroa)?
 *
 * Método:
 *   1. Composites Sentinel-2 L1C antes y después, sin nubes (Cloud Score+).
 *   2. Daño = pérdida de NDVI; en suelo construido, además, subida de brillo.
 *   3. Se busca solo en la franja costera y en las zonas de Petobo y Balaroa.
 *   4. Limpieza (moda 3x3 y tamaño mínimo de grupo) y hectáreas por zona y celda.
 *   5. Sentinel-1 como apoyo y validación con puntos fotointerpretados.
 *
 * Clases del resultado: 0 = no afectado, 1 = afectado, 2 = sin dato.
 * Todo (polígonos y puntos incluidos) está dentro del script: no usa assets
 * propios ni Imports.
 *
*/

// ===== 0. ZONA DE ESTUDIO Y PARÁMETROS ======================================
var aoi = ee.Geometry.Rectangle([119.70, -1.02, 119.95, -0.60]);

// El tsunami fue el 28-09-2018. filterDate excluye el día final.
var PRE  = ['2018-06-01', '2018-09-28'];   // antes del evento
var POST = ['2018-09-29', '2018-11-01'];   // después del evendo
var ESCALA = 10;                           // metros (dNDVI y brillo a 10 m)
var CRS = 'EPSG:32750';                    // UTM 50S

// Parámetros del método (entre paréntesis, rango razonable para probar)
var CS_UMBRAL    = 0.60;   // Cloud Score+
var DIST_COSTA   = 500;    // metrs tierra adentro desde la costa PRE
var ELEV_MAX     = 15;     // metros
var PEND_MAX     = 5;      // grados, solo para la franja costera
var USAR_PENDIENTE_COSTA = true;
var MIN_PIXELES  = 8;      // grupos < 8 px a 10 m = 0,08 ha
var UMBRAL_BIBLIO = 0.2;   // dNDVI
var ELEGIDO = 'otsu';      // 'otsu' o 'biblio': umbral de dNDVI para el mapa final
var SPECKLE_M = 30;        // m, focalMedian del radar
var CAIDA_DB  = 3;         // dB, cambio mínimo |ΔVV|
var CELDA_MALLA = 1000;    // metros

// Puntos de validación fotointerpretados

var puntosAfectado = /* color: #d63000 */ee.FeatureCollection(
        [ee.Feature(
            ee.Geometry.Point([119.84517028674614, -0.8841855097825915]),
            {
              "system:index": "0"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84791686877739, -0.8858160983277549]),
            {
              "system:index": "1"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84851768359673, -0.895170513444645]),
            {
              "system:index": "2"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84671523913872, -0.8963719962309923]),
            {
              "system:index": "3"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84894683703911, -0.8966294567767971]),
            {
              "system:index": "4"
            }),
        ee.Feature(
            ee.Geometry.Point([119.88020071989808, -0.9043791680658981]),
            {
              "system:index": "5"
            }),
        ee.Feature(
            ee.Geometry.Point([119.87402091032777, -0.9085917726962267]),
            {
              "system:index": "6"
            }),
        ee.Feature(
            ee.Geometry.Point([119.87196097380433, -0.910136530505094]),
            {
              "system:index": "7"
            }),
        ee.Feature(
            ee.Geometry.Point([119.87951407439027, -0.9046440552975935]),
            {
              "system:index": "8"
            }),
        ee.Feature(
            ee.Geometry.Point([119.88157401091371, -0.9046440552975935]),
            {
              "system:index": "9"
            }),
        ee.Feature(
            ee.Geometry.Point([119.87985739714418, -0.9055022550980878]),
            {
              "system:index": "10"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85625232627842, -0.8871365406980047]),
            {
              "system:index": "11"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84904254844639, -0.884647748253897]),
            {
              "system:index": "12"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85238994529698, -0.8853343118536853]),
            {
              "system:index": "13"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85384906700108, -0.8857634140389955]),
            {
              "system:index": "14"
            }),
        ee.Feature(
            ee.Geometry.Point([119.86097301414463, -0.8853343118536853]),
            {
              "system:index": "15"
            }),
        ee.Feature(
            ee.Geometry.Point([119.86303295066807, -0.8860208753263402]),
            {
              "system:index": "16"
            }),
        ee.Feature(
            ee.Geometry.Point([119.86509288719151, -0.8860208753263402]),
            {
              "system:index": "17"
            }),
        ee.Feature(
            ee.Geometry.Point([119.86715282371495, -0.8851626709656557]),
            {
              "system:index": "18"
            }),
        ee.Feature(
            ee.Geometry.Point([119.86869777610752, -0.8841328254706904]),
            {
              "system:index": "19"
            }),
        ee.Feature(
            ee.Geometry.Point([119.83960117271397, -0.881901492585385]),
            {
              "system:index": "20"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84080280235264, -0.882244774654882]),
            {
              "system:index": "21"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84174693992588, -0.8827596976997465]),
            {
              "system:index": "22"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84312023094151, -0.8836179026160486]),
            {
              "system:index": "23"
            }),
        ee.Feature(
            ee.Geometry.Point([119.87333263328526, -0.8865357978473419]),
            {
              "system:index": "24"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84758342674229, -0.8899686128219951]),
            {
              "system:index": "25"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84560932090733, -0.8891104093773867]),
            {
              "system:index": "26"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84578098228428, -0.8896253314680975]),
            {
              "system:index": "27"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84578098228428, -0.8903118941439473]),
            {
              "system:index": "28"
            }),
        ee.Feature(
            ee.Geometry.Point([119.86552204063389, -0.9006961389690687]),
            {
              "system:index": "29"
            }),
        ee.Feature(
            ee.Geometry.Point([119.87951244285557, -0.9073042793830103]),
            {
              "system:index": "30"
            }),
        ee.Feature(
            ee.Geometry.Point([119.88002742698643, -0.9081624785530932]),
            {
              "system:index": "31"
            })]),
    puntosNoAfectado = /* color: #66ab00 */ee.FeatureCollection(
        [ee.Feature(
            ee.Geometry.Point([119.8552223580167, -0.9031849205362519]),
            {
              "system:index": "0"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85693897178624, -0.9028416404213075]),
            {
              "system:index": "1"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85513652732823, -0.9043005806858273]),
            {
              "system:index": "2"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85685314109776, -0.9049871406074694]),
            {
              "system:index": "3"
            }),
        ee.Feature(
            ee.Geometry.Point([119.87702335288975, -0.8963193120932075]),
            {
              "system:index": "4"
            }),
        ee.Feature(
            ee.Geometry.Point([119.87822498252842, -0.8956327505393684]),
            {
              "system:index": "5"
            }),
        ee.Feature(
            ee.Geometry.Point([119.87813915183995, -0.8968342331741177]),
            {
              "system:index": "6"
            }),
        ee.Feature(
            ee.Geometry.Point([119.87882579734776, -0.8978640751185917]),
            {
              "system:index": "7"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84818424156163, -0.9044722206784162]),
            {
              "system:index": "8"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84672511985752, -0.9062744401102022]),
            {
              "system:index": "9"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84741176536534, -0.9083341183626602]),
            {
              "system:index": "10"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85144580772374, -0.909106497404831]),
            {
              "system:index": "11"
            }),
        ee.Feature(
            ee.Geometry.Point([119.8511883156583, -0.9052446005445923]),
            {
              "system:index": "12"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85505069663975, -0.9082482984589008]),
            {
              "system:index": "13"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84406436851475, -0.9063602600607921]),
            {
              "system:index": "14"
            }),
        ee.Feature(
            ee.Geometry.Point([119.8415274489512, -0.8911814949474198]),
            {
              "system:index": "15"
            }),
        ee.Feature(
            ee.Geometry.Point([119.8400683272471, -0.8935844627376098]),
            {
              "system:index": "16"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84066914206643, -0.8974463719626364]),
            {
              "system:index": "17"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84375904685159, -0.8931553614616582]),
            {
              "system:index": "18"
            }),
        ee.Feature(
            ee.Geometry.Point([119.84461735373635, -0.8986478540018459]),
            {
              "system:index": "19"
            }),
        ee.Feature(
            ee.Geometry.Point([119.87980793601174, -0.9125506887184058]),
            {
              "system:index": "20"
            }),
        ee.Feature(
            ee.Geometry.Point([119.87843464499612, -0.9133230668568919]),
            {
              "system:index": "21"
            }),
        ee.Feature(
            ee.Geometry.Point([119.88221119528909, -0.9110917517822348]),
            {
              "system:index": "22"
            }),
        ee.Feature(
            ee.Geometry.Point([119.8803229201426, -0.9133230668568919]),
            {
              "system:index": "23"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85500286704202, -0.8926404398644041]),
            {
              "system:index": "24"
            }),
        ee.Feature(
            ee.Geometry.Point([119.8539728987803, -0.8943568449079833]),
            {
              "system:index": "25"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85637615805764, -0.892983720937268]),
            {
              "system:index": "26"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85500286704202, -0.8943568449079833]),
            {
              "system:index": "27"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85749195700784, -0.9137521657510025]),
            {
              "system:index": "28"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85568951254983, -0.9144387238749441]),
            {
              "system:index": "29"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85680531150003, -0.9155543805462777]),
            {
              "system:index": "30"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85989521628518, -0.9144387238749441]),
            {
              "system:index": "31"
            }),
        ee.Feature(
            ee.Geometry.Point([119.85895107871194, -0.9109201121038211]),
            {
              "system:index": "32"
            }),
        ee.Feature(
            ee.Geometry.Point([119.88452862387796, -0.8984762137347115]),
            {
              "system:index": "33"
            }),
        ee.Feature(
            ee.Geometry.Point([119.8832411635508, -0.899076954634384]),
            {
              "system:index": "34"
            }),
        ee.Feature(
            ee.Geometry.Point([119.88341282492776, -0.9004500763194891]),
            {
              "system:index": "35"
            })]);

Map.centerObject(aoi, 11);
Map.addLayer(ee.Image().paint(aoi, 0, 2), {palette: ['yellow']}, '0. AOI');

// ===== 1. DATOS: SENTINEL-2 L1C + CLOUD SCORE+ ===============================
// L1C (techo de la atmósfera)
var S2TOA = ee.ImageCollection('COPERNICUS/S2_HARMONIZED');
var CS    = ee.ImageCollection('GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED');
var BANDAS = ['B2', 'B3', 'B4', 'B8', 'B11'];   // B2-B4: brillo/RGB, B4-B8: NDVI, B3-B11: MNDWI

function mascaraS2(img) {
  return img.select(BANDAS).divide(10000)
    .updateMask(img.select('cs_cdf').gte(CS_UMBRAL))
    .set('system:time_start', img.get('system:time_start'));
}

function coleccionS2(fechas) {
  return S2TOA.filterBounds(aoi).filterDate(fechas[0], fechas[1])
    .linkCollection(CS, ['cs_cdf']);
}
function compositeS2(fechas) {
  return coleccionS2(fechas).map(mascaraS2).median().clip(aoi);
}
var colPre  = coleccionS2(PRE);
var colPost = coleccionS2(POST);
print('1. Nº imágenes S2 PRE (con Cloud Score+):',  colPre.size());
print('1. Nº imágenes S2 POST (con Cloud Score+):', colPost.size());
print('1. Fechas PRE:',  colPre.aggregate_array('system:time_start')
  .map(function (t) { return ee.Date(t).format('YYYY-MM-dd'); }));
print('1. Fechas POST:', colPost.aggregate_array('system:time_start')
  .map(function (t) { return ee.Date(t).format('YYYY-MM-dd'); }));

var pre  = compositeS2(PRE);
var post = compositeS2(POST);
var visRGB = {bands: ['B4', 'B3', 'B2'], min: 0, max: 0.3};
Map.addLayer(pre,  visRGB, '1a. Composite PRE (color)');
Map.addLayer(post, visRGB, '1b. Composite POST (color)');

// ===== 2. ÍNDICES: NDVI, BRILLO, MNDWI =======================================
// NDVI: pérdida de vegetación. Brillo (media de B2, B3, B4): barro, arena o
// escombros. MNDWI: separar el mar.
function ndvi(img)  { return img.normalizedDifference(['B8', 'B4']).rename('NDVI'); }
function brillo(img){ return img.select(['B2', 'B3', 'B4']).reduce(ee.Reducer.mean()).rename('BRILLO'); }
function mndwi(img) { return img.normalizedDifference(['B3', 'B11']).rename('MNDWI'); }

var dNDVI   = ndvi(pre).subtract(ndvi(post)).rename('dNDVI');        // pérdida de vegetación = positivo
var dBrillo = brillo(post).subtract(brillo(pre)).rename('dBRILLO');  // se aclara = positivo
var visDif  = {min: -0.2, max: 0.8, palette: ['1a9850', 'ffffbf', 'fdae61', 'd73027', '7b3294']};
Map.addLayer(dNDVI,   visDif, '2a. dNDVI (pre − post)', false);
Map.addLayer(dBrillo, {min: -0.1, max: 0.3, palette: ['0000ff', 'ffffff', 'ff0000']},
  '2b. dBrillo (post − pre)', false);

// ===== 3. MÁSCARAS =========================================================
var HA = ee.Image.pixelArea().divide(1e4);

// 3a. Tierra / mar con la situación PRE
var aguaPerm = ee.Image('JRC/GSW1_4/GlobalSurfaceWater').select('occurrence')
  .gt(80).unmask(0).clip(aoi);
var mar = mndwi(pre).gt(0).unmask(0).or(aguaPerm).rename('mar');
var tierra = mar.not().rename('tierra');
Map.addLayer(mar.selfMask(), {palette: ['0000ff']}, '3a. Mar/agua PRE', false);

// 3b. Relieve
var mde = ee.Image('USGS/SRTMGL1_003');
var elev = mde.clip(aoi);
var pend = ee.Terrain.slope(mde).clip(aoi);

// 3c. Licuefacción: zonas de análisis de Petobo y Balaroa.
// Polígonos dibujados a mano en GEE (vértice a vértice) siguiendo los contornos de
// Petobo y Balaroa de Google Maps. Son zonas de búsqueda, no el resultado: el daño
// es lo detectado dentro de ellas. Superficie de los polígonos: Petobo ~976 ha,
// Balaroa ~273 ha
var petoboGeom = ee.Geometry.Polygon([[
  [119.92768676572238, -0.9271131641286592], [119.92700012021457, -0.924366940595034],
  [119.91103561215793, -0.9293444691815667], [119.91034896665012, -0.9332921592815626],
  [119.90725906186496, -0.9336354364724194], [119.90743072324192, -0.9375831217552872],
  [119.90434081845676, -0.9379263985263109], [119.90399749570285, -0.9427322697796288],
  [119.90142257504856, -0.9439337365578372], [119.9093189983884, -0.9483963238098274],
  [119.94176299863254, -0.950455977525591], [119.9451962261716, -0.946679944776977],
  [119.9367848187009, -0.924538579628164]
]]);
var balaroaGeom = ee.Geometry.Polygon([[
  [119.82383163266574, -0.9185312085423541], [119.83516128354465, -0.9169864543425386],
  [119.84099777036106, -0.9180162905498771], [119.84734924130832, -0.9169864543425386],
  [119.85232742123996, -0.9133820252858761], [119.85249908261692, -0.9109790705721678],
  [119.8488941937009, -0.9102925117880193], [119.8488941937009, -0.9078895550147746],
  [119.83807952695285, -0.9072029956431777], [119.83224304013645, -0.9108074308883981],
  [119.82468993955051, -0.9116656292254938]
]]);
var licPetobo  = ee.Image().byte().paint(petoboGeom, 1).unmask(0).clip(aoi).rename('lic');
var licBalaroa = ee.Image().byte().paint(balaroaGeom, 1).unmask(0).clip(aoi).rename('lic');
var licuefaccion = licPetobo.or(licBalaroa).and(tierra);
Map.addLayer(ee.Image().paint(petoboGeom, 0, 2),  {palette: ['ff00ff']}, '3b. Petobo');
Map.addLayer(ee.Image().paint(balaroaGeom, 0, 2), {palette: ['00ffff']}, '3c. Balaroa');

// 3d. Franja costera: distancia a la costa PRE + elevación baja
var distMar = mar.selfMask().distance(ee.Kernel.euclidean(DIST_COSTA, 'meters'), false);
var costera = distMar.lt(DIST_COSTA).unmask(0)
  .and(elev.lt(ELEV_MAX)).and(tierra);
if (USAR_PENDIENTE_COSTA) { costera = costera.and(pend.lt(PEND_MAX)); }
// La licuefacción se estudia aparte: se excluye de la costa para no contar dos veces
costera = costera.and(licuefaccion.not()).rename('costera');
Map.addLayer(costera.selfMask(),     {palette: ['00bfff'], opacity: 0.5}, '3d. Franja costera de análisis', false);
Map.addLayer(licuefaccion.selfMask(), {palette: ['ff00ff'], opacity: 0.5}, '3e. Zona de licuefacción', false);

// Zona donde se calcula Otsu y se busca daño
var zonaAnalisis = costera.or(licuefaccion).rename('zona');

// 3e. Cobertura previa: Dynamic World, moda de 2018 hasta el 27-09. Decide dónde
// cuenta el brillo y permite vr el daño costero
var dw = ee.ImageCollection('GOOGLE/DYNAMICWORLD/V1')
  .filterBounds(aoi).filterDate('2018-01-01', '2018-09-28').select('label');
var dwPre = dw.mode().clip(aoi).rename('label');
var construido = dwPre.eq(6).unmask(0);   // clase 6 de Dynamic World

// ===== 4. DATO VÁLIDO (nubes) =================================================
// Un píxel tiene dato solo si hay observación sin nubes en PRE y en POST. Si no,
// es 'sin dato': nunca se cuenta como no afectado.
function pctValido(img, nombre) {
  var v = img.select('B8').mask().rename('v').updateMask(zonaAnalisis);
  var m = v.reduceRegion({reducer: ee.Reducer.mean(), geometry: aoi, scale: ESCALA,
    maxPixels: 1e10, tileScale: 4}).get('v');
  print('4. % píxeles válidos ' + nombre + ' en la zona de análisis:', ee.Number(m).multiply(100));
}
pctValido(pre, 'PRE');
pctValido(post, 'POST');
var validoAmbos = pre.select('B8').mask().and(post.select('B8').mask())
  .unmask(0).rename('valido');
Map.addLayer(validoAmbos.not().updateMask(zonaAnalisis).selfMask(), {palette: ['808080']},
  '4. SIN DATO por nubes (PRE o POST)', false);

function ha(mascara, geom) {
  return ee.Number(mascara.rename('m').selfMask().multiply(HA).reduceRegion({
    reducer: ee.Reducer.sum(), geometry: geom || aoi, scale: ESCALA,
    maxPixels: 1e10, tileScale: 4
  }).get('m'));
}
print('4. ha SIN DATO por nubes en zona de análisis:',
  ha(validoAmbos.not().and(zonaAnalisis)));

// ===== 5. UMBRALES Y COMBINACIÓN DE INDICADORES ======================
// Otsu calculado solo en la zona de análisis. En dNDVI se compara además con
// UMBRAL_BIBLIO.
function otsu(histograma) {
  histograma = ee.Dictionary(histograma);
  var cuentas = ee.Array(histograma.get('histogram'));
  var medias  = ee.Array(histograma.get('bucketMeans'));
  var n       = medias.length().get([0]);
  var total   = cuentas.reduce(ee.Reducer.sum(), [0]).get([0]);
  var suma    = medias.multiply(cuentas).reduce(ee.Reducer.sum(), [0]).get([0]);
  var media   = suma.divide(total);
  var varEntre = ee.List.sequence(1, n.subtract(1)).map(function (i) {
    var cA = cuentas.slice(0, 0, i);
    var nA = cA.reduce(ee.Reducer.sum(), [0]).get([0]);
    var mA = medias.slice(0, 0, i).multiply(cA)
      .reduce(ee.Reducer.sum(), [0]).get([0]).divide(nA);
    var nB = total.subtract(nA);
    var mB = suma.subtract(nA.multiply(mA)).divide(nB);
    return nA.multiply(mA.subtract(media).pow(2))
      .add(nB.multiply(mB.subtract(media).pow(2)));
  });
  return medias.slice(0, 0, n.subtract(1)).sort(varEntre).get([-1]);
}
function otsuZona(img, banda) {
  var h = img.updateMask(zonaAnalisis).reduceRegion({
    reducer: ee.Reducer.histogram(255, 0.01),
    geometry: aoi, scale: ESCALA, maxPixels: 1e10, bestEffort: true, tileScale: 4
  }).get(banda);
  return ee.Number(otsu(h));
}

var umbralOtsuNDVI   = otsuZona(dNDVI, 'dNDVI');
var umbralOtsuBrillo = otsuZona(dBrillo, 'dBRILLO');
print('5. Umbral Otsu dNDVI (zona restringida):', umbralOtsuNDVI);
print('5. Umbral Otsu dBrillo (zona restringida):', umbralOtsuBrillo);
print('5. Umbral bibliografía dNDVI (valor de prueba, falta cita):', UMBRAL_BIBLIO);

var danoBiblio = dNDVI.gt(UMBRAL_BIBLIO).and(validoAmbos).and(zonaAnalisis).rename('m');
var danoOtsu   = dNDVI.gt(umbralOtsuNDVI).and(validoAmbos).and(zonaAnalisis).rename('m');
var danoBrillo = dBrillo.gt(umbralOtsuBrillo).and(validoAmbos).and(zonaAnalisis).rename('m');
print('5. ha dNDVI con umbral bibliografía:', ha(danoBiblio));
print('5. ha dNDVI con Otsu:', ha(danoOtsu));
print('5. ha dBrillo con Otsu:', ha(danoBrillo));
Map.addLayer(danoBrillo.selfMask(), {palette: ['8000ff']}, '5a. Daño dBrillo (Otsu)', false);
// 1 = solo bibliografía, 2 = solo Otsu, 3 = ambos
Map.addLayer(danoBiblio.add(danoOtsu.multiply(2)).selfMask(), {min: 1, max: 3,
  palette: ['ffd700', '00bfff', 'b22222']},
  '5b. Comparación dNDVI (amarillo: solo biblio · azul: solo Otsu · rojo: ambos)', false);

var UMBRAL = ee.Number(ELEGIDO === 'biblio' ? UMBRAL_BIBLIO : umbralOtsuNDVI);
print('5. Umbral dNDVI ELEGIDO (' + ELEGIDO + '):', UMBRAL);

var cambioNDVI   = dNDVI.gt(UMBRAL).unmask(0);
var cambioBrillo = dBrillo.gt(umbralOtsuBrillo).unmask(0).and(construido);
var origen = cambioNDVI.add(cambioBrillo.multiply(2))
  .updateMask(validoAmbos.and(zonaAnalisis));
print('5. ha sin limpiar detectadas solo por dNDVI:', ha(origen.eq(1)));
print('5. ha sin limpiar añadidas por el brillo en construido:', ha(origen.eq(2)));
print('5. ha sin limpiar detectadas por los dos:', ha(origen.eq(3)));
Map.addLayer(origen.selfMask(), {min: 1, max: 3, palette: ['1a9850', '8000ff', 'b22222']},
  '5c. Origen (verde: solo dNDVI · morado: solo brillo · rojo: ambos)', false);

// ===== 6. LIMPIEZA MORFOLÓGICA ========
var bruta = cambioNDVI.or(cambioBrillo).and(validoAmbos).and(zonaAnalisis)
  .unmask(0).clip(aoi).rename('m');
// La moda no puede convertir en daño un píxel sin dato
var moda  = bruta.focalMode({radius: 1, kernelType: 'square', units: 'pixels'})
  .and(validoAmbos);
var tam   = moda.selfMask().connectedPixelCount({maxSize: 100, eightConnected: true});
var limpia = moda.updateMask(tam.gte(MIN_PIXELES)).unmask(0).and(zonaAnalisis);

// Máscara final de tres clases. Fuera de la zona de análisis queda enmascarado.
// 0 = no afectado, 1 = afectado, 2 = sin dato
var clasif = limpia.where(validoAmbos.not(), 2).updateMask(zonaAnalisis)
  .rename('clase').toByte();

var pasos = ee.FeatureCollection([
  ee.Feature(null, {paso: '1. Bruta',                    ha: ha(bruta).round()}),
  ee.Feature(null, {paso: '2. Moda 3x3',                 ha: ha(moda).round()}),
  ee.Feature(null, {paso: '3. Sin grupos < ' + MIN_PIXELES + ' px', ha: ha(limpia).round()})
]);
print('6. ha tras cada paso de limpieza:', pasos);

// ===== 7. SENTINEL-1 (RADAR): ΔVV =======================
// Apoyo: no entra en la clasificación final.
// Misma órbita relativa en pre y post
var s1 = ee.ImageCollection('COPERNICUS/S1_GRD')
  .filterBounds(aoi)
  .filter(ee.Filter.eq('instrumentMode', 'IW'))
  .filter(ee.Filter.listContains('transmitterReceiverPolarisation', 'VV'))
  .select('VV');
var pasadas = s1.filterDate(PRE[0], POST[1]);
print('7. Fechas de las pasadas S1:', pasadas.aggregate_array('system:time_start')
  .map(function (t) { return ee.Date(t).format('YYYY-MM-dd HH:mm'); }));
print('7. Órbita relativa:', pasadas.aggregate_array('relativeOrbitNumber_start'));

// Se busca una órbita relativa con pasadas en PRE y en POST (si no, una de las
// dos imágenes queda vacía y da error). Se puede forzar con ORBITA_MANUAL.
var ORBITA_MANUAL = null;
var orbPre  = s1.filterDate(PRE[0], PRE[1])
  .aggregate_array('relativeOrbitNumber_start').distinct();
var orbPost = s1.filterDate(POST[0], POST[1])
  .aggregate_array('relativeOrbitNumber_start').distinct();
var orbComunes = orbPre.filter(ee.Filter.inList('item', orbPost));
print('7. Órbitas comunes PRE/POST:', orbComunes);

orbComunes.evaluate(function (lista, error) {
  if (error || !lista || lista.length === 0) {
    print('7. AVISO: no hay ninguna órbita con pasadas en PRE y POST. ' +
      'Hay que ampliar PRE o POST para el radar.');
    return;
  }
  var orbita = (ORBITA_MANUAL !== null) ? ORBITA_MANUAL : lista[0];
  var s1Orb = s1.filter(ee.Filter.eq('relativeOrbitNumber_start', orbita));
  var s1Pre = s1Orb.filterDate(PRE[0], PRE[1]);
  var primeraPost = ee.Image(s1Orb.filterDate(POST[0], POST[1])
    .sort('system:time_start').first());
  var fechaPost = ee.Date(primeraPost.get('system:time_start'));
  print('7. Órbita elegida:', orbita, ' Fecha post:', fechaPost.format('YYYY-MM-dd'));
  print('7. Nº de pasadas pre (misma órbita):', s1Pre.size());

  var vvPre  = s1Pre.median().clip(aoi);
  var vvPost = s1Orb.filterDate(fechaPost, fechaPost.advance(1, 'day')).mosaic().clip(aoi);

  var suav = function (img) { return img.focalMedian(SPECKLE_M, 'circle', 'meters'); };
  var dVV = suav(vvPost).subtract(suav(vvPre)).abs().rename('dVV');
  Map.addLayer(dVV, {min: 0, max: 8, palette: ['ffffff', 'ffa500', 'ff0000']}, '7a. |ΔVV| (dB)', false);
  var cambioRadar = dVV.gt(CAIDA_DB).and(zonaAnalisis).and(aguaPerm.not()).rename('m');
  Map.addLayer(cambioRadar.selfMask(), {palette: ['ff00ff']}, '7b. Cambio radar |ΔVV| > ' + CAIDA_DB + ' dB', false);
  print('7. ha con cambio radar (apoyo, no es el resultado principal):', ha(cambioRadar));
});

// ===== 8. RESULTADOS: SUPERFICIES =========================
var danoCosta = limpia.and(costera).rename('m');
var danoLic   = limpia.and(licuefaccion).rename('m');
print('8. Costa (tsunami), ha totales:', ha(danoCosta));
print('8. Licuefacción Petobo, ha dañadas:',  ha(danoLic.and(licPetobo)));
print('8. Licuefacción Balaroa, ha dañadas:', ha(danoLic.and(licBalaroa)));
print('8. Licuefacción total(Petobo + Balaroa), ha dañadas:', ha(danoLic));
print('8. Superficie de los polígonos Petobo / Balaroa (ha):',
  ha(licPetobo.and(tierra)), ha(licBalaroa.and(tierra)));
print('8. ha SIN DATO costa / Petobo / Balaroa:',
  ha(clasif.eq(2).and(costera)),
  ha(clasif.eq(2).and(licPetobo).and(licuefaccion)),
  ha(clasif.eq(2).and(licBalaroa).and(licuefaccion)));
print('8. (Costa y licuefacción son zonas separadas: no sumar sin explicarlo.)');

// Efecto de la escala (limitación de la resolución en una franja estrecha)
[10, 20, 60].forEach(function (s) {
  print('8. ha costa a ' + s + ' m:', danoCosta.selfMask().multiply(HA).reduceRegion({
    reducer: ee.Reducer.sum(), geometry: aoi, scale: s, maxPixels: 1e10, tileScale: 4
  }).get('m'));
});

// 8a. Costa por cobertura previa (Dynamic World): vegetación frente a construido
var nombresDW = {'0': 'Agua', '1': 'Árboles', '2': 'Hierba', '3': 'Veg. inundada', '4': 'Cultivos',
  '5': 'Matorral', '6': 'Construido', '7': 'Suelo desnudo', '8': 'Nieve'};
function areaPorClase(mascara, imgClases, banda, nombres) {
  var grupos = HA.addBands(imgClases.select(banda)).updateMask(mascara).reduceRegion({
    reducer: ee.Reducer.sum().group({groupField: 1, groupName: 'clase'}),
    geometry: aoi, scale: ESCALA, maxPixels: 1e10, tileScale: 4
  }).get('groups');
  return ee.FeatureCollection(ee.List(grupos).map(function (g) {
    g = ee.Dictionary(g);
    var clase = ee.Number(g.get('clase'));
    return ee.Feature(null, {
      clase: clase,
      nombre: ee.Dictionary(nombres).get(clase.format('%d'), clase.format('%d')),
      ha: ee.Number(g.get('sum')).round()
    });
  }));
}
var haCobCosta = areaPorClase(danoCosta, dwPre, 'label', nombresDW);
print('8. ha COSTA por cobertura previa (Dynamic World):', haCobCosta);

// 8b. Por tramo de costa: malla
var malla = aoi.coveringGrid(ee.Projection(CRS), CELDA_MALLA);
var porCelda = danoCosta.selfMask().multiply(HA).rename('ha').reduceRegions({
  collection: malla, reducer: ee.Reducer.sum(), scale: ESCALA, tileScale: 4
});
var celdasConDano = porCelda.filter(ee.Filter.gt('sum', 0));
print('8. Celdas con daño costero (ha por celda):', celdasConDano.select(['sum']));
var maxCelda = CELDA_MALLA * CELDA_MALLA / 1e4;   // ha máximas por celda
Map.addLayer(ee.Image().float().paint(porCelda, 'sum').clip(aoi),
  {min: 0, max: maxCelda / 2, palette: ['fff5f0', 'fcbba1', 'fb6a4a', 'cb181d', '67000d']},
  '8a. ha de daño costero por celda');
Map.addLayer(ee.Image().paint(malla, 0, 1), {palette: ['808080']}, '8b. Malla', false);

// ===== 8. VALIDACION ====================================
// Puntos fotointerpertados por el gurpo. Los que caen en 'sin dato' se
// excluyen de la matriz.
var pred = limpia.updateMask(validoAmbos).rename('pred');
var validacion = puntosAfectado.map(function (f) { return f.set('clase', 1); })
  .merge(puntosNoAfectado.map(function (f) { return f.set('clase', 0); }));
print('9. Nº de puntos por clase:', validacion.aggregate_histogram('clase'));
var muestras = pred.sampleRegions({
  collection: validacion, properties: ['clase'], scale: ESCALA, geometries: true, tileScale: 4
});
print('9. Puntos usados en la matriz (con dato):', muestras.size());
var matriz = muestras.errorMatrix('clase', 'pred');
print('9. Matriz de confusión (filas = referencia, columnas = mapa; 0 no dañado, 1 dañado):', matriz);
print('9. Exactitud global:', matriz.accuracy());
print('9. Kappa:', matriz.kappa());
print('9. Exactitud del productor por clase:', matriz.producersAccuracy());
print('9. Exactitud del usuario por clase:', matriz.consumersAccuracy());

// ===== 10. MAPA FINAL, LEYENDA Y PANLE ==================================
var COLOR = {costaSi: 'd7191c', costaNo: '9ecae1', licSi: 'c51b8a', licNo: 'fde0dd',
             sinDato: '808080'};
// Un mapa por zona, con las tres clases (0, 1,, 2)
Map.addLayer(clasif.updateMask(costera),
  {min: 0, max: 2, palette: [COLOR.costaNo, COLOR.costaSi, COLOR.sinDato]},
  '10a. Costa: clasificación final');
Map.addLayer(clasif.updateMask(licuefaccion),
  {min: 0, max: 2, palette: [COLOR.licNo, COLOR.licSi, COLOR.sinDato]},
  '10b. Licuefacción: clasificación final');

var leyenda = ui.Panel({style: {position: 'bottom-left', padding: '8px 12px'}});
leyenda.add(ui.Label('Clasificación final', {fontWeight: 'bold', margin: '0 0 6px 0'}));
[['Costa: afectado', COLOR.costaSi], ['Costa: no afectado', COLOR.costaNo],
 ['Licuefacción: afectado', COLOR.licSi], ['Licuefacción: no afectado', COLOR.licNo],
 ['Sin dato (nubes)', COLOR.sinDato]].forEach(function (p) {
  leyenda.add(ui.Panel([
    ui.Label('', {backgroundColor: '#' + p[1], padding: '8px', margin: '0 6px 4px 0'}),
    ui.Label(p[0], {margin: '0 0 4px 0'})
  ], ui.Panel.Layout.flow('horizontal')));
});
leyenda.add(ui.Label('Sin color: fuera de la zona analizada', {fontSize: '11px', color: '555555'}));
Map.add(leyenda);

var panel = ui.Panel({style: {width: '330px', padding: '10px'}});
panel.add(ui.Label('Tsunami y licuefacción de Palu (28-09-2018)', {fontSize: '18px', fontWeight: 'bold'}));
panel.add(ui.Label('Sentinel-2 L1C · pre ' + PRE.join(' a ') + ' · post ' + POST.join(' a ')));
panel.add(ui.Label('Método: dNDVI (umbral ' + ELEGIDO + ') + brillo en construido (Otsu), ' +
  'moda 3x3, grupos mínimos ' + MIN_PIXELES +
  ' px, máscaras de mar PRE, franja costera y licuefacción.', {fontSize: '12px', color: '555555'}));
var etCosta = ui.Label('Calculando costa...', {fontSize: '16px', color: 'a50026'});
var etLic   = ui.Label('Calculando licuefacción...', {fontSize: '16px', color: '800080'});
var etSinDato = ui.Label('Calculando sin dato...', {fontSize: '12px', color: '555555'});
panel.add(etCosta); panel.add(etLic); panel.add(etSinDato);
ha(clasif.eq(2)).evaluate(function (v, e) {
  etSinDato.setValue(e ? 'Error: ' + e : 'Sin dato en la zona analizada: ' +
    Math.round(v).toLocaleString('es-ES') + ' ha');
});
ha(danoCosta).evaluate(function (v, e) {
  etCosta.setValue(e ? 'Error: ' + e : 'Costa dañada: ' + Math.round(v).toLocaleString('es-ES') + ' ha');
});
ha(danoLic).evaluate(function (v, e) {
  etLic.setValue(e ? 'Error: ' + e : 'Licuefacción dañada: ' + Math.round(v).toLocaleString('es-ES') + ' ha');
});
panel.add(ui.Chart.feature.byFeature({features: haCobCosta, xProperty: 'nombre', yProperties: ['ha']})
  .setChartType('ColumnChart')
  .setOptions({title: 'Costa: ha por cobertura previa', legend: {position: 'none'}, colors: ['f46d43']}));
ui.root.insert(0, panel);

// ===== 11. EXPORTACIONES (UTM 50S) ================================
// Clasificación: 0 no afectado, 1 afectado, 2 sin dato, 255 fuera de la zona
Export.image.toDrive({image: clasif.unmask(255).clip(aoi).toByte(),
  description: 'palu_clasificacion', folder: 'APAIT', region: aoi, scale: ESCALA,
  crs: CRS, maxPixels: 1e10, formatOptions: {noData: 255}});
Export.image.toDrive({image: dNDVI.toFloat(), description: 'palu_dNDVI',
  folder: 'APAIT', region: aoi, scale: ESCALA, crs: CRS, maxPixels: 1e10});
Export.image.toDrive({image: post.visualize(visRGB), description: 'palu_post_rgb',
  folder: 'APAIT', region: aoi, scale: ESCALA, crs: CRS, maxPixels: 1e10});
Export.table.toDrive({collection: porCelda, description: 'palu_ha_por_celda',
  folder: 'APAIT', fileFormat: 'CSV', selectors: ['system:index', 'sum']});
Export.table.toDrive({collection: haCobCosta, description: 'palu_ha_cobertura_costa',
  folder: 'APAIT', fileFormat: 'CSV', selectors: ['nombre', 'ha']});
print('11. Exportaciones preparadas: pestaña Tasks, pulsad Run en cada una.');
