-- Luxora AI database schema
-- MySQL 8+

CREATE DATABASE IF NOT EXISTS luxora_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE luxora_ai;

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  phone VARCHAR(30),
  password_hash VARCHAR(255) NOT NULL,
  travel_style VARCHAR(50),
  preferred_budget INT,
  role ENUM('user','admin') DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- HOTELS
-- Image model: exactly 5 real photos per hotel, sourced from the
-- "LUXORA UPLOADS/HOTEL {n}/{TYPE} {n}.jpeg" folder the user supplies.
-- No placeholder image generation - these columns hold the literal
-- relative path to each file.
-- ============================================================
CREATE TABLE IF NOT EXISTS hotels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(160) NOT NULL UNIQUE,
  hotel_number INT NOT NULL UNIQUE,        -- matches "HOTEL {n}" upload folder

  hotel_name VARCHAR(150) NOT NULL,
  category VARCHAR(80) NOT NULL,
  country VARCHAR(80) NOT NULL,
  city VARCHAR(80) NOT NULL,
  latitude DECIMAL(9,6),
  longitude DECIMAL(9,6),

  short_description VARCHAR(300),
  long_description TEXT,

  cover_image VARCHAR(255),       -- LUXORA UPLOADS/HOTEL {n}/COVER {n}.jpeg
  lobby_image VARCHAR(255),       -- LUXORA UPLOADS/HOTEL {n}/LOBBY {n}.jpeg
  room_image VARCHAR(255),        -- LUXORA UPLOADS/HOTEL {n}/ROOM {n}.jpeg
  pool_image VARCHAR(255),        -- LUXORA UPLOADS/HOTEL {n}/POOL {n}.jpeg
  restaurant_image VARCHAR(255),  -- LUXORA UPLOADS/HOTEL {n}/RESTAURANT {n}.jpeg

  amenities JSON,

  ai_match_score INT DEFAULT 90,
  ai_match_reason TEXT,

  price_per_night DECIMAL(10,2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'INR',

  rating DECIMAL(2,1) DEFAULT 4.8,
  review_count INT DEFAULT 0,

  availability BOOLEAN DEFAULT TRUE,
  featured BOOLEAN DEFAULT FALSE,
  trending BOOLEAN DEFAULT FALSE,

  luxury_level ENUM('Premium','Luxury','Ultra-Luxury') DEFAULT 'Luxury',
  family_friendly BOOLEAN DEFAULT FALSE,
  pet_friendly BOOLEAN DEFAULT FALSE,
  adults_only BOOLEAN DEFAULT FALSE,

  best_season VARCHAR(100),
  nearest_airport VARCHAR(120),
  nearest_attraction VARCHAR(150),
  travel_style JSON,
  climate VARCHAR(80),

  room_types JSON,
  cancellation_policy VARCHAR(255) DEFAULT 'Free cancellation up to 7 days before check-in',
  check_in TIME DEFAULT '14:00:00',
  check_out TIME DEFAULT '11:00:00',

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- ROOMS (bookable room types per hotel, used on Room Selection page)
-- Reuses the hotel's single ROOM photo since only 5 photos exist per hotel.
-- ============================================================
CREATE TABLE IF NOT EXISTS rooms (
  id INT AUTO_INCREMENT PRIMARY KEY,
  hotel_id INT NOT NULL,
  room_name VARCHAR(120) NOT NULL,
  bed_type VARCHAR(60),
  max_guests INT DEFAULT 2,
  size_sqm INT,
  price_per_night DECIMAL(10,2) NOT NULL,
  description VARCHAR(300),
  image VARCHAR(255),
  quantity_available INT DEFAULT 5,
  FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE
);

-- ============================================================
-- BOOKINGS
-- ============================================================
CREATE TABLE IF NOT EXISTS bookings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_ref VARCHAR(20) NOT NULL UNIQUE,
  user_id INT NOT NULL,
  hotel_id INT NOT NULL,
  room_id INT,
  check_in DATE NOT NULL,
  check_out DATE NOT NULL,
  guests INT DEFAULT 1,
  room_charges DECIMAL(10,2) NOT NULL,
  taxes_fees DECIMAL(10,2) NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  payment_method ENUM('card','upi','netbanking') DEFAULT 'card',
  payment_status ENUM('pending','paid','refunded','failed') DEFAULT 'pending',
  booking_status ENUM('confirmed','cancelled','completed') DEFAULT 'confirmed',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE,
  FOREIGN KEY (room_id) REFERENCES rooms(id) ON DELETE SET NULL
);

-- ============================================================
-- FAVORITES
-- ============================================================
CREATE TABLE IF NOT EXISTS favorites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  hotel_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_favorite (user_id, hotel_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE
);

-- ============================================================
-- REVIEWS
-- ============================================================
CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  hotel_id INT NOT NULL,
  rating DECIMAL(2,1) NOT NULL,
  title VARCHAR(150),
  comment TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE CASCADE
);

-- ============================================================
-- AI ITINERARIES
-- ============================================================
CREATE TABLE IF NOT EXISTS ai_itineraries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  hotel_id INT,
  trip_purpose VARCHAR(60),
  duration_days INT,
  itinerary_json JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (hotel_id) REFERENCES hotels(id) ON DELETE SET NULL
);
