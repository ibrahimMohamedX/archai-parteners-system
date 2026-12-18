import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
export const demoMode = import.meta.env.VITE_DEMO_MODE === 'true' || !url || !key;
export const supabase = !demoMode ? createClient(url!, key!) : null;
export const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER || '201036828698').replace(/\D/g, '');