export interface DailyInput {
  workoutCompleted: boolean;
  caloriesConsumed: number;
  caloriesGoal: number;
  sleepHours: number;
  waterAmount: number;
  waterGoal: number;
  streak: number;
}

export interface ScoreBreakdown {
  workoutScore: number;
  calorieScore: number;
  sleepScore: number;
  waterScore: number;
  streakScore: number;
}

export function calculateDisciplineScore(input: DailyInput): {
  score: number;
  breakdown: ScoreBreakdown;
} {
  const workoutScore = input.workoutCompleted ? 100 : 0;

  const calorieRatio = input.caloriesGoal > 0 ? input.caloriesConsumed / input.caloriesGoal : 0;
  const calorieScore = Math.round(Math.min(Math.max(calorieRatio, 0), 1) * 100);

  let sleepScore: number;
  if (input.sleepHours >= 7 && input.sleepHours <= 9) {
    sleepScore = 100;
  } else if (input.sleepHours < 7) {
    sleepScore = Math.round((input.sleepHours / 7) * 100);
  } else {
    sleepScore = Math.round(Math.max(0, 100 - (input.sleepHours - 9) * 20));
  }

  const waterRatio = input.waterGoal > 0 ? input.waterAmount / input.waterGoal : 0;
  const waterScore = Math.round(Math.min(Math.max(waterRatio, 0), 1) * 100);

  const streakScore = Math.min(input.streak * 10, 100);

  const score = Math.round(
    workoutScore * 0.30 +
    calorieScore * 0.25 +
    sleepScore * 0.20 +
    waterScore * 0.15 +
    streakScore * 0.10,
  );

  return {
    score,
    breakdown: { workoutScore, calorieScore, sleepScore, waterScore, streakScore },
  };
}
