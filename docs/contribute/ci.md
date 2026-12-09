# CI

Information related to our various CI systems.

## CI systems in use

Our CI system is GitHub Actions.

A few Pony projects might still be using legacy CI setups with Appveyor, CircleCI, CirrusCI, or TravisCI. If you see any of these, you are encouraged to submit a PR to update them to using GitHub Actions.

## Additional infrastructure

Most of our Linux CI runs in Docker images. Some ponyc jobs don't. For example, the Tier 3 i386 Linux job runs in a QEMU virtual machine, and the Nix jobs install Nix on the GitHub runner. See [CI image organization](ci/ci-image-organization.md) for more information about where you can find image definitions. Our own build images are stored in GitHub Container Registry. The i386 GCC jobs use Docker Hub's official `i386/alpine` image. You can find a list under the [ponylang organization's packages](https://github.com/orgs/ponylang/packages).

---

- [CI Image Organization](ci/ci-image-organization.md)
- [GitHub Actions and Security](ci/gh-actions-security.md)
- [ponyc CI Tiers](ci/ponyc-ci-tiers.md)
- [Scheduled Jobs](ci/scheduled-jobs.md)
- [Triggered Jobs](ci/triggered-jobs.md)
