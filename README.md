# Wangmai (ว่างไหม)

Find a day and plan events with friends inside LINE. Runs on Cloudflare Workers with a D1 database.

- `src/api.js` planning rules, `src/bot.js` what the bot says, `src/cards.js` the LINE cards, `src/worker.js` webhook, sign-in, reminders
- `public/` the app people see, with all words in `i18n.js` and the covers in `covers.js`
- `demo/` the clickable preview: the same app, rules and cards with sample friends and no server

## Run it
    npm install
    npm test
    npm run db:local && npm run dev     # needs a .dev.vars file with LIFF_ID, LINE_CHANNEL_SECRET, LINE_CHANNEL_ACCESS_TOKEN

## Put it online
    npx wrangler login
    npx wrangler d1 create wangmai      # copy the printed id into wrangler.toml
    npm run db:remote
    npx wrangler secret put LINE_CHANNEL_SECRET
    npx wrangler secret put LINE_CHANNEL_ACCESS_TOKEN
    npm run deploy                      # after setting LIFF_ID in wrangler.toml

Pushes to `main` go live by themselves through Cloudflare Workers Builds. Run `npm test` before pushing. Changes to `schema.sql` still need `npm run db:remote`.

In LINE: webhook URL is `https://<your worker>/webhook`, the LIFF app endpoint is `https://<your worker>/`.
Times are Bangkok time. Reminders go out at 10:00 the day before and use one message per group member from LINE's monthly quota.
