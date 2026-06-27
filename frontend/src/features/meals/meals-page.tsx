import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Trash2, UtensilsCrossed, X } from 'lucide-react'
import { useAuth } from '@/features/auth/use-auth'
import { getNutritionTargets } from '@/features/meals/nutrition-targets'
import { usePTActiveStudent } from '@/features/pt/active-student-context'
import { MealMacroStat, MealNutrientMini } from '@/features/shared/page-kit'
import { useStudentPageData } from '@/features/student/use-student-page-data'
import { api } from '@/lib/api'
import { env } from '@/lib/env'

const mealTabs = [
  { label: 'Bữa sáng', value: 'breakfast' },
  { label: 'Bữa trưa', value: 'lunch' },
  { label: 'Bữa tối', value: 'dinner' },
  { label: 'Ăn phụ', value: 'snack' },
] as const

type MealFood = {
  id: number
  name: string
  servingSize: string | null
  calories: number
  protein: number
  carbs: number
  fat: number
}

type MealLog = {
  id: number
  date: string
  mealType: string
  photoUrl: string | null
  note: string | null
  totalCalories: number
  protein: number | null
  carbs: number | null
  fat: number | null
  foods: MealFood[]
  createdAt: string
}

type MealCard = {
  id?: number
  title: string
  subtitle: string
  note?: string | null
  protein: string
  carbs: string
  fats: string
  kcal: string
  photoUrl?: string | null
}

type MealDraftFood = {
  name: string
  servingSize: string
  calories: string
  protein: string
  carbs: string
  fat: string
}

type MealDraft = {
  date: string
  mealType: (typeof mealTabs)[number]['value']
  note: string
  foods: MealDraftFood[]
  photo: File | null
}

export function MealsPage() {
  const queryClient = useQueryClient()
  const { user } = useAuth()
  const { activeStudent } = usePTActiveStudent()
  const viewData = useStudentPageData()
  const canManageMeals = user?.role === 'pt'
  const [selectedMealType, setSelectedMealType] = useState<(typeof mealTabs)[number]['value']>('breakfast')
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
  const today = useMemo(() => new Date().toISOString().split('T')[0], [])
  const [selectedDate, setSelectedDate] = useState(today)
  const [draft, setDraft] = useState<MealDraft>(() => createEmptyMealDraft(today, 'breakfast'))
  const [draftError, setDraftError] = useState<string | null>(null)
  const queryKey = useMemo(() => ['meals', canManageMeals ? `pt-${activeStudent?.clientId ?? 'none'}` : `user-${user?.id ?? 'none'}`, selectedDate], [activeStudent?.clientId, canManageMeals, selectedDate, user?.id])

  useEffect(() => {
    if (!isCreateModalOpen) {
      return
    }

    setDraft((current) => ({ ...current, date: selectedDate }))
  }, [isCreateModalOpen, selectedDate])

  const mealsQuery = useQuery({
    queryKey,
    enabled: Boolean(user) && (!canManageMeals || activeStudent !== null),
    refetchInterval: !canManageMeals || activeStudent !== null ? 5000 : false,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    queryFn: async () => {
      const { data } = await api.get<MealLog[]>(canManageMeals && activeStudent ? `/pt/clients/${activeStudent.clientId}/meals` : '/meals', {
        params: { date: selectedDate },
      })
      return data
    },
  })

  const createMealMutation = useMutation({
    mutationFn: async (nextDraft: MealDraft) => {
      const formData = new FormData()
      formData.append('date', nextDraft.date)
      formData.append('mealType', nextDraft.mealType)
      formData.append('note', nextDraft.note)
      formData.append('foods', JSON.stringify(nextDraft.foods.map((food) => ({
        name: food.name.trim(),
        servingSize: food.servingSize.trim() || undefined,
        calories: Number(food.calories),
        protein: food.protein ? Number(food.protein) : 0,
        carbs: food.carbs ? Number(food.carbs) : 0,
        fat: food.fat ? Number(food.fat) : 0,
      }))))

      if (nextDraft.photo) {
        formData.append('photo', nextDraft.photo)
      }

      const { data } = await api.post<MealLog>(canManageMeals && activeStudent ? `/pt/clients/${activeStudent.clientId}/meals` : '/meals', formData)
      return data
    },
    onSuccess: (createdMeal) => {
      queryClient.setQueryData<MealLog[] | undefined>(queryKey, (current) => [createdMeal, ...(current ?? [])])
      setIsCreateModalOpen(false)
      setDraft(createEmptyMealDraft(selectedDate, selectedMealType))
      setDraftError(null)
    },
  })

  const deleteMealMutation = useMutation({
    mutationFn: async (mealId: number) => {
      await api.delete(canManageMeals && activeStudent ? `/pt/clients/${activeStudent.clientId}/meals/${mealId}` : `/meals/${mealId}`)
      return mealId
    },
    onSuccess: (mealId) => {
      queryClient.setQueryData<MealLog[] | undefined>(queryKey, (current) => current?.filter((meal) => meal.id !== mealId) ?? [])
    },
  })

  const nutritionTargets = !canManageMeals ? getNutritionTargets(user) : null
  const realMeals = mealsQuery.data ?? []
  const totals = useMemo(() => {
    if (mealsQuery.data) {
      return realMeals.reduce(
        (sum, meal) => ({
          consumed: sum.consumed + meal.totalCalories,
          protein: sum.protein + (meal.protein ?? 0),
          carbs: sum.carbs + (meal.carbs ?? 0),
          fats: sum.fats + (meal.fat ?? 0),
        }),
        { consumed: 0, protein: 0, carbs: 0, fats: 0 },
      )
    }

    return {
      consumed: viewData.meals.consumed,
      protein: parseMacroValue(viewData.meals.macros.protein),
      carbs: parseMacroValue(viewData.meals.macros.carbs),
      fats: parseMacroValue(viewData.meals.macros.fats),
    }
  }, [mealsQuery.data, realMeals, viewData.meals.consumed, viewData.meals.macros.carbs, viewData.meals.macros.fats, viewData.meals.macros.protein])

  const calorieTarget = nutritionTargets?.calories ?? viewData.meals.target
  const calorieProgress = calorieTarget > 0 ? Math.min(100, Math.round((totals.consumed / calorieTarget) * 100)) : 0
  const macroTargets = {
    protein: nutritionTargets ? `${nutritionTargets.protein}g` : viewData.meals.macros.protein,
    carbs: nutritionTargets ? `${nutritionTargets.carbs}g` : viewData.meals.macros.carbs,
    fats: nutritionTargets ? `${nutritionTargets.fats}g` : viewData.meals.macros.fats,
  }
  const macroConsumed = {
    protein: `${Math.round(totals.protein)}g`,
    carbs: `${Math.round(totals.carbs)}g`,
    fats: `${Math.round(totals.fats)}g`,
  }
  const hydrationTarget = nutritionTargets?.waterLiters ?? viewData.meals.hydration.target
  const goalLabel = !canManageMeals && user?.goal ? getGoalLabel(user.goal) : null
  const mealCards = getMealCards(mealsQuery.data ?? null, selectedMealType, viewData.meals.mealLogItems)
  const canCreateMeals = !canManageMeals || activeStudent !== null

  const openCreateModal = () => {
    setDraft(createEmptyMealDraft(selectedDate, selectedMealType))
    setDraftError(null)
    setIsCreateModalOpen(true)
  }

  const handleCreateMeal = () => {
    const validationMessage = validateDraft(draft)

    if (validationMessage) {
      setDraftError(validationMessage)
      return
    }

    setDraftError(null)
    createMealMutation.mutate(draft)
  }

  return (
    <>
      <div className="relative space-y-6 pb-20">
        <section className={`glass-card rounded-[24px] border px-5 py-4 ${canManageMeals ? 'border-fuchsia-300/18 bg-fuchsia-400/6' : 'border-cyan-300/18 bg-cyan-300/6'}`}>
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Học viên đang xem</p>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">{canManageMeals ? `PT đang xử lý meal log của ${viewData.student.name}, bao gồm cả ảnh đính kèm theo từng bữa.` : 'Học viên đang xem dữ liệu dinh dưỡng cá nhân của mình.'}</p>
            </div>
            <span className={`inline-flex rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.24em] ${canManageMeals ? 'border border-fuchsia-300/20 bg-fuchsia-400/10 text-fuchsia-200' : 'border border-cyan-300/20 bg-cyan-300/10 text-cyan-200'}`}>
              {canManageMeals ? 'PT chỉnh meal' : 'Học viên tự ghi meal'}
            </span>
          </div>
        </section>

        <section className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight text-[#fe8cff] md:text-5xl">Nạp dinh dưỡng của {viewData.student.name}</h1>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
              {goalLabel ? `Mục tiêu dinh dưỡng ngày ${formatSelectedDate(selectedDate)} đang được tính theo hồ sơ cơ thể và mục tiêu ${goalLabel}.` : 'Tối ưu hiệu suất cơ thể thông qua chế độ dinh dưỡng dựa trên dữ liệu.'}
              </p>
            </div>

          <div className="flex flex-col items-stretch gap-2 rounded-[24px] border border-white/8 bg-white/4 p-3 shadow-inner md:min-w-[280px]">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Lọc theo ngày</p>
              <button
                type="button"
                onClick={() => setSelectedDate(today)}
                disabled={selectedDate === today}
                className="rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-100 transition hover:border-cyan-300 hover:bg-cyan-300/16 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Hôm nay
              </button>
            </div>
            <input
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              className="w-full rounded-2xl border border-white/10 bg-[rgba(12,14,24,0.82)] px-4 py-3 text-sm outline-none transition focus:border-cyan-300"
            />
          </div>
        </section>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-4">
            <section className="glass-card rounded-[32px] border-fuchsia-300/10 bg-[linear-gradient(180deg,rgba(20,14,28,0.92),rgba(10,10,16,0.95))] p-6 md:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--text-secondary)]">Mục tiêu calories ngày</p>
              <div className="mt-5 flex items-baseline gap-2">
                <span className="text-5xl font-extrabold tracking-tight text-[#ff7ef6] [text-shadow:0_0_12px_rgba(254,0,254,0.35)]">{totals.consumed.toLocaleString('en-US')}</span>
                <span className="text-sm text-[var(--text-secondary)]">/ {calorieTarget.toLocaleString('en-US')} kcal</span>
              </div>
              <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-white/8">
                <div className="h-full rounded-full bg-gradient-to-r from-fuchsia-300 to-fuchsia-500 shadow-[0_0_14px_rgba(254,0,254,0.45)]" style={{ width: `${calorieProgress}%` }} />
              </div>
              <div className="mt-3 flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">
                <span>Đã nạp</span>
                <span>Đạt {calorieProgress}%</span>
              </div>
            </section>

            <section className="glass-card rounded-[32px] bg-[linear-gradient(180deg,rgba(16,18,24,0.92),rgba(10,10,16,0.95))] p-6 md:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--text-secondary)]">Tỷ lệ macros</p>
              <div className="relative mt-6 flex justify-center py-4">
                <svg className="h-52 w-52 -rotate-90" viewBox="0 0 220 220">
                  <circle cx="110" cy="110" r="82" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="16" />
                  <circle cx="110" cy="110" r="82" fill="none" stroke="#00f0ff" strokeDasharray="515" strokeDashoffset="160" strokeLinecap="round" strokeWidth="16" />
                  <circle cx="110" cy="110" r="82" fill="none" stroke="#00f985" strokeDasharray="515" strokeDashoffset="360" strokeLinecap="round" strokeWidth="16" />
                  <circle cx="110" cy="110" r="82" fill="none" stroke="#e5e2e3" strokeDasharray="515" strokeDashoffset="458" strokeLinecap="round" strokeOpacity="0.55" strokeWidth="16" />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-extrabold">{nutritionTargets ? 'Mục tiêu' : 'Hằng ngày'}</span>
                  <span className="mt-1 text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">{nutritionTargets ? 'Hồ sơ cơ thể' : 'Theo dõi'}</span>
                </div>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <MealMacroStat label="Đạm" value={`${macroConsumed.protein} / ${macroTargets.protein}`} accent="text-cyan-300" />
                <MealMacroStat label="Tinh bột" value={`${macroConsumed.carbs} / ${macroTargets.carbs}`} accent="text-emerald-300" bordered />
                <MealMacroStat label="Chất béo" value={`${macroConsumed.fats} / ${macroTargets.fats}`} accent="text-white" />
              </div>
            </section>

            <section className="glass-card rounded-[32px] bg-[linear-gradient(180deg,rgba(16,18,24,0.92),rgba(10,10,16,0.95))] p-6 md:p-8">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--text-secondary)]">Nước uống</p>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-cyan-300">{viewData.meals.hydration.current.toFixed(1)}</span>
                    <span className="text-sm text-[var(--text-secondary)]">/ {hydrationTarget.toFixed(1)} L</span>
                  </div>
                </div>
                <div className="flex gap-1.5">
                  {[1, 0.8, 0.6, 0.4, 0.15].map((opacity, index) => (
                    <div key={index} className="h-10 w-1.5 rounded-full bg-cyan-300" style={{ opacity, boxShadow: index === 0 ? '0 0 10px rgba(0,240,255,0.55)' : undefined }} />
                  ))}
                </div>
              </div>
            </section>
          </div>

          <div className="space-y-6 lg:col-span-8">
            <section className="glass-card rounded-[28px] bg-[linear-gradient(180deg,rgba(16,18,24,0.92),rgba(10,10,16,0.95))] p-5 md:p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Ghi nhận bữa ăn</p>
                  <p className="mt-2 text-sm text-[var(--text-secondary)]">Scan đã được bỏ. Khi tạo meal, học viên có thể đính kèm ảnh món ăn để PT xem và ước lượng tương đối theo từng bữa.</p>
                </div>
                {canCreateMeals ? (
                  <button type="button" onClick={openCreateModal} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-cyan-300/30 bg-cyan-300/10 px-5 py-3 text-sm font-semibold text-cyan-100 transition hover:border-cyan-300 hover:bg-cyan-300/16">
                    <Plus className="h-4 w-4" />
                    Tạo meal cho {getMealTypeLabel(selectedMealType).toLowerCase()}
                  </button>
                ) : canManageMeals ? <p className="text-sm text-[var(--text-secondary)]">Chọn học viên ở màn Học viên để PT thêm meal.</p> : null}
              </div>
            </section>

            <div className="scrollbar-hidden flex gap-4 overflow-x-auto pb-1">
              {mealTabs.map((tab) => (
                <button key={tab.value} type="button" onClick={() => setSelectedMealType(tab.value)} className={`flex shrink-0 items-center gap-2 rounded-[22px] border px-5 py-4 text-sm font-semibold transition ${selectedMealType === tab.value ? 'glass-card border-b-2 border-b-fuchsia-300 text-fuchsia-200' : 'glass-card border-transparent text-[var(--text-secondary)] hover:border-white/10 hover:text-white'}`}>
                  <UtensilsCrossed className="h-4 w-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {mealsQuery.isLoading ? <div className="glass-card rounded-[26px] p-5 text-sm text-[var(--text-secondary)]">Đang tải bữa ăn ngày {formatSelectedDate(selectedDate)}...</div> : null}
              {mealsQuery.error ? <div className="glass-card rounded-[26px] p-5 text-sm text-rose-200">{getApiErrorMessage(mealsQuery.error)}</div> : null}

              {mealCards.map((item, index) => (
                <article key={item.id ?? `${item.title}-${index}`} className="group glass-card rounded-[26px] bg-[linear-gradient(180deg,rgba(16,18,24,0.92),rgba(10,10,16,0.95))] p-4 md:p-5">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="flex min-w-0 items-start gap-4 md:gap-5">
                      <div className="h-18 w-18 shrink-0 overflow-hidden rounded-2xl border border-white/8 bg-white/4 md:h-20 md:w-20">
                        <img alt={item.title} className="h-full w-full object-cover" src={toPhotoSrc(item.photoUrl) ?? fallbackMealImage(index)} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-[var(--text-primary)]">{item.title}</h3>
                        <p className="mt-1 text-sm text-[var(--text-secondary)]">{item.subtitle}</p>
                        {item.photoUrl ? <p className="mt-2 text-[10px] font-bold uppercase tracking-[0.24em] text-cyan-200">Có ảnh đính kèm để PT xem</p> : null}
                        {item.note ? <p className="mt-2 text-sm leading-6 text-[var(--text-secondary)]">{item.note}</p> : null}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 md:justify-end md:gap-8">
                      <div className="hidden gap-5 md:flex">
                        <MealNutrientMini label="P" value={item.protein} />
                        <MealNutrientMini label="C" value={item.carbs} />
                        <MealNutrientMini label="F" value={item.fats} />
                      </div>
                      <div className="text-right">
                        <p className="text-3xl font-extrabold leading-none text-[#ff7ef6] [text-shadow:0_0_12px_rgba(254,0,254,0.35)]">{item.kcal}</p>
                        <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">KCAL</p>
                      </div>
                      <button type="button" onClick={() => { if (item.id && canCreateMeals) { deleteMealMutation.mutate(item.id) } }} disabled={!item.id || !canCreateMeals || deleteMealMutation.isPending} className="text-[var(--text-secondary)] opacity-100 transition hover:text-rose-300 disabled:cursor-not-allowed disabled:opacity-40 md:opacity-0 md:group-hover:opacity-100">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3 md:hidden">
                    <MealNutrientMini label="P" value={item.protein} compact />
                    <MealNutrientMini label="C" value={item.carbs} compact />
                    <MealNutrientMini label="F" value={item.fats} compact />
                  </div>
                </article>
              ))}

              {!mealsQuery.isLoading && mealCards.length === 0 ? (
                <div className="glass-card rounded-[26px] border border-dashed border-white/10 p-6 text-sm text-[var(--text-secondary)]">
                  Chưa có dữ liệu cho {getMealTypeLabel(selectedMealType).toLowerCase()} ngày {formatSelectedDate(selectedDate)}. {canCreateMeals ? 'Hãy tạo meal đầu tiên và đính kèm ảnh nếu muốn PT xem nhanh.' : 'Học viên này chưa ghi meal cho khung giờ này.'}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {canCreateMeals ? (
          <button type="button" onClick={openCreateModal} className="fixed bottom-10 right-10 z-30 hidden h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-cyan-300 to-fuchsia-500 text-slate-950 shadow-[0_20px_40px_rgba(0,0,0,0.35)] transition hover:scale-110 active:scale-95 lg:flex">
            <Plus className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      {isCreateModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/70 px-4 py-6 backdrop-blur-sm md:items-center">
          <div className="glass-card w-full max-w-4xl rounded-[32px] border border-white/10 bg-[rgba(10,12,20,0.94)] p-5 md:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Tạo meal theo từng bữa</p>
                <h2 className="mt-2 text-2xl font-extrabold text-[var(--text-primary)]">{getMealTypeLabel(draft.mealType)}</h2>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">Nhập món ăn thực tế và đính ảnh nếu muốn PT xem, kiểm tra tương đối khẩu phần.</p>
              </div>
              <button type="button" onClick={() => setIsCreateModalOpen(false)} className="rounded-2xl border border-white/10 p-3 text-[var(--text-secondary)] transition hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-12">
              <section className="space-y-4 lg:col-span-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Bữa ăn</p>
                  <div className="mt-3 grid gap-2">
                    {mealTabs.map((tab) => (
                      <button key={tab.value} type="button" onClick={() => setDraft((current) => ({ ...current, mealType: tab.value }))} className={`rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${draft.mealType === tab.value ? 'border-fuchsia-300 bg-fuchsia-300/10 text-fuchsia-100' : 'border-white/10 bg-white/4 text-[var(--text-secondary)] hover:text-white'}`}>
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Ngày</p>
                  <input type="date" value={draft.date} disabled className="mt-3 w-full rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm text-[var(--text-secondary)] outline-none" />
                  <p className="mt-2 text-xs text-[var(--text-muted)]">Meal sẽ được lưu theo ngày đang chọn ở lịch bên ngoài.</p>
                </div>

                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--text-muted)]">Ảnh món ăn</p>
                  <label className="mt-3 flex cursor-pointer flex-col items-center gap-2 rounded-[24px] border border-dashed border-white/12 bg-white/4 px-4 py-8 text-center transition hover:border-cyan-300/40 hover:bg-cyan-300/5">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">{draft.photo ? draft.photo.name : 'Tải ảnh bữa ăn lên'}</span>
                    <span className="text-xs text-[var(--text-secondary)]">JPG, PNG, WEBP. Dùng để PT xem và ước lượng tương đối khẩu phần.</span>
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => setDraft((current) => ({ ...current, photo: event.target.files?.[0] ?? null }))} className="hidden" />
                  </label>
                </div>
              </section>

              <section className="space-y-4 lg:col-span-8">
                <label className="block">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--text-muted)]">Ghi chú cho bữa ăn</p>
                  <textarea
                    value={draft.note}
                    onChange={(event) => setDraft((current) => ({ ...current, note: event.target.value }))}
                    placeholder="Ví dụ: Ăn ngoài, ước lượng bằng mắt, nhờ PT check khẩu phần giúp."
                    rows={3}
                    className="mt-2 w-full rounded-[24px] border border-white/10 bg-[rgba(12,14,24,0.82)] px-4 py-3 text-sm outline-none transition focus:border-cyan-300"
                  />
                </label>

                <div className="max-h-[440px] space-y-4 overflow-y-auto pr-2">
                  {draft.foods.map((food, index) => (
                    <div key={index} className="rounded-[24px] border border-white/10 bg-white/4 p-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-bold uppercase tracking-[0.2em] text-cyan-200">Món {index + 1}</p>
                        {draft.foods.length > 1 ? (
                          <button type="button" onClick={() => setDraft((current) => ({ ...current, foods: current.foods.filter((_, itemIndex) => itemIndex !== index) }))} className="text-xs font-semibold text-rose-200 transition hover:text-rose-100">
                            Xóa món
                          </button>
                        ) : null}
                      </div>
                      <div className="mt-4 grid gap-3 md:grid-cols-2">
                        <MealInput label="Tên món" value={food.name} onChange={(value) => updateDraftFood(setDraft, index, 'name', value)} placeholder="Ví dụ: Cơm gà áp chảo" />
                        <MealInput label="Khẩu phần" value={food.servingSize} onChange={(value) => updateDraftFood(setDraft, index, 'servingSize', value)} placeholder="150g, 1 tô, 1 phần" />
                        <MealInput label="Calories" value={food.calories} onChange={(value) => updateDraftFood(setDraft, index, 'calories', value)} placeholder="520" type="number" />
                        <MealInput label="Protein" value={food.protein} onChange={(value) => updateDraftFood(setDraft, index, 'protein', value)} placeholder="35" type="number" />
                        <MealInput label="Carbs" value={food.carbs} onChange={(value) => updateDraftFood(setDraft, index, 'carbs', value)} placeholder="48" type="number" />
                        <MealInput label="Fat" value={food.fat} onChange={(value) => updateDraftFood(setDraft, index, 'fat', value)} placeholder="14" type="number" />
                      </div>
                    </div>
                  ))}
                </div>

                <button type="button" onClick={() => setDraft((current) => ({ ...current, foods: [...current.foods, createEmptyFoodDraft()] }))} className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/4 px-4 py-3 text-sm font-semibold text-[var(--text-secondary)] transition hover:border-cyan-300/30 hover:text-white">
                  <Plus className="h-4 w-4" />
                  Thêm món vào bữa này
                </button>

                {draftError ? <p className="text-sm text-rose-200">{draftError}</p> : null}
                {createMealMutation.error ? <p className="text-sm text-rose-200">{getApiErrorMessage(createMealMutation.error)}</p> : null}

                <div className="flex flex-col gap-3 pt-2 md:flex-row md:justify-end">
                  <button type="button" onClick={() => setIsCreateModalOpen(false)} className="rounded-2xl border border-white/10 px-5 py-3 text-sm font-semibold text-[var(--text-secondary)] transition hover:text-white">
                    Hủy
                  </button>
                  <button type="button" onClick={handleCreateMeal} disabled={createMealMutation.isPending} className="neon-button rounded-2xl px-6 py-3 text-sm font-extrabold uppercase tracking-[0.24em] text-slate-950 transition hover:brightness-105 disabled:opacity-60">
                    {createMealMutation.isPending ? 'Đang lưu meal...' : 'Lưu meal'}
                  </button>
                </div>
              </section>
            </div>
          </div>
        </div>
      ) : null}
    </>
  )
}

function MealInput({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; type?: 'text' | 'number' }) {
  return (
    <label className="block">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-[var(--text-muted)]">{label}</p>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="mt-2 w-full rounded-2xl border border-white/10 bg-[rgba(12,14,24,0.82)] px-4 py-3 text-sm outline-none transition focus:border-cyan-300" />
    </label>
  )
}

function getMealCards(realMeals: MealLog[] | null, selectedMealType: string, fallbackItems: MealCard[]): MealCard[] {
  if (!realMeals) {
    return fallbackItems
  }

  return realMeals
    .filter((meal) => normalizeMealType(meal.mealType) === selectedMealType)
    .map((meal) => ({
      id: meal.id,
      title: meal.foods[0]?.name ?? getMealTypeLabel(selectedMealType),
      subtitle: `${formatMealTime(meal.createdAt)} • ${meal.foods.length > 1 ? `${meal.foods.length} món` : meal.foods[0]?.servingSize ?? '1 món'}`,
      note: meal.note,
      protein: `${Math.round(meal.protein ?? 0)}g`,
      carbs: `${Math.round(meal.carbs ?? 0)}g`,
      fats: `${Math.round(meal.fat ?? 0)}g`,
      kcal: String(Math.round(meal.totalCalories)),
      photoUrl: meal.photoUrl,
    }))
}

function createEmptyMealDraft(date: string, mealType: (typeof mealTabs)[number]['value']): MealDraft {
  return {
    date,
    mealType,
    note: '',
    foods: [createEmptyFoodDraft()],
    photo: null,
  }
}

function createEmptyFoodDraft(): MealDraftFood {
  return {
    name: '',
    servingSize: '',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
  }
}

function updateDraftFood(
  setDraft: Dispatch<SetStateAction<MealDraft>>,
  index: number,
  field: keyof MealDraftFood,
  value: string,
) {
  setDraft((current) => ({
    ...current,
    foods: current.foods.map((food, foodIndex) => (foodIndex === index ? { ...food, [field]: value } : food)),
  }))
}

function validateDraft(draft: MealDraft) {
  if (!draft.date) {
    return 'Ngày của meal là bắt buộc.'
  }

  for (const [index, food] of draft.foods.entries()) {
    if (!food.name.trim()) {
      return `Món ${index + 1} đang thiếu tên món.`
    }

    if (!food.calories || Number(food.calories) <= 0) {
      return `Món ${index + 1} cần calories hợp lệ.`
    }
  }

  return null
}

function getMealTypeLabel(value: string) {
  return mealTabs.find((tab) => tab.value === value)?.label ?? 'Bữa ăn'
}

function normalizeMealType(value: string) {
  const normalized = value.trim().toLowerCase()

  switch (normalized) {
    case 'breakfast':
    case 'bua sang':
      return 'breakfast'
    case 'lunch':
    case 'bua trua':
      return 'lunch'
    case 'dinner':
    case 'bua toi':
      return 'dinner'
    case 'snack':
    case 'an phu':
      return 'snack'
    default:
      return normalized
  }
}

function parseMacroValue(value: string) {
  const parsed = Number.parseFloat(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function toPhotoSrc(photoUrl?: string | null) {
  if (!photoUrl) {
    return null
  }

  if (photoUrl.startsWith('http://') || photoUrl.startsWith('https://')) {
    return photoUrl
  }

  return `${env.apiBaseUrl.replace(/\/api$/, '')}${photoUrl}`
}

function fallbackMealImage(index: number) {
  const images = [
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCZZ0zYRlC-Ypg4IAgEwxtpF0I0j1_0q8cDF5nGjEtqTRGOM0AyhaWeeklsVRZBREIsvwgjd7desCbFXFr4otI4claATB9Fu2Uqr3M141-mlVWZ2uVvXVYASrhWFxVN1WBLDeO9vWhfitcbradC7paxPBxHrJzcsA_0DyrTpXAuClZH0XqjhbqVS0_6WvPvXTvW-YIZwwMaxKp4YGvd0tyMPOnqKZRXqgtphi-cM40lrydrpcKLD5Ja_f029zuyi4HzNdZlzbDvub6Q',
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAWyjuykKTM0knbafuMRZpgDfwHfLUnfp-k6bFTyI3Ln-Ok51Ti2nokDb0yOPIwySnFBQy2tjkhGy2JxXzBE-SrUUUMVFPqghlmuwvuL2MgqgCe9W1QfhoxUBkPYStqCGyI8CNeTbAalbgvK2dtiZ0_v8Chx1HkKkr3szGewEp_XjoSS0jst-zZSh6_MoxZVM8DEBulyOCuE1FmNRvbUlRQbdjL5b1F6qVS3pXh7VEU12-9kWDDRxs0BpLoezS3rM-iQrvdDRJfTdYu',
  ]

  return images[index % images.length]
}

function formatSelectedDate(value: string) {
  const date = new Date(`${value}T00:00:00`)

  if (Number.isNaN(date.getTime())) {
    return value
  }

  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

function formatMealTime(value: string) {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return 'Vừa lưu'
  }

  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getGoalLabel(value: 'lose' | 'maintain' | 'gain') {
  switch (value) {
    case 'lose':
      return 'giảm cân'
    case 'gain':
      return 'tăng cân'
    default:
      return 'giữ cân'
  }
}

function getApiErrorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'response' in error) {
    const response = (error as { response?: { data?: { message?: unknown } } }).response
    const message = response?.data?.message

    if (Array.isArray(message)) {
      return message.join(', ')
    }

    if (typeof message === 'string') {
      return message
    }
  }

  return 'Đã có lỗi xảy ra. Vui lòng thử lại.'
}
