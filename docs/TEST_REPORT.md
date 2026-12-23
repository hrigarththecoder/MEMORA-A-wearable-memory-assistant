# QA results

Run `node tests/check.cjs` at the repository root. The test runs production form handlers with simulated DOM elements and browser storage.

| Scenario | Observed outcome | Result |
| --- | --- | --- |
| Reject note write | Error displayed, no success message or timeline insertion | Pass |
| Retry and reload data | One saved entry | Pass |
| Search Python then astronomy | One match then zero | Pass |
| Reject metadata after audio write | Temporary audio removed, draft retained, button enabled | Pass |
| Retry recording | One audio item and two total memories | Pass |
| Static checks | Scripts parsed, CSS braces balanced, variables resolved, three colours checked on navy | Pass |

Browser rendering, microphone capture and real IndexedDB remain unverified. Check widths 360, 390, 768 and 1440 for clipping, then test consent, denial, playback and refresh in a browser.
