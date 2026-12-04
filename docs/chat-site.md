# Chat site: how it works and how to switch it on

Built 4 Dec 2026 from the design canvas (https://claude.ai/artifact/3kdCNAqJCk6jMSgrVAYj4R) and Dan's build answers (project file chat-site/build-answers.md).

## What's where
- `/` home, `/chat` the chat, `/how-we-work`, `/pricing`, `/who-its-for`, `/security`, `/why-claude`, `/tools` information pages, `/admin` (Dan only).
- Site words: Supabase `public.site_content`, in four categories: `fact`, `agent_knowledge` (incl. the set lines in Dan's words), `page`, `guide`. Blog posts stay in `public.posts`. `src/data/site-content.ts` is the seed and the fallback when Supabase isn't connected. Once seeded, edit in `/admin`, not in the file.
- Chat answers: `src/pages/api/ask.ts`, Claude Opus 5.5 on low effort, with server-side refusal fallback. The prompt is built from the published site words (`src/lib/chat/prompt.ts`).
- Numbers you might change: `src/lib/chat/config.ts` (model, effort, 25 questions per visitor per day, US$100 monthly cap, US$80 alert).

## Guardrails
- Same-site requests only; a burst limit per IP; 25 questions per visitor per day (Melbourne day).
- Monthly AI spend is recorded per answer in `chat_usage`. At US$80 Dan gets one email a month (through the site's Formspree form). At US$100 the chat switches itself off until the next month.
- Off switch: the toggle in `/admin`, or `CHAT_ENABLED=false` in Vercel. Without `ANTHROPIC_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` the chat is off.
- Contact details are only asked for when the visitor wants a follow-up, with Dan's consent line.
- Chat records, follow-up requests and unanswered questions are deleted after 90 days by a daily Vercel cron (`/api/cron/cleanup`), leaving an anonymous monthly summary in `chat_summaries`.

## Switching it on (Dan)
1. Supabase SQL editor: run `supabase/migrations/20261204000000_chat_site.sql`, then `supabase/seed/site_content.sql`.
2. Supabase, Authentication: add your user (dan@roadmaplabs.com.au) under Users, and add `https://roadmaplabs.com.au/admin` (and the preview URL) to the redirect URLs.
3. Vercel, Project settings, Environment variables: add `ANTHROPIC_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`, `PUBLIC_CAL_LINK`. Optional: `VERCEL_DEPLOY_HOOK`. `SUPABASE_URL` and `SUPABASE_ANON_KEY` are already used by the blog.
4. Anthropic console: set a monthly spend limit on the key as a second safety net.
5. Cal.com: a free 30-minute event on the Roadmap Labs calendar with Dan's times (Mon and Fri 8 to 9am, weekdays 1 to 1:30pm, Mon and Fri 5 to 5:30pm, Sat 10 to 10:30am, Melbourne time).
