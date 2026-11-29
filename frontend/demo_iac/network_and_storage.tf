# ──────────────────────────────────────────────────────────────
# InfraGuard Demo · Network & Storage Layer
# WARNING: Intentionally insecure for demonstration purposes.
# ──────────────────────────────────────────────────────────────

# FINDING: Security group allows SSH from 0.0.0.0/0 (CRITICAL)
resource "aws_security_group" "web_sg" {
  name        = "infraguard-web-sg"
  description = "Allow SSH and HTTP inbound traffic"

  ingress {
    description = "SSH from anywhere - INSECURE"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "HTTP from anywhere"
    from_port   = 80
    to_port     = 80
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }
}

# FINDING: S3 bucket missing public access block (HIGH)
# FINDING: S3 bucket missing KMS encryption  (HIGH)
# FINDING: S3 bucket missing versioning      (MEDIUM)
resource "aws_s3_bucket" "app_artifacts" {
  bucket = "infraguard-prod-artifacts"
  tags = {
    Name        = "infraguard-prod-artifacts"
    Environment = "production"
  }
}

# FINDING: RDS storage_encrypted = false (HIGH)
resource "aws_db_instance" "primary_db" {
  identifier        = "infraguard-postgres"
  engine            = "postgres"
  engine_version    = "14.7"
  instance_class    = "db.t3.micro"
  allocated_storage = 20
  db_name           = "infraguard"
  username          = "admin"
  storage_encrypted = false

  skip_final_snapshot = true
}
