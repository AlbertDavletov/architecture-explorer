export function compose(text: string[], images: string[]) {
  return [...text, ...images].join('\n')
}
