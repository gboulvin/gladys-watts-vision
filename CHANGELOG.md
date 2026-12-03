# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.0] - 2026-12-03

### Added

- First version of the Watts Vision+ integration, created from the Gladys JavaScript template.
- Watts cloud client (OAuth2 refresh token, the API used by the Home Assistant integration); the rotated token is kept under `/data`.
- Thermostats (measured temperature, target temperature, mode) and standalone switches, refreshed by a single cloud request per interval.
- Scene triggers (mode changed, heating started or stopped, device online or offline), scene actions (mode, target temperature, timer mode, refresh) and the _Heating overview_ dashboard widget.
- Cloud-only transport, a _Test the connection_ button, English, French, German and Spanish texts, documentation and a cover image.

### Changed

- The SDK `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

### Removed

- The template demo devices, `src/weather.js` and their manifest entries, tests and documentation.

[Unreleased]: https://github.com/gboulvin/gladys-watts-vision/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/gboulvin/gladys-watts-vision/releases/tag/v1.1.0
