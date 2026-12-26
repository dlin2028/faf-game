# Relay layout, release 1

26 December 2026. These are the original local fields in their declared order. This supplement records the implemented prototype's parameters and algorithms. Use the [ordered table](relay.tsv) for the exact IDs, titles, descriptions, slots, army suffixes, colors and seeds. The [desktop profile](terrain.md) defines coordinates and arithmetic. The table stores RGB bytes as six hexadecimal digits, and the measured minimum and maximum as unsigned height words. `hints` includes path nodes. The `seed` column affects [painting](painting.md) only.

| Row | Field | Slots | Mass | Hydrocarbon | Hints |
| ---: | --- | ---: | ---: | ---: | ---: |
| 1 | Relay Plain | 2 | 12 | 2 | 0 |
| 2 | Tufa Spurs | 3 | 33 | 3 | 69 |
| 3 | Ember Terraces | 4 | 52 | 4 | 48 |
| 4 | Violet Caldera | 5 | 65 | 5 | 60 |
| 5 | Verdigris Sound | 6 | 66 | 6 | 138 |
| 6 | Copper Deltas | 7 | 77 | 7 | 161 |
| 7 | Selenic Reaches | 8 | 88 | 8 | 192 |

Relay Plain uses the [duel](../../reference/scenario-duel.json) title, description, starts and both resource arrays verbatim, in array order. Every vertex is 2048, which represents Y=16. Its three radii in the table are unused. Add only the extra crossing decal from the desktop profile. Ignore the duel launch parameters. The following layout rules apply to rows 2 through 7.

All wet Relay fields have levels `18,12,3`. Every dry Relay field, including the duel, has levels `-10000,-10000,-10000` and water disabled.

## Six radial layouts

Use a 512-cell square. All home and deposit marker heights are 24. Let `m` be the number of slots, `R` the radius, `E` the expansion and `K` the ring from the table. Set `step=tau/m` and `phase=-pi/2`. Subtract `pi/m` from the phase when `m` is even. Home `i` uses angle `a=phase+i*tau/m`. Preserve the multiplication before division. This matters for coordinates close to a half-cell.

For a point at distance `l` along this spoke and signed displacement `s` across it use

```text
W(a,l,s) = (256 + cos(a)*l - sin(a)*s, 256 + sin(a)*l + cos(a)*s)
```

Omitted displacements are zero. For a home or hint round both coordinates. For a deposit take `floor(value)+.5` independently on each axis. Army labels follow `order`. Deposit names start with `Mass ` or `Hydrocarbon `, including a space. Append the index within that list, padded to at least two decimal digits.

### Initial relief

Compute the full grid before grading any pads. At vertex `(x,z)` use

```text
u = (atan2(z-256,x-256) - phase)/step
f = u - round(u)
r = hypot(z-256,x-256)
d = r*sin(f*step)
w = (4.1*sin(tau*f+.062*r) + 2.3*cos(2*tau*f-.093*r)
     + 1.6*sin(.27*r+tau*5*f) + .58*sin(.56*r+tau*11*f))*S(14,126,r)
coast(t) = 5 + 19*S(-29,9,t)
```

Use the corresponding formula below to find `h` in world units.

**Tufa Spurs**

```text
t = max(62-r, min(207-r+w, 73-abs(r-159)*.43-abs(d)+w))
h = coast(t) + 16*B(r,142+f*64,34,31)*B(abs(d)+w,45,5,18)
```

**Ember Terraces**

```text
g = B(r+w,138,9,22)
b = B(abs(f)+w*.004,.5,.073,.113)
p = max(B(r+w,113,15,26)*B(abs(d),58,10,21), (1-g)*b*S(36,80,r), S(208,246,r+w))
h = 24 + 9*S(0,.55,p) + 14*S(.58,1,p)
```

**Violet Caldera**

```text
j = B(r+w,79,7,27)*S(13,38,abs(d))
k = B(abs(f),.45,.028,.16)*B(r+w,178,17,25)
h = 24 + j*(15+3*cos(21*f)) + k*13 + 11*S(215,263,r+w)
```

**Verdigris Sound**

```text
v = 46+7*sin((r-130)/16)-abs(d+11*sin(r/31))+w
t = max(90-r+w, min(208-r+w-abs(d)*.25,v))
j = B(r+w,69,2,20)*S(.18,.39,abs(f))
k = B(r+w,168,1,24)*S(.29,.48,abs(f))
h = coast(t) + 15*j + 4*k
```

**Copper Deltas**

```text
b = 50-abs(d+.24*(r-154))+w
t = min(r-75+w, max(143-r+w, min(b,208-r+w-.19*d)))
j = B(r+w*.57,95,4,12)*S(.16,.4,abs(f))
h = coast(t) + 13*j
```

**Selenic Reaches**

```text
b = 41-hypot(d+w*.48,(r-160)*.81)+w*.66
t = max(b,54-r+.4*w)
j = B(abs(d),32,1,9)*B(r+w,136,4,20)
h = coast(t) + 18*S(27,9,r) + 9*j
```

On a wet field only, if `h < 18`, apply one seabed adjustment before conversion.

```text
p = cos(f*step)*r
q = abs(d)
g = sin(p*.057+sin(q*.055))*cos(q*.067-p*.014)
    + .44*sin(q*.17+p*.115) + .27*cos(p*.28-q*.22)
h = h + (1.1+g*2.45)*S(15,5,h)
```

Store `round(128*h)` as the raw vertex word.

### Grading and site order

Grade around a point with inner and outer radii `(a,b)` by replacing each word `v` at distance `d` with `round(3072+(v-3072)*S(a,b,d))`. Use Euclidean distance. Apply each change to the already rounded result of the preceding one.

Complete all of these steps for one seat before moving to the next, in slot order.

1. Add the rounded home at `W(a,R)`. Grade there with radii 36 and 52.
2. For `s=-1`, then `s=1`, place five mass sites at these `(l,displacement)` pairs in order. Use `(R-9,9*s)`, `(R+9,8*s)`, `(R+19,26*s)`, `(E,10*s)`, `(K,7*s)`. Grade each snapped deposit with radii 7 and 17.
3. Add a hydrocarbon site at `(R+23,-4)` then a mass site at `(E-9,0)`. Snap and grade both as in step 2.
4. On Selenic Reaches only, grade the shoal for this seat as described below.
5. On either dry layout, take `b=a+pi/m`. Grade the unsnapped `W(b,139)` with radii 16 and 31. Add snapped mass sites at `W(b,139,-6)` and `W(b,139,6)`. These two sites share this grade.

For the shoal use vertex coordinates `(x,z)` relative to (256,256) in the inclusive square [-130,130] on both axes. Set `p=x*cos(a)+z*sin(a)` and `q=abs(x*sin(a)-z*cos(a))`. For `31 <= p <= 129` and `q <= 16`, replace word `v` by

```text
t = B(q,0,7,9)*B(p,80,41,8)
y = 24 - max(0,min(p-49,110-p,30))*.39
v = round(y*128*t + (1-t)*v)
```

### Hints and adjacency

Number every hint in one sequence starting at 0. Pad the index to a minimum of two digits. For a non-node use the type, one space and the index. For a path node use only the first character of its layer followed by the index. Air and Amphibious both use `A`. A node has type `{layer} Path Node` and graph `Default{layer}`, except Water uses `DefaultWater2`. All links are bidirectional. Preserve the order in which each neighbor first appears. For a cycle, link index 0 to 1, 1 to 2, and so on, finally the last to 0.

1. Emit hints for each seat in order. Use `Rally Point` at `W(a,R-18)`, `Defensive Point` at `W(a,R-29)` and `Expansion Area` at `W(a,E)`. On wet fields append `Naval Area` at `W(a,241)` and `Naval Rally Point` at `W(a+.09,243)` per seat. Naval and water markers use Y=18. All other hints use 24.
2. Process Land, Air and Amphibious in that order. Within each layer and seat, add three nodes at `W(a,R)`, `W(a,E)` and `W(a,K)`. Link first to second and second to third. Omit the second link only for Land on Selenic Reaches. After all seats, cycle the third nodes in seat order.
3. On wet fields, add `8*m` Water nodes at `W(phase+i*tau/(m*8),240)` and cycle them. Then for each seat `i` add a channel node at `W(a+pi/m,179)`. Link outer node `8*i+4` to it. On Selenic Reaches append a node at `W(a+pi/m,86)` immediately after each channel node and link the pair. Cycle those inner nodes after all seats.

Selenic Reaches intentionally separates its starting islands on land. Each seat's two inner ring deposits need access across water. Removing those islands or adding land links changes this release.
