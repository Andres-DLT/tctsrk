# TCT$RK

[Abre la tienda TCT$RK](https://tctsrk.andresdlt.chatgpt.site).

Tienda de streetwear en español con Next.js, Stripe Checkout y Supabase. La colección de muestra incluye sudadera, playera, pantalón cargo y gorra. Los precios se muestran en pesos mexicanos y se almacenan en centavos.

## Desarrollo local

1. Con Node.js 22.12 o posterior, ejecuta `npm ci`.
2. Copia `.env.example` a `.env.local`.
3. Ejecuta `supabase/setup.sql` en el editor SQL de tu proyecto Supabase. El script crea el catálogo de prendas en `apparel_products` y reutiliza la tabla `orders` en instalaciones anteriores.
4. Configura `SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY`. Conserva la clave en el servidor.
5. Configura `STRIPE_SECRET_KEY` con una clave de prueba. Ejecuta `stripe listen --events checkout.session.completed --forward-to localhost:3000/api/webhook` y usa su secreto de firma como `STRIPE_WEBHOOK_SECRET`.
6. Define `SITE_URL=http://localhost:3000` y ejecuta `npm run dev`.

El catálogo de muestra y la bolsa funcionan sin credenciales. Para iniciar un pago se necesita la configuración de ambos servicios.

## Prueba de compra

Añade una prenda en dos tallas distintas y cambia la cantidad de una de ellas. Al continuar, Stripe debe mostrar las dos tallas, sus precios y el total en MXN. Completa la compra en modo de prueba y comprueba que existe una fila en `orders` con ambas variantes y la dirección de entrega. El servidor calcula el total con los precios del catálogo y el webhook registra cada sesión pagada una sola vez.

## Pruebas

`npm test` cubre la API sin red: catálogo, validación de la bolsa, precio tomado del catálogo y no del cliente, límite de intentos de pago, firma del webhook y formato del id de pedido. El CI de GitHub Actions ejecuta las pruebas, el build y una auditoría de dependencias en cada push.

## Despliegue en Vercel

1. Importa el repositorio en Vercel. Detecta Next.js y no necesita configuración extra.
2. Añade las variables de `.env.example` en *Settings → Environment Variables* y fija `SITE_URL` al dominio HTTPS final.
3. En Stripe, registra el evento `checkout.session.completed` para `https://<tu-dominio>/api/webhook` y copia el secreto de firma en `STRIPE_WEBHOOK_SECRET`.
4. Haz una compra de prueba y comprueba el pedido en Supabase antes de activar las claves de producción.

El sitio envía cabeceras de seguridad desde `next.config.mjs` y limita a 10 intentos de pago por minuto e IP. Las imágenes, las prendas y los precios de esta colección son de muestra.

## Licencia

MIT © 2026 Andres De La Torre F. Consulta [LICENSE](LICENSE). Las fuentes Barlow se distribuyen con la licencia SIL Open Font License ([OFL.txt](public/fonts/OFL.txt)).
