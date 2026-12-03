# SkyWave Admin Recovery, Company Profile PDF, and Header Cleanup

## Scope

Implement the three requested improvements on the main SkyWave site. “Portfolio” means the existing **Selected Work** showcase managed in `/admin`, not the separate personal `/davis` portfolio.

## Work

1. **Unsaved undo and saved-version restore**
   - Add private, staff-readable version history for service lines, Selected Work items, blog posts, and global website settings.
   - Capture the current records as an initial baseline and preserve prior values on later saves and deletes; keep the existing homepage restore flow unchanged.
   - In each relevant editor, add an undo-to-last-saved action and a saved-version picker. Loading a past version returns it to the editor for review and save; current content remains protected by existing admin write functions.
   - Verify only authorized staff can read the snapshots and public visitors cannot access them.

2. **Downloadable company profile**
   - Create `SkyWave_Nexus_Company_Profile.pdf` as a real static download using approved company identity, current service-line information, and existing profile copy; do not invent client evidence or results.
   - Add direct download links to the About and existing company-profile pages while retaining the print option.
   - Render and visually inspect every PDF page, then check its text, page count, filename, and nonzero file size.

3. **Simpler public header**
   - Use the brand mark as the Home link and keep About, Service Lines, Projects, and Request Service as the primary links.
   - Put Knowledge & Insights, Contact, and Track Request in a compact “More” menu; group account actions so sign-in and registration remain reachable without a long row of links.
   - Remove the redundant “SKYWAVE NEXUS” header label while preserving the existing route and footer link.
   - Check the desktop and mobile menus, including signed-in navigation.

## Technical details

- Use database-triggered snapshots so all existing CMS save and delete functions keep their current authorization checks. Grant authenticated snapshot reads only to staff-or-higher; do not grant anonymous access or direct client writes.
- Keep the PDF at `public/downloads/SkyWave_Nexus_Company_Profile.pdf` for same-origin downloading.
- Leave Davis content, the homepage restore feature, and unrelated security findings untouched.

## Verification

- Query the database to confirm the new history table, baseline entries, triggers, and staff-only read policy.
- Exercise an edit, undo, version load, and save for one record in each of the four admin sections; verify a public read is denied.
- Verify the static PDF download and visually inspect rendered pages.
- Check the header on desktop and a narrow mobile viewport, and review the preview build log.
