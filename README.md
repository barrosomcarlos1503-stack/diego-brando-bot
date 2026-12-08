# Diego Brando Bot

Bot de WhatsApp basado en Node.js y Baileys 7.1.1.

## Despliegue en Railway

1. Crea un servicio nuevo desde este repositorio.
2. En **Variables**, configura:
   - `PAIRING_NUMBER`: número de WhatsApp con código de país, solo dígitos (sin + ni espacios).
   - `OWNER_NUMBER`: número del owner, solo dígitos.
   - `DATA_DIR`: `/data`
   - `SESSION_DIR`: `/data/session`
   - `SUBBOT_SESSION_DIR`: `/data/subbot_sessions`
3. Añade un **Volume** al servicio y monta el volumen en `/data`. Esto es necesario para conservar la sesión y las bases de datos cuando el servicio se reinicie o se vuelva a desplegar.
4. Despliega. En los logs aparecerá el código de vinculación. En WhatsApp abre **Dispositivos vinculados > Vincular con número de teléfono** e introduce el código.
5. Después de vincular, no vuelvas a cambiar `PAIRING_NUMBER` salvo que necesites vincular otra vez.

Railway ejecuta `npm start` automáticamente. El endpoint `/health` responde para comprobar que el proceso está activo.

## Ejecución local

```bash
npm install
PAIRING_NUMBER=549XXXXXXXXX npm start
```

## Datos persistentes

Guarda el volumen montado en `/data`. No subas credenciales de WhatsApp, carpetas de sesión, archivos `.env` ni bases de datos privadas al repositorio.

## Comandos

Prefijo por defecto: `.`. Usa `.menu` en WhatsApp para ver los comandos disponibles.
