# T238 · Bomb releases and rear defense

Use the [T237 procedure](../T237/method.md) through beat
160. At tick 5 create the bomber at (112,34,42), hostile
UEB1301 at (116,16,96) and allied UEL0105 at (104,16,90).
For URA0304 and UEA0304 add a hostile passive UAA0304 at
(110,34,21). After three ticks release the shooter, send
the trailing aircraft to (112,16,98) and attack UEB1301.
The bombers aim at Target02. The rear guns track an offset
(0,0.25,0.20000000298023224) in the airborne target frame.

Check the [admissions](admissions.tsv), [input changes](access.tsv)
and [68 launches](launch.tsv). All ten declared exits fired.
Yaw and negative pitch act successively on each rear barrel
in the [controller table](controllers.tsv). The URA0304
[return stroke](stroke.tsv) starts at age one with scaled
Z −0.020000001415610313. The step is 0.0035714288242161274.
Clamp at zero on age seven. The 32 observations cover the
first interval on all four exits.

Sim-83 loses 445 states and ten checks. The missed view
count is 436. Check both streams independently.
