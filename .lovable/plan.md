# Use the supplied icon everywhere

## Changes
- Replace the browser and installed-app icon files with exact renders of the supplied S·P artwork.
- Point in-app branding at the same source artwork so login, headers, menus, receipts, and install surfaces stay consistent.
- Keep the manifest, Apple home-screen icon, browser favicon, and notification icon references aligned.

## Validation
- Verify generated dimensions and manifest references.
- Check the login page and installed-app metadata, then confirm the project remains error-free.

## Technical details
- Preserve the existing PWA setup and only update icon assets and icon rendering.
- Generate 192px, 512px, and 180px PNG versions from the supplied SVG.
