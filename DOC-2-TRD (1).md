---
version: 1.0.0
estado: aprobado
doc: DOC-2-TRD
titulo: Technical Requirements Document — Ayaclothes
autor: Quispe Llallahui Mauro
fecha: 25 de junio de 2026
depende-de: DOC-1-PRD
habilita: DOC-3-UI/UX
aprobado: true
---

# §2 DOC-2 — TRD (Technical Requirements Document)

### Propósito

Traduce cada decisión del PRD al lenguaje técnico. Justifica la elección del stack tecnológico a partir de las restricciones de conectividad y la realidad operativa de los usuarios en la región de Ayacucho, estableciendo la arquitectura base y las restricciones no negociables.

---

## 2.1 Stack tecnológico con justificación

### Frontend

- **Tecnología**: **React.js + Vite** configurado como **PWA (Progressive Web App)**.
- **Justificación**:
  - **Contexto del usuario**: Los artesanos y compradores locales usan smartphones de gama media-baja con conectividad móvil inestable (3G/4G intermitente) (PRD §1.2).
  - **Resiliencia offline**: Una PWA con *Service Workers* permite cachear los recursos estáticos (HTML, JS, CSS, imágenes principales) para que la aplicación cargue de inmediato incluso sin señal.
  - **Almacenamiento Local**: Uso de **IndexedDB** (a través de `localforage`) para almacenar el catálogo localmente y encolar las transacciones y actualizaciones de stock diferidas cuando no hay señal.
  - **Ligereza**: Vite provee una compilación optimizada con *code-splitting* automático, reduciendo el tamaño del bundle inicial para descargas rápidas en redes lentas.

### Backend

- **Tecnología**: **Supabase (Serverless / Postgres)**.
- **Justificación**:
  - **Eficiencia y Costos**: Elimina la necesidad de aprovisionar y mantener un servidor dedicado, lo que minimiza el costo operativo inicial a cero (requisito MVP).
  - **Edge Functions**: Lógica de negocio específica en servidor (como envío de notificaciones ligeras o validación final de stock en concurrencia) mediante Supabase Edge Functions (Deno/TypeScript) ejecutadas bajo demanda.

### Base de datos

- **Tecnología**: **PostgreSQL** (gestionado por Supabase).
- **Justificación**:
  - **Seguridad nativa**: Políticas **RLS (Row Level Security)** que validan directamente en base de datos que un artesano solo pueda modificar el stock de su propia tienda.
  - **Soporte Geográfico**: PostgreSQL cuenta con capacidades robustas para almacenar coordenadas latitud/longitud en formato numérico (`numeric(10, 8)`) para georreferenciación de tiendas y entregas.

### Geolocalización y Mapas

- **Tecnología**: **Google Maps Javascript SDK** y **Geocoding API**.
- **Justificación**:
  - **Ubicación de Tiendas**: Permite al artesano posicionar un marcador en el mapa para el retiro físico del producto (PRD §1.4).
  - **Dirección de Entrega**: El comprador puede validar visualmente el punto exacto de despacho y autocompletar calles, reduciendo demoras por referencias imprecisas.
  - **Modo offline de mapas**: Como alternativa robusta ante fallos de carga del SDK de Google Maps (por falta de red), el frontend tendrá un modo de contingencia que permitirá registrar las coordenadas GPS nativas del dispositivo (si está en el sitio) o capturar únicamente el formulario de referencias textuales detalladas hasta que vuelva la conexión.

### Constructor IA

- **Tecnología**: **Antigravity** (Asistente de codificación de Google DeepMind).
- **Justificación**: Ejecuta la construcción sistemática basándose en el orden del plan de implementación aprobado.

### Despliegue

- **Tecnología**: **Vercel** para el Frontend + **Supabase Cloud** para el Backend y Base de Datos.
- **Justificación**:
  - **Despliegue Continuo**: Vercel se integra nativamente con GitHub/GitLab, realizando deploys automáticos de la PWA.
  - **Costo Cero**: Ambos proveedores cuentan con tiers gratuitos amplios, ideales para la validación inicial del MVP con 20-40 emprendimientos.

---

## 2.2 Arquitectura base del sistema

El sistema sigue una arquitectura **Client-Side First con Sincronización Diferida**.

```mermaid
graph TD
    subgraph Cliente (Dispositivo Móvil PWA)
        UI[Pantallas React] <--> Cache[Caché IndexedDB / localForage]
        UI <--> SW[Service Worker - Offline Assets]
        UI <--> Maps[Google Maps SDK / GPS nativo]
        SyncMgr[Data Sync Manager - Cola de Envío] <--> Cache
    end
    subgraph Servidor (Nube)
        SupaAPI[Supabase API / PostgREST] <--> SyncMgr
        SupaAuth[Supabase Auth] <--> UI
        EdgeFunc[Edge Functions / Notificaciones] <--> SupaAPI
        DB[(PostgreSQL Database + RLS)] <--> SupaAPI
        MapsAPI[Google Maps Geocoding API] <--> UI
    end
```

### Flujo de Operaciones:

1. **Lectura de Catálogo y Stock**:
   - Al cargar la app, se intentan descargar los últimos datos de Supabase. Si tiene éxito, se actualiza el almacenamiento local (`IndexedDB`).
   - Si no hay conexión, la app lee directamente desde `IndexedDB` y muestra el catálogo y stock cached con una alerta visible: *"Mostrando datos sin conexión"*.
2. **Registro de Pedido (Comprador)**:
   - El cliente realiza la compra y proporciona su ubicación (Google Maps o GPS/Referencias).
   - El sistema descuenta el stock localmente de inmediato para evitar que el mismo usuario intente comprar el mismo producto duplicado.
   - Si no hay red, la orden se encola en el `Data Sync Manager` local en estado `pendiente_sincronizacion`.
3. **Sincronización Diferida**:
   - El `Data Sync Manager` detecta la restauración de la red (evento `online` del navegador).
   - Envía las órdenes encoladas a Supabase en orden cronológico.
   - La base de datos aplica una transacción atómica: valida stock real en Supabase, registra el pedido y actualiza el stock definitivo. Si hay conflicto (cruce de stock extremo), notifica al artesano y al cliente para resolución manual.

---

## 2.3 Restricciones técnicas no negociables

- **RNT-01 — Seguridad de Credenciales**: Ninguna API key privada o clave de base de datos debe estar hardcodeada en el código del frontend. Se usarán variables de entorno (`.env`). La API Key de Google Maps expuesta en el cliente debe estar restringida por dominio/HTTP Referrer en la consola de Google Cloud.
- **RNT-02 — Resiliencia Offline (MUST)**: El proceso de checkout no debe fallar catastróficamente por caídas de red. Si se pierde la conexión a mitad de la orden, los datos del pedido y de geolocalización deben persistirse localmente y reintentarse de forma automática.
- **RNT-03 — Compatibilidad Móvil**: La app debe ser responsiva y fluida en navegadores móviles integrados (Android WebView, Chrome Mobile, Safari iOS) en teléfonos de gama baja (mínimo de 2GB de RAM).
- **RNT-04 — Trazabilidad Logística**: Toda tienda física registrada debe proveer obligatoriamente:
  - Coordenadas geográficas `(latitude, longitude)`.
  - Horarios de atención estructurados por día (ej. Lunes-Viernes 09:00-18:00).
  - Un campo de referencia de texto descriptivo (ej. *"A media cuadra de la Plaza de Armas, portón azul"*).

---

## 2.4 Decisiones de arquitectura registradas

### ADR-001: PWA con IndexedDB para Soporte Offline
- **Contexto**: Baja conectividad en Ayacucho impide el flujo sincrónico tradicional de compra.
- **Opciones**: 
  1. Aplicación web tradicional (falla sin red).
  2. App nativa en Kotlin/Swift (alto costo de desarrollo).
  3. PWA con React + IndexedDB (Elegida).
- **Justificación**: La PWA provee la experiencia de una app instalable sin fricción de descarga en tiendas y permite el almacenamiento local de bajo peso.
- **Consecuencias**: Requiere mayor complejidad en el frontend para gestionar la sincronización y resolver conflictos de stock.

### ADR-002: Supabase Serverless con Políticas RLS
- **Contexto**: Necesidad de un backend seguro con control de roles sin presupuestos para hosting dedicados.
- **Opciones**:
  1. Node.js + Express en VPS (Railway/AWS) con Postgres.
  2. Supabase Serverless (Elegida).
- **Justificación**: Supabase genera APIs instantáneas y seguras mediante RLS directamente sobre PostgreSQL, acelerando el desarrollo del MVP y manteniendo los costos en cero.
- **Consecuencias**: La lógica de negocio pesada o transacciones complejas deben implementarse mediante funciones Postgres (PL/pgSQL) o Edge Functions.

### ADR-003: Google Maps con Contingencia GPS/Textual
- **Contexto**: Integración de mapas requerida para la precisión logística, pero dependiente de red para la descarga de mosaicos y scripts de Google.
- **Opciones**:
  1. Google Maps JS SDK (Exclusivo).
  2. Formulario de direcciones tradicional (Poco preciso).
  3. Google Maps SDK + Respaldo de Captura GPS local y referencias (Elegida).
- **Justificación**: Google Maps garantiza una precisión excelente. Al añadir una contingencia de captura de GPS nativo del dispositivo y texto, aseguramos que el sistema funcione aun si los mapas visuales no cargan.
- **Consecuencias**: Incremento leve en la complejidad del formulario de registro de ubicación.
