// Gera os ícones da FLUI no build, a partir da logo oficial
// (client/public/images/flui-logo.png: símbolo branco sobre transparente).
// O favicon antigo era essa logo direto: branca sobre transparente é
// invisível em fundo claro e o Google mostrava o globo genérico.
// Aqui o símbolo branco entra sobre o azul FLUI #1554e8, quadrado e nos
// tamanhos múltiplos de 48px que o Google pede. Sem dependência nova:
// decodifica/encoda PNG com o zlib do Node.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync, inflateSync } from "node:zlib";

const AZUL = [0x15, 0x54, 0xe8];
export const ICONES = [
  ["favicon-48.png", 48],
  ["favicon-96.png", 96],
  ["icon-192.png", 192],
  ["icon-512.png", 512],
  ["apple-touch-icon.png", 180],
];

function decodificarPng(buffer) {
  let offset = 8;
  let largura = 0;
  let altura = 0;
  const idats = [];
  while (offset < buffer.length) {
    const tamanho = buffer.readUInt32BE(offset);
    const tipo = buffer.toString("ascii", offset + 4, offset + 8);
    const dados = buffer.subarray(offset + 8, offset + 8 + tamanho);
    if (tipo === "IHDR") {
      largura = dados.readUInt32BE(0);
      altura = dados.readUInt32BE(4);
      if (dados[8] !== 8 || dados[9] !== 6) {
        throw new Error("gerar-icones: logo precisa ser PNG RGBA 8-bit");
      }
    } else if (tipo === "IDAT") {
      idats.push(dados);
    }
    offset += 12 + tamanho;
  }
  const bruto = inflateSync(Buffer.concat(idats));
  const passo = largura * 4;
  const pixels = Buffer.alloc(altura * passo);
  for (let y = 0; y < altura; y++) {
    const filtro = bruto[y * (passo + 1)];
    const linha = bruto.subarray(y * (passo + 1) + 1, (y + 1) * (passo + 1));
    const anterior = y > 0 ? pixels.subarray((y - 1) * passo, y * passo) : null;
    const destino = pixels.subarray(y * passo, (y + 1) * passo);
    for (let x = 0; x < passo; x++) {
      const esquerda = x >= 4 ? destino[x - 4] : 0;
      const cima = anterior ? anterior[x] : 0;
      const cimaEsquerda = anterior && x >= 4 ? anterior[x - 4] : 0;
      let valor = linha[x];
      if (filtro === 1) valor += esquerda;
      else if (filtro === 2) valor += cima;
      else if (filtro === 3) valor += Math.floor((esquerda + cima) / 2);
      else if (filtro === 4) {
        const p = esquerda + cima - cimaEsquerda;
        const pa = Math.abs(p - esquerda);
        const pb = Math.abs(p - cima);
        const pc = Math.abs(p - cimaEsquerda);
        valor += pa <= pb && pa <= pc ? esquerda : pb <= pc ? cima : cimaEsquerda;
      }
      destino[x] = valor & 0xff;
    }
  }
  return { largura, altura, pixels };
}

const TABELA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = TABELA_CRC[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(tipo, dados) {
  const saida = Buffer.alloc(12 + dados.length);
  saida.writeUInt32BE(dados.length, 0);
  saida.write(tipo, 4, "ascii");
  dados.copy(saida, 8);
  saida.writeUInt32BE(crc32(saida.subarray(4, 8 + dados.length)), 8 + dados.length);
  return saida;
}

function encodarPngRgb(tamanho, rgb) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(tamanho, 0);
  ihdr.writeUInt32BE(tamanho, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const bruto = Buffer.alloc(tamanho * (tamanho * 3 + 1));
  for (let y = 0; y < tamanho; y++) {
    rgb.copy(bruto, y * (tamanho * 3 + 1) + 1, y * tamanho * 3, (y + 1) * tamanho * 3);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(bruto, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// Recorta o símbolo pelo alfa, reduz com média de área e compõe o branco
// sobre o azul FLUI, ocupando ~70% do quadrado.
export function gerarIcone(logoBuffer, tamanho) {
  const { largura, altura, pixels } = decodificarPng(logoBuffer);
  let minX = largura;
  let minY = altura;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < altura; y++) {
    for (let x = 0; x < largura; x++) {
      if (pixels[(y * largura + x) * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  const simboloL = maxX - minX + 1;
  const simboloA = maxY - minY + 1;
  const alvo = Math.round(tamanho * 0.7);
  const escala = Math.min(alvo / simboloL, alvo / simboloA);
  const destinoL = Math.max(1, Math.round(simboloL * escala));
  const destinoA = Math.max(1, Math.round(simboloA * escala));
  const inicioX = Math.floor((tamanho - destinoL) / 2);
  const inicioY = Math.floor((tamanho - destinoA) / 2);

  const rgb = Buffer.alloc(tamanho * tamanho * 3);
  for (let i = 0; i < tamanho * tamanho; i++) {
    rgb[i * 3] = AZUL[0];
    rgb[i * 3 + 1] = AZUL[1];
    rgb[i * 3 + 2] = AZUL[2];
  }
  for (let dy = 0; dy < destinoA; dy++) {
    for (let dx = 0; dx < destinoL; dx++) {
      // Média de área do alfa na região de origem correspondente.
      const x0 = minX + Math.floor((dx / destinoL) * simboloL);
      const x1 = Math.max(x0 + 1, minX + Math.floor(((dx + 1) / destinoL) * simboloL));
      const y0 = minY + Math.floor((dy / destinoA) * simboloA);
      const y1 = Math.max(y0 + 1, minY + Math.floor(((dy + 1) / destinoA) * simboloA));
      let soma = 0;
      let conta = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          soma += pixels[(y * largura + x) * 4 + 3];
          conta++;
        }
      }
      const alfa = soma / conta / 255;
      const i = ((inicioY + dy) * tamanho + (inicioX + dx)) * 3;
      for (let canal = 0; canal < 3; canal++) {
        rgb[i + canal] = Math.round(255 * alfa + AZUL[canal] * (1 - alfa));
      }
    }
  }
  return encodarPngRgb(tamanho, rgb);
}

export function gerarIcones(logoBuffer) {
  return new Map(ICONES.map(([arquivo, tamanho]) => [arquivo, gerarIcone(logoBuffer, tamanho)]));
}

const executadoDireto =
  process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (executadoDireto) {
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const logo = readFileSync(resolve(raiz, "client/public/images/flui-logo.png"));
  const distPublic = resolve(raiz, "dist/public");
  mkdirSync(distPublic, { recursive: true });
  for (const [arquivo, png] of gerarIcones(logo)) {
    writeFileSync(resolve(distPublic, arquivo), png);
    console.log(`gerar-icones: ${arquivo}`);
  }
  // favicon.ico: PNG de 48px embutido (formato ICO moderno aceita PNG).
  const png48 = gerarIcone(logo, 48);
  const ico = Buffer.alloc(6 + 16 + png48.length);
  ico.writeUInt16LE(0, 0);
  ico.writeUInt16LE(1, 2);
  ico.writeUInt16LE(1, 4);
  ico[6] = 48;
  ico[7] = 48;
  ico.writeUInt16LE(1, 10);
  ico.writeUInt16LE(32, 12);
  ico.writeUInt32LE(png48.length, 14);
  ico.writeUInt32LE(22, 18);
  png48.copy(ico, 22);
  writeFileSync(resolve(distPublic, "favicon.ico"), ico);
  console.log("gerar-icones: favicon.ico");
}
