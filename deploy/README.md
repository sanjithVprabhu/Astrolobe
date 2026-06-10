# Deploying ll-cloud

`ll-cloud` is the managed, multi-tenant control plane. Because multitenancy is **in-process**
(one process hosts many isolated tenant databases), **a single VM with a data volume is the
whole managed service** until you shard tenants across nodes — at which point you move to
Kubernetes (the distribution/HA milestone). So: Terraform for infra always; Kubernetes later,
not now.

Two paths, simplest first.

---

## Path A — any VM with Docker (simplest)

Run on a VM you already have (EC2/GCE/Hetzner/…). TLS is handled by Caddy.

```sh
cd deploy
cp .env.example .env       # set DOMAIN, LL_ADMIN_KEY (openssl rand -hex 32), optional AI keys
# point an A record for $DOMAIN at the VM's public IP, then:
docker compose up -d --build
```

That's it — `https://$DOMAIN/v1/health` should return `{"status":"ok"}` once the cert issues.
Data persists in the `ll-data` volume. To create + ship backups, hit the backup API (below) and
copy `/var/lib/docker/volumes/.../backups` (or mount a host path) to object storage.

## Path B — AWS, reproducible (Terraform)

Provisions one EC2 instance + a dedicated EBS data volume + an S3 backups bucket + an IAM role
(so the box syncs backups to S3) + an Elastic IP, and bootstraps the container behind Caddy.

**1. Build and push the image** (Terraform runs a prebuilt image):

```sh
# from the repo root
docker build -f deploy/Dockerfile -t <registry>/ll-cloud:latest .
docker push <registry>/ll-cloud:latest          # ECR, GHCR, Docker Hub…
```

**2. Apply:**

```sh
cd deploy/terraform
terraform init
terraform apply \
  -var image=<registry>/ll-cloud:latest \
  -var domain=cloud.example.com \
  -var admin_key=$(openssl rand -hex 32) \
  -var ssh_cidr=$(curl -s ifconfig.me)/32 \
  -var anthropic_api_key=sk-ant-...   `# optional` \
  -var embed_key=...                  `# optional`
```

**3.** Point `domain`'s A record at the `public_ip` output. Caddy issues a TLS cert
automatically; `https://<domain>/v1/health` comes up shortly after.

Backups created via the API land in `/data/backups` and are synced to S3 every 15 minutes by a
systemd timer. (Pass `-var ssh_cidr=...` to restrict SSH; leaving the default `0.0.0.0/0` is
fine only for a quick test.)

---

## Verify

```sh
B=https://cloud.example.com
curl -s $B/v1/health
# create a tenant (admin key), get back its one-time API key
curl -sXPOST $B/v1/tenants -H "authorization: Bearer $LL_ADMIN_KEY" -H 'content-type: application/json' \
  -d '{"id":"acme","quota":{"max_tables":50,"max_rows":1000000,"rate_per_sec":200}}'
# back up a tenant, then list/sync
curl -sXPOST $B/v1/tenants/acme/backups -H "authorization: Bearer $LL_ADMIN_KEY"
```

See [`../ENTERPRISE.md`](../ENTERPRISE.md) for the full API.

## Encryption & mTLS

- **Backups (BYOK):** set `LL_BACKUP_KEY=$(openssl rand -hex 32)` and ll-cloud seals every backup
  with AES-256-GCM before it touches disk/S3 (suffix `.tar.gz.enc`). Restore needs the same key.
  **Store this key outside the box** (a secrets manager) — losing it means losing the backups.
- **S3 SSE-KMS:** pass `-var kms_key_arn=arn:aws:kms:...` to encrypt the bucket with your CMK
  (the instance role gets `kms:GenerateDataKey`); otherwise SSE-S3 (AES256) is used.
- **Live data:** the EBS data volume is encrypted (`encrypted = true`).
- **mTLS:** pass `-var client_ca_pem="$(cat client-ca.pem)"` and Caddy will require clients to
  present a cert signed by that CA (on top of bearer-key auth). For Path A, swap in
  [`Caddyfile.mtls`](Caddyfile.mtls).

## Security checklist (before real traffic)

- [ ] `LL_ADMIN_KEY` set to a long random secret (never run the control plane open).
- [ ] SSH restricted (`ssh_cidr` = your IP/32); prefer SSM Session Manager over open 22.
- [ ] TLS terminating (Caddy/ALB) — never expose `8080` to the internet directly.
- [ ] `LL_BACKUP_KEY` set and stored in a secrets manager (not on the box); mTLS CA configured
      if tenants require client-cert auth.
- [ ] Terraform state holds secrets — use a remote backend (S3 + DynamoDB lock) with encryption,
      and never commit `*.tfvars` / `*.tfstate`.
- [ ] Provider API keys (Anthropic/embedding) scoped and rotated.
- [ ] Backups verified by doing a test `restore` into a throwaway tenant.

## When to graduate to Kubernetes

Move to **Terraform + managed K8s (EKS/GKE) + Helm + a StatefulSet** when you start the
**distribution/HA** work — sharding tenants across nodes, replication, and failover. Until then
the single-VM model is simpler to operate *and* gives more direct control over a stateful
workload, which is exactly K8s's hardest case.
