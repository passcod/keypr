---
id: SYNC
---

# Synchronising saves

A device keeps its save on the server so that several devices can share it, and falls back to its own copy when the server is out of reach.
The server's side is specified by [API](../service/api.md).

## Terminology

### Pairing code

A short code, valid for ten minutes and for one use, that gives a second device the credentials of a save.

## Credentials

On first launch a device MUST generate a save identifier of 16 random bytes and a secret of 32 random bytes, each written as lower-case hexadecimal, from a cryptographically secure source.
The device MUST keep them, and the revision of the server's copy it last saw, in local browser storage.
The secret MUST NOT leave the device except to the server, on its own paths, as specified by [API](../service/api.md).

## Exchanging

A device SHOULD pull the server's copy when it starts and whenever the page becomes visible.
A device SHOULD push its save about three seconds after the last change, and MUST push when the page is hidden.

A push MUST carry the revision of the server's copy the device last saw.
If the server reports a conflict, the device MUST merge the server's copy into its own, apply the result, and push again with the server's revision, trying at most three times.
Where the server is unreachable or answers with an error, the device MUST keep working from its local copy.
Keypr SHOULD tell the player whether the save is synchronised.

## Merging

Merging two saves MUST proceed as follows.

- If their `epoch` members differ, the save with the greater `epoch` MUST be the result.
- Otherwise the result MUST take its mode, guided state and settings from the save with the greater `saved`.
- The result's `trial` and each of its unlocked counts MUST be the greater of the two.
- For each note key, the result's introduction showings MUST be the greater of the two where either save holds one.
- For each note key, the result MUST take the statistics of the save that has more attempts, and of the one with the greater `last` where the attempts are equal.

A device MUST apply a merge result only if it differs from its own save.

## Pairing

A device that holds a save MUST be able to ask the server for a pairing code, and MUST show it to the player together with its remaining time.
A device MUST push its save before asking, so that the server knows the save.
A device MUST be able to take a pairing code from the player, and MUST then replace its credentials with those the server returns and pull the shared save.
The merge specified by [Merging](#merging) then folds the device's own save into the shared one.
