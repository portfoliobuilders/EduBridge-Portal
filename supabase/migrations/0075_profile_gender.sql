-- Add optional gender column to profiles for default gender-based Lottie avatars
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS gender text
  CHECK (gender IS NULL OR gender IN ('male', 'female', 'other'));

COMMENT ON COLUMN public.profiles.gender IS
  'Optional gender (male | female | other) used to select default Lottie avatar when avatar_url is null.';
