-- Function to handle user profile creation on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
  
  -- Create default folder
  INSERT INTO public.folders (user_id, name, color)
  VALUES (NEW.id, 'My Notes', '#3b82f6');
  
  -- Initialize usage tracking for current month
  INSERT INTO public.usage_tracking (user_id, month_year)
  VALUES (NEW.id, TO_CHAR(NOW(), 'YYYY-MM'));
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to automatically create profile on user signup
CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add updated_at triggers
CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.notes
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.folders
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TRIGGER handle_updated_at BEFORE UPDATE ON public.usage_tracking
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Function to get subscription limits
CREATE OR REPLACE FUNCTION public.get_subscription_limits(tier TEXT)
RETURNS JSON AS $$
BEGIN
  CASE tier
    WHEN 'free' THEN
      RETURN '{"notes_per_month": 50, "summaries_per_month": 20, "storage_mb": 100, "file_upload": false}';
    WHEN 'pro' THEN
      RETURN '{"notes_per_month": 500, "summaries_per_month": 200, "storage_mb": 1000, "file_upload": true}';
    WHEN 'premium' THEN
      RETURN '{"notes_per_month": -1, "summaries_per_month": -1, "storage_mb": 10000, "file_upload": true}';
    ELSE
      RETURN '{"notes_per_month": 50, "summaries_per_month": 20, "storage_mb": 100, "file_upload": false}';
  END CASE;
END;
$$ LANGUAGE plpgsql;

grant execute on function public.get_subscription_limits(text) to authenticated;
