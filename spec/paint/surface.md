# Sample surface for the artwork

Implement an instantiable ECMAScript class with the API below. All effects are immediate. Return values are unused except for construction and resolve. Methods and properties are case sensitive. Colors are ARGB32 integers with the alpha byte most significant and blue least significant. A negative signed color and its unsigned 32-bit equivalent denote the same bits.

## Memory and addressing

`new Raster(w, h, scale = 1)` stores the logical size in properties `w`, `h`, and the integral sampling factor in `scale`. Allocate a fresh, zero-initialized `Uint32Array` in `pixels`. Use a row stride W = w × scale and a row count H = h × scale. Coordinates start at the upper left, positive Y down. Sample (i, j) is at logical coordinate ((i+0.5)/scale, (j+0.5)/scale), stored at jW + i. Programs can read or write these words directly, including for height-derived normals. No delayed updates are allowed.

For logical coordinate x define Q(x) = ceil(x × scale − 0.5). Clip a column Q to [0,W] and a row to [0,H]. All spans use the clipped first sample inclusive and the clipped last sample **exclusive**. Empty or reversed spans write nothing. Overwrite the color with its low 32 bits, including zero. Do not apply transparency while painting. Do not round coordinates before evaluating Q.

## Operations

### `shade(sample)`

For increasing j then increasing i, call sample exactly once at the logical center (x,y). Write its result into that sample before proceeding. Use the returned number with normal typed array assignment. The order matters for seeded noise, relief maps and direct pixel access.

### `box(x, y, width, height, color)`

Write each row from Q(y) up to Q(y+height) between Q(x) and Q(x+width). Apply the clipping rules above.

### `polygon(color, x0, y0, x1, y1, ...)`

Close the last vertex to the first. Visit rows from the minimum Q of vertex y coordinates to the maximum Q, clipping to the surface. For each row center v = (j+0.5)/scale, start with an empty list. Visit vertices in argument order with the preceding vertex initially the last. Let the current vertex be (x,a) and its predecessor (p,b). Skip the edge if the comparisons a > v and b > v agree. Otherwise compute

```text
crossing = x + (p - x) * (v - a) / (b - a)
```

Add the **clipped Q** of that crossing to the list. Keep duplicates. Sort numerically and fill between successive pairs (0 and 1, 2 and 3, and so on). Pairwise filling supports concave polygons. Keep this evaluation order even for almost horizontal or diagonal edges on a sample center.

### `disk(cx, cy, outer, color, inner = 0)`

Visit clipped rows between Q(cy−outer) and Q(cy+outer). For each, let d = (j+0.5)/scale − cy, e = sqrt(outer × outer − d × d) and u = sqrt(max(0, inner × inner − d × d)). In the solid case write between cx−e and cx+e. Otherwise write between cx−e and cx−u and between cx+u and cx+e. Convert every bound with Q and clip it. In particular use these horizontal spans even when a sample lies exactly on an edge.

### `stroke(color, width, x0, y0, x1, y1, ...)`

Let r = width/2. At each successive vertex (x,y) paint a solid disk with radius r. At every vertex after the first also join it to the previous one (a,b). Let f = r / Math.hypot(y−b, x−a), substituting 1 for a zero denominator. Compute dx = (y−b) × f and dy = (a−x) × f. Fill the quadrilateral in this order.

```text
(a+dx,b+dy), (x+dx,y+dy), (x-dx,y-dy), (a-dx,b-dy)
```

Do not close a stroke unless the vertices explicitly return to the first point.

### `resolve()`

When scale = 1 return this surface unchanged. Otherwise create a fresh w by h surface with scale 1. For every logical pixel use the aligned scale by scale square of samples. Let S be the sum of the integer alpha bytes. If S is zero write zero. Otherwise calculate each RGB channel as sum(channel × alpha) divided by S. Write alpha S/(scale × scale). Clamp the four components separately to [0,255] and truncate, never round. Color can remain present at an output alpha that truncates to zero. Leave the input intact.

## Small checks

* On a blank 3 by 1 surface, a width 1 box beginning at x=0.5, y=0, height 1 sets only column 0. Painting a second zero-valued box at the same coordinates clears that column.
* A disk of radius 1 centered at (1.5,1.5) on a 3 by 3 surface fills columns 0 and 1 of row 1. The top tangent has zero span and the bottom boundary is exclusive.
* At sampling factor 2, a pixel whose four samples are opaque red, opaque blue, transparent white and zero resolves to `0x7f7f007f`. At factor 1 a transparent white pixel remains `0x00ffffff`.
