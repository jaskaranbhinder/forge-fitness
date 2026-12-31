# Exercise image sourcing

## Photo and license requirements

Use real-life photographs of a real person doing the exact catalog exercise with the right equipment. Before importing a file, inspect the movement, machine or implement, posture, crop, and thumbnail clarity. A title or category match alone is not enough.

Record the original source page, creator, exact license, and required attribution in `src/data/exerciseImageSources.json` when known. A local filename or a successful conversion does not prove the image can be redistributed. Confirm rights and attribution before public release. Do not invent provenance.

## Naming and processing

Place source files in `assets/exercise-image-sources/`. Names are matched against exercise IDs and names with common spacing, underscore, hyphen, `DB`, and spelling variations. Review every match; the filename alone does not establish exercise accuracy or licensing.

The processor uses the locally available Python Pillow installation, applies EXIF orientation, preserves the full image, does not upscale, and writes WebP images no larger than 768 pixels on either side at quality 85. Output filenames always use stable exercise IDs. It refuses to overwrite verified assets. Use `--replace-unverified` only after reviewing a replacement.

```powershell
npm.cmd run process:exercise-images -- --report-only
npm.cmd run process:exercise-images
npm.cmd run validate:exercise-images
```

Pillow validates source bytes and output WebP integrity. No image dependency was added to the project.

## Verification and current coverage

The source manifest tracks filename matching, processing, content review, and license review separately. A locally supplied image has no assumed creator, source URL, or license. Only set `licenseVerificationStatus` to `verified` after confirming those details. Do not mark an asset fully verified merely because a file exists or visually matches.

The exercise database has 90 expected images. There are currently 42 processed local WebP files and 42 visually reviewed exercise matches; zero licenses are verified. The other 48 exercises use the application fallback. Twenty-five downloaded source files were rejected during visual review, including illustrations, composites with embedded text, exercise mismatches, and images whose photographic origin could not be established. One duplicate Single-Arm Dumbbell Row candidate was rejected in favor of a matching real-life photo.

Earlier Wikimedia candidates remain research notes only. The current locally supplied files have no source URLs or license details recorded, so their redistribution status remains unverified.

## Production image delivery

The 42 processed WebP assets are kept in `public/images/exercises/` and copied by Vite to the same path under `dist/`. The stable exercise IDs and existing `/images/exercises/<exercise-id>.webp` references remain unchanged. The other 48 exercises use the existing `ExerciseImage` fallback. These local files have no recorded source URLs, creator names, or redistribution license details, so license verification remains unverified. Personal-use intent does not establish redistribution rights or make an unprotected deployment private.
