# References

The sources the infrastructure and pipeline in this repository are based on. Links go to the
original pages; the notes are short summaries in my own words.

- **Amazon CloudFront – Restrict access to an Amazon S3 origin**
  https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html
  How origin access control (OAC) lets only a given CloudFront distribution read a private bucket,
  using a bucket policy scoped to the distribution's ARN. Used in `infra/terraform/main.tf`.
- **Amazon CloudFront launches Origin Access Control (AWS What's New, Aug 2022)**
  https://aws.amazon.com/about-aws/whats-new/2022/08/amazon-cloudfront-origin-access-control
  Why OAC replaced the older origin access identity: short-term credentials and support for
  SigV4-only regions.
- **GitHub Docs – Configuring OpenID Connect in Amazon Web Services**
  https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws
  How a workflow assumes an AWS role with short-lived tokens instead of stored keys, why the
  trust policy should check the `sub` claim, and that jobs using an environment get an
  environment-based `sub`. It also notes that repositories created after 15 July 2026 include
  immutable owner and repository IDs in that claim; the trust policy accepts both forms.
