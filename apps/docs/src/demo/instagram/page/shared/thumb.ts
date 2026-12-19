/**
 * The profile-grid copy of a 600 px post image. Grid tiles are a third of a
 * phone screen wide, so they load 264 px; the post screen loads the full
 * file over this one.
 */
export const gridThumb = (image: string) =>
  image.replace(/\/600\/600$/, "/264/264");
