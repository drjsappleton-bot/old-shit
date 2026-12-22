-- Tells "she got it free" apart from "the cost was never entered".
-- A blank purchase price is stored as 0. The app shows that as "Cost not entered"
-- unless this is true, which it sets when she types a 0 herself.
-- Existing items with a 0 cost start out as not entered. Safe to re-run.
alter table items add column if not exists cost_is_zero boolean default false;
-- Must allow blanks: the go-live reset (007) puts back copies of items saved
-- before this column existed, and those copies have no value for it.
alter table items alter column cost_is_zero drop not null;
