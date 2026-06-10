# Single-VM deploy of ll-cloud on AWS: one EC2 instance running the container, a dedicated EBS
# data volume, an S3 bucket for backups, and an IAM role so the box can sync backups to S3.
#
# This matches the "Terraform + container on a VM" model: ll-cloud is in-process multi-tenant,
# so one instance is the whole managed service until you shard tenants across nodes (the
# distribution/HA milestone, which is when Kubernetes earns its keep).
#
# Skeleton — review security (SSH CIDR, TLS, secrets in state) before production use.

terraform {
  required_version = ">= 1.5"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.region
}

# --- Networking: use the default VPC/subnet to keep the skeleton small ----------------------
data "aws_vpc" "default" {
  default = true
}

data "aws_subnets" "default" {
  filter {
    name   = "vpc-id"
    values = [data.aws_vpc.default.id]
  }
}

locals {
  subnet_id = data.aws_subnets.default.ids[0]
}

data "aws_subnet" "selected" {
  id = local.subnet_id
}

# Latest Amazon Linux 2023 AMI (has Docker + AWS CLI available).
data "aws_ssm_parameter" "al2023" {
  name = "/aws/service/ami-amazon-linux-latest/al2023-ami-kernel-default-x86_64"
}

# --- Backups bucket -------------------------------------------------------------------------
resource "aws_s3_bucket" "backups" {
  bucket        = "${var.name_prefix}-backups-${data.aws_vpc.default.id}"
  force_destroy = false
}

resource "aws_s3_bucket_public_access_block" "backups" {
  bucket                  = aws_s3_bucket.backups.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "backups" {
  bucket = aws_s3_bucket.backups.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "backups" {
  bucket = aws_s3_bucket.backups.id
  rule {
    apply_server_side_encryption_by_default {
      # SSE-KMS with a customer-managed key when kms_key_arn is set, else SSE-S3 (AES256).
      sse_algorithm     = var.kms_key_arn != "" ? "aws:kms" : "AES256"
      kms_master_key_id = var.kms_key_arn != "" ? var.kms_key_arn : null
    }
  }
}

# --- IAM: let the instance write backups to the bucket --------------------------------------
resource "aws_iam_role" "instance" {
  name = "${var.name_prefix}-instance"
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Action    = "sts:AssumeRole"
      Effect    = "Allow"
      Principal = { Service = "ec2.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy" "s3_backups" {
  name = "${var.name_prefix}-s3-backups"
  role = aws_iam_role.instance.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["s3:PutObject", "s3:GetObject", "s3:ListBucket"]
      Resource = [aws_s3_bucket.backups.arn, "${aws_s3_bucket.backups.arn}/*"]
    }]
  })
}

# When the backups bucket uses SSE-KMS, the instance needs to use the CMK to write objects.
resource "aws_iam_role_policy" "kms" {
  count = var.kms_key_arn != "" ? 1 : 0
  name  = "${var.name_prefix}-kms"
  role  = aws_iam_role.instance.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["kms:GenerateDataKey", "kms:Decrypt"]
      Resource = [var.kms_key_arn]
    }]
  })
}

resource "aws_iam_instance_profile" "instance" {
  name = "${var.name_prefix}-instance"
  role = aws_iam_role.instance.name
}

# --- Security group: 80/443 public (Caddy/TLS), 22 restricted -------------------------------
resource "aws_security_group" "this" {
  name        = "${var.name_prefix}-sg"
  description = "ll-cloud: HTTP(S) in, SSH from admin"
  vpc_id      = data.aws_vpc.default.id

  ingress {
    description = "HTTP (Caddy ACME + redirect)"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  ingress {
    description = "HTTPS"
    from_port   = 443
    to_port     = 443
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
  ingress {
    description = "SSH"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = [var.ssh_cidr]
  }
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# --- Compute --------------------------------------------------------------------------------
resource "aws_instance" "this" {
  ami                    = nonsensitive(data.aws_ssm_parameter.al2023.value)
  instance_type          = var.instance_type
  subnet_id              = local.subnet_id
  vpc_security_group_ids = [aws_security_group.this.id]
  iam_instance_profile   = aws_iam_instance_profile.instance.name
  key_name               = var.key_name != "" ? var.key_name : null

  user_data = templatefile("${path.module}/user_data.sh.tftpl", {
    image             = var.image
    domain            = var.domain
    backups_bucket    = aws_s3_bucket.backups.id
    region            = var.region
    admin_key         = var.admin_key
    anthropic_api_key = var.anthropic_api_key
    anthropic_model   = var.anthropic_model
    embed_key         = var.embed_key
    embed_url         = var.embed_url
    embed_model       = var.embed_model
    backup_key        = var.backup_key
    client_ca_pem     = var.client_ca_pem
  })

  root_block_device {
    volume_size = 20
    volume_type = "gp3"
    encrypted   = true
  }

  tags = { Name = var.name_prefix }
}

resource "aws_ebs_volume" "data" {
  availability_zone = data.aws_subnet.selected.availability_zone
  size              = var.data_volume_gb
  type              = "gp3"
  encrypted         = true
  tags              = { Name = "${var.name_prefix}-data" }
}

resource "aws_volume_attachment" "data" {
  device_name = "/dev/sdf"
  volume_id   = aws_ebs_volume.data.id
  instance_id = aws_instance.this.id
}

resource "aws_eip" "this" {
  instance = aws_instance.this.id
  domain   = "vpc"
}
