# T124. Rotating the axes changes the survivors

The [four bases and finer grid](method.md) still leave no complete
fit for the disabled XES0307 attachments. Every front choice failed
by fixed tick 50 and every aft choice by west tick 8. The two named
controls failed by east tick 43 in all bases.

Each entry counts (helper, terminal) pairs at the mesh length bound
through the named reading, including every earlier requirement.
The axes run in the order I, X, Y, Z. Fine rows sum the five W
offsets. Base and fine counts overlap.

| Pair | Grid | Last required reading | I | X | Y | Z |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| Front | Base | Fixed 8 | 1,388,472 | 1,388,472 | 1,388,472 | 1,388,472 |
| Front | Base | Fixed 43 | 56 | 8 | 48 | 203 |
| Front | Fine | Fixed 8 | 2,648,893 | 2,648,893 | 2,648,893 | 2,648,893 |
| Front | Fine | Fixed 43 | 6,651 | 0 | 4,907 | 3,771 |
| Aft | Base | Fixed 8 | 8,338,584 | 8,338,584 | 8,338,584 | 8,338,584 |
| Aft | Base | East 8 | 10 | 7 | 0 | 7 |
| Aft | Fine | Fixed 8 | 310,071,098 | 310,071,098 | 310,071,098 | 310,071,098 |
| Aft | Fine | East 8 | 126 | 165 | 0 | 116 |

## Where the arithmetic differs

At fixed 8 write the two nonzero coordinates of the parent after
the helper as a and b. Its four forms are (a,b,0,0), (−b,a,0,0),
(0,0,a,b) and (0,0,−b,a). For the last two, a parent (0,0,c,d)
times (w,x,y,z) gives (−cy−dz, cz−dy, dx+cw, dw−cx).
Substituting the [four terminal permutations](method.md) gives
(aw−bx, bw+ax, ay−bz, by+az) in the original coordinates in
every case. The products round separately. Reversing two summands
leaves their rounded sum equal when signed zeros count as equal.

This lets [the search](basis.mjs) reuse unfiltered fixed boxes.
It reverses endpoints when changing signs and tests length in the
new order. For example, (1, 2⁻¹¹, 1.25 × 2⁻²⁷, 1.25 × 2⁻²⁷)
has squared-length error 2⁻²² in I and X. In Y and Z the error is
2⁻²² + 2⁻⁵², outside the tight bound.

At other headings the parent can have four nonzero components.
For the first front base example at fixed 8 (j = 7,223), changing
to X or Z first changes the last output component by one float
rank at west 43. Using Y first changes the X component by one rank
at east 43. Each comparison uses the transformed terminal of that
same example.

## Reproduction

Run these commands from this directory with Node.js 24.

```powershell
node --test basis.test.mjs
node --max-old-space-size=384 search.mjs --check
```

The [count table](counts.tsv) gives each prefix, bound, W offset
and control separately. `first_x` is X before the basis change,
followed by the first terminal in the new coordinates. A dash
means no choice. The 15 front centers produced 7,695 distinct X
values. The 88 aft centers produced 45,141 after three shared
endpoints merged. All 96 [T123](../T123/findings.md) rows reproduced.

A separate implementation agreed on all 1,024 rows and the first
choices in the 334 nonempty rows. The [direct tests](basis.test.mjs)
check 3,000 object readings with [T82](../T82/frame.mjs). The
independent check also enumerated 68,419 terminals at the 193
distinct first-helper groups. The search leaves other rotations
and positions open. It changes no mesh and establishes no firing
or match behavior.
