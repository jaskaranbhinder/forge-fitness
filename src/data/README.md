# Exercise data

`exercises.js` exports plain JavaScript records with a stable, unique kebab-case `id`, display `name`, primary and secondary muscle category IDs, one primary `equipment` ID, exercise `type`, `trackingType`, and an `image` path. Image paths are derived from the exercise ID as `/images/exercises/{id}.webp`.

Valid muscle categories are `chest`, `back`, `shoulders`, `biceps`, `triceps`, `legs`, `core`, `forearms`, and `cardio`. Equipment IDs are `barbell`, `dumbbell`, `cable`, `machine`, `bodyweight`, `smith_machine`, and `other`. Exercise type IDs are `compound`, `isolation`, and `cardio`. Tracking IDs are `weight_reps`, `reps_only`, `duration`, `weight_duration`, and `distance_duration`.

For machine exercises, `weight_reps` means the resistance displayed by that machine; values may not be comparable between different machines. When an exercise uses multiple pieces of equipment, choose the most useful primary classification for filtering.

To add an exercise, choose a permanent unique ID, provide all schema fields, use only defined category/equipment/type/tracking IDs, then run `npm run validate:exercises`. Add a licensed, optimized WebP image later at `public/images/exercises/{id}.webp`. Image assets are not included in this mission.
