// deno run -A scripts/png_to_ico.ts [input.png] [output.ico]
// Converte um PNG existente em um favicon.ico (ICO com payload PNG)

const SRC = (Deno.args[0] ?? "src/web/static/images/icon.png") as string;
const DEST = (Deno.args[1] ?? "src/web/static/favicon.ico") as string;

function parsePngSize(bytes: Uint8Array) {
  // PNG signature: 8 bytes
  const sig = bytes.subarray(0, 8);
  const expected = new Uint8Array([
    0x89,
    0x50,
    0x4e,
    0x47,
    0x0d,
    0x0a,
    0x1a,
    0x0a,
  ]);
  if (!sig.every((b, i) => b === expected[i])) {
    throw new Error("Arquivo de entrada não é um PNG válido");
  }
  // First chunk should be IHDR: length(4) + type(4) + data(13) + crc(4)
  const ihdrType = new TextDecoder().decode(bytes.subarray(12, 16));
  if (ihdrType !== "IHDR") {
    throw new Error("PNG inválido: primeiro chunk não é IHDR");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16, false); // big-endian
  const height = view.getUint32(20, false); // big-endian
  return { width, height };
}

function buildIcoWithPng(png: Uint8Array, width: number, height: number) {
  // ICONDIR header (6 bytes)
  const header = new Uint8Array(6);
  const dvh = new DataView(header.buffer);
  dvh.setUint16(0, 0, true); // reserved
  dvh.setUint16(2, 1, true); // type = 1 (icon)
  dvh.setUint16(4, 1, true); // count = 1 image

  // ICONDIRENTRY (16 bytes)
  const entry = new Uint8Array(16);
  // Width/Height: 0 means 256 in ICO format
  entry[0] = width >= 256 ? 0 : width;
  entry[1] = height >= 256 ? 0 : height;
  entry[2] = 0; // color count (0 if >= 8bpp)
  entry[3] = 0; // reserved
  const dve = new DataView(entry.buffer);
  dve.setUint16(4, 1, true); // planes (not used for PNG, keep 1)
  dve.setUint16(6, 32, true); // bit count (hint 32bpp)
  dve.setUint32(8, png.byteLength, true); // bytes in resource
  dve.setUint32(12, 6 + 16, true); // offset to image data

  // ICO payload for PNG is the PNG bytes verbatim
  const out = new Uint8Array(header.length + entry.length + png.length);
  out.set(header, 0);
  out.set(entry, header.length);
  out.set(png, header.length + entry.length);
  return out;
}

const png = await Deno.readFile(SRC);
const { width, height } = parsePngSize(png);
const ico = buildIcoWithPng(png, width, height);
await Deno.writeFile(DEST, ico);
console.log(`Favicon gerado em: ${DEST} (${width}x${height})`);
