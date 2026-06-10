output "public_ip" {
  description = "Elastic IP of the instance — point your domain's A record here."
  value       = aws_eip.this.public_ip
}

output "url" {
  description = "Service URL once DNS resolves and Caddy has issued a cert."
  value       = "https://${var.domain}"
}

output "backups_bucket" {
  description = "S3 bucket backups are synced to."
  value       = aws_s3_bucket.backups.id
}

output "dns_hint" {
  value = "Create an A record: ${var.domain} -> ${aws_eip.this.public_ip}"
}

output "ssh" {
  value = "ssh ec2-user@${aws_eip.this.public_ip}"
}
