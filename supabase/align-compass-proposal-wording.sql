-- Align the Compass proposal time claim in the live post with Dan's confirmed wording:
-- proposals take "within half an hour with some careful consideration".
--
-- Post: business-process-automation-ai-or-process (public.posts, columns body_md and faq).
-- Matches the repo copy in src/content/posts/ and supabase/seed/ after this PR.
--
-- NOT run. Run it once, after the PR is merged, in the Supabase SQL editor.
-- It runs in one transaction and stops without changing anything if any "before"
-- text is missing (for example if the post was already edited by hand).
-- Running it a second time stops at that check, so it is safe to re-run.

begin;

-- 1. Check every "before" text is present exactly where expected.
do $check$
declare
  b text;
  f text;
begin
  select body_md, faq::text into b, f
  from public.posts where slug = 'business-process-automation-ai-or-process';

  if b is null then
    raise exception 'Post business-process-automation-ai-or-process not found';
  end if;

  if position($t$where proposals went from 2 hours to 30 minutes.$t$ in b) = 0
  or position($t$and each one still took up to 2 hours.$t$ in b) = 0
  or position($t$ Time per proposal went from up to 2 hours to about 30 minutes.$t$ in b) = 0
  or position($t$Proposals now take about half an hour, and they're better.$t$ in b) = 0
  or position($t$The team still spends 30 minutes on each one, but they save an hour and a half every time, and over a year that adds up to a lot. That's only the time saved. It doesn't count what the team does with that hour and a half instead.$t$ in b) = 0
  or position($t$At Compass, proposals went from up to 2 hours to about 30 minutes, and they got better.$t$ in b) = 0
  then
    raise exception 'body_md does not contain all the expected "before" text. Nothing changed.';
  end if;

  if position($t$At Compass, proposals went from up to 2 hours to about 30 minutes, and they got better.$t$ in f) = 0 then
    raise exception 'faq does not contain the expected "before" text. Nothing changed.';
  end if;
end
$check$;

-- 2. Update body_md and faq. Each replace() is before -> after.
update public.posts
set
  body_md =
    replace(replace(replace(replace(replace(replace(body_md,
      -- Intro
      $t$where proposals went from 2 hours to 30 minutes.$t$,
      $t$where proposals now take within half an hour with some careful consideration.$t$),
      -- Compass section: the "before" figure
      $t$and each one still took up to 2 hours.$t$,
      $t$and each one still took a long time.$t$),
      -- Image alt text
      $t$ Time per proposal went from up to 2 hours to about 30 minutes.$t$,
      $t$ Proposals now take within half an hour with some careful consideration.$t$),
      -- Compass section: the result
      $t$Proposals now take about half an hour, and they're better.$t$,
      $t$Proposals now take within half an hour with some careful consideration, and they're better.$t$),
      -- Compass section: "hour and a half saved" sums (no longer stated as numbers)
      $t$The team still spends 30 minutes on each one, but they save an hour and a half every time, and over a year that adds up to a lot. That's only the time saved. It doesn't count what the team does with that hour and a half instead.$t$,
      $t$A person still spends careful time on each one before it goes out. The time they get back on every proposal adds up to a lot over a year, and that's before you count what the team does with it instead.$t$),
      -- Key takeaways in the body: "Will AI take a task down to zero?"
      $t$At Compass, proposals went from up to 2 hours to about 30 minutes, and they got better.$t$,
      $t$At Compass, proposals now take within half an hour with some careful consideration, and they're better.$t$),
  faq =
    replace(faq::text,
      -- FAQ answer: "Will AI take a task down to zero?"
      $t$At Compass, proposals went from up to 2 hours to about 30 minutes, and they got better.$t$,
      $t$At Compass, proposals now take within half an hour with some careful consideration, and they're better.$t$
    )::jsonb
where slug = 'business-process-automation-ai-or-process';

-- 3. Verify: every count should be 0 except the last, which should be 5
--    (intro, alt text, section, key takeaways, FAQ).
select
  (length(body_md) - length(replace(body_md, '2 hours', ''))) / length('2 hours')                 as body_2_hours,
  (length(body_md) - length(replace(body_md, '30 minutes', ''))) / length('30 minutes')           as body_30_minutes,
  (length(body_md) - length(replace(body_md, 'hour and a half', ''))) / length('hour and a half') as body_hour_and_a_half,
  (length(faq::text) - length(replace(faq::text, '2 hours', ''))) / length('2 hours')             as faq_2_hours,
  (length(body_md || faq::text) - length(replace(body_md || faq::text, 'within half an hour with some careful consideration', '')))
    / length('within half an hour with some careful consideration')                               as new_wording_count
from public.posts
where slug = 'business-process-automation-ai-or-process';

commit;
