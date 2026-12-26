# Atlas layout, release 1

26 December 2026. The [design](../design.md) allows artistic variation. This supplement fixes the choices verified against the implemented independent prototype for the [registered release](../fields.tsv). The [catalog](../catalog.tsv) and [palettes](../palettes.tsv) supply the input numbers. The comparison key plays no role. Use [desktop arithmetic](terrain.md), including the specified rounding.

Let `N` be side, `m` slot count, `s` seed, `a=rotation*pi/180`, and `lo,hi` the low and high world elevations. Let `sea` be the first of the three `water_y` numbers. Use all three in the file. For layout only, `wet` means `lo < sea`. Painting and the stored flag use `water`. A46 and A47 have water enabled and no flooded ground.

## Roads, paths and pads

Use `g=sea` for a wet layout, `g=lo` otherwise. Set `d=hi-g`. The pad and road height `Y` is `round(128*(g+rise))/128`, where wet layouts use `rise=min(5,max(min(.8*d,2),.29*d))` and dry layouts use `rise=.35*d`.

`P(x,z)` maps local coordinates to vertices. Round each component of `(N/2+N*(x*cos(a)-z*sin(a)), N/2+N*(z*cos(a)+x*sin(a)))`. For two already mapped points `A,B`, define `M(A,B,t)` by rounding each component of `(1-t)*A+t*B`. Use `hypot` for distances here and in the route graphs.

Pads are disks. Paths are line segments with a radius. Discard a segment shorter than 1. Each road adds a path of radius `w=min(22,5+N/98)` and a graph segment in the given order. Other paths affect the terrain alone.

### Stations

For each slot index `i` in order, set `j=floor(i/2)`, `k=j+(i mod 2)*ceil(m/2)`. Use sign `b=-1` for even `i`, +1 otherwise. Assign the starting army by the catalog's `order` at `i`. Never sort by army name.

* Banks uses `v=.68*((j+.5)/(m/2)-.5)`. Its home is `P(b*.29,v)`, front `P(.164*b,v+.023*sin(3*j+s))` and flank `P(.367*b,.93*v+.04)`.
* Wheel and fan start with `theta=pi+2*pi*k/m`, `r=.31`, spread and bend both zero. For fan add `.075*cos(s+4*k)` to `theta`. Set `r=.315+.034*sin(5*k+s)`, spread `.04*sin(k*3+s)` and bend `.034*cos(s+2*k)`. Apply `P` to each polar result. The home uses `polar(r,theta)`, the front `polar(r*(.58+spread),theta+bend)` and the flank `polar(min(.386,r+.065),theta-.111)`.

For each station, add a home-to-flank path of radius `.78*w`, a home pad of radius `min(63,21+N/57)`, a front pad of radius `min(28,10+N/75)` and a road from home to front.

### Connections

Record the following junctions in insertion order in a list `J`. Each chain of three points adds two roads in traversal order.

For banks, traverse slots in order. For each even `i`, let `A,B` be its front and the next front. Add `polar(offset,a+pi/2)` to `M(A,B,.5)`, rounding the result. The offset is `-.04*N` if `i` is divisible by four, otherwise `.04*N`. Append this junction to `J` and connect A through it to B. For two slots, also connect the first home through `P(0,.21)` to the second home. For every `i>=2`, including odd indices, connect front `i` to front `i-2` and home `i` to home `i-2`, in that order.

For wheel and fan, traverse stations in ascending `k` and wrap around. Use angle `t=theta+pi/m` from the current station. Let `r=.13` if there are two slots, otherwise `.127+.045*(1+sin(s+3*k))`. Append `P(polar(r,t))` to `J` and connect the current front through this point to the next front. For any fan or a dry wheel with more than three slots, also connect the current home through `P(polar(.338+.042*sin(s+5*k),t))` to the next home.

## Resources

Initialize the occupied set with all homes. Placement takes an anchor, an offset and a type. First try anchor plus offset. For retries `i=1` through 299, replace the offset with `polar(5.7*sqrt(i),s+i*2.39996322973)`. Snap each resulting coordinate to `floor(value)+.5`. Require at least 9 cells to each edge and Chebyshev distance at least 6 from every occupied point. The first valid site joins the occupied set. If no site works, stop with the field ID.

Use Y for each deposit. Append the site's index within its type, padded to at least three digits, after the type and a space. Use `Mass` and `Hydrocarbon`. Add a pad of radius 6 for mass or 8 for hydrocarbon and a path of radius 4.5 from its anchor to the site. Every placement below uses mass unless specified otherwise.

1. At each home in slot order, place all four offsets formed from -9.5 and +9.5 on each axis. Vary Z first, negative first on both axes.
2. If `N<=512` and `m<=4`, set `shared=1`. Otherwise set it to 0. When shared, add a center pad of radius 13 at `O=(N/2,N/2)` and paths of radius 5.5 from O to each junction in J. Place one mass per slot at O with offset `polar(7,a+2*pi*i/m)`.
3. Complete the next station procedure for each slot before advancing.
4. Place the remainders for mass and then hydrocarbon.

At each station let `A` denote the front, `B` the flank, `D=M(home,A,.46)` and `Q=J[k mod length(J)]`. Set `t=atan2(A.z-home.z,A.x-home.x)`. If `hydro>=m`, place a hydrocarbon site at the home with offset `polar(19,t+pi/2)`. Place `floor(mass/m)-4-shared` sites, starting at index `l=0`. Cycle the anchors `A,A,B,D,A,B,D,Q,Q,B,A,D`. Use offset `polar(6+floor(l/5)*3,t+l*2.39996322973)`. Finally for `j=1` through `floor(hydro/m)-1` place hydrocarbon at A with offset `polar(13,t+pi/2*j)`.

For each type, let `c` be its count modulo `m`. For `i=0` through `c-1`, use junction `J[floor(i*length(J)/c)]` with offset `polar(9,s+i*2*pi/c)`. The exception is `c=1` on any style except lagoon. Then add a path of radius 6 from the nearest junction to O, breaking ties by first occurrence. Place the site at O with offset zero.

## Relief

Sample a coarse grid with interval `h=max(1,N/512)`. At grid column `i` and row `j`, including endpoints, take `u=2*i*h/N-1` and `v=2*j*h/N-1`.

### Noise patches

For each patch `P(seed,n)` fill a square of side `n+2` in row order. Start the state at the given integer seed. Before each sample replace it with `(1664525*state+1013904223) mod 2^32` using exact low bits. Store `f32(state/2147483648-1)`. At `(u,v)` sample at `((u+1)*n/2,(v+1)*n/2)`. Interpolate the four surrounding samples with `L`, X first then Z. Apply `S(0,1,t)` to each fractional coordinate before interpolation.

### Surface value

In these equations the three `P` calls denote independent noise patches at the current `(u,v)`. They have no connection with the station transform.

```text
A = s*.167
B = s*.411
p = cos(a)*u + sin(a)*v
q = cos(a)*v - sin(a)*u
x = p + .09*sin(5*q+A) + .035*sin(12*p+8*q+B)
z = q + .08*sin(6*p+B) + .028*cos(9*p-16*q+A)
r = hypot(x,z)
D = .48*cos(6*x-5*z+B) + .28*cos(12*z+8*x+A) + .17*sin(16*x-18*z+B)
F = .09*P(s*719,19) + .043*P(s*173,47) + .015*P(s*411,min(117,N/4))
G = .38*D + F
```

| Style | Value |
| --- | --- |
| inlets | `.66-r+.24*cos(atan2(z,x)*(m+2)+r*2.6+A)+.63*G` |
| sound | `abs(x+.224*sin(3.2*z+A))-.255+G-.35*max(0,r-1)` |
| channel | `min(abs(x-.127*sin(5*z+B))-.119,abs(.69*x+.41*z-.32)-.047)+.44*G` |
| delta | `abs(sin(8*x+1.5*sin(3*z+A)+3*x*z))*.58-(.13+.07*sin(3*x+5*z+B))-.085+.54*G` |
| swell | `-.06+.51*cos(6*x+2*z+B)*cos(7*z+A)+G+.18*cos(r*13+B)` |
| lagoon | `min(r-.35,1.02-r)+.087*cos(5*atan2(z,x)+A)+.48*G` |
| quarry | Set `U=2.4*x+.45`, `V=2.4*z+.18` and `d=hypot(U-round(U),V-round(V))`. Use `.22-.77*S(.48,.17,d+.15*D)+G`. |
| fault | `.61*tanh(10*(x-.27*z-.13*sin(4*z)))+G-.42*abs(sin(5*z+B))` |
| terrace | Set `H=.78*D+.35*sin(4*z+2*x+A)`. Use `H-.07*sin(17*H)+F`. |
| fold | `.55*sin(10*x+3*sin(4*z+B)+A)+G` |
| mesa | `.62*tanh(7*(D+.21*sin(6*x+B)-.16))+F` |
| basin | `r-.68+G` |

### Elevation and grading

Keep the coarse values as binary64. Let their minimum and maximum be `A,B`. For wet layouts set `split=0` and `level=sea`. Otherwise use `split=(A+B)/2` and `level=(lo+hi)/2`. Set `down=(level-lo)/(split-A)` and `up=(hi-level)/(B-split)`.

For each full-resolution vertex, take the enclosing coarse square at coordinates divided by `h`. Clamp the upper indices at the last sample. With X fraction `t` use `left*(1-t)+right*t` on both rows, then `L` with the Z fraction. Subtract `split` to get `d`. Use `up` when `d>0`, `down` otherwise. Store `round(128*(level+d*factor))` as the raw word.

Each vertex takes the largest protection weight over all paths and pads, starting at zero. The fade distance is `min(35,N/44)` on paths and 1.4 times this on pads. For a path use distance to its nearest point, clamping the dot-product projection fraction to [0,1]. For a pad use distance to its center. Use `sqrt(dx*dx+dz*dz)` for these distances. The weight is `round(255*S(radius+fade,radius,distance))`. Replace each word `v` once with `round(v+(128*Y-v)*weight/255)`.

Among zero-weight vertices, take the first minimum and first maximum in row order. Choose both before applying either correction. They must be distinct. Correct the minimum to `lo` then the maximum to `hi`. Skip a correction if the word already equals the target times 128. Otherwise use radius `r=max(14,N*.044)`. For each vertex in the disk let `f=S(r,0,hypot(dx,dz))*(1-weight/255)` about the selected center. Replace `v` by `round(v+f*(128*target-v))`.

## Hints and paths

In slot order emit `Rally Point` and `Defensive Point` at fractions .32 and .65 between home and front. Use `round(home+(front-home)*fraction)` componentwise. Append `Expansion Area` at the front per slot. The Y coordinate is the pad height. Non-node names append a space and the current length of the entire hint list, including prior nodes, padded to at least three digits.

Process layers Land, Amphibious and Air in that order. For each road A to B in creation order take `q=ceil(distance(A,B)/112)`. Visit A then `round(A+(B-A)*j/q)` componentwise for `j=1` through `q`. Join successive distinct points. In a layer, reuse a node at identical coordinates. On first use append it to the hint list, visiting the source before the destination. Name it with the layer followed by `Node` and the layer's zero-based node index padded to at least four digits. Use type `{layer} Path Node` and graph `Default{layer}`. Link in both directions. Preserve the order of first insertion of unique neighbors.

When water is enabled and `sea>1.5`, use a Water layer with graph `DefaultWater2` and Y=sea. Use the same naming and link rules. Set spacing `d=max(16,N/32)` and sample the square grid starting at `(d/2,d/2)` in row order. A point qualifies if the height word at its rounded coordinates is strictly below `128*(sea-1.5)`.

For each qualifying point A, consider qualifying neighbors B at offsets `(-d,0),(0,-d),(-d,-d),(d,-d)` in order. Take `q=ceil(distance(A,B))`. Require every point `A+(B-A)*j/q` for `j=0` through `q` to qualify. On success join A to B and append A to a list of ports. Isolated points create no node. After all water nodes, visit homes in order. Take the nearest unused port, breaking ties by first appearance. Mark its coordinates used and add `Naval Area` then `Naval Rally Point` there at sea level. Stop when no unused port remains.
