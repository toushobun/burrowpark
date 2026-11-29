/** JPEG 魔数不符或附件不可读取时不返回照片。 */
export async function readValidJpeg(
  photo: Blob | undefined,
): Promise<Blob | undefined> {
  if (!photo) return undefined;
  try {
    const header = new Uint8Array(await photo.slice(0, 3).arrayBuffer());
    if (
      header.length === 3 &&
      header[0] === 0xff &&
      header[1] === 0xd8 &&
      header[2] === 0xff
    ) {
      return photo;
    }
  } catch {
    // 无效附件不能作为识别信息。
  }
  return undefined;
}
