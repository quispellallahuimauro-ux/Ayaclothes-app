---
version: 1.2.0
estado: aprobado
doc: DOC-7-Ejecucion
titulo: Documento de Ejecución — Ayaclothes
autor: Quispe Llallahui Mauro
fecha: 25 de junio de 2026
depende-de: DOC-1-PRD · DOC-2-TRD · DOC-3-UI/UX · DOC-4-AppFlow · DOC-5-Backend · DOC-6-Plan
habilita: construcción del sistema
aprobado: true
---

# §7 DOC-7 — Documento de Ejecución

### Propósito

Es el punto de entrega formal donde el orquestador declara que los 6 documentos de planificación anteriores están cerrados y aprobados, y autoriza la construcción de **Ayaclothes**. El constructor IA actuará bajo directivas estrictas, respetando la clasificación por categorías de tiendas y la resiliencia offline.

---

## 7.1 Declaración formal de aprobación

**Declaración de aprobación**
- **Proyecto**: Ayaclothes
- **Orquestador**: Quispe Llallahui Mauro
- **Fecha de aprobación**: 25 de junio de 2026

Los siguientes documentos representan la fuente de verdad del sistema a construir, actualizados para dar soporte a la clasificación de emprendimientos locales.

| Documento | Versión | Fecha de aprobación |
|---|---|---|
| **DOC-1 — PRD** | 1.0.0 | 25 de junio de 2026 |
| **DOC-2 — TRD** | 1.0.0 | 25 de junio de 2026 |
| **DOC-3 — UI/UX** | 1.2.0 | 25 de junio de 2026 |
| **DOC-4 — AppFlow** | 1.2.0 | 25 de junio de 2026 |
| **DOC-5 — Backend** | 1.2.0 | 25 de junio de 2026 |
| **DOC-6 — Plan** | 1.2.0 | 25 de junio de 2026 |

---

## 7.2 Instrucción al constructor IA

**Eres el constructor de este sistema.** Tu trabajo es generar código que implemente exactamente las especificaciones aprobadas, centrándote en el filtrado dinámico del catálogo por categorías de tienda, el mapa de Google Maps, y la cola de sincronización diferida offline.

---

## 7.3 Orden de construcción autorizado

### PASO 1 — Fundación del proyecto
- Configurar repositorio frontend React Vite PWA y conectarlo a Vercel.
- Inicializar Supabase Cloud, creando los buckets públicos `product-images` y `store-assets`.

### PASO 2 — Autenticación y Perfil de Usuario
- Desarrollar login/registro en frontend (SCR-07) y crear la tabla `profiles` con políticas RLS activas en Supabase.

### PASO 3 — Esquema de Tienda, Categorías y Geolocalización
- Crear la tabla `stores` con soporte para coordenadas de Google Maps, horarios JSONB, marca personalizada (`logo_url`, `cover_url`, `theme_settings`) y la **columna `category` con check constraint de rubros válidos**.
- Desarrollar la pantalla **SCR-03** incluyendo el mapa de Google Maps con contingencia de GPS local y texto, y el dropdown obligatorio de categoría.

### PASO 4 — Módulo de Personalización de Marca y Compresión
- Implementar en **SCR-03** los selectores de colores, previsualización interactiva, carga de logotipo/portada con compresión WebP en cliente y cola de guardado local Base64.

### PASO 5 — Catálogo Dinámico con Carrusel de Categorías
- Construir **SCR-01** (Catálogo) incorporando el carrusel superior de rubros de tiendas. Al seleccionar un rubro, el frontend filtra los productos y tiendas uniendo la grilla con `stores.category`.
- Desarrollar **SCR-02** (Detalle de Producto) aplicando el tema de colores, logotipo y banner dinámicos de la tienda asociada.
- Desarrollar el panel de stock (**SCR-05**) y el formulario de productos (**SCR-08**).

### PASO 6 — Checkout Híbrido y Sincronización Diferida
- Programar las tablas `orders` y `order_items` con transacciones de stock atómicas en base de datos.
- Desarrollar **SCR-04** (Carrito y Checkout) evaluando si la tienda física seleccionada para retiro se encuentra abierta u offline.
- Programar el `Data Sync Manager` para procesar la cola de pedidos e imágenes Base64 cuando vuelva la red.

---

## 7.4 Restricciones absolutas de construcción

- **RC-01**: Ninguna credencial ni claves de API en el código fuente.
- **RC-02**: No construir pantallas fuera del inventario del DOC-4.
- **RC-03**: Políticas RLS de Supabase activas en base de datos y buckets.
- **RC-04**: El renderizado del checkout nunca debe congelarse si la API de Google Maps falla en descargar (contingencia GPS y referencias).
- **RC-05**: Descuento de stock atómico.
- **RC-06**: Temas dinámicos con colores por defecto si hay valores nulos.
- **RC-07**: Compresión local obligatoria de imágenes a WebP en el cliente.
- **RC-08 — Integridad de Categorización**: Cada tienda registrada debe tener asociada una categoría válida en base de datos. Ninguna tienda puede crearse con valor nulo en `category`.
