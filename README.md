# TCT$RK

**[Explorar la colección](https://tctsrk.andresdlt.chatgpt.site)** · [Ficha en el portafolio](https://andres-dlt.github.io/?lang=es&q=tctsrk) · [English guide](README.en.md)

Elige una talla y cambia la cantidad en la bolsa. La interfaz calcula el subtotal visible y el servidor consulta el catálogo para preparar el pago con precios de confianza. Puedes explorar la tienda y detenerte antes de ingresar datos de pago.

[Código](#guía-del-código) · [Inicio local](#desarrollo-local) · [Prueba de compra](#prueba-de-compra) · [Pruebas](#pruebas)

Tienda de streetwear en español con Next.js, Stripe Checkout y Supabase. La colección de muestra incluye sudadera, playera, pantalón cargo y gorra. Los precios se muestran en pesos mexicanos y se almacenan en centavos.

![Campaña de la colección TCT$RK](public/shop/campaign.jpg)

## Guía del código

La tienda de ropa TCT$RK usa el catálogo de [`lib/catalog.json`](lib/catalog.json) y las rutas de [`pages/api/`](pages/api/). Verifica que el pedido use los precios del servidor y contrasta su registro con el esquema de [`supabase/`](supabase/). Usa el modo de prueba de Stripe.

### Comprobación práctica

Si Stripe completa una compra de prueba pero el pedido no aparece, revisa la entrega del evento `checkout.session.completed` a `/api/webhook`. Comprueba que el secreto de firma corresponde al destino local. Evita reutilizar claves reales en la prueba.

## Prueba guiada

Añade **Hoodie Sombra** en M. Al pasar de una a dos unidades el subtotal cambia de **1,190 a 2,380 MXN**. Cambia la talla para crear otra variante. Vacía la bolsa sin pagar. Este recorrido comprueba el escaparate. La integración de cobro se verifica por separado en modo de prueba.

```mermaid
flowchart LR
  A["Bolsa"] --> B["API de Next.js"] --> C["Stripe Checkout"] --> D["Webhook firmado"] --> E["Pedido en Supabase"]
```

La [API](lib/api.js) comprueba que la talla exista y admite de 1 a 10 unidades por variante. Obtiene el precio del catálogo y genera la sesión en centavos. El regreso del navegador a la tienda no confirma el pago. El webhook valida la firma y el estado de la sesión, y utiliza `session_id` para evitar pedidos duplicados. [Esquema SQL](supabase/setup.sql) · [Pruebas de la API](tests/api.test.js)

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
