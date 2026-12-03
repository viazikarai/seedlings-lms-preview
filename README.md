

## Run and test

Requires Node **24.7 or newer** with native ML-KEM support. No npm package installation is required.

```sh
node build.mjs
node --test tests/*.test.mjs
node server/preview.mjs
```

Visit `http://127.0.0.1:4178`. All browser URLs are relative, supporting a GitHub Pages project path and a future `/lms/` mount. Coordinator questions are examples, not actual statements by the named coordinators. The public demo does not synchronize edits between visitors. In private hosting, an administrator can link a coordinator to an active teaching account for that track with the `setCoordinatorAccount` action; only that designated account or the administrator can answer.

The source uses Manrope and Caslon fonts, the Seedlings mark, palette and painted artwork supplied by the existing website; font licences are in `public/fonts/`.

## Private server implementation (not deployed)

`server/index.mjs` provides actual server authentication and role enforcement. GitHub Pages cannot execute it. `server/crypto.mjs` uses native Node/OpenSSL ML-KEM-768 key encapsulation, HKDF-SHA-256 and AES-256-GCM. All application, account and audit records are stored as an encrypted SQLite document. No private keys or sample passwords are committed.

Create an empty tracker locally with `LMS_ADMIN_EMAIL` and an admin password supplied on **stdin** to `node server/setup.mjs`. Setup writes a new key ring with mode 0600 and a database in ignored `.data/`, refusing to overwrite existing data. Use a password manager or an interactive terminal with hidden password entry; never put passwords in command arguments, command history, an environment variable or a committed file.

Start behind a trusted TLS reverse proxy with:

- `NODE_ENV=production`
- `LMS_ORIGIN=https://marjanseedlings.com` (exact origin, no trailing slash)
- `LMS_BASE_PATH=/lms`
- `LMS_KEYRING` absolute private path outside the web root
- `LMS_DATABASE` absolute private path outside the web root
- `PORT` (default 4180, listening on loopback only)

The proxy must route `/lms/` and `/lms/api/` to the same private server. The server replaces public `config.js` with private mode. Anonymous visitors see a real login form. Teacher profiles are added first; an administrator creates an activation code from Access & privacy, and shares it privately. A teacher uses that one-use code within 24 hours to choose their own password. Creating an invitation does not send email. Deactivating a teacher immediately blocks their existing sessions and new sign-ins.

Tests cover login, invitation replay, inactive access, role enforcement, origin checks, CSRF, version conflicts, encrypted persistence, tampering and rotation compatibility. See [security boundaries](docs/SECURITY.md) before hosting real records. This is a tested prototype, not an independently audited production security system.

## Production remains pending approval

No real tracker records are included. First approve the visual and workflow preview, then confirm the teacher roster and source-data corrections, choose private hosting/key management, complete independent security review and account recovery/MFA, and import privately. See [tracker mapping](docs/TRACKER-MAPPING.md) and [integration checklist](docs/INTEGRATION.md). Do not upload private records to Pages or commit them to Git.
