# Serializing one painted image

The input is the [inventory row](README.md) and the image returned by the drawing program. Output one legacy DirectDraw Surface file. Use no DX10 extension or alignment padding. All integers are unsigned little-endian. Start from zero-filled storage. Components in this document are integers from 0 to 255. Multiplications and divisions retain ECMAScript Number precision until a rounding or integer operation is specified.

## Header and dimensions

The first 128 bytes have the following fields. Offsets are byte offsets from file start. Except for the two four-character strings every field is a 32-bit word. Leave every other byte zero.

| Offset | Value |
| ---: | --- |
| 0 | ASCII D, D, S, space |
| 4 | 124 |
| 8 | 0x1007 OR (8 for raw, otherwise 0x80000) OR (0x20000 for more than one level, otherwise zero) |
| 12, 16 | h, w |
| 20 | Raw row pitch in bytes, or the **complete first level** size in bytes for blocks |
| 28 | levels, including 1 for a single level |
| 76 | 32 |
| 80 | A8 = 2, B8G8R8 = 0x40, B8G8R8A8 = 0x41, blocks = 4 |
| 84 | Blocks only, ASCII format name DXT1, DXT3 or DXT5 |
| 88 | Raw only, 8, 24 or 32 bits per pixel |
| 92, 96, 100 | Raw RGB layouts only, 0xff0000, 0xff00, 0xff |
| 104 | A8 = 255, B8G8R8A8 = 0xff000000, otherwise zero |
| 108 | More than one level = 0x401008, otherwise 0x1000 |

Write levels from largest to smallest. A raw level occupies width × height × bytes per pixel. A block level occupies ceil(width/4) × ceil(height/4) × bytes per block. Advance to max(1, floor(dimension/2)) independently on both axes. Stop at the declared count. The total output must equal 128 plus the sum of every level size.

## Initial scale and mips

Let k = row.w/image.w. It must also equal row.h/image.h and belong to {1,2,4,8,16}. Raw images must have k=1. Use the logical dimensions of the already resolved surface. Its raster supersampling factor is unrelated to k.

While k is greater than 1, keep the same source words and halve k for the next level as the output dimensions halve. Each source texel covers k by k output texels by nearest replication. The packing rule at k≥4 is specified separately below. For k=1, generate the next level only if required. For each next texel (x,y), take four source samples starting at (2x,2y) and stepping once along each axis. Repeat the sample along a length-one dimension. A leftover unpaired edge of an odd dimension greater than one drops out. Compute each of A, R, G and B independently as floor((sum+2)/4). Use straight channels, including the RGB of transparent pixels. Always downsample the uncompressed input to this level.

## Raw storage

Visit rows then columns in increasing coordinate order with no padding. For A8 emit alpha only. For B8G8R8 emit blue, green, red. For B8G8R8A8 append alpha after red.

## Blocks

Visit each 4 by 4 block in increasing row then column. Within a block use sample index 4j+i, with i and j from 0 through 3. At k=1 or 2, clamp the output texel coordinate to the last valid texel on each axis, divide each by k and take the floor. Read the resulting source pixel. For all blocks the color section occupies the last eight bytes. DXT3 and DXT5 precede that color section with eight bytes of alpha.

Define pack(c) as ((R >> 3) << 11) OR ((G >> 2) << 5) OR (B >> 3). This truncates channels without rounding.

### Replicated block for k≥4

Read one source pixel at the floor of the block's upper-left output coordinate divided by k. Write pack(c) twice as two 16-bit color endpoints, then four zero selector bytes. DXT3 repeats the upper nibble of alpha in all 16 positions. DXT5 writes **just the first alpha byte** and seven zeros. This last optimization differs from the uniform alpha rule at k<4. It matters for a byte-for-byte result.

### Color at k=1 or 2

1. In sample order choose the first minimum and first maximum of R + 2G + B. Call the selected colors P and Q respectively. Use strictly less and strictly greater comparisons.
2. If pack(P) < pack(Q), exchange **the full colors** P and Q. Write pack(P) and pack(Q) at offsets 0 and 2 of the color section as 16-bit words. If equal, leave the remaining four bytes zero.
3. Let D be Q minus P, using the original eight-bit RGB values in order. Compute f = 3/(Dr × Dr + Dg × Dg + Db × Db). For each pixel C form t = ((Cr−Pr) × Dr + (Cg−Pg) × Dg + (Cb−Pb) × Db) × f. Evaluate f first, then multiply the sum by f. Do not expand the packed endpoints or use a gamma transform.
4. Choose 0 for t < 0.5, 2 for t < 1.5, 3 for t < 2.5 and 1 otherwise, in that order. Write these two-bit selectors beginning at the least significant bit of the 32-bit word at offset 4. Pixel zero occupies bits 0 and 1. DXT1 ignores alpha entirely.

### Alpha at k=1 or 2

For DXT3 take the upper four bits of each alpha. Put an even pixel's nibble in the low half of the next byte and the following pixel's nibble in the high half.

For DXT5 write the largest alpha H then smallest L. If equal, leave the remaining six bytes zero. Otherwise compute q = floor(((H−A) × 7)/(H−L) + 0.5). Select 0 for q=0, 1 for q=7 and q+1 for the other six values. Write the sixteen three-bit selectors as a little-endian 48-bit field with pixel zero first at its least significant end. Two successive groups of eight pixels fit in two 24-bit words.

## Minimal checks

* A single A8 texel of alpha 128 gives a 129-byte file. The size at offset 20 is 1. Byte 128 is 128.
* A one-level DXT1 image of width 5 and height 1 occupies 144 bytes. The second color block uses the fifth column for all 16 samples.
* A 4 by 4 DXT5 solid opaque red block at k=1 starts with `ff ff 00 00 00 00 00 00` and ends with `00 f8 00 f8 00 00 00 00`. At k=4 with the same requested dimensions and a 1 by 1 input, only the second byte changes, to zero.
