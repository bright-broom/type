# Security policy

## Reporting a vulnerability

Report vulnerabilities privately through GitHub's **Security → Report a vulnerability**
form on this public repository (private vulnerability reporting is enabled). Do not publish
exploit details, personal information, credentials, or user data in a public Issue.

A report should include the affected URL or revision, a minimal
reproduction, security impact, and any safe remediation suggestion. This repository does
not currently operate a bug-bounty program.

## Supported version

Only the current production version, the latest `main` revision, and the latest App Store
build receive security updates. Preview deployments and older local installations are not separately supported.

## Product boundary

TypeLoop is a local-first static web application. It has no account system, backend
database, analytics SDK, advertising tracker, or runtime third-party API. Browser storage
contains local learning aggregates and preferences and must not be treated as a secure
place for confidential information. Security changes follow the pull-request-only process
in `CONTRIBUTING.md`; production promotion and rollback remain human-owned operations.
