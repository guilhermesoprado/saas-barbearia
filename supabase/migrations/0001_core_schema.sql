-- S0.2: Core Database Schema

-- 1. services
CREATE TABLE IF NOT EXISTS public.services (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  duration_minutes int NOT NULL,
  price_cents integer NOT NULL,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 2. clients
CREATE TABLE IF NOT EXISTS public.clients (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  email text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 3. bookings
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  barber_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'scheduled',
  source text,
  payment_status text DEFAULT 'pending',
  payment_method text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 4. booking_services
CREATE TABLE IF NOT EXISTS public.booking_services (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,
  price_cents integer NOT NULL,
  duration_minutes int NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- 5. subscription_plans
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  price_cents integer NOT NULL,
  period text DEFAULT 'monthly' CHECK (period IN ('monthly', 'yearly')),
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 6. plan_benefits
CREATE TABLE IF NOT EXISTS public.plan_benefits (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  plan_id uuid NOT NULL REFERENCES public.subscription_plans(id) ON DELETE CASCADE,
  benefit_type text NOT NULL CHECK (benefit_type IN ('service', 'category')),
  service_id uuid REFERENCES public.services(id) ON DELETE CASCADE,
  category_key text,
  limit_qty int, -- null means unlimited
  created_at timestamptz DEFAULT now(),
  CONSTRAINT plan_benefits_type_consistency_chk CHECK (
    (benefit_type = 'service' AND service_id IS NOT NULL AND category_key IS NULL)
    OR
    (benefit_type = 'category' AND category_key IS NOT NULL AND service_id IS NULL)
  )
);

-- 7. subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  plan_id uuid NOT NULL REFERENCES public.subscription_plans(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active',
  started_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Unique constraint for 1 active subscription per client per tenant
CREATE UNIQUE INDEX IF NOT EXISTS one_active_sub_per_client_idx
ON public.subscriptions (tenant_id, client_id)
WHERE status = 'active';

-- 8. financial_entries
CREATE TABLE IF NOT EXISTS public.financial_entries (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('income', 'expense')),
  amount_cents integer NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  description text,
  barber_user_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  category_key text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Triggers for updated_at (reusing update_updated_at_column from 0000_foundation)
CREATE TRIGGER update_services_modtime BEFORE UPDATE ON public.services FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_clients_modtime BEFORE UPDATE ON public.clients FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_bookings_modtime BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_subscription_plans_modtime BEFORE UPDATE ON public.subscription_plans FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_subscriptions_modtime BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_financial_entries_modtime BEFORE UPDATE ON public.financial_entries FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- Enable RLS
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_benefits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financial_entries ENABLE ROW LEVEL SECURITY;

-- Helper: current active tenant
-- Note: This is inline (subquery) so no function is required.

-- RLS Policies (tenant_id tables) - include WITH CHECK for writes
CREATE POLICY "RLS services" ON public.services
FOR ALL
USING (tenant_id = (SELECT active_tenant_id FROM public.users WHERE id = auth.uid()))
WITH CHECK (tenant_id = (SELECT active_tenant_id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "RLS clients" ON public.clients
FOR ALL
USING (tenant_id = (SELECT active_tenant_id FROM public.users WHERE id = auth.uid()))
WITH CHECK (tenant_id = (SELECT active_tenant_id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "RLS bookings" ON public.bookings
FOR ALL
USING (tenant_id = (SELECT active_tenant_id FROM public.users WHERE id = auth.uid()))
WITH CHECK (tenant_id = (SELECT active_tenant_id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "RLS subscription_plans" ON public.subscription_plans
FOR ALL
USING (tenant_id = (SELECT active_tenant_id FROM public.users WHERE id = auth.uid()))
WITH CHECK (tenant_id = (SELECT active_tenant_id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "RLS subscriptions" ON public.subscriptions
FOR ALL
USING (tenant_id = (SELECT active_tenant_id FROM public.users WHERE id = auth.uid()))
WITH CHECK (tenant_id = (SELECT active_tenant_id FROM public.users WHERE id = auth.uid()));

CREATE POLICY "RLS financial_entries" ON public.financial_entries
FOR ALL
USING (tenant_id = (SELECT active_tenant_id FROM public.users WHERE id = auth.uid()))
WITH CHECK (tenant_id = (SELECT active_tenant_id FROM public.users WHERE id = auth.uid()));

-- RLS Policies for tables without tenant_id (validate via parent join)
CREATE POLICY "RLS booking_services" ON public.booking_services
FOR ALL
USING (
  (SELECT tenant_id FROM public.bookings WHERE id = booking_services.booking_id) =
  (SELECT active_tenant_id FROM public.users WHERE id = auth.uid())
)
WITH CHECK (
  (SELECT tenant_id FROM public.bookings WHERE id = booking_services.booking_id) =
  (SELECT active_tenant_id FROM public.users WHERE id = auth.uid())
);

CREATE POLICY "RLS plan_benefits" ON public.plan_benefits
FOR ALL
USING (
  (SELECT tenant_id FROM public.subscription_plans WHERE id = plan_benefits.plan_id) =
  (SELECT active_tenant_id FROM public.users WHERE id = auth.uid())
)
WITH CHECK (
  (SELECT tenant_id FROM public.subscription_plans WHERE id = plan_benefits.plan_id) =
  (SELECT active_tenant_id FROM public.users WHERE id = auth.uid())
);