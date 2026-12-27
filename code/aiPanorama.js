/* =============================================
   DUNA PANORAMA TEXTURE
============================================= */

export async function createPanoramaTexture(
  blob,
  signal
) {
  signal?.throwIfAborted();

  const bitmap = await createImageBitmap(blob);

  try {
    signal?.throwIfAborted();

    if (bitmap.width !== bitmap.height * 2) {
      throw new Error(
        "Invalid equirectangular panorama."
      );
    }

    const canvas = document.createElement("canvas");

    canvas.width = 2048;
    canvas.height = 1024;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Canvas is unavailable.");
    }

    context.drawImage(
      bitmap,
      0,
      0,
      canvas.width,
      canvas.height
    );

    return canvas;

  } finally {
    bitmap.close();
  }
}