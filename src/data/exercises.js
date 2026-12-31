const exerciseRecords = [
  // Chest
  { id: 'barbell-bench-press', name: 'Barbell Bench Press', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'barbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'dumbbell-bench-press', name: 'Dumbbell Bench Press', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'dumbbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'incline-barbell-press', name: 'Incline Barbell Press', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'barbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'incline-dumbbell-press', name: 'Incline Dumbbell Press', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'dumbbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'decline-bench-press', name: 'Decline Bench Press', primaryMuscle: 'chest', secondaryMuscles: ['triceps'], equipment: 'barbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'machine-chest-press', name: 'Machine Chest Press', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'machine', type: 'compound', trackingType: 'weight_reps' },
  { id: 'pec-deck-fly', name: 'Pec Deck Fly', primaryMuscle: 'chest', secondaryMuscles: ['shoulders'], equipment: 'machine', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'cable-fly', name: 'Cable Fly', primaryMuscle: 'chest', secondaryMuscles: ['shoulders'], equipment: 'cable', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'push-up', name: 'Push-Up', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders', 'core'], equipment: 'bodyweight', type: 'compound', trackingType: 'reps_only' },
  { id: 'chest-dip', name: 'Chest Dip', primaryMuscle: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: 'bodyweight', type: 'compound', trackingType: 'reps_only' },
  { id: 'incline-cable-fly', name: 'Incline Cable Fly', primaryMuscle: 'chest', secondaryMuscles: ['shoulders'], equipment: 'cable', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'dumbbell-pullover', name: 'Dumbbell Pullover', primaryMuscle: 'chest', secondaryMuscles: ['back'], equipment: 'dumbbell', type: 'compound', trackingType: 'weight_reps' },

  // Back
  { id: 'lat-pulldown', name: 'Lat Pulldown', primaryMuscle: 'back', secondaryMuscles: ['biceps', 'shoulders'], equipment: 'machine', type: 'compound', trackingType: 'weight_reps' },
  { id: 'wide-grip-lat-pulldown', name: 'Wide-Grip Lat Pulldown', primaryMuscle: 'back', secondaryMuscles: ['biceps', 'shoulders'], equipment: 'machine', type: 'compound', trackingType: 'weight_reps' },
  { id: 'close-grip-lat-pulldown', name: 'Close-Grip Lat Pulldown', primaryMuscle: 'back', secondaryMuscles: ['biceps'], equipment: 'machine', type: 'compound', trackingType: 'weight_reps' },
  { id: 'seated-cable-row', name: 'Seated Cable Row', primaryMuscle: 'back', secondaryMuscles: ['biceps', 'shoulders'], equipment: 'cable', type: 'compound', trackingType: 'weight_reps' },
  { id: 'barbell-bent-over-row', name: 'Barbell Bent-Over Row', primaryMuscle: 'back', secondaryMuscles: ['biceps', 'shoulders', 'core'], equipment: 'barbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'single-arm-dumbbell-row', name: 'Single-Arm Dumbbell Row', primaryMuscle: 'back', secondaryMuscles: ['biceps', 'shoulders'], equipment: 'dumbbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 't-bar-row', name: 'T-Bar Row', primaryMuscle: 'back', secondaryMuscles: ['biceps', 'shoulders'], equipment: 'machine', type: 'compound', trackingType: 'weight_reps' },
  { id: 'machine-row', name: 'Machine Row', primaryMuscle: 'back', secondaryMuscles: ['biceps', 'shoulders'], equipment: 'machine', type: 'compound', trackingType: 'weight_reps' },
  { id: 'pull-up', name: 'Pull-Up', primaryMuscle: 'back', secondaryMuscles: ['biceps', 'shoulders', 'core'], equipment: 'bodyweight', type: 'compound', trackingType: 'reps_only' },
  { id: 'assisted-pull-up', name: 'Assisted Pull-Up', primaryMuscle: 'back', secondaryMuscles: ['biceps', 'shoulders'], equipment: 'machine', type: 'compound', trackingType: 'reps_only' },
  { id: 'straight-arm-pulldown', name: 'Straight-Arm Pulldown', primaryMuscle: 'back', secondaryMuscles: ['shoulders'], equipment: 'cable', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'deadlift', name: 'Deadlift', primaryMuscle: 'back', secondaryMuscles: ['legs', 'core', 'forearms'], equipment: 'barbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'chest-supported-dumbbell-row', name: 'Chest-Supported Dumbbell Row', primaryMuscle: 'back', secondaryMuscles: ['biceps', 'shoulders'], equipment: 'dumbbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'back-extension', name: 'Back Extension', primaryMuscle: 'back', secondaryMuscles: ['legs'], equipment: 'machine', type: 'compound', trackingType: 'reps_only' },

  // Shoulders
  { id: 'dumbbell-shoulder-press', name: 'Dumbbell Shoulder Press', primaryMuscle: 'shoulders', secondaryMuscles: ['triceps'], equipment: 'dumbbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'barbell-overhead-press', name: 'Barbell Overhead Press', primaryMuscle: 'shoulders', secondaryMuscles: ['triceps', 'core'], equipment: 'barbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'machine-shoulder-press', name: 'Machine Shoulder Press', primaryMuscle: 'shoulders', secondaryMuscles: ['triceps'], equipment: 'machine', type: 'compound', trackingType: 'weight_reps' },
  { id: 'dumbbell-lateral-raise', name: 'Dumbbell Lateral Raise', primaryMuscle: 'shoulders', secondaryMuscles: [], equipment: 'dumbbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'cable-lateral-raise', name: 'Cable Lateral Raise', primaryMuscle: 'shoulders', secondaryMuscles: [], equipment: 'cable', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'front-raise', name: 'Front Raise', primaryMuscle: 'shoulders', secondaryMuscles: ['chest'], equipment: 'dumbbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'reverse-pec-deck', name: 'Reverse Pec Deck', primaryMuscle: 'shoulders', secondaryMuscles: ['back'], equipment: 'machine', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'bent-over-rear-delt-fly', name: 'Bent-Over Rear Delt Fly', primaryMuscle: 'shoulders', secondaryMuscles: ['back'], equipment: 'dumbbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'face-pull', name: 'Face Pull', primaryMuscle: 'shoulders', secondaryMuscles: ['back'], equipment: 'cable', type: 'compound', trackingType: 'weight_reps' },
  { id: 'upright-row', name: 'Upright Row', primaryMuscle: 'shoulders', secondaryMuscles: ['back', 'biceps'], equipment: 'barbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'arnold-press', name: 'Arnold Press', primaryMuscle: 'shoulders', secondaryMuscles: ['triceps'], equipment: 'dumbbell', type: 'compound', trackingType: 'weight_reps' },

  // Biceps
  { id: 'dumbbell-curl', name: 'Dumbbell Curl', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'dumbbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'alternating-dumbbell-curl', name: 'Alternating Dumbbell Curl', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'dumbbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'hammer-curl', name: 'Hammer Curl', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'dumbbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'barbell-curl', name: 'Barbell Curl', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'barbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'ez-bar-curl', name: 'EZ-Bar Curl', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'barbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'preacher-curl', name: 'Preacher Curl', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'machine', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'cable-curl', name: 'Cable Curl', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'cable', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'incline-dumbbell-curl', name: 'Incline Dumbbell Curl', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'dumbbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'concentration-curl', name: 'Concentration Curl', primaryMuscle: 'biceps', secondaryMuscles: ['forearms'], equipment: 'dumbbell', type: 'isolation', trackingType: 'weight_reps' },

  // Triceps
  { id: 'rope-pushdown', name: 'Rope Pushdown', primaryMuscle: 'triceps', secondaryMuscles: [], equipment: 'cable', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'straight-bar-pushdown', name: 'Straight-Bar Pushdown', primaryMuscle: 'triceps', secondaryMuscles: [], equipment: 'cable', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'overhead-cable-extension', name: 'Overhead Cable Extension', primaryMuscle: 'triceps', secondaryMuscles: ['shoulders'], equipment: 'cable', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'overhead-dumbbell-extension', name: 'Overhead Dumbbell Extension', primaryMuscle: 'triceps', secondaryMuscles: ['shoulders'], equipment: 'dumbbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'skull-crusher', name: 'Skull Crusher', primaryMuscle: 'triceps', secondaryMuscles: [], equipment: 'barbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'close-grip-bench-press', name: 'Close-Grip Bench Press', primaryMuscle: 'triceps', secondaryMuscles: ['chest', 'shoulders'], equipment: 'barbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'triceps-kickback', name: 'Triceps Kickback', primaryMuscle: 'triceps', secondaryMuscles: [], equipment: 'dumbbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'assisted-dip', name: 'Assisted Dip', primaryMuscle: 'triceps', secondaryMuscles: ['chest', 'shoulders'], equipment: 'machine', type: 'compound', trackingType: 'reps_only' },
  { id: 'cross-body-cable-extension', name: 'Cross-Body Cable Extension', primaryMuscle: 'triceps', secondaryMuscles: [], equipment: 'cable', type: 'isolation', trackingType: 'weight_reps' },

  // Legs
  { id: 'barbell-squat', name: 'Barbell Squat', primaryMuscle: 'legs', secondaryMuscles: ['core'], equipment: 'barbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'smith-machine-squat', name: 'Smith Machine Squat', primaryMuscle: 'legs', secondaryMuscles: ['core'], equipment: 'smith_machine', type: 'compound', trackingType: 'weight_reps' },
  { id: 'goblet-squat', name: 'Goblet Squat', primaryMuscle: 'legs', secondaryMuscles: ['core'], equipment: 'dumbbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'leg-press', name: 'Leg Press', primaryMuscle: 'legs', secondaryMuscles: [], equipment: 'machine', type: 'compound', trackingType: 'weight_reps' },
  { id: 'hack-squat', name: 'Hack Squat', primaryMuscle: 'legs', secondaryMuscles: [], equipment: 'machine', type: 'compound', trackingType: 'weight_reps' },
  { id: 'leg-extension', name: 'Leg Extension', primaryMuscle: 'legs', secondaryMuscles: [], equipment: 'machine', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'lying-leg-curl', name: 'Lying Leg Curl', primaryMuscle: 'legs', secondaryMuscles: [], equipment: 'machine', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'seated-leg-curl', name: 'Seated Leg Curl', primaryMuscle: 'legs', secondaryMuscles: [], equipment: 'machine', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'romanian-deadlift', name: 'Romanian Deadlift', primaryMuscle: 'legs', secondaryMuscles: ['back', 'forearms'], equipment: 'barbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'dumbbell-lunges', name: 'Dumbbell Lunges', primaryMuscle: 'legs', secondaryMuscles: ['core'], equipment: 'dumbbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'bulgarian-split-squat', name: 'Bulgarian Split Squat', primaryMuscle: 'legs', secondaryMuscles: ['core'], equipment: 'dumbbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'hip-thrust', name: 'Hip Thrust', primaryMuscle: 'legs', secondaryMuscles: ['core'], equipment: 'barbell', type: 'compound', trackingType: 'weight_reps' },
  { id: 'standing-calf-raise', name: 'Standing Calf Raise', primaryMuscle: 'legs', secondaryMuscles: [], equipment: 'machine', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'seated-calf-raise', name: 'Seated Calf Raise', primaryMuscle: 'legs', secondaryMuscles: [], equipment: 'machine', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'glute-bridge', name: 'Glute Bridge', primaryMuscle: 'legs', secondaryMuscles: ['core'], equipment: 'bodyweight', type: 'compound', trackingType: 'reps_only' },

  // Core
  { id: 'crunch', name: 'Crunch', primaryMuscle: 'core', secondaryMuscles: [], equipment: 'bodyweight', type: 'isolation', trackingType: 'reps_only' },
  { id: 'cable-crunch', name: 'Cable Crunch', primaryMuscle: 'core', secondaryMuscles: [], equipment: 'cable', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'hanging-leg-raise', name: 'Hanging Leg Raise', primaryMuscle: 'core', secondaryMuscles: ['shoulders'], equipment: 'bodyweight', type: 'compound', trackingType: 'reps_only' },
  { id: 'hanging-knee-raise', name: 'Hanging Knee Raise', primaryMuscle: 'core', secondaryMuscles: ['shoulders'], equipment: 'bodyweight', type: 'compound', trackingType: 'reps_only' },
  { id: 'plank', name: 'Plank', primaryMuscle: 'core', secondaryMuscles: ['shoulders'], equipment: 'bodyweight', type: 'isolation', trackingType: 'duration' },
  { id: 'russian-twist', name: 'Russian Twist', primaryMuscle: 'core', secondaryMuscles: [], equipment: 'bodyweight', type: 'isolation', trackingType: 'reps_only' },
  { id: 'machine-crunch', name: 'Machine Crunch', primaryMuscle: 'core', secondaryMuscles: [], equipment: 'machine', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'reverse-crunch', name: 'Reverse Crunch', primaryMuscle: 'core', secondaryMuscles: [], equipment: 'bodyweight', type: 'isolation', trackingType: 'reps_only' },
  { id: 'ab-wheel-rollout', name: 'Ab Wheel Rollout', primaryMuscle: 'core', secondaryMuscles: ['shoulders'], equipment: 'other', type: 'compound', trackingType: 'reps_only' },

  // Forearms
  { id: 'wrist-curl', name: 'Wrist Curl', primaryMuscle: 'forearms', secondaryMuscles: [], equipment: 'dumbbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'reverse-wrist-curl', name: 'Reverse Wrist Curl', primaryMuscle: 'forearms', secondaryMuscles: [], equipment: 'dumbbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'reverse-barbell-curl', name: 'Reverse Barbell Curl', primaryMuscle: 'forearms', secondaryMuscles: ['biceps'], equipment: 'barbell', type: 'isolation', trackingType: 'weight_reps' },
  { id: 'farmers-carry', name: "Farmer's Carry", primaryMuscle: 'forearms', secondaryMuscles: ['core', 'shoulders'], equipment: 'dumbbell', type: 'compound', trackingType: 'weight_duration' },
  { id: 'behind-the-back-wrist-curl', name: 'Behind-the-Back Wrist Curl', primaryMuscle: 'forearms', secondaryMuscles: [], equipment: 'barbell', type: 'isolation', trackingType: 'weight_reps' },

  // Cardio
  { id: 'treadmill-walking', name: 'Treadmill Walking', primaryMuscle: 'cardio', secondaryMuscles: ['legs'], equipment: 'machine', type: 'cardio', trackingType: 'distance_duration' },
  { id: 'treadmill-running', name: 'Treadmill Running', primaryMuscle: 'cardio', secondaryMuscles: ['legs'], equipment: 'machine', type: 'cardio', trackingType: 'distance_duration' },
  { id: 'stationary-cycling', name: 'Stationary Cycling', primaryMuscle: 'cardio', secondaryMuscles: ['legs'], equipment: 'machine', type: 'cardio', trackingType: 'distance_duration' },
  { id: 'stair-climber', name: 'Stair Climber', primaryMuscle: 'cardio', secondaryMuscles: ['legs'], equipment: 'machine', type: 'cardio', trackingType: 'duration' },
  { id: 'elliptical', name: 'Elliptical', primaryMuscle: 'cardio', secondaryMuscles: ['legs'], equipment: 'machine', type: 'cardio', trackingType: 'distance_duration' },
  { id: 'rowing-machine', name: 'Rowing Machine', primaryMuscle: 'cardio', secondaryMuscles: ['back', 'legs'], equipment: 'machine', type: 'cardio', trackingType: 'distance_duration' },
]

export const exerciseDatabase = exerciseRecords.map((exercise) => ({
  ...exercise,
  image: `/images/exercises/${exercise.id}.webp`,
}))
