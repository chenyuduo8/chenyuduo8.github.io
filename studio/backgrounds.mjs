import sharp from 'sharp'
import path from 'node:path'
import {mkdir} from 'node:fs/promises'

// Keep the original aspect ratio. The site crops at display time around the chosen focal point.
export async function writeBackground(input, directory, id) {
  await mkdir(directory, {recursive: true})
  const original = sharp(input, {limitInputPixels: 60e6}).rotate()
  for (const [suffix, width, quality] of [['', 3840, 89], ['-small', 1600, 85]]) {
    await original.clone().resize({width, height:width, fit:'inside', withoutEnlargement:true})
      .webp({quality}).toFile(path.join(directory, id + suffix + '.webp'))
  }
  await writeVariants(input,directory,id)
}

export async function writeVariants(input,directory,id) {
  for(const width of [1280,2160]){
    await sharp(input,{limitInputPixels:60e6}).rotate()
      .resize({width,height:width,fit:'inside',withoutEnlargement:true})
      .avif({quality:width===1280?56:59,effort:4})
      .toFile(path.join(directory,`${id}-${width}.avif`))
  }
}
