# Drinky server

Cloudflare Worker with a D1 database. It keeps the drinks and the profile of a user in sync between their phones. The login stays in Firebase, the server only checks the ID token.

| Request | Purpose |
|---|---|
| `POST /v1/sync` | saves the changes of a phone and returns everything it does not know yet |
| `DELETE /v1/account` | deletes all data of the user |
| `GET /health` | answers without a login |

## Sync

```jsonc
// request
{
  "since": 12,               // last `rev` the phone has seen, 0 for everything
  "from": 1764000000000,     // no drinks before this date
  "add": [{ "id": "ab12cd34", "typeID": 1, "quantity": 250, "date": 1766700000000 }],
  "remove": ["ef56ab78"],
  "profile": null            // or the profile with `updatedAt`
}
// answer
{ "rev": 13, "drinks": [], "removed": [], "profile": null, "rejected": [], "reset": false }
```

- A request can be repeated, nothing is saved twice.
- A removed drink never comes back.
- The profile with the latest `updatedAt` wins.
- `rejected` contains the ids of broken entries. The phone has to drop them.
- `reset` means that a backup was restored. The phone has to upload its drinks again.
- After the account was deleted, the server refuses uploads (410) until all login tokens have expired.

## Development

```sh
npm install
npm test            # runs in the Workers runtime with a local database
npm run typecheck   # needs the installed packages of the app as well
npm run dev -- --var FIREBASE_PROJECT_ID:<project of your .env>
```

## Deploying

The server runs at `https://api.drinky.party`, the data is stored in the EU.

1. `npm test && npm run typecheck`
2. `npx wrangler d1 migrations apply drinky --remote`, if there are new migrations
3. `npx wrangler deploy`
4. `curl https://api.drinky.party/health`

Migrations come first, the new code needs their columns.

The free plan allows 10 ms of CPU time per request, 100,000 requests and 100,000 written rows per day. The database can be restored to any minute of the last 7 days (`wrangler d1 time-travel`).

## Admin page

`https://admin.drinky.party` shows how many accounts there are, how many are active and what they log (`src/dashboard/`). It is a Worker of its own (`drinky-admin`) that only reads the same database. It shows sums, never single users.

- Only accounts are counted. Without an account, the app sends nothing to the server.
- Active means that a drink was logged, by the date of the drink. Days are in Vienna time.
- `users.created_at` is the first sync, not the registration. It is empty for accounts from before migration 0002.
- The names and hydration factors of new drinks also belong into `src/dashboard/drinkTypes.ts`, a test of the app checks that.

Cloudflare Access lets only one address in, and the Worker checks the signed token of Access again. Without the settings below it answers 403.

1. Zero Trust: create an Access application for `admin.drinky.party` that allows only the address of the admin, and put its audience tag into `ACCESS_AUD` in `wrangler.dashboard.jsonc`
2. `npx wrangler secret put ADMIN_EMAIL -c wrangler.dashboard.jsonc`
3. `npx wrangler deploy -c wrangler.dashboard.jsonc`
