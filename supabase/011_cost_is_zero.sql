-- Tells "she got it free" apart from "the cost was never entered".
-- A blank purchase price is stored as 0. The app shows that as "Cost not entered"
-- unless this is true, which it sets when she types a 0 herself.
-- Existing items with a 0 cost start out as not entered. Safe to re-run.
alter table items add column if not exists cost_is_zero boolean not null default false;
