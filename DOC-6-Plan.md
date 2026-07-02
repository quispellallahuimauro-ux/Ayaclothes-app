---
version: 1.2.0
estado: aprobado
doc: DOC-6-Plan
titulo: Plan de Implementación — Ayaclothes
autor: Quispe Llallahui Mauro
fecha: 25 de junio de 2026
depende-de: DOC-5-Backend
habilita: DOC-7-Ejecucion
aprobado: true
---

# §6 DOC-6 — Plan de Implementación

### Propósito

Establece la secuencia de construcción del MVP de Ayaclothes. Define el alcance del MVP mínimo incorporando la categorización de los emprendimientos locales, detallando las tareas de base de datos, el filtrado dinámico del catálogo y la gestión de riesgos asociados.

---

## 6.1 Definición explícita del MVP mínimo

### MVP mínimo declarado:
- **Funcionalidades incluidas**:
  - Catálogo de productos general e historial local.
  - **Filtro de Emprendimientos**: Carrusel de selección de categorías en SCR-01 para mostrar tiendas y productos según su rubro (ropa, artesanía, regalos, librerías, plantas, productos estéticos, otros).
  - Registro de perfil de tienda del artesano en SCR-03 con ubicación en mapa, horarios, marcas y **selección obligatoria de la categoría de emprendimiento**.
  - Checkout con horarios (retiro) o coordenadas + referencias (delivery).
  - Cola local de sincronización diferida para transacciones y marca offline.
- **Funcionalidades diferidas**:
  - Pasarelas de pago sincrónicas y notificaciones automáticas por SMS.
- **Justificación**:
  Clasificar las tiendas desde el día uno evita la saturación visual a medida que se registran nuevos artesanos en Ayacucho y organiza el comercio por afinidad de compra.

---

## 6.2 Fases del proyecto

### Fase 0 — Fundación
- Configuración de Git, inicialización de React Vite PWA, y creación de tablas en Supabase incluyendo el check constraint para la categoría de tienda.

### Fase 1 — Núcleo del MVP Mínimo (Offline & Auth)
- Autenticación, Service Workers de caché IndexedDB, y cola local de sincronización diferida.

### Fase 2 — Ubicaciones, Horarios, Marca y Categorías
- Integración de Google Maps y horarios de atención en checkout.
- Desarrollo del formulario de diseño libre, compresión WebP, y el **carrusel de filtrado por categoría de emprendimiento** en el catálogo general.

---

## 6.3 Tareas concretas por fase

### TAREA-002 — Creación de Esquema en Supabase
- **Fase**: 0
- **Descripción**: Crear las tablas. En `stores`, agregar el check constraint `check_store_category` con las opciones: `'ropa'`, `'artesania'`, `'regalos'`, `'libreria'`, `'plantas'`, `'estetica'`, `'otros'`.
- **Criterio de terminado**: Las tablas existen en Supabase y rechazan inserciones de tiendas con categorías no listadas (ej. `'tecnologia'`).
- **Responsable**: Ambos.

### TAREA-005 — Registro de Tienda con Google Maps, Horarios y Categoría
- **Fase**: 2
- **Descripción**: Desarrollar SCR-03 integrando mapa de ubicación, selector de horarios semanales y un selector desplegable (dropdown) obligatorio para el rubro de la tienda.
- **Criterio de terminado**: La tienda se guarda en la base de datos conteniendo la categoría correcta, coordenadas y los horarios estructurados.
- **Responsable**: Constructor IA.

### TAREA-007 — Catálogo Dinámico con Filtro de Categorías
- **Fase**: 2
- **Descripción**: Programar en SCR-01 el carrusel de iconos de categorías. Al seleccionar una categoría, el frontend filtra los productos y tiendas uniendo la grilla con el campo `category` de la tienda propietaria.
- **Criterio de terminado**: Al tocar "Plantas", solo se renderizan tiendas de plantas y sus productos en la pantalla de inicio.
- **Responsable**: Constructor IA.

---

## 6.5 Riesgos anticipados por fase

### RIESGO-05 (Fase 2) — Categorías vacías en el lanzamiento
- **Descripción**: Si un rubro (ej. Librería) no tiene tiendas registradas al lanzar la app, el comprador verá una pantalla en blanco y asumirá que la app falla.
- **Mitigación**: El carrusel de SCR-01 solo mostrará iconos de categorías que tengan al menos una tienda activa en la base de datos (consulta agregada dinámica en el cliente) o mostrará un aviso proactivo de invitación a registrarse en lugar de una pantalla de error.
