-- Coffee Talk Days table for Supabase
-- Run this in the Supabase SQL Editor

CREATE TABLE IF NOT EXISTS coffee_talk_days (
  date TEXT PRIMARY KEY,                    -- yyyy-mm-dd format
  top_news JSONB DEFAULT '[]'::jsonb,       -- Array of CoffeeTalkItem
  top_business_ideas JSONB DEFAULT '[]'::jsonb,
  top_todos JSONB DEFAULT '[]'::jsonb,      -- Array of CoffeeTalkTodoItem
  my_projects JSONB DEFAULT '[]'::jsonb,    -- Array of CoffeeTalkProjectItem
  my_achievements JSONB DEFAULT '[]'::jsonb,
  improvements JSONB DEFAULT '[]'::jsonb,
  lessons_learned JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster date queries
CREATE INDEX IF NOT EXISTS idx_coffee_talk_days_date ON coffee_talk_days(date DESC);

-- Enable Row Level Security (optional but recommended)
ALTER TABLE coffee_talk_days ENABLE ROW LEVEL SECURITY;

-- Allow all operations for authenticated and anonymous users
-- Adjust these policies based on your security requirements
CREATE POLICY "Allow all access to coffee_talk_days" ON coffee_talk_days
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- Sample: Insert today's empty day (optional)
-- INSERT INTO coffee_talk_days (date) VALUES (CURRENT_DATE::TEXT)
-- ON CONFLICT (date) DO NOTHING;
