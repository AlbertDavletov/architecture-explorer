import { compose } from '@loom/composition'
import { imageLayers } from '@loom/image-layers'
import { layoutText } from '@loom/text-layout'

export function render(model: { text: string, images: string[] }) {
  return compose(layoutText(model.text), imageLayers(model.images))
}
