import astroSharp from 'astro/assets/services/sharp';
import sharp from 'sharp';
import { photoRights } from './photo-rights.mjs';

export default {
  ...astroSharp,
  async transform(input, options, config, logger) {
    // Only imported portfolio JPEGs carry our rights packet. Keep the
    // default Astro pipeline for research figures and other site assets.
    if (input[0] !== 0xff || input[1] !== 0xd8 ||
        (await sharp(input).metadata()).xmpAsString !== photoRights) {
      return astroSharp.transform(input, options, config, logger);
    }
    // The portfolio only requests proportional sizes. Attach XMP during
    // the original encode so no JPEG, WebP or AVIF is ever recompressed.
    const { width, height, format, quality } = options;
    const data = await sharp(input).rotate()
      .resize({ width, height, withoutEnlargement: true })
      .withXmp(photoRights)
      .toFormat(format, quality ? { quality: Number(quality) } : {})
      .toBuffer();
    return { data, format };
  },
};
