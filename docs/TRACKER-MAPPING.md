# Tracker to LMS mapping

The supplied workbook was inspected read-only. No source record, name, phone, email, religious-history note or spreadsheet export is in this project. Public sample records were created independently.

| Workbook tab | LMS structure | Handling |
| --- | --- | --- |
| Students | students | Preserve Student ID; registration date, name and optional contact fields; keep IDs independent of row order. |
| Teachers | teachers | Preserve Teacher ID and tracks. Map Active explicitly. Add separate availability and capacity after roster confirmation. |
| Progress, teacher columns | assignments | One unique `(studentId, trackId)` assignment. Each track can have a different teacher. |
| Sessions | sessions | Append dated student/teacher/track lesson records. Retain raw hours, compute capped progress. |
| Progress, derived hours and status | computed views | Recalculate from attended sessions. Never import formula outputs as independent truth. |
| Dashboard | computed overview | Derive student status, teacher capacity and check-ins from records. |
| Lists and program rules | track configuration | Purification & Prayer, Recitation, Seerah; 4 hours each; 12 total; check-in after more than 7 days. |

The workbook's instructions describe example rows. The roster currently contains one explicitly named example teacher rather than the trained teacher roster. Confirm actual teachers and their active status; do not infer availability or membership from missing sessions.

Source review found repeated contact information and an example lesson dated before the student's registration. Resolve these privately with the administrator. Preserve separate IDs until duplicates are explicitly confirmed; never merge records by name or phone automatically. Existing religious-history/support notes need a separate restricted-data decision before importing.

Private import procedure after approval:

1. Export the workbook privately and retain an access-controlled source copy.
2. Validate unique IDs, real/example rows, dates, contact duplication, teacher identities, track names and non-negative hours. Produce a private exception report.
3. Match teacher names to stable IDs with administrator review. Map each Progress assignment to a teacher ID; do not guess by similar spelling.
4. Import into a staging copy of the encrypted private vault, preserving all approved student IDs.
5. Reconcile raw and capped per-track hours independently, then have the administrator approve exceptions and roster statuses.
6. Back up and migrate using the private backend only. Never publish the workbook or generated JSON through GitHub Pages.

The public preview does not perform this import. It demonstrates the mapped workflows without exposing real records.
