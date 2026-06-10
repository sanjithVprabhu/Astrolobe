variable "region" {
  description = "AWS region."
  type        = string
  default     = "us-east-1"
}

variable "name_prefix" {
  description = "Prefix for resource names."
  type        = string
  default     = "ll-cloud"
}

variable "instance_type" {
  description = "EC2 instance type. ll-cloud is in-process multi-tenant, so one beefy box hosts many tenants."
  type        = string
  default     = "t3.large"
}

variable "data_volume_gb" {
  description = "Size of the EBS data volume (tenant data + registry + audit log + backups)."
  type        = number
  default     = 50
}

variable "ssh_cidr" {
  description = "CIDR allowed to SSH (port 22). RESTRICT THIS to your IP, e.g. 1.2.3.4/32."
  type        = string
  default     = "0.0.0.0/0"
}

variable "key_name" {
  description = "Existing EC2 key pair name for SSH (optional; empty = none)."
  type        = string
  default     = ""
}

variable "image" {
  description = "Container image ref for ll-cloud (build deploy/Dockerfile and push to ECR/GHCR)."
  type        = string
}

variable "domain" {
  description = "Public hostname for TLS (Caddy gets a Let's Encrypt cert). Point an A record at the output public_ip."
  type        = string
}

variable "admin_key" {
  description = "LL_ADMIN_KEY — control-plane bearer key."
  type        = string
  sensitive   = true
}

variable "anthropic_api_key" {
  description = "Optional: enables /nl."
  type        = string
  default     = ""
  sensitive   = true
}

variable "anthropic_model" {
  type    = string
  default = "claude-sonnet-4-6"
}

variable "embed_key" {
  description = "Optional: enables semantic search + embed-on-insert."
  type        = string
  default     = ""
  sensitive   = true
}

variable "embed_url" {
  type    = string
  default = "https://api.voyageai.com/v1/embeddings"
}

variable "embed_model" {
  type    = string
  default = "voyage-3-lite"
}

variable "backup_key" {
  description = "Optional 64-char hex (32-byte) key: seals backups with AES-256-GCM (BYOK)."
  type        = string
  default     = ""
  sensitive   = true
}

variable "client_ca_pem" {
  description = "Optional PEM bundle of the CA that signs client certs. When set, Caddy enforces mTLS."
  type        = string
  default     = ""
}

variable "kms_key_arn" {
  description = "Optional KMS CMK ARN for the S3 backups bucket (SSE-KMS / BYOK at rest). Empty = SSE-S3 (AES256)."
  type        = string
  default     = ""
}
