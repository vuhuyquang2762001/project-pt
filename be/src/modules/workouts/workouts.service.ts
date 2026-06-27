import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { Workout } from './entities/workout.entity';
import { ExerciseLog } from './entities/exercise-log.entity';
import { CreateWorkoutDto } from './dto/create-workout.dto';
import { User } from '../users/entities/user.entity';
import { WeeklyPlanCompletion } from './entities/weekly-plan-completion.entity';
import { UpdateWeeklyPlanCompletionDto } from './dto/update-weekly-plan-completion.dto';

@Injectable()
export class WorkoutsService {
  constructor(
    @InjectRepository(Workout)
    private workoutsRepository: Repository<Workout>,
    @InjectRepository(ExerciseLog)
    private exercisesRepository: Repository<ExerciseLog>,
    @InjectRepository(WeeklyPlanCompletion)
    private weeklyPlanCompletionRepository: Repository<WeeklyPlanCompletion>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(userId: number, dto: CreateWorkoutDto) {
    const workout = this.workoutsRepository.create({
      userId,
      date: this.getSessionDate(dto.date),
      duration: dto.duration,
      calories: dto.calories,
      notes: dto.notes,
      exercises: this.normalizeExercises(dto.exercises || []),
    });
    return this.normalizeWorkout(await this.workoutsRepository.save(workout));
  }

  async findAll(userId: number, page = 1, limit = 10, date?: string) {
    const where: any = { userId };
    if (date) where.date = date;

    const [data, total] = await this.workoutsRepository.findAndCount({
      where,
      order: { date: 'DESC', createdAt: 'DESC' },
      take: limit,
      skip: (page - 1) * limit,
    });
    return { data: data.map((item) => this.normalizeWorkout(item)), total, page, limit };
  }

  async findOne(userId: number, id: number) {
    const workout = await this.workoutsRepository.findOne({ where: { id, userId } });
    if (!workout) throw new NotFoundException('Workout not found');
    return this.normalizeWorkout(workout);
  }

  async findSession(userId: number, date?: string) {
    const sessionDate = this.getSessionDate(date);
    const workout = await this.workoutsRepository.findOne({
      where: { userId, date: sessionDate },
      order: { createdAt: 'DESC' },
    });

    return {
      data: workout ? this.normalizeWorkout(workout) : null,
      date: sessionDate,
    };
  }

  async update(userId: number, id: number, dto: Partial<CreateWorkoutDto>) {
    await this.findOne(userId, id);
    if (dto.exercises) {
      await this.exercisesRepository.delete({ workoutId: id });
    }
    await this.workoutsRepository.update(id, {
      date: dto.date,
      duration: dto.duration,
      calories: dto.calories,
      notes: dto.notes,
    });
    if (dto.exercises) {
      const exercises = this.normalizeExercises(dto.exercises).map((exercise) =>
        this.exercisesRepository.create({ ...exercise, workoutId: id }),
      );
      await this.exercisesRepository.save(exercises);
    }
    return this.findOne(userId, id);
  }

  async createExerciseSets(userId: number, workoutId: number, exerciseId: number) {
    const workout = await this.workoutsRepository.findOne({
      where: { id: workoutId, userId },
      relations: { exercises: true },
    });

    if (!workout) {
      throw new NotFoundException('Workout not found');
    }

    const exercise = (workout.exercises || []).find((item) => item.id === exerciseId);

    if (!exercise) {
      throw new NotFoundException('Exercise not found');
    }

    const currentSetRows = this.normalizeSetRows(exercise);
    const lastRow = currentSetRows[currentSetRows.length - 1];

    exercise.setRows = [
      ...currentSetRows,
      {
        set: currentSetRows.length + 1,
        previous: '',
        weight: lastRow?.weight ?? exercise.weight ?? null,
        reps: lastRow?.reps ?? exercise.reps ?? null,
        complete: false,
      },
    ];
    exercise.sets = exercise.setRows.length;
    exercise.reps = exercise.setRows[0]?.reps ?? exercise.reps ?? 0;
    exercise.weight = exercise.setRows[0]?.weight ?? exercise.weight ?? null;
    await this.exercisesRepository.save(exercise);

    return this.findOne(userId, workoutId);
  }

  async remove(userId: number, id: number) {
    const workout = await this.workoutsRepository.findOne({ where: { id, userId } });
    if (!workout) throw new NotFoundException('Workout not found');
    await this.workoutsRepository.remove(workout);
    return { message: 'Workout deleted' };
  }

  async markComplete(userId: number, id: number) {
    const workout = await this.workoutsRepository.findOne({ where: { id, userId } });
    if (!workout) throw new NotFoundException('Workout not found');
    workout.completed = true;
    return this.normalizeWorkout(await this.workoutsRepository.save(workout));
  }

  async getWeeklyPlan(userId: number) {
    const user = await this.usersRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    const height = user.height ?? 170;
    const weight = user.weight ?? 65;
    const sex: 'male' | 'female' = user.biologicalSex === 'female' ? 'female' : 'male';

    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - ((today.getDay() + 6) % 7));
    const startDate = formatLocalDate(startOfWeek);

    const days = generateWeeklyPlan(weight, height, sex, today, startDate);
    const completions = await this.weeklyPlanCompletionRepository.find({
      where: { userId, date: Between(startDate, addDaysString(startDate, 6)) },
    });
    const completedKeys = new Set(completions.map((item) => `${item.date}::${item.exerciseName}`));

    return {
      startDate,
      biologicalSex: sex,
      weight,
      height,
      days: days.map((day) => ({
        ...day,
        exercises: day.exercises.map((exercise) => ({
          ...exercise,
          completed: completedKeys.has(`${day.date}::${exercise.name}`),
        })),
      })),
    };
  }

  async updateWeeklyPlanCompletion(userId: number, dto: UpdateWeeklyPlanCompletionDto) {
    const existing = await this.weeklyPlanCompletionRepository.findOne({
      where: { userId, date: dto.date, exerciseName: dto.exerciseName },
    });

    if (dto.completed) {
      if (!existing) {
        await this.weeklyPlanCompletionRepository.save(
          this.weeklyPlanCompletionRepository.create({
            userId,
            date: dto.date,
            exerciseName: dto.exerciseName,
          }),
        );
      }
    } else if (existing) {
      await this.weeklyPlanCompletionRepository.remove(existing);
    }

    return {
      date: dto.date,
      exerciseName: dto.exerciseName,
      completed: dto.completed,
    };
  }

  async getStats(userId: number) {
    const workouts = await this.workoutsRepository.find({
      where: { userId },
      order: { date: 'DESC' },
      relations: { exercises: true },
    });
    const user = await this.usersRepository.findOne({ where: { id: userId } });

    const completedWorkouts = workouts.filter((w) => w.completed);
    const completedWorkoutDates = new Set(completedWorkouts.map((w) => w.date));
    const todayDate = new Date();
    const currentWeekStart = new Date(todayDate);
    currentWeekStart.setDate(currentWeekStart.getDate() - ((currentWeekStart.getDay() + 6) % 7));
    const currentWeekStartStr = currentWeekStart.toISOString().split('T')[0];

    let completedPlanDates: string[] = [];
    if (user) {
      const height = user.height ?? 170;
      const weight = user.weight ?? 65;
      const sex: 'male' | 'female' = user.biologicalSex === 'female' ? 'female' : 'male';
      const weekStart = new Date(todayDate);
      weekStart.setDate(todayDate.getDate() - ((todayDate.getDay() + 6) % 7));
      const startDate = formatLocalDate(weekStart);
      const planDays = generateWeeklyPlan(weight, height, sex, todayDate, startDate);
      const planCompletions = await this.weeklyPlanCompletionRepository.find({
        where: { userId },
      });
      const completedKeys = new Set(planCompletions.map((item) => `${item.date}::${item.exerciseName}`));

      completedPlanDates = planDays
        .filter((day) => !day.isRestDay && day.exercises.length > 0)
        .filter((day) => day.exercises.every((exercise) => completedKeys.has(`${day.date}::${exercise.name}`)))
        .map((day) => day.date)
        .filter((date) => !completedWorkoutDates.has(date));
    }

    const totalWorkouts = completedWorkouts.length + completedPlanDates.length;
    const totalDuration = completedWorkouts.reduce((s, w) => s + (w.duration || 0), 0) + (completedPlanDates.length * 60);

    let totalVolume = 0;
    for (const w of completedWorkouts) {
      for (const ex of w.exercises || []) {
        const setRows = this.normalizeSetRows(ex);
        for (const row of setRows) {
          totalVolume += (row.weight || 0) * (row.reps || 0);
        }
      }
    }

    let streak = 0;
    const today = todayDate.toISOString().split('T')[0];
    const dates = [...new Set([...completedWorkoutDates, ...completedPlanDates])].sort().reverse();
    for (let i = 0; i < dates.length; i++) {
      const expected = new Date(today);
      expected.setDate(expected.getDate() - i);
      const expectedStr = expected.toISOString().split('T')[0];
      if (dates[i] === expectedStr) {
        streak++;
      } else {
        break;
      }
    }

    const recent = workouts.slice(0, 7).map((w) => ({
      id: w.id,
      date: w.date,
      duration: w.duration,
      calories: w.calories,
      completed: w.completed,
      exerciseCount: w.exercises?.length ?? 0,
    }));

    const weekWorkouts = workouts.filter((w) => w.date >= currentWeekStartStr && w.completed);
    const weeklyCount = weekWorkouts.length + completedPlanDates.filter((date) => date >= currentWeekStartStr).length;

    const workoutDates = [...new Set([...completedWorkouts.map((w) => w.date), ...completedPlanDates])].sort();

    const prMap = new Map<string, { maxWeight: number; reps: number; date: string }>();
    for (const w of completedWorkouts) {
      for (const ex of w.exercises || []) {
        const setRows = this.normalizeSetRows(ex);
        for (const row of setRows) {
          if (!row.weight) continue;
          const existing = prMap.get(ex.name);
          if (!existing || row.weight > existing.maxWeight) {
            prMap.set(ex.name, { maxWeight: row.weight, reps: row.reps ?? 0, date: w.date });
          }
        }
      }
    }
    const personalRecords = [...prMap.entries()]
      .map(([name, pr]) => ({ name, ...pr }))
      .sort((a, b) => b.maxWeight - a.maxWeight);

    return {
      totalWorkouts,
      totalDuration,
      totalVolume,
      streak,
      weeklyCount,
      workoutDates,
      personalRecords,
      recent,
    };
  }

  async getAnalysis(userId: number) {
    const workouts = await this.workoutsRepository.find({
      where: { userId, completed: true },
      order: { date: 'DESC' },
      relations: { exercises: true },
    });

    const recent = workouts.slice(0, 10).map((w) => {
      const rows = (w.exercises || []).flatMap((ex) => this.normalizeSetRows(ex));
      const volume = rows.reduce((s, r) => s + (r.weight || 0) * (r.reps || 0), 0);
      const restTimes = (w.exercises || []).map((ex) => ex.restTime).filter(Boolean) as number[];
      const avgRest = restTimes.length > 0 ? Math.round(restTimes.reduce((a, b) => a + b, 0) / restTimes.length) : null;
      const completedSets = rows.filter((r) => r.complete).length;
      const totalSets = rows.length;
      const intensity = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 100;

      return {
        name: w.notes || 'Buổi tập',
        date: w.date,
        duration: w.duration,
        calories: w.calories,
        volume,
        intensity,
        avgRest,
        exerciseCount: w.exercises?.length ?? 0,
      };
    });

    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const workoutSet = new Set(workouts.map((w) => w.date));
    const weeklyCalendar: { date: string; workout: boolean }[] = [];
    for (let d = new Date(weekStart); d <= weekEnd; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      weeklyCalendar.push({ date: dateStr, workout: workoutSet.has(dateStr) });
    }

    const currentWorkout = recent.length > 0 ? recent[0] : null;

    return {
      currentWorkout,
      weeklyCalendar,
      recentWorkouts: recent,
    };
  }

  private getSessionDate(date?: string) {
    return date || new Date().toISOString().split('T')[0];
  }

  private normalizeWorkout(workout: Workout) {
    return {
      ...workout,
      exercises: (workout.exercises || [])
        .map((exercise) => ({
          ...exercise,
          orderIndex: exercise.orderIndex ?? 0,
          setRows: this.normalizeSetRows(exercise),
        }))
        .sort((left, right) => left.orderIndex - right.orderIndex || left.id - right.id),
    };
  }

  private normalizeExercises(exercises: CreateWorkoutDto['exercises']) {
    return (exercises || []).map((exercise, index) => {
      const setRows = this.normalizeExerciseSetRows(exercise);
      const firstFilledRow = setRows.find((row) => row.weight !== null || row.reps !== null);

      return {
        name: exercise.name,
        orderIndex: exercise.orderIndex ?? index,
        sets: setRows.length,
        reps: firstFilledRow?.reps ?? exercise.reps ?? 0,
        weight: firstFilledRow?.weight ?? exercise.weight ?? null,
        restTime: exercise.restTime ?? null,
        setRows,
      };
    });
  }

  private normalizeExerciseSetRows(exercise: NonNullable<CreateWorkoutDto['exercises']>[number]) {
    if (exercise.setRows && exercise.setRows.length > 0) {
      return exercise.setRows.map((row, index) => ({
        set: row.set ?? index + 1,
        previous: row.previous ?? '',
        weight: row.weight ?? null,
        reps: row.reps ?? null,
        complete: row.complete ?? false,
      }));
    }

    const setCount = Math.max(1, exercise.sets || 1);

    return Array.from({ length: setCount }, (_, index) => ({
      set: index + 1,
      previous: '',
      weight: exercise.weight ?? null,
      reps: exercise.reps ?? null,
      complete: false,
    }));
  }

  private normalizeSetRows(exercise: ExerciseLog) {
    if (exercise.setRows && exercise.setRows.length > 0) {
      return exercise.setRows.map((row, index) => ({
        set: row.set ?? index + 1,
        previous: row.previous ?? '',
        weight: row.weight ?? null,
        reps: row.reps ?? null,
        complete: row.complete ?? false,
      }));
    }

    const setCount = Math.max(1, exercise.sets || 1);

    return Array.from({ length: setCount }, (_, index) => ({
      set: index + 1,
      previous: '',
      weight: exercise.weight ?? null,
      reps: exercise.reps ?? null,
      complete: false,
    }));
  }
}

// ---------------------------------------------------------------------------
// Weekly plan generator
// ---------------------------------------------------------------------------

type PlanExercise = {
  name: string;
  muscle: string;
  sets: number;
  reps: number;
  weight: number | null;
  completed?: boolean;
};

type PlanDay = {
  dayIndex: number;
  dayName: string;
  date: string;
  title: string;
  isRestDay: boolean;
  isToday: boolean;
  exercises: PlanExercise[];
};

function calcWeight(bw: number, ht: number, pct: number, sex: 'male' | 'female', upper: boolean): number {
  const heightFactor = ht < 165 ? 1.05 : ht > 185 ? 0.92 : 1;
  const sexFactor = sex === 'female' ? (upper ? 0.65 : 0.85) : 1;
  const raw = bw * pct * heightFactor * sexFactor;
  return Math.round(raw / 2.5) * 2.5;
}

function ex(name: string, muscle: string, sets: number, reps: number, weight: number | null): PlanExercise {
  return { name, muscle, sets, reps, weight };
}

function restDay(dayIndex: number, today: Date, startDate: string): PlanDay {
  return {
    dayIndex,
    dayName: ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][dayIndex],
    date: addDaysString(startDate, getWeekOffset(dayIndex)),
    title: 'Nghỉ ngơi - Phục hồi',
    isRestDay: true,
    isToday: dayIndex === today.getDay(),
    exercises: [],
  };
}

function generateWeeklyPlan(bw: number, ht: number, sex: 'male' | 'female', today: Date, startDate: string): PlanDay[] {
  const w = (pct: number, upper: boolean) => calcWeight(bw, ht, pct, sex, upper);

  const malePlan: Record<number, PlanDay> = {
    1: {
      dayIndex: 1,
      dayName: 'T2',
      date: addDaysString(startDate, getWeekOffset(1)),
      title: 'Đẩy - Ngực, Vai, Tay sau',
      isRestDay: false,
      isToday: 1 === today.getDay(),
      exercises: [
        ex('Barbell Bench Press', 'Ngực giữa', 4, 10, w(0.50, true)),
        ex('Incline Dumbbell Press', 'Ngực trên', 3, 12, w(0.22, true)),
        ex('Dumbbell Shoulder Press', 'Vai trước', 3, 12, w(0.18, true)),
        ex('Lateral Raise', 'Vai bên', 3, 15, w(0.08, true)),
        ex('Tricep Pushdown', 'Tay sau', 3, 15, w(0.25, true)),
      ],
    },
    2: {
      dayIndex: 2,
      dayName: 'T3',
      date: addDaysString(startDate, getWeekOffset(2)),
      title: 'Kéo - Lưng, Tay trước',
      isRestDay: false,
      isToday: 2 === today.getDay(),
      exercises: [
        ex('Lat Pulldown', 'Xô lưng', 4, 10, w(0.55, true)),
        ex('Seated Cable Row', 'Lưng giữa', 3, 12, w(0.50, true)),
        ex('Face Pull', 'Vai sau', 3, 15, w(0.15, true)),
        ex('Dumbbell Bicep Curl', 'Tay trước', 3, 12, w(0.12, true)),
        ex('Hammer Curl', 'Cẳng tay', 3, 12, w(0.12, true)),
      ],
    },
    3: {
      dayIndex: 3,
      dayName: 'T4',
      date: addDaysString(startDate, getWeekOffset(3)),
      title: 'Chân - Đùi, Mông, Bắp chân',
      isRestDay: false,
      isToday: 3 === today.getDay(),
      exercises: [
        ex('Barbell Squat', 'Đùi trước', 4, 10, w(0.60, false)),
        ex('Romanian Deadlift', 'Gối sau - Mông', 3, 12, w(0.55, false)),
        ex('Leg Press', 'Đùi', 3, 12, w(1.20, false)),
        ex('Leg Curl', 'Gối sau', 3, 15, w(0.25, false)),
        ex('Standing Calf Raise', 'Bắp chân', 4, 15, w(1.00, false)),
      ],
    },
    4: restDay(4, today, startDate),
    5: {
      dayIndex: 5,
      dayName: 'T6',
      date: addDaysString(startDate, getWeekOffset(5)),
      title: 'Đẩy vai - Ngực sâu',
      isRestDay: false,
      isToday: 5 === today.getDay(),
      exercises: [
        ex('Incline Barbell Bench Press', 'Ngực trên', 4, 10, w(0.42, true)),
        ex('Flat Dumbbell Press', 'Ngực giữa', 3, 12, w(0.22, true)),
        ex('Cable Fly', 'Ngực sâu', 3, 15, w(0.15, true)),
        ex('Lateral Raise', 'Vai bên', 3, 15, w(0.08, true)),
        ex('Overhead Tricep Extension', 'Tay sau', 3, 15, w(0.20, true)),
      ],
    },
    6: {
      dayIndex: 6,
      dayName: 'T7',
      date: addDaysString(startDate, getWeekOffset(6)),
      title: 'Kéo chân - Toàn thân',
      isRestDay: false,
      isToday: 6 === today.getDay(),
      exercises: [
        ex('Barbell Deadlift', 'Toàn thân sau', 4, 8, w(0.70, false)),
        ex('Lat Pulldown', 'Xô lưng', 3, 10, w(0.50, true)),
        ex('Barbell Row', 'Lưng giữa', 3, 12, w(0.48, true)),
        ex('Walking Lunges', 'Đùi - Mông', 3, 12, w(0.20, false)),
        ex('Leg Curl', 'Gối sau', 3, 15, w(0.25, false)),
      ],
    },
    0: restDay(0, today, startDate),
  };

  const femalePlan: Record<number, PlanDay> = {
    1: {
      dayIndex: 1,
      dayName: 'T2',
      date: addDaysString(startDate, getWeekOffset(1)),
      title: 'Mông - Gối sau',
      isRestDay: false,
      isToday: 1 === today.getDay(),
      exercises: [
        ex('Barbell Hip Thrust', 'Mông', 4, 12, w(0.70, false)),
        ex('Romanian Deadlift', 'Gối sau - Mông', 3, 12, w(0.45, false)),
        ex('Bulgarian Split Squat', 'Đùi - Mông', 3, 12, w(0.18, false)),
        ex('Leg Curl', 'Gối sau', 3, 15, w(0.20, false)),
        ex('Cable Kickback', 'Mông', 3, 15, w(0.12, false)),
      ],
    },
    2: {
      dayIndex: 2,
      dayName: 'T3',
      date: addDaysString(startDate, getWeekOffset(2)),
      title: 'Đẩy thân trên',
      isRestDay: false,
      isToday: 2 === today.getDay(),
      exercises: [
        ex('Dumbbell Bench Press', 'Ngực', 3, 12, w(0.16, true)),
        ex('Seated Shoulder Press', 'Vai', 3, 12, w(0.14, true)),
        ex('Lateral Raise', 'Vai bên', 3, 15, w(0.06, true)),
        ex('Tricep Pushdown', 'Tay sau', 3, 15, w(0.18, true)),
      ],
    },
    3: {
      dayIndex: 3,
      dayName: 'T4',
      date: addDaysString(startDate, getWeekOffset(3)),
      title: 'Mông - Đùi trước',
      isRestDay: false,
      isToday: 3 === today.getDay(),
      exercises: [
        ex('Barbell Squat', 'Đùi trước', 4, 10, w(0.50, false)),
        ex('Walking Lunges', 'Đùi - Mông', 3, 12, w(0.18, false)),
        ex('Leg Press', 'Đùi', 3, 12, w(1.00, false)),
        ex('Hip Thrust', 'Mông', 3, 15, w(0.65, false)),
        ex('Standing Calf Raise', 'Bắp chân', 4, 15, w(0.80, false)),
      ],
    },
    4: restDay(4, today, startDate),
    5: {
      dayIndex: 5,
      dayName: 'T6',
      date: addDaysString(startDate, getWeekOffset(5)),
      title: 'Toàn thân',
      isRestDay: false,
      isToday: 5 === today.getDay(),
      exercises: [
        ex('Barbell Deadlift', 'Toàn thân sau', 4, 8, w(0.60, false)),
        ex('Lat Pulldown', 'Xô lưng', 3, 12, w(0.40, true)),
        ex('Dumbbell Bench Press', 'Ngực', 3, 12, w(0.16, true)),
        ex('Leg Curl', 'Gối sau', 3, 15, w(0.20, false)),
        ex('Plank', 'Core', 3, 30, null),
      ],
    },
    6: {
      dayIndex: 6,
      dayName: 'T7',
      date: addDaysString(startDate, getWeekOffset(6)),
      title: 'Mông - Core',
      isRestDay: false,
      isToday: 6 === today.getDay(),
      exercises: [
        ex('Single Leg Hip Thrust', 'Mông', 3, 12, w(0.40, false)),
        ex('Cable Pull Through', 'Mông', 3, 15, w(0.25, false)),
        ex('Hyperextension', 'Lưng dưới', 3, 15, w(0.10, false)),
        ex('Cable Crunch', 'Bụng', 3, 15, w(0.25, true)),
        ex('Plank', 'Core', 3, 45, null),
      ],
    },
    0: restDay(0, today, startDate),
  };

  const plan = sex === 'female' ? femalePlan : malePlan;
  return [0, 1, 2, 3, 4, 5, 6].map((i) => plan[i]);
}

function getWeekOffset(dayIndex: number) {
  return (dayIndex + 6) % 7;
}

function addDaysString(startDate: string, offset: number) {
  const [year, month, day] = startDate.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + offset);
  return formatLocalDate(date);
}

function formatLocalDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
