# Browser E2E

Uses `puppeteer-core` + `@sparticuz/chromium` (no Playwright download needed).

    cd /tmp && mkdir pt && cd pt && npm i puppeteer-core @sparticuz/chromium
    # start the API (OTP_PROVIDER=development) with output redirected to /tmp/api.log, and `npm run dev` in client/
    # seed two users on the same college: +919000000001 / +919000000002 (password Str0ng!Passw0rd)
    node full-flow.e2e.mjs

Covers: landing, full OTP registration (OTP read from the dev log), invalid/valid login, session refresh,
avatar upload persistence, listing create with image, marketplace/my-listings, favorites, chat, notifications,
mobile overflow, logout and protected-route redirect.

## Messaging flow (two accounts)

`messaging-flow.e2e.mjs` drives two real browser sessions against a running stack: Bob messages Alice about her
listing, Alice replies ("Seen" propagates), Bob unsends a message ("Message unsent" appears for Alice after the
next poll), Alice mutes, blocks (composer is replaced by the blocked bar), unblocks from Settings, and deletes the
chat. It also smoke-tests every sidebar page and checks for horizontal scroll at 390px.

    # seed: users +919000000001 (alice) / +919000000002 (bob), password Str0ng!Passw0rd, same college
    cd /tmp/pt && npm i puppeteer-core
    CHROME_PATH=/path/to/chrome node /path/to/tests/e2e/messaging-flow.e2e.mjs
