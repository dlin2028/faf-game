# Which substitution changes the simulation?

All seven unchanged inputs replayed through their live intervals. In all six short AI cases, **the model alone changes the first beam at beat 61**. Its first failed check is at 100. The walk alone matches through beat 550 for five cases. The exception is techcheat, with the first difference at 399, first failed check at 400 and first non-beam update at 453. None of these six cases needs the walk substitution to reproduce the earlier difference.

[Summary](summary.tsv) compares every run with its live recording. [Update classes](classes.tsv) compare each substitution with the unchanged reader for the selected army. The beam is the only changed entry class when substituting the model alone in the six short runs. [Direct comparisons](adjacent.tsv) use the indicated pair of readers instead. Adding the walk to the model changes only techcheat among the six, starting at 399. Against the pair, the full candidate changes adaptive, random and techcheat at 62. The first changed entry in this army's view appears at 429, 366 and 62 respectively. A global difference can precede a visible one.

## Long recording

| Substitution | Natural end | First state | First check | First changed update outside the beam |
| --- | ---: | ---: | ---: | ---: |
| Empty control | 10815 | none | none | none |
| F6 model only | 10615 | 62 | 100 | 5661 |
| Generated walk only | 5443 | 62 | 100 | 104 |
| Model and walk | 6759 | 62 | 100 | 104 |
| Complete candidate | 5851 | 62 | 100 | 104 |

Both individual substitutions affect the long game. They differ from one another even though their first changed beats coincide. Adding the walk to the model changes the first entry at 62. Changing from the pair to the complete candidate first changes a state at 1356 and a check at 1400. The earlier end of one run conveys no information about the unobserved suffix.

## Reading the columns

Each arm used the [same input](../T25/sim-11.tsv) for its case, the same registry of 5,334 entries, a verified scenario read and an unfocused reader. The two Boolean columns record reads from the candidate overlay. The baseline remains available under each partial substitution. The full arm uses the sim-10 provider with F6 and reproduces the sim-11 survey measurements. Paired readers agreed on the common intervals. The first attempt to classify the long model run rejected its early end as a short file. A separate run with explicit missing-sample accounting reproduced its complete registry, states, checks, army views and ordered entries byte for byte.

The state and check comparisons count observed differences separately from missing samples. Their first columns use beat numbers. The reader state count can include shutdown. For example, the model-only long run supplies 10,618 states, including two after the end. The live stream has 10,816, leaving 198 unavailable. Comparisons of updates and direct comparisons stop at the earlier live end, inclusive, and exclude those two shutdown states.

For entries, take the union of the two readers' update keys per beat. Require a fixed lane order and increasing numeric identifiers within a lane. Count an update once if its content differs or it appears on only one side. The empty row has no comparison. A view is the selected army's update header. Each class has a lane, a high four-bit family, an eight-bit owner and a role. For lane e and the selected owner, family 5 ordinal 0 is the primary beam and family 0 ordinal 0 is the commander. Family 0 ordinals 2 and 3 remain ordinal labels. An ordinal alone does not establish a unit identity.

Run `node --test results.test.mjs` here for the table identities, interval arithmetic, groups, direct comparisons and rejection tests. [T34](../T34/README.md) tests the stationary behavior on independent scenes. No map data or animation samples enter these tables.
