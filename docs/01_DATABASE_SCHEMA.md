# Barber OS — Database Schema (MVP)

## Entity-Relationship Overview

```mermaid
erDiagram
    TENANT ||--o{ USER_TENANT : has
    USER ||--o{ USER_TENANT : belongs_to
    TENANT ||--o{ SERVICE : offers
    TENANT ||--o{ SUBSCRIPTION_PLAN : defines
    SUBSCRIPTION_PLAN ||--o{ PLAN_BENEFIT : contains
    SERVICE ||--o{ PLAN_BENEFIT : referenced_by
    TENANT ||--o{ CLIENT : has
    CLIENT ||--o{ SUBSCRIPTION : subscribes
    SUBSCRIPTION_PLAN ||--o{ SUBSCRIPTION : uses
    CLIENT ||--o{ BOOKING : makes
    BOOKING ||--o{ BOOKING_SERVICE : includes
    SERVICE ||--o{ BOOKING_SERVICE : referenced_by
    USER ||--o{ BOOKING : assigned_to
    TENANT ||--o{ FINANCIAL_ENTRY : has
    USER ||--o{ FINANCIAL_ENTRY : attributed_to
    BOOKING ||--o{ FINANCIAL_ENTRY : generates
```

## Tables

### `tenants`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PK, default gen_random_uuid() | |
| name | text | NOT NULL | Barbershop name |
| slug | text | UNIQUE, NOT NULL | URL-friendly identifier |
| phone | text | | Contact phone |
| address | text | | Physical address |
| created_at | timestamptz | default now() | |
| updated_at | timestamptz | default now() | |

### `users` (extends Supabase auth.users)
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PK, FK → auth.users(id) | |
| full_name | text | NOT NULL | |
| avatar_url | text | | |
| active_tenant_id | uuid | FK → tenants(id), NULLABLE | Currently selected barbershop |
| created_at | timestamptz | default now() | |
| updated_at | timestamptz | default now() | |

### `user_tenants` (junction — multi-tenant membership)
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PK | |
| user_id | uuid | FK → users(id), NOT NULL | |
| tenant_id | uuid | FK → tenants(id), NOT NULL | |
| role | text | NOT NULL, CHECK (role IN ('owner','admin','barber')) | Role within this tenant |
| created_at | timestamptz | default now() | |
| UNIQUE | | (user_id, tenant_id) | One role per tenant |

### `services`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PK | |
| tenant_id | uuid | FK → tenants(id), NOT NULL | |
| name | text | NOT NULL | e.g. "Corte", "Barba" |
| description | text | | |
| duration_minutes | int | NOT NULL | Fixed duration |
| price | numeric(10,2) | NOT NULL | |
| commission_percent | numeric(5,2) | NOT NULL, default 0 | Barber commission % |
| is_active | boolean | default true | Soft-delete |
| created_at | timestamptz | default now() | |
| updated_at | timestamptz | default now() | |

### `clients`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PK | |
| tenant_id | uuid | FK → tenants(id), NOT NULL | |
| user_id | uuid | FK → auth.users(id), NULLABLE | Linked app user (optional) |
| name | text | NOT NULL | |
| phone | text | | |
| email | text | | |
| notes | text | | Internal notes |
| created_at | timestamptz | default now() | |
| updated_at | timestamptz | default now() | |

### `bookings`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PK | |
| tenant_id | uuid | FK → tenants(id), NOT NULL | |
| client_id | uuid | FK → clients(id), NOT NULL | |
| barber_id | uuid | FK → users(id), NOT NULL | Assigned barber |
| start_time | timestamptz | NOT NULL | Booking start |
| end_time | timestamptz | NOT NULL | Computed: start + sum(durations) |
| status | text | NOT NULL, default 'scheduled' | scheduled / confirmed / completed / cancelled / no_show |
| total_price | numeric(10,2) | NOT NULL | Sum of services |
| notes | text | | |
| created_at | timestamptz | default now() | |
| updated_at | timestamptz | default now() | |

### `booking_services` (multi-service per booking)
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PK | |
| booking_id | uuid | FK → bookings(id), NOT NULL | |
| service_id | uuid | FK → services(id), NOT NULL | |
| price_at_booking | numeric(10,2) | NOT NULL | Price snapshot |
| duration_at_booking | int | NOT NULL | Duration snapshot |
| commission_percent_at_booking | numeric(5,2) | NOT NULL | Commission % snapshot |

### `subscription_plans`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PK | |
| tenant_id | uuid | FK → tenants(id), NOT NULL | |
| name | text | NOT NULL | e.g. "Plano Gold" |
| price | numeric(10,2) | NOT NULL | Monthly price |
| is_active | boolean | default true | |
| created_at | timestamptz | default now() | |
| updated_at | timestamptz | default now() | |

### `plan_benefits`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PK | |
| plan_id | uuid | FK → subscription_plans(id), NOT NULL | |
| service_id | uuid | FK → services(id), NULLABLE | NULL = applies to category/all |
| benefit_type | text | NOT NULL | 'unlimited', 'limit', 'discount' |
| limit_quantity | int | | Max uses per period (if type = 'limit') |
| discount_percent | numeric(5,2) | | Discount % (if type = 'discount') |
| category | text | | Service category filter (optional) |

### `subscriptions`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PK | |
| tenant_id | uuid | FK → tenants(id), NOT NULL | |
| client_id | uuid | FK → clients(id), NOT NULL | |
| plan_id | uuid | FK → subscription_plans(id), NOT NULL | |
| status | text | NOT NULL, default 'active' | active / paused / cancelled |
| started_at | timestamptz | NOT NULL | |
| expires_at | timestamptz | | |
| created_at | timestamptz | default now() | |

### `financial_entries`
| Column | Type | Constraints | Description |
|--------|------|-------------|-------------|
| id | uuid | PK | |
| tenant_id | uuid | FK → tenants(id), NOT NULL | |
| type | text | NOT NULL | 'revenue' / 'expense' |
| category | text | NOT NULL | e.g. 'service', 'subscription', 'supplies', 'rent' |
| amount | numeric(10,2) | NOT NULL | Positive value always |
| description | text | | |
| barber_id | uuid | FK → users(id), NULLABLE | Attributed barber (expenses) |
| booking_id | uuid | FK → bookings(id), NULLABLE | Source booking (revenue) |
| entry_date | date | NOT NULL | |
| created_at | timestamptz | default now() | |

## RLS Strategy

All tables with `tenant_id` use Row Level Security:
- **SELECT**: `tenant_id = (SELECT active_tenant_id FROM users WHERE id = auth.uid())`
- **INSERT**: same check + user must belong to tenant via `user_tenants`
- **UPDATE/DELETE**: same as SELECT + role check (owner/admin only for sensitive ops)

The `users` table uses: `id = auth.uid()` for own profile.
The `user_tenants` table uses: `user_id = auth.uid()` for own memberships.
