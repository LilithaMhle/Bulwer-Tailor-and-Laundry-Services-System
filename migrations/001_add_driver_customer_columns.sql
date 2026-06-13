-- Add customer details to orders
ALTER TABLE IF EXISTS orders
  ADD COLUMN IF NOT EXISTS customer_full_name TEXT,
  ADD COLUMN IF NOT EXISTS customer_phone TEXT;

-- Add driver details to orders
ALTER TABLE IF EXISTS orders
  ADD COLUMN IF NOT EXISTS driver_full_name TEXT,
  ADD COLUMN IF NOT EXISTS driver_phone TEXT,
  ADD COLUMN IF NOT EXISTS driver_profile_photo_url TEXT,
  ADD COLUMN IF NOT EXISTS driver_number_plate TEXT,
  ADD COLUMN IF NOT EXISTS car_make TEXT,
  ADD COLUMN IF NOT EXISTS car_model TEXT,
  ADD COLUMN IF NOT EXISTS car_year INTEGER,
  ADD COLUMN IF NOT EXISTS car_photo_url TEXT,
  ADD COLUMN IF NOT EXISTS car_color TEXT;

-- Add robust driver fields
ALTER TABLE IF EXISTS drivers
  ADD COLUMN IF NOT EXISTS full_name TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS profile_photo_url TEXT,
  ADD COLUMN IF NOT EXISTS photo_url TEXT,
  ADD COLUMN IF NOT EXISTS car_photo_url TEXT,
  ADD COLUMN IF NOT EXISTS car_image_url TEXT,
  ADD COLUMN IF NOT EXISTS number_plate TEXT,
  ADD COLUMN IF NOT EXISTS license_number TEXT,
  ADD COLUMN IF NOT EXISTS car_make TEXT,
  ADD COLUMN IF NOT EXISTS car_model TEXT,
  ADD COLUMN IF NOT EXISTS car_year INTEGER,
  ADD COLUMN IF NOT EXISTS car_color TEXT,
  ADD COLUMN IF NOT EXISTS total_trips INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rating NUMERIC;

-- Ensure invoices have customer details
ALTER TABLE IF EXISTS invoices
  ADD COLUMN IF NOT EXISTS customer_full_name TEXT,
  ADD COLUMN IF NOT EXISTS customer_phone TEXT;
