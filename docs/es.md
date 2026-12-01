# Brink Home

Ventilación Brink: controle y supervise su unidad de ventilación Brink a través de la nube Brink Home.

## Instalación

En Gladys, abra **Integraciones** y la tienda de integraciones externas. Busque **Brink Home** y pulse **Instalar**. Espere a que arranque el contenedor.

## Configuración

Introduzca el usuario y la contraseña de su cuenta Brink Home (la de la app Brink Home o de brink-home.com). El intervalo de actualización es de 120 segundos por defecto (mínimo 60). **Probar la conexión** comprueba la cuenta. La integración usa la nube (www.brink-home.com): se necesita acceso a internet.

## Uso

Cada unidad de la cuenta aparece como un dispositivo, identificado por su número de serie. Controles: nivel de ventilación (0 a 3) y modo (automático, manual, vacaciones, fiesta, noche); al fijar un nivel la unidad pasa primero a manual. Sensores, publicados cuando la unidad los informa: temperatura del aire exterior, de impulsión y de extracción, humedad, CO2, caudales y días desde el reinicio del filtro. El estado de conexión muestra un mensaje distinto si la contraseña es incorrecta.

## Escenas y paneles

**Disparadores:** filtro por cambiar, alerta activada, pasarela sin conexión (se disparan al cambiar, nunca de nuevo al reiniciar). **Acciones:** ajustar el nivel de ventilación, ajustar el modo, actualizar los datos. **Widget:** _Estado de la ventilación_ muestra pasarela, nivel, modo, filtro y alertas, con botones de nivel.

## Límites

La API de Brink Home no está documentada: se escribió a partir de la integración comunitaria de Home Assistant y aún no se ha probado con una cuenta real. Informe de cualquier problema.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-brink-home/issues).
