# Desktop painting, release 1

26 December 2026. This supplement fixes the pixel choices verified against the implemented independent prototype. Use the [desktop arithmetic and DDS layout](terrain.md). The ground and the four embedded pictures depend on the field. The other twelve local images use only the constants below and, for three materials, the field's RGB palette.

Use RGB order in color equations unless a result explicitly lists BGRA or BGR. Convert with `byte` unless specified otherwise. Alpha defaults to 255. Coordinates `(u,v)` of a local image texel are `((column+.5)/side,(row+.5)/side)`. Generate the largest face first, then derive its mipmaps. `N` is the field side and `s` its numeric seed. `H(x,z)` denotes a vertex word divided by 128.

## Shared noise

For integer coordinates define `A(x,z,k)` using unsigned 32-bit operations. Multiplications keep only the low 32 bits. `xor` is bitwise exclusive OR and `>>` is a zero-fill right shift.

```text
n0 = (x*0x9267891d) xor (z*0x127412bd) xor k
n1 = (n0 xor (n0 >> 15))*0x85ebca6b
n2 = (n1 xor (n1 >> 13))*0xc2b2ae35
A  = (n2 xor (n2 >> 16))/4294967296
```

For `V(x,z,k,p)` take the four integer corners about `(x,z)`, starting at the two floors. Wrap each corner coordinate into [0,p) by positive modulo before evaluating `A` with seed `k`. Interpolate with `L` first in X, then in Z. Use `S(0,1,t)` on the original fractional coordinates. The default period `p` is 65536.

`G(u,v,k)` sums `V(p*u,p*v,k,p)` times its weight in ascending period order.

| Period | 4 | 8 | 16 | 32 | 128 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Weight | .36 | .24 | .18 | .13 | .09 |

## Fixed images and tiled materials

For `horizon` set `x=2*u-1` and `y=2*v-1`. The numerator is 1 on face 2, -1 on face 3 and `-y` elsewhere. Divide by `sqrt(x*x+y*y+1)` to get `h`. Use `L((196,183,150),color,S(0,.8,abs(h))^.45)`. The destination color is (39,85,127) for positive `h` and (32,52,49) otherwise. Here `^` means exponentiation.

| Image | Formula |
| --- | --- |
| depth | `L((73,165,151),(13,52,85),S(0,.78,u))` with alpha `110+144*u` |
| night | `c=G(u,v,430)`. Add 53 to each component of `(5+11*c,12+19*c,22+25*c)` when `A(column,row,495)>.9991`. |
| mist | `c=G(u,v,801)`. Use `(181+65*c,190+59*c,196+58*c)` and alpha `142*S(.36,.8,c)`. |
| vein | Tile with clay, contrast .92, seed 173 |
| shale | Tile with rock, contrast 1.4, seed 216 |
| lichen | Tile with moss, contrast 1.2, seed 601 |
| grain | Tile with (129,128,126), contrast .46, seed 511 |

For each tile multiply its color by `1+contrast*(G(u,v,k)+.15*V(u*128,v*128,k,128)-.575)` with the indicated seed `k`.

For `swell` use seed 919 and amplitude .12. For `grit` use seed 634 and amplitude .012. At each sampling point recompute `g=G(u,v,k)` and `h(u,v)=g+amplitude*cos(tau*(5*u+14*v+g*2))`. For `e=1/128` take `X=128+185*(h(u-e,v)-h(u+e,v))` and `Z=128+185*(h(u,v-e)-h(u,v+e))`. Output RGBA `(X,Z,252,X)`.

### Decal textures

For `inlay` set `x=u-.5` and `y=v-.5`. Use these equations.

```text
r = hypot(x,y)
t = atan2(y,x)
d = abs(sin(t*6))
a = B(r,.375,.008,.005)*S(.52,.62,d)
b = B(r,.364,.035,.005) + B(r,.438,.005,.005)*S(.03,.11,d)
m = B(r,.265,.007,.005)*S(.98,1,abs(cos(t*4)))
RGB = L((41,47,40),(238,173,77),max(a,m))
alpha = (b+m)*S(.17,.49,G(u,v,310))*169
```

For `station` use the absolute offsets `x=abs(u-.5)` and `z=abs(v-.5)`.

```text
d = abs(max(x,z,(x+z)*.715)-.345)
a = S(.11,.035,d)*S(.42,.73,G(u,v,38))
b = S(.013,.005,d)
p = S(.075,.039,min(x,z))*S(.031,.014,d)
RGB = L((32,45,44),(212,172,104),p)
alpha = max(a*92,b*82,p*171)
```

## Ocean and water masks

At column `i` and row `j` of each half-side image, take `x=2*i` and `z=2*j`. When water is enabled, depth `d=sea-H(x,z)`. Otherwise `d=0`. The dry flag is true if water is disabled or any corner of the two-cell square exceeds sea level. Test the four vertices using X offsets 0 and 2 and Z offsets 0 and 2.

Foam starts at 0, flatness at 255 and bias at 127. Only for `d>0`, replace foam by `byte(164*S(3,0,d)*(.4+.6*V(x/5,z/5,s)))` and flatness by `byte(242-82*S(0,9,d))`. The ocean DDS holds BGRA `(255 if dry else 0, byte(d*17), flatness, foam)`. Store the three separate masks as raw bytes, including on dry fields.

## Ground sampling

Let `D` be the side of `ground.dds`. At integer texel `(i,j)` sample world coordinates `x=(i+.5)*N/D` and `z=(j+.5)*N/D`. Bilinearly interpolate the four surrounding height words with `L`, X first then Z, and divide by 128. Call the result `y`. Retain a binary32 image of these heights for lighting. Ground and preview are opaque. Generate no icon overlay in the preview.

### Relay

Here `D=1024`. At each ground texel compute

```text
f = V(x/24,z/24,s)-.5
e = V(x*.69,z*.69,s)-.5
u = V(x*.19,z*.19,s+8)-.5
p = x+13*f+3*u+1.1*e
q = z+17*(V(x/42,z/42,s+2)-.5)+6*u+e
a = V(p/67,q/50,s+9)
b = abs(2*V((p+q*.36)/28,(q-p*.36)/14,s+27)-1)
m = .64*a+.28*b+.16*u+.075*e
E = S(.33,.68,m)
```

On Relay Plain let `d=abs(q-N/2+6*sin(p/37))`. Use `X=C((E+.66*S(52,2,min(p,N-p,q,N-q)))*S(9,57,d))` and `T=S(25,1,d)`. On all other Relay fields use `X=C(.36*E+S(26,37,y))` and `T=S(27,22,y)`. Set `W=S(sea+6,sea-1,y)` on wet fields and 0 on dry fields.

```text
c = S(.11,.84,.62*a+.48*b+.28*f)
P = C(.2+.42*T+.32*c+.24*u+.19*e+.19*W)
M = S(.7,.35,a+.39*f+.15*u+.07*e)*(1-.45*T)
K = S(.08,.015,abs(.48-m))
Q = f32(X*(2*m+.12*K+.13*u+.03*e)+.065*u+.036*e)
F = .92+.18*f+.19*u+.13*e+.135*A(i,j,s)+.092*K
U = L(L(L(moss,clay,P),rock,X),moss,M*.55)
RGB = byte(F*L(U,clay*1.18,W*.9))
```

Store `Q` as the lighting image. The initial RGB components already have byte precision. Each cell of the two masks takes the values of its last ground texel in row order. That is the bottom-right texel with matching `floor(x),floor(z)`. Use `byte` on each BGRA component.

```text
A = (64*M,48*X,56*P*(1-X),48*X*c)
B = (24*M*(1-P),28*P*P,41*X*b,35*(W+K*(1-X)))
```

For lighting, sample the northwest and southeast diagonal neighbors at offsets (-1,-1) and (1,1). Use the current texel for any neighbor outside the square. Let `dQ` and `dy` be southeast minus northwest for the two binary32 images. Replace each ground channel with `byte(channel*(1+tanh(dQ*4)*.52))`.

The preview samples `(4*i+2,4*j+2)` in the ground for preview pixel `(i,j)`. Call the sampled integer indices `I,J`. If water is enabled and the sampled height is below sea, take `d=S(0,11,sea-y)` and `w=G(I/D,J/D,s)*27+A(I,J,s)*5`. Output BGR `(157-d*89+w,156-d*116+w,59-d*54+w*.8)`. Otherwise use the lit ground channels multiplied by `(1+.54*tanh(dy*1.55))*1.13`. Apply `byte` in both cases.

### Atlas

Here `D=min(2*N,1024)`, `step=N/D` and `t=D/256`. Let `low,high` be extrema of the sampled ground heights. Use `base=max(sea,low)` when water is enabled and `low` otherwise. Set `rise=max(.01,high-base)` and `width=min(3.2,.24*rise)`. When enabled use `depth=max(.5,sea-low,min(sea-abyss,1.7*(sea-low)))`. Define `tone(x)=byte(x-e*e/(50+e))` with `e=max(0,x-205)`.

```text
blue = A(2,0,s)-.5
pale = S(167,220,.21*clay.red+.72*clay.green+.07*clay.blue)
angle = A(0,1,s)*pi
scale = 7+6*A(1,0,s)
c = cos(angle)*scale/D
b = sin(angle)*scale/D
```

Clamp each neighbor coordinate separately to its nearest valid texel. At `(i,j)` let `dx` be the height one texel east minus the height one west. Let `dz` be south minus north. Use `beach=S(width,0,y-sea)` when enabled and 0 otherwise.

```text
h = C((y-base)/rise)
cliff = S(.08,.48,sqrt(dx*dx+dz*dz)/(2*step))
u = c*i+b*j
v = c*j-b*i
g = A(i,j,s)-.5
e = V(u*19,v*19,s+41)-.5
f = V(u*3,v*5,s+11)-.5
w = V(u*.8,v*1.2,s+23)-.5
q = v+.86*w+.22*f+.056*e
o = V(u*.73+f*.16,q*1.4,s+28)
r = abs(V(u*2,q*9,s+61)*2-1)
m = .67*o+.33*r+.29*f+.13*e
soil = L(S(.08,.77,m),.94,beach)
stone = C(.83*cliff+.76*S(.5,.96,h+.22*f))*(.8+.2*r)
crest = S(.84,.99,h+.18*e)*(1-.65*cliff)*S(1,8,rise)
band = S(.04,.01,abs(m-.46))
shade = .98+.16*g+.26*e+.25*f+.14*w+.09*band
        +.16*tanh((dx*.8+dz*.6)/step)+.17*(r-.46)+.15*beach
face = L(L(moss,clay,soil),rock,stone)
RGB = tone(shade*L(face,205+.16*clay,crest*.52))
```

Use full precision for `soil` in the color calculation. Store a separate `f32(soil)` image for the two masks.

For the preview, each `t` by `t` block of ground texels contributes to one pixel. Initialize three binary32 sums to zero. Visit contributors in row order, rounding to binary32 after each addition. Let `slope` be the height at `(i+t,j+t)` minus that at `(i-t,j-t)` after clamping. Take `light=tanh(slope*1.7/sqrt(step*t))`.

* For dry texels, including equality with sea level, add the BGR bytes of ground times `1.1+.39*light-pale*(.17+.12*light)`.
* When water is enabled and `y<sea`, add the BGR components below without rounding to bytes.

```text
d = (sea-y)/depth
p = S(0,.42,d)
a = S(.18,1,d)
v = 16*f+7*e+10*w+8*g+13*light
B = 184-38*p-69*a+v+16*blue
G = 199-95*p-68*a+v-30*blue
R = 96-75*p-13*a+v*.65+29*S(.06,0,d)
```

Divide each final sum by `t*t`, then apply `tone`.

For each terrain cell `(x,z)` sample the stored soil image at `((x+.5)*D/N-.5,(z+.5)*D/N-.5)`. Clamp each coordinate to [0,D-1]. Use the lower index `min(D-2,floor(value))` and fraction `value-index`. Bilinearly interpolate X first then Z for `E`. Let `range` and `mean` be the range and arithmetic mean of the four corner heights in world units. Set `shore=S(width,0,abs(mean-sea))` when enabled and 0 otherwise.

```text
g = A(x,z,s+71)
k = S(.1,.64,range)*(.73+.27*g)
c = (1-k)*(1-E)
p = (1-k)*E
A = (3+61*c,76*k,57*p,37*(k+(1-k)*g*.18))
B = (28*c*(1-g),2+24*p*g,38*k*(1-g),39*shore+26*E*c)
```

Only these two Atlas masks truncate their nonnegative BGRA components to integers. Applying nearest rounding here changes the terrain digest.
