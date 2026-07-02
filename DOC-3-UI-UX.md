---
version: 1.2.0
estado: aprobado
doc: DOC-3-UI/UX
titulo: Diseño UI/UX — Ayaclothes
autor: Quispe Llallahui Mauro
fecha: 25 de junio de 2026
depende-de: DOC-2-TRD
habilita: DOC-4-AppFlow
aprobado: true
---

# §3 DOC-3 — Diseño UI/UX

### Propósito

Establece cómo se ve y cómo se siente usar la aplicación antes de construir una sola pantalla. Define la experiencia visual, la paleta de colores de la aplicación base, el motor de personalización estética y la **clasificación y filtrado de emprendimientos por categorías** (ropa, artesanía, regalos, librerías, plantas, productos estéticos, entre otros).

---

## 3.1 Principios de experiencia

- **Principio: Claridad y Foco Móvil**
  - **Significa**: Las pantallas muestran solo la información esencial de forma espaciosa. Los botones de acción principal son grandes (mínimo 48px de altura) para facilitar la pulsación en dispositivos móviles en movimiento.
  - **No significa**: Ocultar datos obligatorios como precios, stock disponible o información de entrega.
  - **Ejemplo**: El catálogo muestra fotos y precio de forma destacada, omitiendo detalles técnicos que se reservan para la pantalla de producto.

- **Principio: Visibilidad de Red y Sincronización**
  - **Significa**: El usuario siempre tiene certeza del estado de su conexión y de sus operaciones. Si se realiza una compra sin red, se muestra un banner indicador y el pedido se visualiza con la etiqueta "Guardado localmente (se enviará al recuperar señal)".
  - **No significa**: Interrumpir el flujo de compra con ventanas emergentes de error que impidan continuar navegando.
  - **Ejemplo**: Un banner persistente de color naranja en la parte superior indica "Operando sin conexión".

- **Principio: Libre Expresión Estética y Marca Propia**
  - **Significa**: Cada artesano personaliza estéticamente su perfil de tienda (colores de fondo, texto y botones, logotipo y banner de portada) para proyectar su identidad libremente.
  - **No significa**: Alterar la estructura y estilos globales de la aplicación principal (como el buscador del catálogo principal o el flujo de checkout).
  - **Ejemplo**: Al entrar al catálogo específico o detalle de un artesano, la interfaz adopta automáticamente los colores y banner seleccionados por él.

- **Principio: Categorización y Descubrimiento Local**
  - **Significa**: Los emprendimientos están agrupados de forma clara en categorías lógicas para que el comprador pueda encontrar rápidamente lo que busca (artesanía, ropa, plantas, libros, regalos, cosméticos).
  - **No significa**: Impedir búsquedas cruzadas de productos individuales que pertenezcan a distintas tiendas.
  - **Ejemplo**: Un comprador puede tocar la categoría "Viveros / Plantas" para ver de inmediato únicamente las tiendas de plantas registradas en Ayacucho.

---

## 3.2 Categorías de emprendimientos y diseño visual

### Listado Maestro de Categorías
Los negocios registrados en la aplicación deben clasificarse obligatoriamente bajo uno de los siguientes rubros:
1. **Tienda de Ropa / Confección**: Negocios textiles, trajes típicos, modas.
2. **Artesanía / Alfarería**: Ceramistas de Quinua, escultores en piedra de Huamanga, tejedores de retablos.
3. **Tienda de Regalos / Detalles**: Flores, chocolates locales, tarjetas, souvenirs.
4. **Librería / Papelería**: Textos escolares, material educativo, libros de historia regional.
5. **Tienda de Plantas / Vivero**: Plantas ornamentales, insumos para jardín, flores locales.
6. **Productos Estéticos / Belleza**: Perfumería, jabones artesanales, cosméticos locales.
7. **Otros Rubros**: Negocios locales que no encajen en las categorías previas (ej. queserías).

### Paleta de la Aplicación General
- **Primario**: Terracota (`#D35400`)
- **Secundario**: Azul Andino Profundo (`#2C3E50`)
- **Fondo General**: Blanco Hueso (`#FAFAFA`)

*(Se conservan las recomendaciones de colores de alto contraste y los criterios de tipografía del diseño base).*

---

## 3.3 Pantallas principales esbozadas

### SCR-01 — Catálogo Principal y Directorio de Tiendas
- **Propósito**: Explorar productos y tiendas de Ayacucho.
- **Elementos obligatorios**:
  - **Carrusel de Categorías de Tiendas (Superior)**: Iconos interactivos deslizables horizontalmente para filtrar la app:
    - 👕 *Ropa / Confección*
    - 🏺 *Artesanía*
    - 🎁 *Regalos*
    - 📚 *Librerías*
    - 🪴 *Plantas / Vivero*
    - 💄 *Estética / Cosmética*
    - 🛍️ *Todos*
  - Buscador superior por producto o nombre de tienda.
  - Listado de productos destacados del rubro seleccionado, indicando la tienda propietaria.
- **Roles**: Comprador (Público).

### SCR-02 — Detalle de Producto y Tienda
- **Propósito**: Visualizar la información de un producto.
- **Estilo Dinámico**: Aplica los colores libres, banner y logotipo del artesano.
- **Elementos obligatorios**: Carrusel de fotos, logotipo de la marca, nombre del negocio, **etiqueta de la categoría del emprendimiento** (ej. *"Rubro: Librería"*), descripción, precio, stock, horarios de atención y mapa de retiro.
- **Roles**: Comprador (Público).

### SCR-03 — Registro, Perfil y Marca de Tienda
- **Propósito**: Registrar y configurar la tienda física y estilos estéticos.
- **Elementos obligatorios**:
  - **Datos del Negocio**: Nombre, teléfonos, horarios de atención, coordenadas del mapa de Google Maps, referencia textual de ubicación.
  - **Clasificación**: **Selector desplegable (dropdown) obligatorio: "Categoría de Emprendimiento"** (con las 7 opciones del Listado Maestro).
  - **Personalización de Marca**: Selector libre de colores (fondo, texto, botones), logotipo y banner de portada.
- **Roles**: Emprendedor / Artesano.

### SCR-04 — Carrito y Checkout Híbrido
- **Propósito**: Confirmar la compra y seleccionar retiro (evalúa horarios de tienda) o delivery (mapa + referencias).
- **Roles**: Comprador.

### SCR-05 — Panel de Control del Emprendedor (Gestión de Stock)
- **Propósito**: Administrar stock e ingresar a la edición de perfil, marca y rubro de tienda (SCR-03).
- **Roles**: Emprendedor / Artesano (Autenticado).

---

## 3.4 Patrones de interacción

- **Patrón de Filtro Rápido (Home Grid)**: Al tocar una categoría en el carrusel de SCR-01, los productos y tiendas mostrados debajo cambian mediante una animación de desvanecimiento suave para mostrar solo el rubro elegido.
- **Patrón de Validación de Rubro**: En SCR-03, si el usuario intenta guardar la tienda sin seleccionar una categoría de la lista desplegable, el sistema marca el campo en rojo e indica: *"Por favor, selecciona el rubro de tu emprendimiento para que tus clientes te encuentren fácilmente"*.