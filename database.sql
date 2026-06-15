-- =====================================================
-- BASE DE DATOS: productos_categorias_espam
-- CRUD seguro de productos y categorías con UUID
-- PostgreSQL
-- =====================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS categories CASCADE;

CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(30) NOT NULL UNIQUE,
    description VARCHAR(250),
    "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_category_name_format CHECK (name ~ '^[a-zA-Z0-9\s\-_]+$')
);

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(30) NOT NULL UNIQUE,
    description VARCHAR(250),
    "isActive" BOOLEAN NOT NULL DEFAULT TRUE,
    price NUMERIC(10,2) NOT NULL DEFAULT 0,
    stock INTEGER NOT NULL DEFAULT 0,
    "imageUrl" VARCHAR(500),
    category_id UUID,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_products_categories FOREIGN KEY (category_id)
        REFERENCES categories(id) ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT chk_product_name_format CHECK (name ~ '^[a-zA-Z0-9\s\-_]+$'),
    CONSTRAINT chk_product_price CHECK (price >= 0),
    CONSTRAINT chk_product_stock CHECK (stock >= 0),
    CONSTRAINT chk_product_image_url CHECK ("imageUrl" IS NULL OR "imageUrl" ~* '^https?://')
);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(50) NOT NULL,
    resource VARCHAR(50) NOT NULL,
    resource_id UUID,
    method VARCHAR(10),
    endpoint VARCHAR(150),
    status_code INTEGER,
    message VARCHAR(300),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_audit_event_type CHECK (event_type IN ('ACCESS','CREATE','UPDATE','DELETE','ERROR'))
);

CREATE INDEX idx_categories_name ON categories(name);
CREATE INDEX idx_categories_active ON categories("isActive");
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_active ON products("isActive");
CREATE INDEX idx_products_price ON products(price);
CREATE INDEX idx_audit_logs_event_type ON audit_logs(event_type);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_categories_updated_at
BEFORE UPDATE ON categories
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_products_updated_at
BEFORE UPDATE ON products
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

INSERT INTO categories (name, description) VALUES
('tecnologia', 'Productos tecnológicos'),
('oficina', 'Productos de oficina'),
('laboratorio', 'Materiales de laboratorio');

INSERT INTO products (name, description, price, stock, "imageUrl", category_id) VALUES
('laptop', 'Laptop para uso académico', 850.00, 10, 'https://example.com/laptop.jpg', (SELECT id FROM categories WHERE name = 'tecnologia')),
('mouse', 'Mouse inalámbrico', 15.50, 25, 'https://example.com/mouse.jpg', (SELECT id FROM categories WHERE name = 'tecnologia')),
('cuaderno', 'Cuaderno universitario', 2.75, 100, NULL, (SELECT id FROM categories WHERE name = 'oficina'));
