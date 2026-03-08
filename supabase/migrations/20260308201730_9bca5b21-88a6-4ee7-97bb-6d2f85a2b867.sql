
CREATE TABLE public.email_otps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  otp_code text NOT NULL,
  full_name text,
  phone_number text,
  date_of_birth date,
  password_hash text NOT NULL,
  expires_at timestamp with time zone NOT NULL,
  verified boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Auto-cleanup expired OTPs
CREATE INDEX idx_email_otps_email ON public.email_otps(email);
CREATE INDEX idx_email_otps_expires ON public.email_otps(expires_at);

-- RLS: allow anon access for verification flow
ALTER TABLE public.email_otps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow insert for anon" ON public.email_otps FOR INSERT TO anon WITH CHECK (true);
CREATE POLICY "Allow select for anon" ON public.email_otps FOR SELECT TO anon USING (true);
CREATE POLICY "Allow update for anon" ON public.email_otps FOR UPDATE TO anon USING (true);
CREATE POLICY "Allow delete for anon" ON public.email_otps FOR DELETE TO anon USING (true);
