import type { SessionUser } from '@/lib/auth-storage'

type NutritionTargets = {
  calories: number
  protein: number
  carbs: number
  fats: number
  waterLiters: number
}

export function getNutritionTargets(user?: SessionUser | null): NutritionTargets | null {
  if (!user?.biologicalSex || !user?.goal || user.height == null || user.weight == null || user.age == null) {
    return null
  }

  const maleBmr = 10 * user.weight + 6.25 * user.height - 5 * user.age + 5
  const femaleBmr = 10 * user.weight + 6.25 * user.height - 5 * user.age - 161
  const bmr =
    user.biologicalSex === 'male'
      ? maleBmr
      : user.biologicalSex === 'female'
        ? femaleBmr
        : (maleBmr + femaleBmr) / 2

  const tdee = bmr * 1.4
  const calories = clampCalories(
    user.goal === 'lose' ? tdee - 300 : user.goal === 'gain' ? tdee + 300 : tdee,
  )
  const protein = Math.round(user.weight * 1.8)
  const fats = Math.round(user.weight * 0.8)
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fats * 9) / 4))
  const waterLiters = Number((user.weight * 0.035).toFixed(1))

  return {
    calories,
    protein,
    carbs,
    fats,
    waterLiters,
  }
}

function clampCalories(value: number) {
  return Math.max(1200, Math.round(value))
}
