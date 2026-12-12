# Tsunami y licuefacción de Palu (28-09-2018) · Grupo Q · APAIT 2026-27

Análisis en Google Earth Engine (GEE) de la superficie dañada en la costa de la bahía de Palu (tsunami) y en las zonas de licuefacción de Petobo y Balaroa. Autores: Álvaro, Daniel y Martín.

## 1. Cómo ejecutarlo

Hay **un único script**: `palu_grupo_q.js`. No hay orden entre scripts; el orden es este:

1. Abrir [code.earthengine.google.com](https://code.earthengine.google.com), crear un script nuevo, pegar el contenido de `palu_grupo_q.js` y pulsar **Run**.
2. Esperar a que la consola termine (el bloque de radar y el panel se rellenan al final).
3. Pestaña **Tasks**: pulsar **Run** en las 5 tareas de exportación (van a la carpeta `APAIT` de Google Drive del usuario que ejecuta).

## 2. Assets propios

**No se usan.** El script no tiene ningún asset subido ni nada en el panel *Imports*:

- Los polígonos de Petobo y Balaroa (`petoboGeom`, `balaroaGeom`) y los puntos de validación (`puntosAfectado`, `puntosNoAfectado`) están escritos dentro del código (bloques 3c y 0).
- Todos los datos salen del catálogo público de GEE: `COPERNICUS/S2_HARMONIZED`, `GOOGLE/CLOUD_SCORE_PLUS/V1/S2_HARMONIZED`, `COPERNICUS/S1_GRD`, `JRC/GSW1_4/GlobalSurfaceWater`, `USGS/SRTMGL1_003` y `GOOGLE/DYNAMICWORLD/V1`.

Por tanto no hace falta compartir ni exportar nada para reproducirlo.

## 3. Qué bloque genera cada cifra (consola) y cada figura (capas del mapa)

Las cifras salen en la pestaña **Console**, con el número de bloque como prefijo.

| Cifra o figura | Dónde sale |
|---|---|
| Nº de imágenes Sentinel-2 PRE y POST, y sus fechas | Consola `1.` |
| % de píxeles válidos y ha sin dato por nubes | Consola `4.` |
| Umbrales de Otsu (dNDVI y dBrillo) y umbral de bibliografía | Consola `5.` |
| ha detectadas con cada umbral; ha por dNDVI, por brillo y por ambos | Consola `5.` |
| ha tras cada paso de limpieza (bruta, moda, grupos mínimos) | Consola `6.` |
| Fechas, órbita y ha de cambio de radar (apoyo) | Consola `7.` |
| **Costa dañada (tsunami), ha** | Consola `8.` y panel izquierdo |
| **Licuefacción: Petobo, Balaroa y total, ha** | Consola `8.` y panel izquierdo |
| Superficie de los polígonos de Petobo y Balaroa | Consola `8.` |
| ha sin dato por zona | Consola `8.` y panel izquierdo |
| Efecto de la escala (costa a 10, 20 y 60 m) | Consola `8.` |
| ha de costa por cobertura previa (Dynamic World) | Consola `8.`, gráfico del panel y CSV |
| ha por celda de la malla (111 celdas con daño) | Consola `8.` y CSV |
| Puntos por clase, matriz de confusión, exactitud, kappa, exactitud del productor y del usuario | Consola `9.` |

| Figura (capa del mapa) | Capa |
|---|---|
| Mapa de situación | `0. AOI`, `3b. Petobo`, `3c. Balaroa` |
| Composites antes y después | `1a`, `1b` |
| Diferencia de NDVI y de brillo | `2a`, `2b` |
| Mar PRE, franja costera, zona de licuefacción | `3a`, `3d`, `3e` |
| Origen del daño (dNDVI / brillo) | `5c` |
| Radar (apoyo) | `7a`, `7b` |
| **Mapa final del tsunami (con leyenda)** | `10a` |
| **Mapa final de licuefacción (con leyenda)** | `10b` |
| Daño costero por tramo (malla) | `8a`, `8b` |

## 4. Exportaciones (pestaña Tasks → Drive/APAIT)

| Archivo | Contenido |
|---|---|
| `palu_clasificacion.tif` | 0 no afectado, 1 afectado, 2 sin dato, 255 fuera de la zona de análisis |
| `palu_dNDVI.tif` | dNDVI (pre − post), valores continuos |
| `palu_post_rgb.tif` | Composite POST en color |
| `palu_ha_por_celda.csv` | ha de daño costero por celda de 1 km |
| `palu_ha_cobertura_costa.csv` | ha de daño costero por cobertura previa |

## 5. Método y parámetros

- **Fechas:** PRE `2018-06-01` a `2018-09-28`; POST `2018-09-29` a `2018-11-01` (`filterDate` excluye el día final). PRE empieza en junio, no en agosto, para disponer de más imágenes sin nubes.
- **Sentinel-2:** L1C armonizado, máscara Cloud Score+ (`cs_cdf ≥ 0,60`), composite por mediana. Bandas B2, B3, B4 (brillo y color), B4 y B8 (NDVI), B3 y B11 (MNDWI). Escala 10 m, EPSG:32750 (UTM 50S).
- **Índices:** dNDVI = NDVI pre − post; dBrillo = media(B2, B3, B4) post − pre.
- **Zonas:** mar PRE = MNDWI > 0 o agua permanente JRC > 80. Franja costera = a menos de 500 m del mar PRE, elevación < 15 m y pendiente < 5° (SRTM), sin licuefacción. Licuefacción = polígonos dibujados a mano de Petobo y Balaroa. La búsqueda de daño se limita a costa ∪ licuefacción.
- **Umbrales:** Otsu calculado en la zona de análisis para dNDVI (el elegido, `ELEGIDO = 'otsu'`) y para dBrillo. Se compara con `UMBRAL_BIBLIO = 0.2`, que es un **valor de prueba sin referencia bibliográfica**.
- **Combinación:** afectado = dNDVI > umbral **o** (construido antes según Dynamic World, clase 6, **y** dBrillo > umbral). Motivo: en lo construido el NDVI ya era bajo y dNDVI casi no ve ese daño.
- **Sin dato:** píxel sin observación válida en PRE o POST. Nunca se cuenta como no afectado (clase 2 en la máscara final).
- **Limpieza:** moda 3×3 y eliminación de grupos de menos de 8 píxeles (8-conectividad).
- **Sentinel-1 (apoyo):** IW, VV, misma órbita relativa en pre y post, suavizado 30 m, cambio si |ΔVV| > 3 dB. No entra en la clasificación final.
- **Malla:** celdas de 1.000 m en EPSG:32750.
- **Validación:** 32 puntos afectados y 36 no afectados, fotointerpretados por el grupo. Los puntos sin dato se excluyen de la matriz.

## 6. Resultados de la última ejecución (10-12-2026)

| Concepto | Valor |
|---|---|
| Imágenes S2 PRE / POST | 92 / 24 |
| Costa dañada por el tsunami | 445,9 ha |
| Licuefacción total (Petobo / Balaroa) | 248,4 ha (136,0 / 112,4) |
| Costa a 20 m / 60 m | 360,8 / 245,6 ha |
| Sin dato | 0 ha |
| Exactitud global / kappa | 0,662 / 0,293 |

## 7. Limitaciones

- El brillo aumenta mucho la superficie (la costa pasa de 264,5 ha solo con dNDVI a 445,9 ha) y no se ha comprobado que todo ese aumento sea daño real; no detecta edificios destruidos que queden más oscuros.
- Los polígonos de Petobo y Balaroa son mucho mayores que la zona afectada publicada, así que las hectáreas son un máximo. Balaroa está probablemente sobrestimada.
- La validación es limitada: ningún punto afectado cae dentro de los polígonos de licuefacción, y un punto afectado fuera de la zona de análisis cuenta como error.
- La franja costera es estrecha frente a los 10 m de Sentinel-2 (445,9 ha a 10 m frente a 245,6 ha a 60 m).
- El radar solo tiene una pasada previa en la órbita usada.
- El umbral de bibliografía es un valor de prueba, sin cita.
