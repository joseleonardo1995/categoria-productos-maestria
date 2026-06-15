# CRUD Seguro de Productos y Categorías - ESPAM

API REST en NestJS + PostgreSQL para gestionar productos y categorías aplicando principios básicos de SSDLC en implementación.

## Seguridad implementada

- UUID obligatorio como identificador de recursos.
- Validación estricta con `class-validator`.
- Saneamiento básico: normalización de nombres y `trim()`.
- Consultas parametrizadas mediante TypeORM.
- Logging seguro en tabla `audit_logs` sin guardar contraseñas, tokens ni datos sensibles.
- Manejo seguro de errores mediante filtro global.
- Límite de tamaño de petición JSON a 1 MB.
- Cabeceras seguras con Helmet.
- Rate limiting global con `@nestjs/throttler`.
- Validación de UUID en parámetros de ruta.

## Instalación

```bash
npm install
```

## Configuración

Copiar el archivo de ejemplo:

```bash
cp .env.example .env
```

Crear la base de datos en PostgreSQL y ejecutar:

```bash
psql -U postgres -d productos_categorias_espam -f database.sql
```

## Ejecución

```bash
npm run start:dev
```

## Endpoints de categorías

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/categories` | Crear categoría |
| GET | `/categories` | Listar categorías activas |
| GET | `/categories/{id}` | Consultar categoría por UUID |
| PUT | `/categories/{id}` | Actualizar categoría |
| DELETE | `/categories/{id}` | Eliminación lógica |

## Endpoints de productos

| Método | Endpoint | Descripción |
|---|---|---|
| POST | `/products` | Crear producto |
| GET | `/products` | Listar productos activos |
| GET | `/products/{id}` | Consultar producto por UUID |
| PATCH | `/products/{id}` | Actualizar producto |
| DELETE | `/products/{id}` | Eliminación lógica |

## Ejemplo POST /products

```json
{
  "name": "teclado",
  "description": "Teclado mecánico",
  "price": 45.50,
  "stock": 12,
  "categoryId": "UUID-DE-CATEGORIA",
  "imageUrl": "https://example.com/teclado.jpg"
}
```

## Tabla de controles por endpoint

| Endpoint | Controles aplicados |
|---|---|
| POST /products | Validación de campos, UUID de categoría, TypeORM parametrizado, logging CREATE, errores seguros |
| GET /products | Validación de filtros, TypeORM parametrizado, logging ACCESS |
| GET /products/{id} | Validación UUID, TypeORM parametrizado, logging ACCESS, error 404 controlado |
| PATCH /products/{id} | Validación UUID, validación parcial, TypeORM parametrizado, logging UPDATE |
| DELETE /products/{id} | Validación UUID, eliminación lógica, logging DELETE |
| POST /categories | Validación de campos, TypeORM parametrizado, logging CREATE |
| GET /categories | Consulta segura, logging ACCESS |
| GET /categories/{id} | Validación UUID, consulta segura, logging ACCESS |
| PUT /categories/{id} | Validación UUID, validación parcial, logging UPDATE |
| DELETE /categories/{id} | Validación UUID, eliminación lógica, logging DELETE |
