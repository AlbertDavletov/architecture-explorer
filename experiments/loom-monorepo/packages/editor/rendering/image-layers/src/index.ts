export function imageLayers(images: string[]) {
  return images.map(image => `[image ${image}]`)
}
