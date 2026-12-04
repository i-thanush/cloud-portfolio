# Cloud Portfolio

[![CI/CD](https://github.com/i-thanush/cloud-portfolio/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/i-thanush/cloud-portfolio/actions/workflows/ci-cd.yml)

My personal website, built and run the way I would ship a production static site: a private S3
bucket behind CloudFront, provisioned with Terraform and deployed by GitHub Actions with
short-lived OIDC credentials. No servers, no runtime libraries and no stored AWS keys; the small
script is written in strict TypeScript and only enhances a page that works without it.

**Live:** https://i-thanush.github.io/cloud-portfolio/ (GitHub Pages, published after CI passes). The
S3 + CloudFront setup below is the production-style deployment.

![Preview of the site](docs/preview.png)

## Architecture

```mermaid
flowchart LR
    Dev[git push to main] --> T[HTML validation +<br/>browser tests]
    Dev --> TF[terraform fmt + validate]
    T --> D[Deploy job]
    TF --> D
    D -->|assume role via OIDC| IAM[IAM deploy role]
    IAM -->|s3 sync| S3[(Private S3 bucket)]
    IAM -->|invalidate| CF[CloudFront]
    User[Visitor] -->|HTTPS| CF
    CF -->|Origin Access Control| S3
```

| Concern | How it is handled |
|---|---|
| Bucket exposure | All public access blocked; only this CloudFront distribution can read it (OAC + `AWS:SourceArn` condition) |
| HTTPS | HTTP redirects to HTTPS; HSTS for one year |
| Security headers | Strict Content-Security-Policy (only the site's own scripts and styles), `X-Frame-Options: DENY`, `nosniff`, referrer policy |
| Deploy credentials | GitHub OIDC role that only this repo's `production` environment can assume, limited to this bucket and distribution |
| Caching | Assets cached for a week, HTML for five minutes, invalidation on every deploy |
| Missing pages | Private-bucket 403/404 responses are served as a real 404 page |
| Recovery | Bucket versioning, so any earlier version of a file can be restored |
| Cost | `PriceClass_100` edge locations; usually within the AWS free tier for a personal site |

## Repository layout

```
site/                 the website (HTML, CSS, compiled script and images)
src/app.ts            the site's script in strict TypeScript (npm run build -> site/app.js)
infra/terraform/      S3, CloudFront, security headers, GitHub OIDC deploy role
tests/site.test.mjs   Playwright browser tests
.github/workflows/    CI/CD pipeline
```

## Tests

`npm test` serves the site locally and checks it in Chromium at desktop and mobile sizes:

- loads with no console errors or failed requests, at both sizes
- no horizontal scrolling on a phone, and the portrait image loads
- one `h1`, no skipped heading levels, alt text on every image
- every in-page link has a target; external links use HTTPS and `rel="noopener"`
- the skip link appears on keyboard focus
- no inline scripts or styles, and the test server sends the production CSP
  (`script-src 'self'`), so a policy violation fails the run
- the mobile menu opens, closes with Escape and returns focus to its button
- with reduced motion there is no intro and nothing waits to animate in
- with JavaScript off, navigation and all content still work
- experience tabs follow the WAI-ARIA tabs pattern (arrow keys, Home, End), project details open
  as an accordion, and the reading progress and back-to-top controls respond to scrolling
- the test count shown on the page matches this suite
- social preview (`og:`) tags are present, and unknown paths return the 404 page

CI also runs `html-validate` and `terraform fmt` / `validate`, and uploads screenshots of each run.

```bash
npm install
npx playwright install chromium
npm test
```

## Deploy your own copy

1. Create the infrastructure (needs AWS credentials locally, once):

   ```bash
   cd infra/terraform
   terraform init
   terraform apply -var github_repository=<owner>/<repo>
   ```

   If your account already has the GitHub OIDC provider, add `-var create_github_oidc_provider=false`.
   For a custom domain, also pass `domain_name` and an `acm_certificate_arn` from `us-east-1`.

2. In the GitHub repository, add these **variables** (Settings → Secrets and variables → Actions)
   from the Terraform outputs:

   | Variable | Value |
   |---|---|
   | `AWS_DEPLOY_ROLE_ARN` | `deploy_role_arn` output |
   | `S3_BUCKET` | `bucket_name` output |
   | `CLOUDFRONT_DISTRIBUTION_ID` | `distribution_id` output |
   | `SITE_URL` | `site_url` output, without a trailing slash |
   | `AWS_REGION` | optional, defaults to `us-east-1` |

3. In Settings → Environments, create `production` and limit its deployment branches to `main`.
   The AWS role trusts only that environment, so no other branch can deploy.

4. Push to `main`. The deploy job runs only after the tests and Terraform checks pass, and stays
   skipped until `AWS_DEPLOY_ROLE_ARN` is set.

## License

Code: MIT. The portrait in `site/assets` is my own photo and isn't covered by the license.
