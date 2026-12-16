// Metro turns an imported image file into the number of its asset, which an
// <Image> takes as its source.
declare module '*.webp' {
  const source: number;
  export default source;
}
