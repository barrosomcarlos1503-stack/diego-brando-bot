# Diego Brando Bot

Bot de WhatsApp desarrollado con Node.js y Baileys 7.1.1.

## Requisitos

- Node.js 24.x
- npm
- Un número de WhatsApp para vincular el bot

## Instalación

```bash
npm install
```

## Configuración

Copia `.env.example` a `.env` y completa:

- `PAIRING_NUMBER`: número de WhatsApp con código de país, solo dígitos.
- `OWNER_NUMBER`: número del dueño, solo dígitos.
- `PREFIX`: prefijo de comandos (por defecto `.`).
- `DATA_DIR`: carpeta para datos.
- `SESSION_DIR`: carpeta para la sesión de WhatsApp.
- `SUBBOT_SESSION_DIR`: carpeta para sesiones de sub-bots.
- `LOG_LEVEL`: nivel de registro.

No compartas ni subas el archivo `.env` ni los datos de sesión.

## Iniciar

```bash
npm start
```

La primera vez, el bot solicitará un código de vinculación. En WhatsApp abre **Dispositivos vinculados > Vincular con número de teléfono** e introduce el código que aparece en la terminal.

## Comandos

El prefijo predeterminado es `.`. Envía `.menu` en WhatsApp para ver los comandos disponibles.
