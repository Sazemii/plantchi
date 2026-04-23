import { createClient } from '@supabase/supabase-js';

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export const DEVICE_ID = process.env.NEXT_PUBLIC_DEVICE_ID!;

export type DeviceRow = {
  id: string;
  temp: number | null;
  humid: number | null;
  light: number;
  soil: number;
  dist: number;
  mood: string;
  angle: number;
  pump: boolean;
  updated_at: string;
};
