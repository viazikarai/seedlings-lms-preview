# Approval and website integration

Current deliverable: independent GitHub Pages approval preview. Admin and teacher roles only; no student sign-in. No change to the live website, DNS, existing registration flow, domain configuration or hosting audience.

After design approval, mount the authenticated application under `/lms/` at marjanseedlings.com. Serve the frontend and API through the same trusted origin. Add an unobtrusive Teacher login link in the website header/footer; preserve the public course, registration and community pages. Use the existing Manrope/Caslon fonts, supplied seedling mark and blue/gold artwork.

The existing website uses a Worker/Vinext hosting setup. The included Node server is a portable prototype and cannot simply be copied into a Worker or onto GitHub Pages. Choose a compatible Node host with a reverse proxy for `/lms/`, or deliberately port and review authentication, storage and encryption to the existing host. Do not assume the Workers runtime supports Node's ML-KEM and SQLite APIs.

Before production: approve workflows, resolve tracker exceptions, confirm trained/active teachers, set up private infrastructure and account security, assess crypto and transport, test restore and concurrent use, then import approved records. No new production release is authorized by this preview branch.

Educational design: lesson-specific feedback, a clear next step, and recall/practice prompts are suggestions grounded in the EEF feedback guidance and retrieval-practice research. These tools do not guarantee attainment or automatically certify religious knowledge.

- https://educationendowmentfoundation.org.uk/education-evidence/teaching-learning-toolkit/feedback
- https://www.retrievalpractice.org/why-it-works
