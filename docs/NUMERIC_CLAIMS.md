# Numeric claims in reviewed suggestions

Summary imports (manual AI chat and configured browser API flow) now require each detected numeric claim to occur in the exact cited quote. Other source passages and the JD cannot justify a number absent from that quote. A summary may omit numbers. Bullet imports must preserve the current bullet's detected claims, including repeated occurrences.

Both checks run again when accepting or applying edited wording, so an older pending card cannot bypass them. Errors leave draft content and the pending card intact: correct the wording or reject it. Manual source/profile editing remains available for correcting facts; this is not a restriction on all manual resume editing.

## What is checked

The conservative matcher includes digit-based values, decimal/grouping punctuation, attached signs, %, +, currency symbols ($/€/£/₹), k/m/b suffixes and a bounded set of adjacent English units: time, percent, thousand/million/billion, users/customers/requests/projects/teams/people/employees/engineers and USD/EUR/GBP/INR. Case and spacing are ignored. Leading numbered-list markers are excluded. Reordering complete claims is permitted; numeric conversions and unit synonyms are not inferred.

Examples blocked: 20 ms → 20 years; $50 → $50 million; 5 years → 5+ years; 50 users → 500 users. Correct conversions may also be rejected: use the source's wording. These are lexical checks, not proof of accuracy. They do not cover every unit, currency notation, spelled-out number, language, negation, employer or credential, or detect numbers reassigned between achievements. Review every claim and its context.

## Compatibility and scope

No schema migration or dependency is added. Existing accepted/edited versions and backups remain readable without retroactive rewriting. Old pending cards get the new approval checks and can still be rejected. Existing schema/evidence validation stays in place. Downloads contain approved draft content, not failed responses or review messages.

Checks run in the browser review flow shared by manual and API summary results; they do not change the standalone relay CLI or claim server-side semantic validation. Hosted activation remains paused in #38. Tests use synthetic responses; no paid requests are made.
