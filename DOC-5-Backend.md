---
version: 1.2.0
estado: aprobado
doc: DOC-5-Backend
titulo: Esquema de Backend — Ayaclothes
autor: Quispe Llallahui Mauro
fecha: 25 de junio de 2026
depende-de: DOC-4-AppFlow
habilita: DOC-6-Plan
aprobado: true
---

# §5 DOC-5 — Esquema de Backend

### Propósito

Define la arquitectura lógica del backend y del esquema de datos que da soporte a las pantallas y flujos de la aplicación. Configura las tablas en PostgreSQL para almacenar la clasificación de los emprendimientos por categorías y detalla las restricciones de integridad y consultas de filtrado en Supabase.

---

## 5.1 Entidades de datos y relaciones

```mermaid
erDiagram
    profiles ||--o| stores : "posee (1-a-1)"
    profiles ||--o{ orders : "crea (1-a-N)"
    stores ||--o{ products : "vende (1-a-N)"
    stores ||--o{ orders : "recibe (1-a-N)"
    orders ||--o{ order_items : "contiene (1-a-N)"
    products ||--o{ order_items : "se incluye en (1-a-N)"
```

### 1. Entidad: `profiles`
*(Mantiene sus atributos previos relacionados con el perfil de usuario).*

### 2. Entidad: `stores`
- **Descripción**: Información comercial, clasificación y diseño de los talleres artesanales y tiendas físicas en Ayacucho.
- **Atributos**:
  - `id` (uuid, PK): Identificador único de la tienda.
  - `owner_id` (uuid, FK a `profiles`): Perfil del artesano dueño.
  - `name` (text): Nombre de la tienda.
  - `description` (text): Especialidad del negocio.
  - **`category`** (text): Rubro del emprendimiento. Restringido por base de datos mediante un check constraint:
    `category IN ('ropa', 'artesania', 'regalos', 'libreria', 'plantas', 'estetica', 'otros')`.
  - `latitude` (numeric(10, 8)): Coordenada latitud de Google Maps para retiro físico.
  - `longitude` (numeric(10, 8)): Coordenada longitud de Google Maps para retiro físico.
  - `address_reference` (text): Referencia de ubicación física.
  - `business_hours` (jsonb): Horarios de atención.
  - `logo_url` (text, opcional): Logotipo.
  - `cover_url` (text, opcional): Portada.
  - `theme_settings` (jsonb): Configuración dinámica de colores libres.
  - `created_at` (timestamp): Fecha de creación.

### 3. Entidad: `products`
*(Mantiene sus atributos de producto asociados a una tienda física).*

---

## 5.2 Operaciones por entidad

- **`stores`**:
  - **Crear**: Emprendedor autenticado sin tienda previa. Debe ingresar obligatoriamente una categoría válida.
  - **Leer**: Público (filtrable por `category` en SCR-01).
  - **Actualizar**: Emprendedor propietario (puede cambiar de categoría si decide expandirse o reestructurar su rubro).
  - **Eliminar**: Ninguno.

---

## 5.3 Reglas de negocio invisibles

- **RN-06 — Validación y Restricción de Rubros**:
  Para garantizar la integridad y la correcta ordenación del catálogo, la columna `category` de la tabla `stores` se define en PostgreSQL de la siguiente manera:
  ```sql
  ALTER TABLE stores 
  ADD CONSTRAINT check_store_category 
  CHECK (category IN ('ropa', 'artesania', 'regalos', 'libreria', 'plantas', 'estetica', 'otros'));
  ```
  Se creará un índice en la columna `category` (`CREATE INDEX idx_stores_category ON stores(category);`) para garantizar consultas y respuestas de filtrado instantáneas en el carrusel de SCR-01.

---

## 5.6 Correspondencia AppFlow — datos

| Pantalla | Entidad que alimenta | Operación requerida |
|---|---|---|
| **SCR-01 — Catálogo** | `products` (unido con `stores` para filtrar por `stores.category`) | Lectura (Listado filtrado por el carrusel de categorías de tienda) |
| **SCR-03 — Registro Tienda** | `stores` | Escritura (Creación o edición de tienda, incluyendo obligatoriamente el campo `category`) |