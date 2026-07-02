---
version: 1.2.0
estado: aprobado
doc: DOC-4-AppFlow
titulo: AppFlow — Ayaclothes
autor: Quispe Llallahui Mauro
fecha: 25 de junio de 2026
depende-de: DOC-3-UI/UX
habilita: DOC-5-Backend
aprobado: true
---

# §4 DOC-4 — AppFlow

### Propósito

Mapea cada pantalla, cada decisión y cada camino posible dentro de la aplicación. Describe el comportamiento dinámico de la navegación, integrando los flujos de personalización de marca de la tienda, la carga multimedia y la **navegación y filtrado por categorías de emprendimientos** en el catálogo principal.

---

## 4.1 Inventario de pantallas

- **ID: SCR-01 — Catálogo Principal y Directorio de Tiendas**
  - **Propósito**: Ver productos y tiendas de Ayacucho, filtrando dinámicamente por categoría de emprendimiento.
  - **Tipo**: Público.

- **ID: SCR-02 — Detalle de Producto y Tienda**
  - **Propósito**: Visualizar el producto y el perfil de la tienda, aplicando los estilos, logotipo, portada y rubro del artesano.
  - **Tipo**: Público.

- **ID: SCR-03 — Registro, Perfil y Marca de Tienda**
  - **Propósito**: Configurar datos comerciales, mapa, horarios semanales, la categoría de emprendimiento (rubro), los colores libres, el logotipo y la portada de marca.
  - **Tipo**: Autenticado.

- **ID: SCR-04 — Carrito y Checkout Híbrido**
  - **Propósito**: Revisar ítems, seleccionar entrega (Retiro con validación de horarios / Delivery) y confirmar pedido.
  - **Tipo**: Autenticado para confirmación.

- **ID: SCR-05 — Panel de Gestión del Emprendedor**
  - **Propósito**: Administrar stock e ingresar a la configuración de perfil, marca y rubro de tienda (SCR-03).
  - **Tipo**: Autenticado.

---

## 4.2 Mapa de transiciones

- **Origen**: SCR-01 (Catálogo)
  - **Acción**: Toca un icono de categoría de tienda en el carrusel superior (ej. 📚 Librerías).
  - **Destino**: SCR-01 (Catálogo filtrado).
  - **Condición**: Ninguna. La grilla se recarga para mostrar únicamente productos y tiendas del rubro seleccionado.

- **Origen**: SCR-01 (Catálogo)
  - **Acción**: Toca una tarjeta de producto.
  - **Destino**: SCR-02 (Detalle y Perfil Tienda).
  - **Condición**: Ninguna. Al cargar SCR-02, la app aplica dinámicamente los estilos y muestra la categoría de la tienda.

- **Origen**: SCR-03 (Registro Tienda y Marca)
  - **Acción**: Selecciona la categoría de emprendimiento del menú desplegable y completa los campos obligatorios.
  - **Destino**: SCR-05 (Panel Gestión).
  - **Condición**: Validación correcta. Si está offline, los datos comerciales y de marca (colores/Base64) se encolan en IndexedDB para envío diferido.

---

## 4.3 Estados alternativos por pantalla

### Estado Vacío (Empty State)
- **SCR-01 (Catálogo Filtrado)**: Si el comprador selecciona una categoría (ej. Plantas/Vivero) y no hay tiendas registradas en ese rubro en Ayacucho, se muestra el texto: *"Aún no hay tiendas registradas en el rubro de Plantas/Vivero. Sé el primero en registrar tu tienda desde el panel de Emprendedor."* con un botón para limpiar filtros.

---

## 4.5 Flujos críticos identificados

### Flujo 2: Registro de Emprendimiento, Categoría, Ubicación y Horarios
- **Actor**: Emprendedor / Artesano
- **Inicio**: SCR-07 (Autenticación exitosa con rol de Emprendedor)
- **Pasos**:
  1. Si no tiene perfil, la app redirige automáticamente a **SCR-03** (Registro de Tienda).
  2. El artesano completa los datos comerciales de su taller/tienda.
  3. **Selecciona obligatoriamente la "Categoría de Emprendimiento" (ej. Artesanía) en el menú desplegable.**
  4. En la sección "Horarios de Atención", define el horario semanal (ej. Lunes a Sábado de 09:00 a 18:00).
  5. En la sección "Ubicación", utiliza el buscador de Google Maps o arrastra el marcador rojo para fijar la ubicación de retiro.
  6. Personaliza su marca subiendo logotipo, banner de portada y seleccionando los colores libres.
  7. Presiona "Guardar Tienda y Estilos" -> Se guardan los datos en la base de datos de Supabase.
- **Fin**: Redirección automática al panel de gestión **SCR-05**.
