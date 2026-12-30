---
version: 1
slug: "platform-index-html"
primary_target: "platform/index.html"
related_targets: []
---

# Creston Store platform page

Scope: `/store/platform/`. Mode: Read.
Reader: Creston Metals' owners and anyone evaluating the build. Their questions: what does it record (HSN, GST, batches, movements), where does the data live (the SQLite question), what runs on AWS, in what order does it ship.

## Direction contract

THESIS: One long, plain technical brief that answers the owner's questions in order. It refuses the marketing "tech stack logo wall".

OWN-WORLD: The Store world in its quietest register: paper/ink, gold only for the active contents item, the recommended database column and diagram connections; hairline tables, mono for codes and data.

STORY: The reader learns what each record carries and why PostgreSQL is the system of record with SQLite only on devices, sees the AWS diagram, and leaves with the phase order.

FIRST VIEWPORT: Display title "How Creston Store is built." with a 62ch lede; sticky contents list on the left from 961px.

FORM: Technical brief with a sticky contents list. seed: none (pinned): "another page explaining all tech stack to what all we use in aws, so it has to be specific like we must use hsn code".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
