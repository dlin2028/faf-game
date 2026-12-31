# T585 · Carrier launch and sinking controls

Use the six [T584 recordings](../T584/README.md) without new
orders. Run the [three diagnostic profiles](../../../changes/2026-12-31-carrier-points.md)
on unmodified sim-116 in fresh working directories. The [file
register](files.tsv) pins every change in path order. Each
nonempty layer digest covers a compact JSON list of path, length
and SHA-256 triples with a final LF. Apply only the listed files.
The [load ledger](loads.tsv) distinguishes the installed provider
and the disposable overlay.

| Controls | Matched event sequences | Changed markers | Wrong position reads |
| --- | ---: | ---: | ---: |
| Installed sim-116 | 4/6 | 7 | 2 |
| URA0104 landing and UEA0104 parent | 5/6 | 2 | 0 |
| Add UEA0104 child | 6/6 | 0 | 0 |
| Add URA0104 held opening | 6/6 | 0 | 0 |

On UEA0104 the [first difference](first.tsv) is the X position
of slot 38 at script tick 265, draw 14. The parent correction
restores both [water reads](water.tsv) at 265 and 273. Restoring
the child also corrects the two forward vectors. URA0104 with
URL0106 differs only in the direction of slot 36 at tick 274,
draw 26. The landing action corrects it. The [held local
changes](../T584/projection.tsv) round away at the two URA0104
endpoints. They recover no additional [event rows](points.tsv).

Within each profile, six [native comparisons](trials.tsv) agree
on 3,006 states and views, 66 checks, 66 stored reports and
28,504 ordered entries. Compare 18,484 markers per profile.
No surface crossing, draw reordering or live-state change occurred.
All six ordinary and probe recordings have different shutdown
tails. The interventions are diagnostic. These runs count toward
neither an installed correction nor an ordinary lobby match.

Run `node --test tests/differential-carrier-selection.test.mjs tests/differential-carrier-points.test.mjs`
from the project root.
