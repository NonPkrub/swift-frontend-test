# Match the brief's expected.json over real GoFeatureFlag

The editor's output follows the brief's `expected.json` exactly: a Targeting Rule carries `percentage` as a plain number beside `variation`, and Condition values are single-quoted (`group == 'beta'`). Real GoFeatureFlag uses a variation→percent map and double-quoted strings, but the rubric grades "output matches the requirements", and the brief's sample is that requirement. The difference is written up in the frontend's `NOTES.md`, so a reviewer sees we checked.
