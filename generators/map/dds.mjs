// Legacy A8R8G8B8. DDS stores complete mip chains in face order for a cubemap.
function header(width, height, count, cube = false, mips = false) {
    const data = Buffer.alloc(128)
    const fields = [
        0x20534444, 124, mips ? 0x2100f : 0x100f, height, width, 4 * width, 0, count,
        ...Array(11).fill(0),
        32, 0x41, 0, 32, 0xff0000, 0xff00, 0xff, 0xff000000,
        0x1000 | (mips ? 0x400008 : cube ? 8 : 0), cube ? 0xfe00 : 0,
    ]
    fields.forEach((value, i) => data.writeUInt32LE(value, 4 * i))
    return data
}

export function plane(width, height) {
    const data = Buffer.alloc(128 + width * height * 4)
    header(width, height, 1).copy(data)
    return data
}

export function dds(width, height, pixels, { cube = false, mips = false } = {}) {
    const count = mips ? 1 + Math.log2(Math.max(width, height)) : 1
    const out = [header(width, height, count, cube, mips)]
    for (let face = 0; face < (cube ? 6 : 1); face++) {
        let w = width
        let h = height
        let image = pixels.subarray(4 * w * h * face, 4 * w * h * (face + 1))
        out.push(image)
        for (let i = 1; i < count; i++) {
            const nw = Math.max(1, w / 2)
            const nh = Math.max(1, h / 2)
            const next = Buffer.alloc(nw * nh * 4)
            const dx = w > 1 ? 4 : 0
            const dy = h > 1 ? w * 4 : 0
            for (let y = 0, j = 0; y < nh; y++) {
                for (let x = 0; x < nw; x++) {
                    const at = 8 * (y * w + x)
                    for (let p = at; p < at + 4; p++) {
                        next[j++] = (image[p] + image[p + dx] + image[p + dy] + image[p + dy + dx] + 2) >> 2
                    }
                }
            }
            out.push(next)
            w = nw
            h = nh
            image = next
        }
    }
    return Buffer.concat(out)
}

export function pixelate(size, sample, cube = false) {
    const data = Buffer.alloc(4 * size * size * (cube ? 6 : 1))
    let i = 0
    for (let f = 0; f < (cube ? 6 : 1); f++) {
        for (let row = 0; row < size; row++) {
            for (let col = 0; col < size; col++) {
                const [r, g, b, a = 255] = sample((col + .5) / size, (row + .5) / size, f)
                data[i++] = byte(b)
                data[i++] = byte(g)
                data[i++] = byte(r)
                data[i++] = byte(a)
            }
        }
    }
    return dds(size, size, data, { cube, mips: true })
}

export const byte = value => Math.min(255, Math.max(0, Math.round(value)))
