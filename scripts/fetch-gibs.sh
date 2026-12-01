#!/bin/bash
# NASA GIBS（パブリックドメイン）から、日本まわり（東経118〜158度・北緯18〜48度）の画像をタイルで取る
U="https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&CRS=EPSG:4326&FORMAT=image/jpeg&STYLES="
mkdir -p scripts/data/gibs
for L in BlueMarble_ShadedRelief_Bathymetry VIIRS_Black_Marble; do
  for i in 0 1 2 3; do for j in 0 1 2; do
    lo0=$((118 + i * 10)); lo1=$((lo0 + 10)); la1=$((48 - j * 10)); la0=$((la1 - 10))
    curl -s -o scripts/data/gibs/${L}_${i}_${j}.jpg "${U}&LAYERS=$L&BBOX=$la0,$lo0,$la1,$lo1&WIDTH=1200&HEIGHT=1200"
  done; done
done
