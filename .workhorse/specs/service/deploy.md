---
id: DEPLOY
---

# Deployment

Keypr runs as one small Node process on a single Fly.io machine, and is deployed from the main branch.

## Runtime

The service MUST be reachable only over HTTPS, because browsers allow microphone access only in secure contexts.
The service MUST store saves in a directory named by its `DATA_DIR` setting, and MUST listen on the port named by its `PORT` setting.
The data directory MUST be on a persistent volume.
The service SHOULD run as a single machine that stops when idle and starts on a request.

> [!NOTE]
> Pairing codes are held in memory, so a machine restart within ten minutes of issuing a code invalidates it.

## Delivery

A push to the main branch SHOULD deploy it.
The deployment MUST authenticate with a Fly.io deploy token held as a repository secret named `FLY_API_TOKEN`, and MUST NOT print it.
