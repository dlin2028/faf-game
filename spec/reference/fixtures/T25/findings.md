# Candidate comparison on unchanged inputs

These tests change the provider and hold the recordings and maps
constant. T02, T03 and T04 use the stock maps as private reference
inputs. T07 uses Relay Plain. All four run on the pinned scfa-re
reader with the 3840 rules. None uses the vanilla desktop executable.

| Build | T02 all states | T02 both checks | T02 differing states | T04 all states and checks | T04 differing states |
| --- | ---: | ---: | ---: | ---: | ---: |
| [sim-5](../T18/control.tsv) | 12/54 | 41/54 | 1,418 | 212/229 | 5,183 |
| [sim-7](sim-7.tsv) | 14/54 | 54/54 | 614 | 214/229 | 5,079 |
| [sim-8](sim-8.tsv) | 18/54 | 54/54 | 512 | 217/229 | 3,612 |
| [sim-9](sim-9.tsv) | 19/54 | 54/54 | 486 | 217/229 | 3,612 |
| [sim-10](sim-10.tsv) | 19/54 | 54/54 | 486 | 223/229 | 3,120 |
| [sim-11](sim-11.tsv) | 19/54 | 54/54 | 486 | 223/229 | 2,940 |
| [sim-13](sim-13.tsv) | 19/54 | 54/54 | 486 | 226/229 | 1,467 |
| [sim-14](sim-14.tsv) | 19/54 | 54/54 | 486 | 228/229 | 152 |

After sim-5 the [civilian couplings](../T21/README.md) resolved all
13 differing check-50 values. The one- and two-player T04 starts also
passed in sim-7. In sim-8 SCMP_003, SCMP_012, SCMP_023, SCMP_026 and
X1MP_006 joined the previously matching starts. X1MP_011 regressed.
The easy, rushcheat and turtle opponent cases joined the matching set.

Sim-9 restored X1MP_011 with the [revised reach](../T22/stock/README.md).
SCMP_039 regained its construction timing but still differs at beat 55.
The [carrier](../T24/stock/README.md) moved the first SCMP_006
difference to beat 38. The 35 remaining starts first diverge at 1, 31,
38, 52, 55 and 57 on 4, 12, 1, 3, 6 and 9 starts respectively.
[T29](../T29/findings.md) reproduced every discrepant start by changing only the measured tree models on the same private terrain. The converse recovered all 4,104 states.
[T27](../T27/README.md) addresses the twelve remaining T04 differences.
Six of those sim-9 tests exit cleanly despite a real disagreement at check 50.

Through sim-9, each build first differs from T03 at 1 and check 50,
ending at 5,747 instead of 10,815. There are 5,749 measured differences
on the common prefix, with 5,066 additional live states absent. The T07
recording first differs at 62 and check 100. Its expected game ends at
6,427. The reader still did not report a natural end when it reached
EOF. Neither match passes.

## Faction 3

The [F5 and F6](../T27/findings.md) changes leave T02 unchanged.
Sim-10 brings all seven tested player counts from two to eight into
full agreement on the T04 recording for that size. Six AI tests still
fail, three starting at 1 and three at 61. Sim-11 moves all six starts
to 61 and their first differing checks to 100. The numbers of failed
checks over the T04 suite fall from 72 in sim-9 to 63 and 60.
[T31](../T31/findings.md) isolates the residual beam updates.

For both builds T03 first differs at 62, fails its first check at 100
and ends at 5,851. There are 5,792 observed differences and 4,962
absent states. Of 217 checks, 116 differ and 99 are absent.
T07 still fails at 62 and 100 and never reports a natural end.

## Candidate pins

| Profile | Package manifest SHA-256 |
| --- | --- |
| sim-5 | `edb3325d8cb975e668d00259beb5c4e44a7205c544f731e5b1734e63dfa59503` |
| sim-7 | `182d2d24dc8edf2ab2539280f6c7dab98a74916d6ee9a1ee87dfae5d47d4bf68` |
| sim-8 | `6cc8a95a09ae564721d9f79251ffd8d71a192bfb2b3d63eea4a82bcdcf68869a` |
| sim-9 | `f336301d42dbb1ff6b99d12540b19cbedf7abdff7d7b5ff46adf098ac63f7034` |
| sim-10 | `cceeeb1903fc0cebb5657464167bb20a2dc82f6f57ef2773436a4455afeac73d` |
| sim-11 | `4cb87cddcb3e6f1214da1055f7a09e013417ebeba7d13599068307748c7db1d7` |
| sim-13 | `9704334f97598bf46e669db837b432ea52b26eddb5cabc711b4d953304b51ea0` |
| sim-14 | `fc2aa9e62ec5accf8ebca35612b58c46fc4324ca946d1e83132599553aee5831` |

## F8 on the complete provider

In sim-13 the medium, tech and turtlecheat cases recover. The adaptive, random and techcheat runs first differ at 62 and check 100. [The paired views](../T36/findings.md) distinguish early faction 4 effects from a later change with only faction 3 inputs. The T03 recording reaches 6,423 instead of 10,815. The reader disagrees on 6,364 states and 127 checks and supplies 4,390 fewer states than the original live interval. T07 disagrees on 6,366 states and 127 checks with no end signal. Compare the [fresh and historical games](late.md) separately.

## X1 on the complete provider

The [arm exchange](../T37/x1-play.md) restores adaptive and random. The only remaining T04 difference is techcheat starting at 399. All 152 states from that beat to 550 differ, as do scheduled checks 400, 450, 500 and 550. Compare the [isolated faction 3 pair](../T36/findings.md) on the same input. T03, T07 and T02 retain their prior outcomes. Even under identical fields, short setup success cannot substitute for full-match equivalence.

For each row, `different_states` and `different_checks` are observed
differences. Missing output is separate. A dash in an end column
means no end signal. A dash in a first-difference column must be
checked against the missing counts. For the test of independently
authored alternatives with the layout changed, see the separate
[Atlas result](../../../atlas/trials/sim-11/README.md).
