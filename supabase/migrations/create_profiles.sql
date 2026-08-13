
CREATE TYPE user_role AS ENUM (
  'SELLER',
  'CUSTOMER'
);

CREATE TABLE profiles (
  id UUID PRIMARY KEY
    REFERENCES auth.users(id)
    ON DELETE CASCADE,

  full_name TEXT,

  role user_role NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);