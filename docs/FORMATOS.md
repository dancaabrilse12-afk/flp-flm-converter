# Qué se sabe de cada formato
| Dato | Grado de certeza |
|---|---|
| Cabecera FLhd/FLdt y eventos TLV | Ingeniería inversa documentada por PyFLP |
| Paso de playlist 32/60/80/88 detectado por firma 0x5000 | Ingeniería inversa; coincide con lo que describe FLPKit (PyPI) |
| Nota FLP de 24 bytes | Ingeniería inversa (PyFLP, Music-Stuff) |
| Bloques FLM, nota de 20 bytes, plantillas | Observado/heredado del V4; no hay especificación oficial |
| Paneo, release y pitch por nota en FLM | Sin verificar: no se escriben |
| Automatizaciones, efectos, mixer, compás en FLM | No investigado a fondo: no se convierten |

No se consultó documentación oficial de Image-Line ni se compararon FLM guardados por Mobile.

Referencias: https://pyflp.readthedocs.io/en/stable/architecture/flp-format.html · https://pypi.org/project/flpkit/ · https://github.com/brenocooler98/Music-Stuff
