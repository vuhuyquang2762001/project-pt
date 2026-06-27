import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Workout } from '../workouts/entities/workout.entity';
import { ExerciseLog } from '../workouts/entities/exercise-log.entity';

const WORKOUT_TEMPLATES = [
  {
    notes: 'Upper Focus',
    exercises: [
      { name: 'Bench Press', sets: 4, reps: 8, weight: 52.5 },
      { name: 'Dumbbell Row', sets: 4, reps: 10, weight: 22 },
      { name: 'Overhead Press', sets: 3, reps: 10, weight: 27.5 },
      { name: 'Lat Pulldown', sets: 3, reps: 12, weight: 40 },
      { name: 'Lateral Raise', sets: 3, reps: 15, weight: 8 },
      { name: 'Triceps Pushdown', sets: 3, reps: 12, weight: 17.5 },
    ],
  },
  {
    notes: 'Chân & Phục hồi',
    exercises: [
      { name: 'Squat', sets: 4, reps: 8, weight: 65 },
      { name: 'Romanian Deadlift', sets: 3, reps: 10, weight: 50 },
      { name: 'Leg Press', sets: 4, reps: 12, weight: 90 },
      { name: 'Walking Lunge', sets: 3, reps: 12, weight: 12 },
      { name: 'Calf Raise', sets: 4, reps: 15, weight: 30 },
      { name: 'Leg Curl', sets: 3, reps: 12, weight: 35 },
    ],
  },
  {
    notes: 'HIIT Bùng nổ',
    exercises: [
      { name: 'Kettlebell Swing', sets: 4, reps: 15, weight: 16 },
      { name: 'Box Jump', sets: 4, reps: 10, weight: 0 },
      { name: 'Battle Rope', sets: 3, reps: 30, weight: 0 },
      { name: 'Burpee', sets: 4, reps: 12, weight: 0 },
      { name: 'Med Ball Slam', sets: 3, reps: 15, weight: 8 },
    ],
  },
  {
    notes: 'Push Day',
    exercises: [
      { name: 'Incline Bench Press', sets: 4, reps: 8, weight: 45 },
      { name: 'Dumbbell Shoulder Press', sets: 3, reps: 10, weight: 18 },
      { name: 'Cable Fly', sets: 3, reps: 12, weight: 12 },
      { name: 'Skull Crusher', sets: 3, reps: 12, weight: 15 },
      { name: 'Front Raise', sets: 3, reps: 12, weight: 7.5 },
    ],
  },
  {
    notes: 'Pull Day',
    exercises: [
      { name: 'Deadlift', sets: 4, reps: 6, weight: 85 },
      { name: 'Pull-up', sets: 3, reps: 8, weight: 0 },
      { name: 'Seated Cable Row', sets: 3, reps: 10, weight: 42.5 },
      { name: 'Face Pull', sets: 3, reps: 15, weight: 10 },
      { name: 'Barbell Curl', sets: 3, reps: 10, weight: 17.5 },
      { name: 'Hammer Curl', sets: 3, reps: 12, weight: 10 },
    ],
  },
  {
    notes: 'Leg Day',
    exercises: [
      { name: 'Front Squat', sets: 4, reps: 8, weight: 50 },
      { name: 'Hip Thrust', sets: 4, reps: 10, weight: 60 },
      { name: 'Bulgarian Split Squat', sets: 3, reps: 10, weight: 14 },
      { name: 'Leg Extension', sets: 3, reps: 12, weight: 40 },
      { name: 'Standing Calf Raise', sets: 4, reps: 15, weight: 35 },
    ],
  },
  {
    notes: 'Core & Cardio',
    exercises: [
      { name: 'Cable Crunch', sets: 4, reps: 15, weight: 20 },
      { name: 'Hanging Leg Raise', sets: 3, reps: 12, weight: 0 },
      { name: 'Russian Twist', sets: 3, reps: 20, weight: 6 },
      { name: 'Plank', sets: 3, reps: 60, weight: 0 },
      { name: 'Farmer Walk', sets: 3, reps: 30, weight: 20 },
    ],
  },
];

@Injectable()
export class SeedService {
  constructor(
    @InjectRepository(Workout)
    private workoutsRepository: Repository<Workout>,
    @InjectRepository(ExerciseLog)
    private exercisesRepository: Repository<ExerciseLog>,
  ) {}

  async seedWorkouts(userId: number) {
    const existing = await this.workoutsRepository.find({ where: { userId }, take: 1 });
    if (existing.length > 0) {
      return { message: 'User already has workouts, skipping seed' };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const workouts: Workout[] = [];

    for (let daysAgo = 21; daysAgo >= 0; daysAgo -= 1) {
      const d = new Date(today);
      d.setDate(d.getDate() - daysAgo);
      const dayOfWeek = d.getDay();

      if (dayOfWeek === 0 || dayOfWeek === 6) continue;

      const template = WORKOUT_TEMPLATES[workouts.length % WORKOUT_TEMPLATES.length];
      const dateStr = d.toISOString().split('T')[0];
      const duration = 45 + Math.floor(Math.random() * 30);
      const restTime = 45 + Math.floor(Math.random() * 30);

      const exercises = template.exercises.map((ex, idx) => {
        const setRows = Array.from({ length: ex.sets }, (_, si) => {
          const setWeight = ex.weight + (Math.random() > 0.7 ? 2.5 : 0);
          const setReps = ex.reps + (Math.random() > 0.8 ? 1 : 0);
          return { set: si + 1, weight: setWeight, reps: setReps, complete: true };
        });

        const totalSets = setRows.length;
        const avgReps = Math.round(setRows.reduce((s, r) => s + (r.reps || 0), 0) / totalSets);
        const maxWeight = Math.max(...setRows.map((r) => r.weight || 0));

        const log = this.exercisesRepository.create({
          name: ex.name,
          orderIndex: idx,
          sets: totalSets,
          reps: avgReps,
          weight: maxWeight,
          restTime,
          setRows,
        });
        return log;
      });

      const totalVolume = exercises.reduce((sum, ex) => {
        const rows = ex.setRows as any[] || [];
        return sum + rows.reduce((s, r) => s + (r.weight || 0) * (r.reps || 0), 0);
      }, 0);

      const estimatedCalories = Math.round(totalVolume * 0.03 + duration * 2.5);

      const workout = this.workoutsRepository.create({
        userId,
        date: dateStr,
        duration,
        calories: estimatedCalories,
        notes: template.notes,
        completed: true,
        exercises,
      });

      workouts.push(workout);
    }

    await this.workoutsRepository.save(workouts);
    return { message: `Seeded ${workouts.length} workouts for user ${userId}` };
  }
}
