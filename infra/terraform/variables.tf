variable "aws_region" {
  description = "Region for the S3 bucket. CloudFront is global."
  type        = string
  default     = "us-east-1"
}

variable "name" {
  description = "Name prefix for all resources."
  type        = string
  default     = "cloud-portfolio"
}

variable "github_repository" {
  description = "owner/repo allowed to deploy through GitHub Actions OIDC."
  type        = string
  default     = "i-thanush/cloud-portfolio"
}

variable "create_github_oidc_provider" {
  description = "Set to false if the account already has the GitHub OIDC provider."
  type        = bool
  default     = true
}

variable "domain_name" {
  description = "Optional custom domain, for example www.example.com. Leave empty to use the CloudFront domain."
  type        = string
  default     = ""
}

variable "acm_certificate_arn" {
  description = "ACM certificate in us-east-1 for domain_name. Required when domain_name is set."
  type        = string
  default     = ""
}
