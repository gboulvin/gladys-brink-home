# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- A Brink Home server that never answers no longer blocks the integration for up to five minutes: every request now gives up after 15 seconds.

## [1.1.0] - 2026-12-01

### Added

- First version of the Brink Home integration, created from the Gladys JavaScript template.
- Brink Home cloud client and one device per ventilation unit: level and mode controls, temperature, humidity, CO2, air flow and filter sensors, and a connection status.
- Scene triggers `filter_dirty`, `alert_raised` and `gateway_offline`, fired on the change only.
- Scene actions `set_ventilation_level`, `set_operating_mode` and `refresh_data`.
- Dashboard widget `ventilation_status`, with level buttons.
- Manifest texts in English, French, German and Spanish; documentation in the same four languages; a cover image.

### Changed

- The SDK is already at its latest version (`^0.16.1`): nothing to bump.

### Removed

- The template's demo devices, weather provider, scene entries and widget.

[Unreleased]: https://github.com/gboulvin/gladys-brink-home/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-brink-home/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-brink-home/releases/tag/v1.1.0
