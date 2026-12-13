/*
  [INPUT]: 依赖 node:zlib 的 gzipSync；参数为「包内路径 → 内容」的列表。
  [OUTPUT]: 导出 zip，返回一个标准 .zip 文件的内容。文件名按 UTF-8 写入，中文名在 macOS 与 Windows 上都能正常解压。
  [POS]: plugin.mjs 的 pack 命令专用的压缩层。三个系统结果相同，不调用系统自带的压缩程序。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
*/
import { gzipSync } from 'node:zlib';

const VERSION = 20; // 解压需要的最低版本 2.0
const UTF8_NAMES = 0x0800;
const DEFLATE = 8;
const UNIX = 3; // 标成 Unix 制作，macOS 自带的 unzip 才不会把中文名转成乱码
const READABLE = 0o100644; // 普通文件，所有人可读

function dosTime(d) {
  return [(d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()];
}

export function zip(files, now = new Date()) {
  const [time, date] = dosTime(now);
  const bodies = [];
  const index = [];
  let offset = 0;
  for (const [path, body] of files) {
    const name = Buffer.from(path);
    // gzip = 10 字节头 + deflate 数据 + 4 字节校验值 + 4 字节长度，拆开正好是 zip 要的两样
    const gz = gzipSync(body, { level: 9 });
    const data = gz.subarray(10, -8);
    const info = Buffer.alloc(26);
    [VERSION, UTF8_NAMES, DEFLATE, time, date].forEach((v, i) => info.writeUInt16LE(v, i * 2));
    info.writeUInt32LE(gz.readUInt32LE(gz.length - 8), 10);
    info.writeUInt32LE(data.length, 14);
    info.writeUInt32LE(body.length, 18);
    info.writeUInt16LE(name.length, 22);

    const place = Buffer.alloc(14);
    place.writeUInt16LE(READABLE, 8);
    place.writeUInt32LE(offset, 10);
    index.push(Buffer.from('PK\x01\x02'), Buffer.from([VERSION, UNIX]), info, place, name);
    const entry = Buffer.concat([Buffer.from('PK\x03\x04'), info, name, data]);
    bodies.push(entry);
    offset += entry.length;
  }
  const directory = Buffer.concat(index);
  const end = Buffer.alloc(22);
  end.write('PK\x05\x06', 'latin1');
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...bodies, directory, end]);
}
