-- Supabase Database Schema for Ayaclothes
-- Project: Marketplace Regional de Ayacucho

-- ========================================================
-- 1. EXTENSIONS & UTILITIES
-- ========================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ========================================================
-- 2. TABLES DEFINITIONS
-- ========================================================

-- Profiles Table (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'comprador',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT check_profile_role CHECK (role IN ('comprador', 'emprendedor'))
);

-- Stores Table (linked to profiles)
CREATE TABLE IF NOT EXISTS public.stores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    latitude NUMERIC(10, 8),
    longitude NUMERIC(10, 8),
    address_reference TEXT,
    business_hours JSONB DEFAULT '{}'::jsonb NOT NULL,
    logo_url TEXT,
    cover_url TEXT,
    theme_settings JSONB DEFAULT '{"background_color": "#FAFAFA", "text_color": "#2C3E50", "button_color": "#D35400", "button_text_color": "#FFFFFF"}'::jsonb NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT check_store_category CHECK (category IN ('ropa', 'artesania', 'regalos', 'libreria', 'plantas', 'estetica', 'otros')),
    CONSTRAINT unique_store_owner UNIQUE (owner_id)
);

-- Products Table
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC(10, 2) NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    image_url TEXT,
    category TEXT,
    is_active BOOLEAN DEFAULT true NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT check_product_price CHECK (price >= 0),
    CONSTRAINT check_product_stock CHECK (stock >= 0)
);

-- Orders Table
CREATE TABLE IF NOT EXISTS public.orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
    store_id UUID NOT NULL REFERENCES public.stores(id) ON DELETE RESTRICT,
    total_amount NUMERIC(10, 2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'pendiente_confirmacion',
    delivery_method TEXT NOT NULL,
    latitude NUMERIC(10, 8),
    longitude NUMERIC(10, 8),
    delivery_details JSONB DEFAULT '{}'::jsonb,
    delivery_reference TEXT,
    payment_method TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    synced_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()),
    CONSTRAINT check_order_status CHECK (status IN ('pendiente_confirmacion', 'confirmada', 'entregada', 'cancelada', 'conflicto_stock')),
    CONSTRAINT check_order_delivery_method CHECK (delivery_method IN ('retiro', 'delivery')),
    CONSTRAINT check_order_payment_method CHECK (payment_method IN ('yape', 'plin', 'transferencia', 'efectivo'))
);

-- Order Items Table
CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL,
    price_at_order NUMERIC(10, 2) NOT NULL,
    CONSTRAINT check_item_quantity CHECK (quantity > 0),
    CONSTRAINT check_item_price CHECK (price_at_order >= 0)
);

-- ========================================================
-- 3. INDEXES FOR PERFORMANCE
-- ========================================================
CREATE INDEX IF NOT EXISTS idx_stores_category ON public.stores(category);
CREATE INDEX IF NOT EXISTS idx_products_store_id ON public.products(store_id);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_id ON public.orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_store_id ON public.orders(store_id);

-- ========================================================
-- 4. PROFILE GENERATION TRIGGER (AUTOMATIC SIGNUP LINK)
-- ========================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, role)
  VALUES (
    new.id,
    COALESCE(new.raw_user_meta_data->>'full_name', 'Nuevo Usuario'),
    COALESCE(new.raw_user_meta_data->>'phone', ''),
    COALESCE(new.raw_user_meta_data->>'role', 'comprador')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ========================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ========================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Allow public read access to profiles" 
    ON public.profiles FOR SELECT USING (true);

CREATE POLICY "Allow users to update their own profile" 
    ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Stores Policies
CREATE POLICY "Allow public read access to stores" 
    ON public.stores FOR SELECT USING (true);

CREATE POLICY "Allow owners to insert their store" 
    ON public.stores FOR INSERT WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Allow owners to update their store" 
    ON public.stores FOR UPDATE USING (auth.uid() = owner_id);

-- Products Policies
CREATE POLICY "Allow public read access to active products" 
    ON public.products FOR SELECT USING (is_active = true);

CREATE POLICY "Allow owners to insert their products" 
    ON public.products FOR INSERT WITH CHECK (
        store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid())
    );

CREATE POLICY "Allow owners to update/delete their products" 
    ON public.products FOR UPDATE USING (
        store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid())
    );

-- Orders Policies
CREATE POLICY "Allow buyers or store owners to read their orders" 
    ON public.orders FOR SELECT USING (
        buyer_id = auth.uid() OR 
        store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid())
    );

CREATE POLICY "Allow buyers to create their orders" 
    ON public.orders FOR INSERT WITH CHECK (buyer_id = auth.uid());

CREATE POLICY "Allow buyers or store owners to update order status" 
    ON public.orders FOR UPDATE USING (
        buyer_id = auth.uid() OR 
        store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid())
    );

-- Order Items Policies
CREATE POLICY "Allow buyers or store owners to read order items" 
    ON public.order_items FOR SELECT USING (
        order_id IN (
            SELECT id FROM public.orders 
            WHERE buyer_id = auth.uid() OR 
            store_id IN (SELECT id FROM public.stores WHERE owner_id = auth.uid())
        )
    );

CREATE POLICY "Allow buyers to insert order items" 
    ON public.order_items FOR INSERT WITH CHECK (
        order_id IN (SELECT id FROM public.orders WHERE buyer_id = auth.uid())
    );

-- ========================================================
-- 6. ORDER TRANSACTION & STOCK RESOLUTION (RPC)
-- ========================================================
CREATE OR REPLACE FUNCTION public.create_order_with_items(
  p_buyer_id UUID,
  p_store_id UUID,
  p_total_amount NUMERIC,
  p_delivery_method TEXT,
  p_latitude NUMERIC,
  p_longitude NUMERIC,
  p_delivery_details JSONB,
  p_delivery_reference TEXT,
  p_payment_method TEXT,
  p_items JSONB
) RETURNS UUID AS $$
DECLARE
  v_order_id UUID;
  item RECORD;
  v_stock INT;
  v_price NUMERIC;
  v_has_conflict BOOLEAN := false;
BEGIN
  -- 1. Insert order with default status 'pendiente_confirmacion'
  INSERT INTO public.orders (
    buyer_id, store_id, total_amount, delivery_method, 
    latitude, longitude, delivery_details, delivery_reference, 
    payment_method, status
  ) VALUES (
    p_buyer_id, p_store_id, p_total_amount, p_delivery_method,
    p_latitude, p_longitude, p_delivery_details, p_delivery_reference,
    p_payment_method, 'pendiente_confirmacion'
  ) RETURNING id INTO v_order_id;

  -- 2. Process each item in the order
  FOR item IN SELECT * FROM jsonb_to_recordset(p_items) AS x(product_id UUID, quantity INT)
  LOOP
    -- Fetch product price and current stock, locking rows for concurrency
    SELECT price, stock INTO v_price, v_stock 
    FROM public.products 
    WHERE id = item.product_id 
    FOR UPDATE;

    -- Check if stock is sufficient
    IF v_stock < item.quantity THEN
      v_has_conflict := true;
      
      -- Insert items for tracking purposes
      INSERT INTO public.order_items (order_id, product_id, quantity, price_at_order)
      VALUES (v_order_id, item.product_id, item.quantity, v_price);
    ELSE
      -- Deduct stock physically from database
      UPDATE public.products SET stock = stock - item.quantity WHERE id = item.product_id;
      
      -- Insert item line
      INSERT INTO public.order_items (order_id, product_id, quantity, price_at_order)
      VALUES (v_order_id, item.product_id, item.quantity, v_price);
    END IF;
  END LOOP;

  -- 3. If any stock conflict was detected, flag order for review
  IF v_has_conflict THEN
    UPDATE public.orders SET status = 'conflicto_stock' WHERE id = v_order_id;
  END IF;

  RETURN v_order_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

