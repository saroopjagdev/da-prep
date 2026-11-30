-- Invite a friend. Each account can have one short code; a new account that joins with someone's code is recorded once.
-- Both tables are read and written only by our server (service role): row level security is on with no policies.

create table if not exists referral_codes (
  user_id uuid primary key references auth.users on delete cascade,
  code text not null unique,
  created_at timestamptz not null default now()
);
alter table referral_codes enable row level security;

-- One row per invited account (referred_id is the key, so an account can only ever be invited once).
-- qualified_at is set when that account first uses something, which is when the inviter's reward starts to count.
create table if not exists referrals (
  referred_id uuid primary key references auth.users on delete cascade,
  referrer_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  qualified_at timestamptz,
  check (referred_id <> referrer_id)
);
alter table referrals enable row level security;
create index if not exists referrals_referrer_idx on referrals (referrer_id) where qualified_at is not null;
create index if not exists referrals_referrer_all_idx on referrals (referrer_id);
