# Building the provider's models and motion

This is a production specification for the **new art in this project**. It defines a second, reproducible route for implementing the measured resource interfaces. Its baseline is sim-20, the 26 December 2026 assembly. It is a supplement to [the provider inventory](../inventory/README.md), [the engine layout](../reference/models.md) and [the simulation measurements](../UPDATES.md). A team does not need access to an installed game, an existing SCM or SCA file, a compiler for the game or a graphics API to follow this route.

## Design provenance

The contract was written after the first implementation of the original art. Freeze its shape instructions and sampled movements from the **project's own procedural designs**. They are implementation choices for the new provider. The records are not observations of poses, vertices, hierarchy, labels or animation curves in a retail model. The input evidence authorizes only the measured interface facts in [the earlier contract](../reference/rights.md). Keep the record author separate from the independent implementer. Report how and when each worked.

Prepare the records by running the new design functions with the frozen, screened interface tables as the only data source. Record the final construction primitives after choosing the design, detail, material and skin joint, before tessellation and encoding. Resolve any joint outside the active palette to its first ancestor inside it. Record the design's ordered joints before binary layout. For motion, evaluate each authored track at normalized time i/(F−1) for frames i from 0 through F−1. Retain the seven binary32 components represented numerically. No binary reads, import of private control data or observations of positions in the reference application may fill these tables. Check a separate generation of the normal output before and after any recording hooks.

## Files

The normative text inputs are `meshes.jsonl` and `clips.jsonl`. Each contains one compact JSON object per path, sorted ascending by the path's ASCII bytes, UTF-8 without BOM, LF after each object. A negative zero is the number token `-0`. Preserve it during decoding, including during vector arithmetic. All scalar components are finite. Do not round decimal values before reading them into binary64. Use the intrinsic math of Node.js 24.24 on x64 as the numerical reference. Keep the left-to-right order of additions, products and divisions below, without fusing or reassociating them. Round only when writing a binary32 field. In particular, use `Math.hypot(x,y,z)` and multiplication by its reciprocal when normalizing.

* Both kinds have a lowercase `path` beginning with a single slash. It denotes the full relative path inside the authored content mount. The union of both input tables defines the path set for a standalone encoder. Check against the separate inventory during integration. Use only paths in the specified edition. Check for duplicates, unsafe components, traversal and collisions before writing files. The output must be fresh and separate from any input. A checksum list is a verification target only.
* A mesh has `scale` (a vector of three extents in model units), `detail` (the nonnegative level number), `joints` and `parts`. Each joint is `[label,parent,rest,frame,local,rotation]`. The two positions are three-component vectors in final model units. Through sim-31, frame is always pitch, the absolute rest angle about x in radians. From sim-32 on it may also be a WXYZ rest quaternion on an unweighted terminal. For sim-35 the [rear controls](../changes/2026-12-27-aft-aim.md) also allow `aft` at two weighted slots. Follow the [compound orientation rule](../changes/2026-12-26-full-frame.md) for that case. Rotation is a local four-component quaternion ordered w, x, y, z. Parent is −1 for the root at index zero and an earlier index otherwise. The labels are nonempty, printable ASCII bytes from 33 to 126 and unique within this file. The parts are sequential instructions listed below.
* A clip has `duration` in seconds, `frames` F of at least two, and `tracks`. A track is `[label,keys]` with the same label rules. The F ordered keys are each `[x,y,z,w,qx,qy,qz]`, a local translation followed by a local rotation. A null key repeats the immediate previous key on this track. The first may never be null. Do not interpolate or renormalize keys at serialization time. A few clips drive externally supplied models. Use the labels in the clip, without reading a model file. Match the exact path, frame count and binary32 duration in the inventory.
* The baseline has 1,434 mesh paths and 266 clip paths. For later releases use the [selected edition](editions.md) to determine both counts. The normalized units below apply only to the parts. Never scale a joint or key by the mesh dimensions a second time.

## Component conventions

Vectors have ordered x, y, z components. Subtraction, addition and multiplication by a scalar work component by component. The dot product is ax·bx + ay·by + az·bz. The right-handed cross product has components ay·bz−az·by, az·bx−ax·bz, ax·by−ay·bx. The constant right is (1,0,0), up is (0,1,0), back is (0,0,−1). Scale a position by multiplying its three components by the corresponding mesh scale components. Reject a zero length vector at normalization, a zero UV span on either axis or a nonpositive scale component. Keep distinct face vertices. There is no welding or smoothing.

A profile is an ordered list of (x,y) pairs. The cut rectangle of width W, height H and cut factor C uses a=W×0.5, b=H×0.5, c=min(W,H)×C. If C is positive and detail is below 2 the order is (−a+c,−b), (a−c,−b), (a,−b+c), (a,b−c), (a−c,b), (−a+c,b), (−a,b−c), (−a,−b+c). Otherwise use (−a,−b), (a,−b), (a,b), (−a,b).

### Extrusion

An extrusion has initial and final centers A and B, side material M, skin joint J, end scale T, cap material K, a profile, and the optional fixed basis. If the basis is fixed, use U=right and V=back. For a free basis, let D be the normalized vector B−A. Choose R=back when abs(D.y) is greater than 0.95, otherwise R=up. Use U=normalize(cross(R,D)) and V=cross(D,U).

For each profile point form O=U×x + V×y. The initial ring L uses scale(A+O). The final ring H uses scale(B+O×T). For each i in order, with j the next index modulo the ring size, emit one face L[i],L[j],H[j],H[i] with material M and joint J. Then emit the initial face using the reversed L sequence with M if the end selection is `both` or `start`. Finally emit the H sequence with K if the selection is `both` or `end`. Both caps are present by default.

### Parts

All arguments below are explicit. The first item is an opcode string. Letter names are local to a row. Each extrusion uses the rule above.

| Ordered array | Operation |
| --- | --- |
| `["block",[x,y,z],[w,h,d],M,J,T,C,[s,t],K]` | Fixed basis. A=(x,y−h/2,z), B=(x+s,y+h/2,z+t). Use cut rectangle (w,d,C). |
| `["beam",A,B,w,h,M,J,T,C,K]` | Free basis. Use cut rectangle (w,h,C). |
| `["round",A,B,r,M,J,T,K,n,ends]` | Free basis. Set N=max(4,ceil(n/(1+detail×0.57))). For i from 0 to N−1, angle=i×(2×π)/N. The profile uses (r×cos(angle),r×sin(angle)). Use the specified cap selection. |
| `["plate",points,y,h,M,J,T,K]` | For each x,z pair accumulate center cx,cz from zero by adding x/count and z/count separately. The profile uses (x−cx,cz−z). For its first three points a,b,c reverse the entire profile if (bx−ax)×(cy−ay) is less than (by−ay)×(cx−ax). Use A=(cx,y−h/2,cz), B=A+(0,h,0) and fixed basis. |
| `["panel",P,w,R]` | For side s first −1 then +1 use bottom=(P−R×0.5)+normalize(cross(right,R))×(s×0.003), offset=right×(s×w×0.5), a=bottom−offset and b=bottom+offset. Emit a,b,b+R,a+R in that order after scaling each point. Use material 6 and joint 0. |

### Faces

For the points of a single face subtract point 0 from point 1 for the first edge and from the final point for the second edge. N is the normalized cross product of first and second. U is the normalized first edge and V=cross(N,U). Compute dot products with the original, scaled coordinates of each point P. For U, take u0 and u1 as the minimum and maximum. For V, take v0 and v1.

| Material index | u center | v center | Width | Height |
| ---: | ---: | ---: | ---: | ---: |
| 0 | 0.25 | 0.25 | 0.42 | 0.42 |
| 1 | 0.75 | 0.25 | 0.42 | 0.42 |
| 2 | 0.25 | 0.75 | 0.42 | 0.42 |
| 3 | 0.75 | 0.75 | 0.16 | 0.16 |
| 4 | 0.16 | 0.5 | 0.08 | 0.08 |
| 5 | 0.035 | 0.5 | 0.04 | 0.04 |
| 6 | 0.5 | 0.5 | 1 | −1 |

Use s=centerU+width×((dot(P,U)−u0)/(u1−u0)−0.5) and t=centerV+height×((dot(P,V)−v0)/(v1−v0)−0.5). Append a record for each point in order with P, N, U, V, s, t, s, t as sixteen binary32 scalars, followed by J as one byte and three zero bytes. If the first vertex of this face has zero-based index p, append triangles (p,p+i,p+i−1) for i from 2 up to but excluding the point count.

## Encoding

Use little-endian words of four bytes unless specified. Clear all padding, reserved and unspecified bytes to zero. align4(x) is 4×ceil(x/4). Each label is followed by a zero byte. Use the given order of joints and tracks.

### Mesh

Collect joint labels beginning at byte 64. Let B be the aligned position following them, V=B+108×jointCount, I=V+68×vertexCount. At offset 0 put ASCII `MODL`. Write unsigned words at offset 4 in order 5, B, one plus the largest emitted skin joint, V, 0, vertexCount, I, indexCount, 0, 0, jointCount. Require at least one triangle, 3 to 65,535 vertices, all indices in range and joint numbers less than the minimum of 80 and the joint count.

For joint i at B+108×i write the 16 inverse bind matrix scalars followed by local and rotation in binary32. Use the [compound inverse bind](../changes/2026-12-26-full-frame.md#joint-record-extension) when the fourth field is an array. For a numeric pitch let (x,y,z) be rest. At zero pitch the matrix rows in memory order are (1,0,0,0), (0,1,0,0), (0,0,1,0), (−x,−y,−z,1). Preserve these negations including signed zero. Otherwise compute c=cos(pitch) and s=sin(pitch). The four rows are (1,0,0,0), (0,c,−s,0), (0,s,c,0), (−x,−c×y−s×z,s×y−c×z,1). At offset 92 within the joint write the absolute byte offset of its label. At 96 write the signed parent. At V write the concatenated 68-byte vertex records. At I write the indices as unsigned 16-bit integers. End the file at I+2×indexCount.

### Clip

Put ASCII `ANIM` at offset 0 and words 5,F at 4 and 8. At 12 write the binary32 duration. At 16 write trackCount, 32, 0, A where A is the aligned byte position following all track labels beginning at offset 32. Write a 28-byte root transform at A with a binary32 value of one at A+12 and zeroes elsewhere. Starting at A+28 write F frame records. Use eight zero bytes, then for each track in order that frame's seven binary32 values. The exact size is A+28+F×(8+28×trackCount).

## Independent check

Write a second encoder using only this text and the two declarative data sets. Exercise at least one of each primitive, all joints and every clip. Check that an absent first key, invalid joint reference, broken dimensions and conflicting path are rejected. Report the complete list of relative paths, byte counts and SHA-256 values for independent comparison. Do not import a project writer or inspect any production binary while constructing the second implementation. On failure keep each differing file in the count and correct the specification or the encoder before repeating. Byte identity to the new design is a reproducibility result, separate from equivalence to a stock model.
