# VIRA Studio — Brand handoff

## Brand architecture
- Parent identity: **VIRA Studio | استودیو ویرا**
- Product: **VIRA Messenger | ویرا مسنجر**
- Support identity: **VIRA Support**
- Short public mark: **VIRA**

## Visual assets
- `assets/vira-emblem.svg`: primary geometric emblem and website favicon.
- `assets/vira-profile-avatar.svg`: square profile avatar artwork for official channel/bot accounts.
- `assets/vira-channel-cover.svg`: wide cover artwork for official channels.
- `manifest.webmanifest`: web app name, theme and icon.

Palette: deep jade `#082723`, teal `#0B6A5B`, turquoise `#82D8BF`, warm gold `#D9BD7A`, pale gold `#F0D9A3`.

## Important operational notes
- Website and messenger UI branding has been changed to VIRA Studio / VIRA Messenger.
- Existing Rubika and Eitaa account URLs are retained as destinations so existing channel links are not broken. Their public display names, avatars and bios must be changed inside those services by an account administrator.
- Supabase project ref, API URL, database, tables, users, messages, storage and auth settings remain unchanged. The connected Supabase actions available here do not expose project display-name editing.
- GitHub repository slug `moienvx27-hash/krovex`, GitHub account profile name/avatar and Pages URL remain unchanged. Renaming the repository or profile requires GitHub account settings and may change public URLs.
- Internal identifiers such as RPC names, storage bucket names and legacy runtime flags are intentionally retained to avoid breaking production behavior. They are implementation identifiers, not public brand text.
- The VIRA assets are SVG files and can be uploaded to Rubika/Eitaa profile and channel settings. The upload itself has not been performed by this repository commit.
