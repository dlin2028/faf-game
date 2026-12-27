# D11 drawing checks

Use Node 24 x64. Run `node decode.test.mjs` for the hand-built DXT1, DXT3 and DXT5 cases. The remaining tests accept data in memory. This directory imports neither a generator nor a game.

```js
import { checkD11 } from './check-d11.mjs'
const result = checkD11({ extra, promotions, inventory, draw, Raster, readDDS, ledger })
```

Supply the screened extra and promotion TSVs as UTF-8 strings. Use the earlier paint inventory parsed by the independent reproduction module, before applying the two promotions. Pass the final drawing and a spec Raster. The synchronous readDDS callback takes a validated virtual path and returns a Buffer. Compare against an independent LF-only ledger with the columns path, bytes and sha256. Check the exact set of paths offered by the provider separately. The checker rejects extra ledger entries and asks for exactly the 19 paths in the drawing contract.

The decoder expands 565 endpoints by bit replication and truncates interpolated channels. It checks the full legacy header, level sizes, exact end and whole-file digest. UI probes use native texel centers and a second copy cropped by one texel on every side. A passing result covers the resolved and decoded drawing probes for this set. It leaves first-version preservation, promoted-file bytes, matte inspection, atlas placement and runtime verification to separate comparisons.
