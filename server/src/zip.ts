import { ZipArchive } from "archiver";
import { PassThrough } from "node:stream";

export async function zipBuffers(files: Array<{ name: string; data: Buffer }>): Promise<Buffer> {
  const archive = new ZipArchive({ zlib: { level: 9 } });
  const sink = new PassThrough();
  const chunks: Buffer[] = [];
  sink.on("data", (chunk: Buffer) => {
    chunks.push(chunk);
  });
  const done = new Promise<Buffer>((resolve, reject) => {
    sink.on("end", () => resolve(Buffer.concat(chunks)));
    sink.on("error", reject);
    archive.on("error", reject);
  });
  archive.pipe(sink);
  for (const file of files) {
    archive.append(file.data, { name: file.name });
  }
  await archive.finalize();
  return done;
}
