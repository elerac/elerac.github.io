import readExif from 'exif-reader';

function model(value) {
  if (typeof value !== 'string') return;
  const name = value.replaceAll('\0', '').trim();
  if (name && !/^(?:unknown|none|n\/a|0(?:mm)?)$/i.test(name)) return name;
}

function positive(value) {
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

function shutter(seconds) {
  if (!positive(seconds)) return;
  const denominator = Math.round(1 / seconds);
  if (denominator > 1 && Math.abs(denominator * seconds - 1) < 0.001) {
    return '1/' + denominator;
  }
  return String(seconds);
}

// Only the fields below may enter the public manifest. Never copy an EXIF block.
export function readCapture(exif) {
  if (!exif) return;
  let tags;
  try {
    tags = readExif(exif);
  } catch {
    console.warn('Could not read EXIF. Importing the image without camera settings.');
    return;
  }
  const photo = tags.Photo ?? {};
  const iso = [photo.ISOSpeedRatings, photo.ISOSpeed, photo.RecommendedExposureIndex]
    .find(value => Number.isInteger(value) && value > 0 && value !== 65535);
  const camera = model(tags.Image?.Model);
  const capture = {
    camera: camera === 'Canon EOS R6m2' ? 'Canon EOS R6 Mark II' : camera,
    lens: model(photo.LensModel),
    focalLength: positive(photo.FocalLength),
    focalLength35mm: positive(photo.FocalLengthIn35mmFilm),
    aperture: positive(photo.FNumber),
    shutter: shutter(photo.ExposureTime),
    iso,
  };
  if (Object.values(capture).some(Boolean)) return capture;
}
