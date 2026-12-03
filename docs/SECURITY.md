# Security boundaries

## Public approval preview

A static GitHub Pages sample with fictional records. Its role switch demonstrates the interface and is not an authorization boundary. Data stays in tab memory. It has no real logins or private records. Password entry and real student importing are intentionally not offered in demo mode. Do not enter personal details into the preview.

## Private server prototype

- Administrators manage all records. Teachers can read assigned students, their own teaching records and plans, and overall course-hour summaries for their assigned students. Contact details, unrelated students, other teachers' notes, and admin audit history are omitted server-side.
- Teachers see questions they asked and, when linked as a coordinator, questions for their designated track. Only the designated coordinator or an administrator can save an answer. Coordinator account linking is admin-only. The public preview demonstrates replies on behalf of a coordinator and has no real account authentication.
- Staff Zoom links are administered separately from scheduled lessons. Only administrators can add or edit links. Teacher responses include links addressed to all teachers or to that teacher, excluding admin-only and other teachers’ links. Real meeting links and passcodes are never seeded in the public preview.
- Teachers record sessions only for their active assignments, under their own teacher identity. Administrative mutations require the admin role on the server.
- Passwords use scrypt N=131072, r=8, p=1 and independent random salts. Password hashes are also inside encrypted storage. Password hashing is distinct from post-quantum public-key cryptography.
- Session tokens contain 256 random bits, are stored hashed in server memory, expire after eight hours and use HttpOnly, SameSite=Strict, Secure cookies in production. Restarting the process invalidates sessions. Disabling a teacher is checked on every request.
- Writes require exact Origin and a per-session CSRF token. Concurrent changes use an explicit version and reject stale updates. One server process owns the database; do not run multiple application replicas against this document store.
- Sign-in and activation are rate limited; expensive password operations have a concurrency cap. A reverse proxy must additionally enforce connection, request body, time and abuse limits. The implementation uses the direct peer IP; configure proxy-level rate limits by visitor IP rather than trusting arbitrary forwarded headers.
- Teacher activation codes are random, stored hashed, expire after 24 hours, and can be used once. Reissuing an unredeemed teacher invite invalidates the old one. Existing accounts cannot be replaced through invitation. Nothing is sent automatically.
- Private records, credentials and the audit array are encrypted together in SQLite. Audit history is not tamper-evident against a compromised administrator or server. CSV exports are unencrypted and contain only the projected report; administrators must handle them privately.

## Post-quantum implementation and agility

The implementation uses Node's OpenSSL implementation of **ML-KEM-768**, the parameter set standardized in NIST FIPS 203. A newly encapsulated shared key, random salt and HKDF-SHA-256 derive an AES-256-GCM key for each storage operation. Each envelope includes its version, suite ID, key ID, KEM ciphertext, salt, unique random nonce, authentication tag and encrypted bytes. Suite metadata, key identity and record context are authenticated as associated data. Unknown suites/keys fail closed. No encryption algorithm is implemented from scratch.

`server/crypto.mjs` centralizes the provider registry and active suite. Adding a suite requires a reviewed provider, new suite identifier and migration tests, not a string-only configuration change. `server/rotate.mjs` re-encrypts the vault under a new key and retains old keys for old backups. Run offline with the service stopped, after testing restore. Crash ordering writes the key ring before the new encrypted document. Recoverable key files and encrypted backups must be backed up and protected separately.

This is **post-quantum encryption of stored application records**, not an end-to-end or FIPS-validated service claim. ML-KEM here is not a hybrid TLS implementation. Node's encapsulation API and the assembled envelope need independent review before production. GitHub Pages TLS is controlled by GitHub, and actual browser-to-proxy and proxy-to-server protection must be verified separately. The prototype loads a private key ring into process memory; production should use reviewed managed key protection, access logging, least-privilege service permissions, encrypted disks, restoration tests and a key compromise plan. A stolen server plus its usable key material can decrypt records.

## Required before live data

Approve the design first. Then establish admin MFA or a managed identity provider, secure recovery and password reset, account lifecycle operations, audited managed key handling, transport assessment, backup/restore, durable protected audit logging, monitoring, load testing and security review. Confirm who may access religious affiliation and learning/support notes, retention, and consent. These deployment tasks are not completed by a static demo or by successful unit tests.

Sources:

- NIST FIPS 203: https://csrc.nist.gov/pubs/fips/203/final
- NIST crypto agility guidance (updated): https://csrc.nist.gov/pubs/cswp/39/upd1/considerations-for-achieving-crypto-agility/final
- Node crypto: https://nodejs.org/api/crypto.html
- GitHub Pages static hosting: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
