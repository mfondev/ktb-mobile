export const muscleGroups = ['chest', 'back', 'shoulders', 'arms', 'legs', 'glutes', 'core', 'full_body', 'cardio'] as const;
export type MuscleGroup = (typeof muscleGroups)[number];
export const equipmentKinds = ['barbell', 'dumbbell', 'machine', 'cable', 'kettlebell', 'bodyweight', 'band', 'other'] as const;
export type EquipmentKind = (typeof equipmentKinds)[number];

export const muscleLabels: Record<MuscleGroup, string> = {
  chest: 'Chest', back: 'Back', shoulders: 'Shoulders', arms: 'Arms', legs: 'Legs', glutes: 'Glutes', core: 'Core', full_body: 'Full body', cardio: 'Cardio',
};
export const equipmentLabels: Record<EquipmentKind, string> = {
  barbell: 'Barbell', dumbbell: 'Dumbbell', machine: 'Machine', cable: 'Cable', kettlebell: 'Kettlebell', bodyweight: 'Bodyweight', band: 'Band', other: 'Other',
};
