import { Injectable, NotFoundException, ConflictException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThanOrEqual } from 'typeorm';
import { Repository } from 'typeorm';
import { PTClient } from './entities/pt-client.entity';
import { User } from '../users/entities/user.entity';
import { Workout } from '../workouts/entities/workout.entity';
import { MealLog } from '../meals/entities/meal-log.entity';
import { Discipline } from '../discipline/entities/discipline.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { DashboardService } from '../dashboard/dashboard.service';
import { WorkoutsService } from '../workouts/workouts.service';
import { CreateWorkoutDto } from '../workouts/dto/create-workout.dto';
import { MealsService } from '../meals/meals.service';
import { CreateMealDto } from '../meals/dto/create-meal.dto';
import { TrackerService } from '../tracker/tracker.service';
import { WaterLogDto } from '../tracker/dto/water-log.dto';
import { SleepLogDto } from '../tracker/dto/sleep-log.dto';

@Injectable()
export class PtService {
  constructor(
    @InjectRepository(PTClient)
    private ptClientRepository: Repository<PTClient>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    @InjectRepository(Workout)
    private workoutsRepository: Repository<Workout>,
    @InjectRepository(MealLog)
    private mealsRepository: Repository<MealLog>,
    @InjectRepository(Discipline)
    private disciplineRepository: Repository<Discipline>,
    private notificationsService: NotificationsService,
    private dashboardService: DashboardService,
    private workoutsService: WorkoutsService,
    private mealsService: MealsService,
    private trackerService: TrackerService,
  ) {}

  async getClients(ptId: number) {
    const relations = await this.ptClientRepository.find({
      where: { ptId, status: 'active' },
      order: { createdAt: 'DESC' },
    });

    const clients: any[] = [];
    for (const rel of relations) {
      const user = await this.usersRepository.findOne({ where: { id: rel.clientId } });
      if (!user) continue;

      const lastDiscipline = await this.disciplineRepository.findOne({
        where: { userId: rel.clientId },
        order: { date: 'DESC' },
      });

      clients.push(this.buildClientSummary(rel, user, lastDiscipline));
    }
    return { data: clients };
  }

  async addClient(ptId: number, email: string) {
    const client = await this.usersRepository.findOne({ where: { email } });
    if (!client) throw new NotFoundException('Khong tim thay tai khoan hoc vien trong he thong');
    if (client.role === 'pt') throw new ForbiddenException('Khong the them tai khoan PT vao danh sach hoc vien');

    const existing = await this.ptClientRepository.findOne({ where: { clientId: client.id } });
    if (existing) {
      if (existing.status === 'active') {
        if (existing.ptId === ptId) {
          throw new ConflictException('Hoc vien nay da co trong danh sach cua ban');
        }
        throw new ConflictException('Hoc vien nay dang duoc gan cho mot PT khac');
      }
      // pending: xoa loi moi cu, tao lai cho PT moi
      await this.ptClientRepository.delete(existing.id);
    }

    const pt = await this.usersRepository.findOne({ where: { id: ptId } });

    const rel = this.ptClientRepository.create({
      ptId,
      clientId: client.id,
      status: 'pending',
      startDate: new Date().toISOString().split('T')[0],
    });
    await this.ptClientRepository.save(rel);

    await this.notificationsService.create(client.id, {
      type: 'pt_invitation',
      message: `PT ${pt?.name ?? 'Formos'} da moi ban lam hoc vien.`,
      link: `${rel.id}`,
    });

    return {
      message: 'Da gui loi moi den hoc vien',
    };
  }

  async removeClient(ptId: number, clientId: number) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    const deleteResult = await this.ptClientRepository.delete({ id: rel.id, ptId, clientId: rel.clientId });

    if (!deleteResult.affected) {
      throw new NotFoundException('Khong the xoa hoc vien khoi danh sach cua PT');
    }

    const client = await this.usersRepository.findOne({ where: { id: rel.clientId } });
    if (client?.ptId === ptId) {
      await this.usersRepository.update(rel.clientId, { ptId: null });
    }

    return { success: true, clientId: rel.clientId, message: 'Da go hoc vien khoi danh sach PT' };
  }

  async getClientDetail(ptId: number, clientId: number) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    const client = await this.usersRepository.findOne({ where: { id: rel.clientId } });
    if (!client) throw new NotFoundException('Khong tim thay hoc vien');

    const { password, refreshToken, ...safe } = client;

    const score = await this.disciplineRepository.findOne({
      where: { userId: rel.clientId },
      order: { date: 'DESC' },
    });

    const thisWeek = new Date();
    thisWeek.setDate(thisWeek.getDate() - 7);
    const weekStart = thisWeek.toISOString().split('T')[0];

    const workoutsThisWeek = await this.workoutsRepository.count({
      where: { userId: rel.clientId, date: MoreThanOrEqual(weekStart) },
    });

    const meals = await this.mealsRepository.find({
      where: { userId: rel.clientId },
      order: { createdAt: 'DESC' },
      take: 5,
    });
    const avgCalories = meals.length > 0
      ? Math.round(meals.reduce((s, m) => s + m.totalCalories, 0) / meals.length)
      : 0;

    return {
      client: safe,
      stats: {
        disciplineScore: score?.score || 0,
        streak: score?.streak || 0,
        workoutsThisWeek,
        avgCalories,
      },
      recentMeals: meals,
    };
  }

  async getClientReport(ptId: number, clientId: number) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    const client = await this.usersRepository.findOne({ where: { id: rel.clientId } });
    if (!client) throw new NotFoundException('Khong tim thay hoc vien');

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const startDate = weekAgo.toISOString().split('T')[0];

    const disciplines = await this.disciplineRepository.find({
      where: { userId: rel.clientId, date: MoreThanOrEqual(startDate) },
      order: { date: 'ASC' },
    });

    const currentScore = disciplines.length > 0 ? disciplines[disciplines.length - 1].score : 0;
    const firstScore = disciplines.length > 0 ? disciplines[0].score : 0;
    const change = currentScore - firstScore;

    const workoutsCompleted = await this.workoutsRepository.count({
      where: { userId: rel.clientId, date: MoreThanOrEqual(startDate), completed: true },
    });

    const meals = await this.mealsRepository.find({
      where: { userId: rel.clientId },
      order: { createdAt: 'DESC' },
      take: 7,
    });
    const avgCalories = meals.length > 0
      ? Math.round(meals.reduce((s, m) => s + m.totalCalories, 0) / meals.length)
      : 0;

    const sleepLogs = await this.mealsRepository.find({
      where: { userId: rel.clientId },
      order: { createdAt: 'DESC' },
      take: 7,
    });
    const avgSleep = sleepLogs.length > 0
      ? Math.round(meals.reduce((s, m) => s + (m.protein || 0), 0) / sleepLogs.length * 10) / 10
      : 0;

    const insights: { type: string; message: string }[] = [];
    if (workoutsCompleted < 3) {
      insights.push({ type: 'warning', message: `Hoc vien chi hoan thanh ${workoutsCompleted}/7 buoi tap trong tuan` });
    }
    if (change < -10) {
      insights.push({ type: 'warning', message: `Diem ky luat giam ${Math.abs(change)} diem` });
    }
    if (change > 10) {
      insights.push({ type: 'positive', message: `Diem ky luat tang ${change} diem` });
    }
    if (avgCalories < 1500 || avgCalories > 3000) {
      insights.push({ type: 'suggestion', message: `Calories trung binh ${avgCalories} chua hop ly` });
    }

    return {
      clientName: client.name,
      period: `${startDate} - ${new Date().toISOString().split('T')[0]}`,
      score: { current: currentScore, change: change > 0 ? `+${change}` : `${change}` },
      summary: { workoutsCompleted, avgCalories, avgSleep, avgWater: 0 },
      insights,
    };
  }

  async getClientDashboard(ptId: number, clientId: number) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.dashboardService.getDashboardForUser(rel.clientId);
  }

  async getClientMeals(ptId: number, clientId: number, date?: string, mealType?: string) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    const where: { userId: number; date?: string; mealType?: string } = { userId: rel.clientId };

    if (date) {
      where.date = date;
    }

    if (mealType) {
      where.mealType = mealType;
    }

    return this.mealsRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async createClientMeal(ptId: number, clientId: number, dto: CreateMealDto, photoUrl?: string) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.mealsService.create(rel.clientId, dto, photoUrl);
  }

  async removeClientMeal(ptId: number, clientId: number, mealId: number) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.mealsService.remove(rel.clientId, mealId);
  }

  async getClientWater(ptId: number, clientId: number, date?: string) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.trackerService.getWater(rel.clientId, date);
  }

  async createClientWater(ptId: number, clientId: number, dto: WaterLogDto) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.trackerService.createWater(rel.clientId, dto);
  }

  async deleteClientWater(ptId: number, clientId: number, waterLogId: number) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.trackerService.deleteWater(rel.clientId, waterLogId);
  }

  async getClientSleep(ptId: number, clientId: number, date?: string) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.trackerService.getSleep(rel.clientId, date);
  }

  async createClientSleep(ptId: number, clientId: number, dto: SleepLogDto) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.trackerService.createSleep(rel.clientId, dto);
  }

  async deleteClientSleep(ptId: number, clientId: number, sleepLogId: number) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.trackerService.deleteSleep(rel.clientId, sleepLogId);
  }

  async getClientWorkoutSession(ptId: number, clientId: number) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.workoutsService.findSession(rel.clientId);
  }

  async createClientWorkout(ptId: number, clientId: number, dto: CreateWorkoutDto) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.workoutsService.create(rel.clientId, dto);
  }

  async updateClientWorkout(ptId: number, clientId: number, workoutId: number, dto: CreateWorkoutDto) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.workoutsService.update(rel.clientId, workoutId, dto);
  }

  async createClientWorkoutExerciseSets(ptId: number, clientId: number, workoutId: number, exerciseId: number) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.workoutsService.createExerciseSets(rel.clientId, workoutId, exerciseId);
  }

  async removeClientWorkout(ptId: number, clientId: number, workoutId: number) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return this.workoutsService.remove(rel.clientId, workoutId);
  }

  async getSentInvitations(ptId: number) {
    const relations = await this.ptClientRepository.find({
      where: { ptId, status: 'pending' },
      order: { createdAt: 'DESC' },
    });

    const invitations: any[] = [];
    for (const rel of relations) {
      const client = await this.usersRepository.findOne({ where: { id: rel.clientId } });
      if (!client) continue;

      invitations.push({
        id: rel.id,
        client: {
          id: client.id,
          name: client.name,
          email: client.email,
          avatar: client.avatar,
        },
        status: rel.status,
        createdAt: rel.createdAt,
      });
    }

    return { data: invitations };
  }

  async getInvitations(userId: number) {
    const relations = await this.ptClientRepository.find({
      where: { clientId: userId, status: 'pending' },
      order: { createdAt: 'DESC' },
    });

    const invitations: any[] = [];
    for (const rel of relations) {
      const pt = await this.usersRepository.findOne({ where: { id: rel.ptId } });
      if (!pt) continue;

      invitations.push({
        id: rel.id,
        pt: {
          id: pt.id,
          name: pt.name,
          email: pt.email,
          avatar: pt.avatar,
        },
        status: rel.status,
        createdAt: rel.createdAt,
      });
    }

    return { data: invitations };
  }

  async acceptInvitation(userId: number, invitationId: number) {
    const rel = await this.ptClientRepository.findOne({
      where: { id: invitationId, clientId: userId, status: 'pending' },
    });
    if (!rel) throw new NotFoundException('Khong tim thay loi moi hoac loi moi da het han');

    rel.status = 'active';
    await this.ptClientRepository.save(rel);

    await this.usersRepository.update(userId, { ptId: rel.ptId });

    return { message: 'Da chap nhan loi moi PT thanh cong' };
  }

  async denyInvitation(userId: number, invitationId: number) {
    const rel = await this.ptClientRepository.findOne({
      where: { id: invitationId, clientId: userId, status: 'pending' },
    });
    if (!rel) throw new NotFoundException('Khong tim thay loi moi hoac loi moi da het han');

    await this.ptClientRepository.delete(rel.id);

    return { message: 'Da tu choi loi moi PT' };
  }

  async sendFeedback(ptId: number, clientId: number, message: string) {
    const rel = await this.findClientRelation(ptId, clientId);
    if (!rel) throw new NotFoundException('Khong tim thay hoc vien trong danh sach cua PT');

    return { id: Date.now(), message, sent: true, createdAt: new Date().toISOString() };
  }

  private findClientRelation(ptId: number, clientReference: number) {
    return this.ptClientRepository.findOne({
      where: [
        { ptId, clientId: clientReference },
        { ptId, id: clientReference },
      ],
    });
  }

  private buildClientSummary(rel: PTClient, user: User, lastDiscipline: any) {
    return {
      id: rel.id,
      client: {
        id: user.id,
        name: user.name,
        email: user.email,
        avatar: user.avatar,
        weight: user.weight,
        goal: user.goal,
        level: user.level,
        schedule: user.schedule,
      },
      status: rel.status,
      startDate: rel.startDate,
      lastActive: lastDiscipline?.date || null,
      disciplineScore: lastDiscipline?.score || 0,
      streak: lastDiscipline?.streak || 0,
    };
  }
}
