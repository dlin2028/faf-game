# Keep wings and construction arms stationary

The first [Terns](2026-12-26-terns.md) candidate, sim-23 with manifest SHA-256 `53ea667da80d1c1aebfb3484c0824323872153a9b4a2c3c8aacbfce7262c044d`, failed inspection. The first conversion of a panel in a pair changed which side later panels served. Eighteen unrelated pivots changed. Three parts on the right wing of URA0203 at detail level one started using the left joint. Reject that candidate for matches. Its successful serialization check only established that its instructions could be encoded.

Use sim-22 as the predecessor. For the same sixteen replacements, leave a place in the original panel sequence at every converted joint. In the aircraft and construction designs that sequence alternates left and right in joint order. When choosing the first two owners, retain the old fallback of using the first for both if there is only one. A converted joint contributes the root as its panel owner, including when used as a fallback. It retains the marker role and pose specified in Terns. This keeps stationary parts still when a marker has a movable parent. Earlier effect joints keep their existing roles and do not add panel positions. These rules also keep all unconverted anonymous joint positions unchanged.

Check the replacement design records against sim-22. Exactly 13 level-zero shapes can change. The only allowed joint changes are the sixteen named in Terns. The only allowed part changes are these 44 changes of rigid owner to 0. Preserve the part order, material, shape, position and dimensions.

| Family | Former joint | Parts |
| --- | ---: | ---: |
| UEA0302 | 2 | 4 |
| URA0203 | 4 | 4 |
| XSA0202 | 1 | 10 |
| XSA0203 | 8 | 5 |
| XSA0204 | 2 | 5 |
| XSA0303 | 3 | 5 |
| XSA0304 | 1 | 5 |
| XSL0309 | 6 | 6 |

Recheck every other file and all lower levels against sim-22. Require the original Terns test plan. Do not use sim-23 as the baseline or copy its model records forward.
