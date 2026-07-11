import { type SessionUser } from '@/lib/auth-storage'
import { type PTStudentFocus } from '@/features/pt/active-student-context'

type StudentSeed = {
  id: number
  name: string
  email: string
  disciplineScore: number
  streak: number
  lastActive: string | null
  hasPT: boolean
}

export type StudentViewData = ReturnType<typeof buildStudentViewData>

export function getStudentViewData(user: SessionUser | null, activeStudent: PTStudentFocus | null) {
  const seed = getStudentSeed(user, activeStudent)
  return buildStudentViewData(seed)
}

function getStudentSeed(user: SessionUser | null, activeStudent: PTStudentFocus | null): StudentSeed {
  if (user?.role === 'pt') {
    if (activeStudent) {
      return {
        id: activeStudent.clientId,
        name: activeStudent.name,
        email: activeStudent.email,
        disciplineScore: activeStudent.disciplineScore,
        streak: activeStudent.streak,
        lastActive: activeStudent.lastActive,
        hasPT: true,
      }
    }

    return {
      id: 901,
      name: 'Học viên trọng tâm',
      email: 'focused-student@formos.app',
      disciplineScore: 84,
      streak: 6,
      lastActive: '14 phút trước',
      hasPT: true,
    }
  }

  return {
    id: typeof user?.id === 'number' ? user.id : 101,
    name: user?.name ?? 'Alex Carter',
    email: user?.email ?? 'athlete@formos.io',
    disciplineScore: 87,
    streak: 9,
    lastActive: '2 phút trước',
    hasPT: !!(user?.ptId),
  }
}

function buildStudentViewData(seed: StudentSeed) {
  const baseCalories = 1820 + (seed.id % 5) * 120 + seed.streak * 18
  const calorieTarget = baseCalories + 420 + (seed.disciplineScore % 4) * 40
  const waterCurrent = Number((2 + (seed.streak % 5) * 0.3).toFixed(1))
  const waterTarget = Number((3.1 + (seed.id % 3) * 0.2).toFixed(1))
  const sleepAverage = Number((6.8 + (seed.disciplineScore % 9) * 0.12).toFixed(1))
  const disciplineDelta = ((seed.disciplineScore - 78) / 2).toFixed(0)
  const bodyFat = Number((12.4 + (seed.id % 7) * 0.7).toFixed(1))
  const tdee = 2460 + (seed.id % 6) * 90
  const weeklySessions = 3 + (seed.id % 3)
  const workoutDuration = 58 + (seed.streak % 5) * 6
  const currentWeight = Number((58 + ((seed.id * 7 + seed.streak) % 39) + seed.disciplineScore / 100).toFixed(1))
  const currentGoal = seed.disciplineScore >= 90 ? 'Tăng cơ kiểm soát' : seed.disciplineScore >= 78 ? 'Tái cấu trúc cơ thể săn gọn' : 'Khóa lại nền tảng kỷ luật'
  const trainingSlot = seed.id % 2 === 0 ? 'Buổi sáng' : 'Buổi tối'
  const experienceLevel = seed.disciplineScore >= 88 ? 'Trung cấp cao' : seed.disciplineScore >= 75 ? 'Trung cấp' : 'Đang xây nền'
  const coachName = seed.hasPT ? (seed.disciplineScore >= 90 ? 'PT ưu tiên sát sao' : 'PT đang đồng hành') : 'Tự tập'
  const hydrationLeft = Math.max(0, Number((waterTarget - waterCurrent).toFixed(1)))
  const protein = 138 + (seed.id % 4) * 7
  const carbs = 104 + (seed.streak % 4) * 9
  const fats = 42 + (seed.id % 3) * 4
  const liveHeartRate = 128 + (seed.disciplineScore % 14)
  const trainingLoad = 3920 + seed.streak * 110 + (seed.id % 5) * 140
  const estCaloriesBurn = 280 + (seed.id % 4) * 24 + seed.streak * 6

  return {
    student: {
      id: seed.id,
      name: seed.name,
      email: seed.email,
      disciplineScore: seed.disciplineScore,
      streak: seed.streak,
      lastActive: seed.lastActive ?? 'Vừa xong',
      currentWeight: `${currentWeight}kg`,
      goal: currentGoal,
      level: experienceLevel,
      schedule: trainingSlot,
      coach: coachName,
    },
    dashboard: {
      stats: [
        { label: 'Kỷ luật', value: String(seed.disciplineScore), note: `${seed.name} tuần này`, accent: 'cyan' as const },
        { label: 'Nước uống', value: `${waterCurrent.toFixed(1)}L`, note: 'Hôm nay', accent: 'pink' as const },
        { label: 'Giấc ngủ', value: `${sleepAverage}h`, note: 'Phục hồi trung bình', accent: 'green' as const },
        { label: 'Calo', value: `${baseCalories.toLocaleString('en-US')}`, note: 'Đã nạp hôm nay', accent: 'cyan' as const },
      ],
      reportInsights: [
        `${seed.name} đang giữ nhịp tốt ở các ngày tập chính, đặc biệt là các buổi cường độ cao.`,
        `Lượng nước hiện còn thiếu ${hydrationLeft.toFixed(1)}L vào các ngày nặng, nên cần khóa thêm nhắc uống nước.`,
        `Tuần tới nên giữ ${weeklySessions} buổi chất lượng và ưu tiên giấc ngủ để duy trì đà tăng tiến.`,
      ],
      forecastWeeks: seed.disciplineScore >= 88 ? '10 tuần' : seed.disciplineScore >= 76 ? '12 tuần' : '14 tuần',
      workoutDays: [
        { day: 'T2', title: `${seed.name.split(' ')[0]} đẩy sức mạnh`, duration: `${workoutDuration} phút`, tag: 'Ngực + vai + tay sau' },
        { day: 'T3', title: 'Kéo lưng khối lượng', duration: `${workoutDuration - 4} phút`, tag: 'Lưng + tay trước' },
        { day: 'T5', title: 'Chân sức mạnh', duration: `${workoutDuration + 7} phút`, tag: 'Thân dưới + core' },
        { day: 'T7', title: 'Điều hoà thể lực', duration: `${Math.max(32, workoutDuration - 18)} phút`, tag: 'Cardio + phục hồi' },
      ],
      leaderboardRows: [
        { rank: '01', name: seed.name, score: String(Math.min(99, seed.disciplineScore + 6)) },
        { rank: '02', name: 'Kai Mercer', score: String(Math.max(82, seed.disciplineScore)) },
        { rank: '03', name: 'Jules Moreno', score: String(Math.max(79, seed.disciplineScore - 3)) },
      ],
      challengeCards: [
        { title: `Khóa nước cho ${seed.name.split(' ')[0]}`, note: `Giữ mức ${waterTarget.toFixed(1)}L mỗi ngày trong 7 ngày tới.` },
        { title: 'Chuỗi ngủ hoàn hảo', note: `Duy trì ${sleepAverage}h+ để ổn định phục hồi.` },
        { title: 'Tuần không bỏ buổi', note: `Hoàn thành đủ ${weeklySessions} buổi theo giáo án.` },
      ],
    },
    profile: {
      highlights: [
        { label: 'Mục tiêu', value: currentGoal },
        { label: 'Kinh nghiệm', value: experienceLevel },
        { label: 'Khung giờ tập', value: trainingSlot },
        ...(seed.hasPT ? [{ label: 'Huấn luyện viên', value: coachName }] : []),
      ],
      bioSignal:
        seed.disciplineScore >= 90
          ? `${seed.name} phản hồi tốt với progressive overload, hồi phục ổn và chịu được khối lượng tập cao.`
          : `${seed.name} đang xây lại nền kỷ luật. Nên giữ bài tập rõ ràng, nhịp dinh dưỡng đều và theo dõi tiến độ bằng ảnh hằng tuần.`,
    },
    workouts: {
      phase: seed.disciplineScore >= 88 ? 'Giai đoạn tăng cơ chủ động' : 'Giai đoạn hiệu chỉnh: Hypertrophy',
      timer: `00:${String(30 + (seed.id % 20)).padStart(2, '0')}:${String(12 + seed.streak).padStart(2, '0')}`,
      currentExercise: seed.disciplineScore >= 88 ? 'Đẩy ngực đòn dốc lên' : 'Hack squat kiểm soát nhịp',
      muscleTags: seed.disciplineScore >= 88 ? ['Ngực', 'Vai trước'] : ['Đùi trước', 'Mông'],
      activeSets: [
        { set: '1', previous: `${70 + (seed.id % 4) * 5} x 10`, weight: String(75 + (seed.id % 4) * 5), reps: '10', complete: true },
        { set: '2', previous: `${70 + (seed.id % 4) * 5} x 8`, weight: String(77 + (seed.id % 4) * 5), reps: '8', complete: seed.disciplineScore >= 90 },
        { set: '3', previous: `${65 + (seed.id % 3) * 5} x 8`, weight: '', reps: '', complete: false },
      ],
      nextExercises: [
        { label: 'Tiếp theo', title: seed.disciplineScore >= 88 ? 'Ép ngực cáp từ trên xuống' : 'Romanian deadlift', meta: '3 hiệp • 12 lần', dimmed: false },
        { label: 'Sắp tới', title: seed.disciplineScore >= 88 ? 'Duỗi tay sau qua đầu' : 'Leg curl nằm', meta: '4 hiệp • 10 lần', dimmed: true },
      ],
      insightCards: [
        { label: 'Calories ước tính', value: String(estCaloriesBurn), suffix: 'kcal', accent: 'text-fuchsia-200' },
        { label: 'Cường độ', value: String(Math.min(96, seed.disciplineScore + 3)), suffix: '%', accent: 'text-[var(--accent-cyan)]' },
        { label: 'Khối lượng', value: trainingLoad.toLocaleString('en-US'), suffix: 'kg', accent: 'text-[var(--text-primary)]' },
        { label: 'Nghỉ trung bình', value: String(55 + (seed.id % 4) * 6), suffix: 'giây', accent: 'text-[var(--text-primary)]' },
      ],
      heartRateBars: [42, 58, 65, 53, 77, 92, 84, 68, 73, 61].map((value, index) => `${Math.max(30, Math.min(95, value + ((seed.id + index) % 7) - 3))}%`),
      liveHeartRate,
      historyDays: [
        { label: '12', active: false, completed: true },
        { label: '13', active: false, completed: seed.streak >= 4 },
        { label: '14', active: false, completed: true },
        { label: '15', active: false, completed: true },
        { label: '16', active: false, completed: seed.disciplineScore >= 80 },
        { label: '17', active: true, completed: false },
        { label: '18', active: false, completed: false },
      ],
      historyItems: [
        { title: `${seed.name.split(' ')[0]} upper focus`, meta: '2 ngày trước • 1g 12p', accent: 'primary' as const },
        { title: 'Chân & phục hồi', meta: '4 ngày trước • 45p', accent: 'secondary' as const },
        { title: 'HIIT bùng nổ', meta: 'Tuần trước • 32p', accent: 'primary' as const },
      ],
      quote: `Khi ${seed.name.split(' ')[0]} giữ đúng nhịp, cơ thể sẽ phản hồi rất nhanh.`,
    },
    meals: {
      consumed: baseCalories,
      target: calorieTarget,
      progress: Math.min(96, Math.round((baseCalories / calorieTarget) * 100)),
      macros: {
        protein: `${protein}g`,
        carbs: `${carbs}g`,
        fats: `${fats}g`,
      },
      hydration: {
        current: waterCurrent,
        target: waterTarget,
      },
      mealLogItems: [
        {
          title: `${seed.name.split(' ')[0]} bowl protein`,
          subtitle: 'Khẩu phần sau buổi tập',
          protein: `${Math.round(protein * 0.24)}g`,
          carbs: `${Math.round(carbs * 0.3)}g`,
          fats: `${Math.round(fats * 0.35)}g`,
          kcal: String(Math.round(baseCalories * 0.27)),
        },
        {
          title: 'Whey isolate pha nước',
          subtitle: '1.5 muỗng với nước lạnh',
          protein: `${Math.round(protein * 0.28)}g`,
          carbs: '3g',
          fats: '1g',
          kcal: String(180 + (seed.id % 3) * 15),
        },
      ],
      frequentFoods: ['Trứng luộc', 'BCAA', 'Hạnh nhân', 'Pre-workout'],
    },
    tracker: {
      water: { current: `${waterCurrent.toFixed(1)}L`, target: `${waterTarget.toFixed(1)}L`, remaining: `${hydrationLeft.toFixed(1)}L`, streak: `${seed.streak + 2} ngày` },
      sleep: { average: `${sleepAverage}h`, deep: `${Math.max(1.8, sleepAverage * 0.28).toFixed(1)}h`, stability: `${Math.min(96, seed.disciplineScore + 4)}%`, suggestedBedtime: trainingSlot === 'Buổi sáng' ? '22:15' : '22:45' },
    },
    discipline: {
      current: String(seed.disciplineScore),
      delta: `${Number(disciplineDelta) >= 0 ? '+' : ''}${disciplineDelta}`,
      streak: String(seed.streak),
      achievements: [
        { title: 'Khóa nước', note: `${seed.name} đã tiến sát mục tiêu nước hằng ngày.` },
        { title: 'Ngủ chuẩn xác', note: `Nhịp ngủ đang ổn định quanh ${sleepAverage}h.` },
        { title: 'Không bỏ buổi', note: `Đã giữ được ${seed.streak} ngày liên tục.` },
      ],
    },
    transformation: {
      milestones: [
        { label: 'Tuần 01', title: `Thiết lập đường cơ sở cho ${seed.name.split(' ')[0]}`, note: 'Chụp ảnh, đo số đo, cố định calories.' },
        { label: 'Tuần 04', title: 'Ổn định nền trao đổi chất', note: 'Năng lượng tốt hơn, tuân thủ bắt đầu tăng.' },
        { label: 'Tuần 08', title: 'Đẩy mạnh khối lượng chất lượng', note: 'Theo dõi tải tập và phản hồi cơ thể kỹ hơn.' },
        { label: 'Tuần 12', title: 'Tinh chỉnh nét cơ', note: 'Giữ cơ, kiểm soát nước và hoàn thiện form.' },
      ],
      estimateBodyFat: `${bodyFat}%`,
      planName: seed.disciplineScore >= 88 ? 'PPL Hypertrophy' : 'Upper / Lower Rebuild',
      tdee,
      forecastWeeks: seed.disciplineScore >= 88 ? '10 tuần' : seed.disciplineScore >= 76 ? '12 tuần' : '14 tuần',
    },
    notifications: [
      { title: `Đồng bộ buổi tập của ${seed.name} hoàn tất`, detail: 'Buổi tập chính đã được ghi vào lịch tập tuần này.', time: seed.lastActive ?? '2 phút trước' },
      { title: 'Nhắc uống nước', detail: `${seed.name} còn thiếu ${hydrationLeft.toFixed(1)}L để đạt mục tiêu hôm nay.`, time: '18 phút trước' },
      { title: 'Đã nhận ghi chú từ PT', detail: `Bản điều chỉnh cho ${seed.name} đã sẵn sàng để áp dụng.`, time: '1 giờ trước' },
    ],
    ptDetail: {
      telemetryTitle: `Màn telemetry của ${seed.name}`,
      metrics: [
        { label: 'Kỷ luật', value: String(seed.disciplineScore), note: 'Điểm mới nhất', accent: 'cyan' as const },
        { label: 'Buổi tập', value: `${weeklySessions}/${weeklySessions + 1}`, note: 'Tuần này', accent: 'pink' as const },
        { label: 'Calo TB', value: `${baseCalories.toLocaleString('en-US')}`, note: 'Trung bình 7 ngày', accent: 'green' as const },
      ],
      coachView: [
        { label: 'Trạng thái hiện tại', value: seed.disciplineScore >= 88 ? 'Tăng cơ ổn định / năng lượng tốt' : 'Đang khóa lại nền tảng sinh hoạt' },
        { label: 'Tình trạng phục hồi', value: `Ngủ trung bình ${sleepAverage}h, cần giữ nhịp ổn định hơn ở ngày nặng.` },
        { label: 'Trọng tâm tuần này', value: `Hoàn thành đủ ${weeklySessions} buổi và chạm mục tiêu nước ${waterTarget.toFixed(1)}L.` },
      ],
    },
    ptReport: {
      reportTitle: `Khung báo cáo PT cho ${seed.name}`,
      metrics: [
        { label: 'Biến động điểm', value: `${Number(disciplineDelta) >= 0 ? '+' : ''}${Math.abs(Number(disciplineDelta))}`, note: 'Chênh lệch 7 ngày', accent: 'cyan' as const },
        { label: 'Hoàn thành', value: String(weeklySessions), note: 'Buổi đã tập', accent: 'pink' as const },
        { label: 'Giấc ngủ', value: `${sleepAverage}h`, note: 'Trung bình', accent: 'green' as const },
        { label: 'Nước', value: `${waterCurrent.toFixed(1)}L`, note: 'Trung bình', accent: 'cyan' as const },
      ],
      insights: [
        `${seed.name} phản hồi tích cực nhất khi giữ lịch tập đều quanh ${weeklySessions} buổi mỗi tuần.`,
        `Khối lượng ăn hiện ở mức phù hợp để theo đuổi mục tiêu ${currentGoal.toLowerCase()}.`,
        `Tuần tới nên tiếp tục bám khung ${trainingSlot.toLowerCase()} và theo dõi ảnh tiến độ định kỳ.`,
      ],
    },
  }
}
