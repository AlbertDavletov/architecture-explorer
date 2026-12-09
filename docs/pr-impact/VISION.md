# Review a proposed change in product context

Before merging a pull request, a reviewer should be able to name the product workflows worth exercising, locate the contributing components, and inspect the evidence for each recommendation. The existing map explains the architecture. Its tours explain how a feature works. A revision-bound impact layer connects those two views to a proposed code change.

Consider a fictional change to how the Application shell prepares an upload. The package still depends on the same services. A reviewer should nevertheless see the changed source anchor on the upload tour. Open a document also uses the shell and merits a broader look. Only the upload tour has evidence about a particular step.

Success means the reviewer can trace that difference to source, understand what the analyzer could inspect, and return to exploring the same city. The decision to merge belongs to the reviewer.
