# Watts Vision+

Controle sus termostatos e interruptores Watts Vision+ desde Gladys, a través de la nube de Watts (la misma API que la integración de Home Assistant).

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Watts Vision+** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Su cuenta Vision+ necesita una pasarela (BT-CT03-RF o BT-ST03-RF) con al menos un dispositivo emparejado. La integración se conecta a la nube de Watts mediante OAuth2. En la pestaña **Configuración**, rellene:

- **URL del token**, **ID de cliente** y, si su aplicación lo tiene, **Secreto de cliente**: la aplicación OAuth2 usada para iniciar sesión;
- **Token de actualización**: obtenido para su cuenta Vision+ (se renueva automáticamente y nunca aparece en los registros);
- **Intervalo de actualización**: frecuencia de lectura de los termostatos (mínimo 60 s).

Guarde y use **Probar la conexión**. La integración funciona solo a través de la nube: nada es accesible en su red local.

## Uso

Abra la pestaña **Descubrimiento** y añada sus dispositivos: cada termostato expone su temperatura medida, su temperatura objetivo y su modo (confort, eco, programa, antihielo, temporizador, apagado); cada interruptor independiente tiene un control de encendido/apagado. Los dispositivos nuevos pueden tardar hasta 15 minutos en aparecer en la nube de Watts.

## Escenas y paneles

**Disparadores**: modo del termostato cambiado, calefacción iniciada o detenida, dispositivo conectado o desconectado.

**Acciones**: definir el modo del termostato, definir la temperatura objetivo, iniciar el modo temporizador (mantener una temperatura durante un tiempo), actualizar los termostatos.

**Widget**: _Resumen de la calefacción_ muestra la conexión y la temperatura, el objetivo y el modo de cada termostato, con un botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-watts-vision/issues). Si hay dispositivos no disponibles, compruebe en la aplicación Vision+ que la pasarela está en línea.
