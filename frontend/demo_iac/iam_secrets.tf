provider "aws" {
  region     = "us-east-1"
  access_key = "AKIAEXAMPLE123456789"
}

resource "aws_iam_policy" "admin_policy" {
  name        = "infraguard-broad-policy"
  description = "Overly permissive policy for demo"

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Action   = "*"
        Effect   = "Allow"
        Resource = "*"
      }
    ]
  })
}
