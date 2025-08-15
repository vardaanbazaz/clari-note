-- Insert sample subscription tiers (for reference)
-- This is just documentation - the actual limits are handled in the function above

-- Free Tier:
-- - 50 notes per month
-- - 20 AI summaries per month  
-- - 100MB storage
-- - No file uploads

-- Pro Tier ($9.99/month):
-- - 500 notes per month
-- - 200 AI summaries per month
-- - 1GB storage
-- - File uploads enabled
-- - Priority support

-- Premium Tier ($19.99/month):
-- - Unlimited notes
-- - Unlimited AI summaries
-- - 10GB storage
-- - File uploads enabled
-- - Priority support
-- - Advanced AI models
-- - Export features

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_notes_user_id ON public.notes(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_created_at ON public.notes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_summaries_note_id ON public.summaries(note_id);
CREATE INDEX IF NOT EXISTS idx_summaries_user_id ON public.summaries(user_id);
CREATE INDEX IF NOT EXISTS idx_folders_user_id ON public.folders(user_id);
CREATE INDEX IF NOT EXISTS idx_usage_tracking_user_month ON public.usage_tracking(user_id, month_year);
