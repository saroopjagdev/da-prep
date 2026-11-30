-- Paid invites: when an invited account pays for Pro, the person who invited them is rewarded once (a month of Pro time or a
-- credit on their next invoice). rewarded_at is set at the moment of the reward so a repeated webhook cannot reward twice;
-- reward says what was given: days, credit, capped (the inviter had reached the limit) or failed. Safe to re-run.
alter table referrals add column if not exists rewarded_at timestamptz;
alter table referrals add column if not exists reward text;
create index if not exists referrals_rewarded_idx on referrals (referrer_id) where rewarded_at is not null;
