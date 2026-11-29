---
id: API
---

# Server API

The server serves the app's files and stores saves.
It holds no accounts: a secret held by the device is the whole of a save's authority.

## Borrowed terms

| term | meaning |
| --- | --- |
| bearer token | A secret presented in the `Authorization` header, as in [RFC 6750](https://www.rfc-editor.org/rfc/rfc6750). |
| SHA-256 | The hash function of FIPS 180-4. |

## Saves

A save has an identifier of 32 lower-case hexadecimal digits, and a secret of 64.
A request carries the secret as a bearer token.

| request | meaning |
| --- | --- |
| `GET /api/save/{id}` | Returns `{rev, saved, data}` for the save. |
| `PUT /api/save/{id}` | Replaces the save's `data` with the body's, given `{rev, data}`. |

A `PUT` whose `rev` is 0 MUST create the save if none exists, recording the secret.
A `PUT` for an existing save MUST succeed only if its `rev` equals the save's current revision, and MUST then increase the revision by one and set the save's modification time.
A `PUT` whose `rev` does not match MUST fail with status 409 and MUST return the save's current `rev`, `saved` and `data`.
Where no save exists, the response MUST carry `rev` 0 and `data` null.

The server MUST answer 404 to a `GET` for an unknown save, and 401 to a request whose secret does not match.
The server MUST store only a SHA-256 hash of the secret, and MUST compare hashes in constant time.
The server MUST reject a body over 64 KiB with status 413, and a body that is not JSON of the expected shape with status 400.
The server MUST apply writes to one save one at a time, and MUST store each save so that a reader never sees a partly written one.

## Pairing

| request | meaning |
| --- | --- |
| `POST /api/pair` | Given `{id, secret}` of an existing save, returns `{code, expiresIn}`. |
| `POST /api/pair/claim` | Given `{code}`, returns `{id, secret}` of the save the code was issued for. |

A pairing code MUST be six characters drawn at random from `ABCDEFGHJKMNPQRSTUVWXYZ23456789`.
A pairing code MUST expire ten minutes after it is issued, and MUST be usable once.
The server MUST answer 404 to a claim of an unknown or expired code.
The server MUST match a claimed code without regard to case, and MUST ignore characters other than the letters A to Z and the digits 0 to 9.
The server MUST keep issued codes in memory only.

## Limits

The server MUST limit, per client address, requests to the save paths, creation of new saves, requests for pairing codes and claims of codes, and MUST answer 429 beyond a limit.
The limits SHOULD be 120 save requests per minute, 20 new saves per hour, 10 code requests per minute and 10 claims per minute.

## Static files

The server MUST serve the files under its public directory, with `index.html` for a directory, and MUST NOT serve any path that leaves that directory.
The server SHOULD instruct clients to revalidate files and not to cache API responses.
