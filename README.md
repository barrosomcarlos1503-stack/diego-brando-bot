# Diego Brando Bot

Bot de WhatsApp con Node.js y Baileys. Proyecto modular preparado para Termux y Railway.

## Requisitos

- Node.js 20 o superior (Node 24 recomendado para Railway)
- npm
- Una cuenta de WhatsApp para vincular el bot

## Instalación

```bash
npm install
cp .env.example .env
```

Completa `.env`. Para la primera vinculación configura `PAIRING_NUMBER` con el número internacional, solo dígitos. `PAIRING_CODE` es opcional; usa el código personalizado de 8 caracteres configurado para el proceso de vinculación.

## Ejecutar y comprobar

```bash
npm test
npm run check
npm start
```

En WhatsApp abre **Dispositivos vinculados > Vincular un dispositivo > Vincular con número de teléfono** e introduce el código mostrado en la consola.

## Railway

Configura las variables de entorno de `.env.example`. Añade un volumen persistente montado en `/app/data`; sin almacenamiento persistente WhatsApp puede pedir vincular otra vez después de un redeploy o reinicio.

- Start command: `npm start`
- Node: 24 recomendado
- No subas `.env`, `data/`, credenciales ni archivos de sesión al repositorio.

## Seguridad

Las sesiones contienen credenciales de WhatsApp. Mantén `data/` fuera de Git y no compartas los códigos de vinculación.
