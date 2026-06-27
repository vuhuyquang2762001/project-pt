import { type PTStudentFocus } from '@/features/pt/active-student-context'
import { type PTClient } from './types'

const ptClientFallbackAvatars = [
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCUJTymJwMhJ-yQ88lqu2iAsb_3KjBCzF4kmYL5tk08oMgcQlwjnbzUFzl3TgIXOxDOZC5MpnpPMarJaKHFHznp1bDkZ67LbJ15YlZXPYSvsrJ-aheUy6dcCn1dDuR6SC3tmRAbFkJuB0K3lcXbgktHSrBxx6Ag9z9SJGPUVaO3fgq3Ox0qVEabUAdCSVOqhOGXZjIW-CVpR7kbTyblfQ73HS86qxmmSs6KiVE7bRDpA9vO13UWkWpHUkhtohvK6dm7C-QvaH7SBb5U',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCBJLl2buZe3acMPLQUCOnj03gQGYCG19v2LxQbIFYNd8q8gtB_uXHYPa5f-Zf-2ie1-hzsM7x0hUV9YfXrdymrQOn9bZHQhVfsSjEIWXJTyKSGoLsaTuVp_OljbYKZge4JDorBRz439nsEV5BV9gWUEghNFvzPhAuZN_c-jX3Ti9slTyLzSw_c1bqmXYX2_8p2liv1aBweEZvG8hSj5cEkSd5Mm3YRGXG-3Fnm3xNcKeaT20cRYC0u61uszft4z-70XVhcmJjHYmqj',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuD8SA4JbioH0dqhhYB6fsQHpmb_KygeFmK69KD9_H9L3ZFSLCHqNHHY-6DZSGzHabVL_ApQH1CdAM8VJu38vqHgSUtlOipCG_-DZwFkBAxI0EyCuMdZbsV7ECqLFA26QseJ0ioigp4soA6Zt-jk0-D9xqfyYGQmOTN1ZbRUZYK-e8dqP_DZqP2OzSAHHfaNR3tKroY76zGq0g05KcvtYEHxh5A8iNCwlCMmco2-QG28vEOi7avSCBt4pxZdeybWpaJtvTWm16E3iYy8',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuA206Kijo1nQ9ratWS52dt9EQ4esZkb5MESK8tXf-U0dfFUMDbqYfzMwNZ2xF0Eult7lupuruvWxCM42kcIknL0OT-TReGyLDv2w4YriPE1fLmLz2OTCNb8WbMt8Ry3-5cz52Dec5Ni0jEQwDdwQ6kkSSJSCUCJ0kSP0khUtmdgrST14rYluI2I4mzrVfgcJKGmqMW_2uqYu-2MdqsEjxk6PM4uL-HNoMbSC6iKKV5HgcnzAH1mFHnK9XGqR_JFyHvvm89MY05Bf8Ir',
  'https://lh3.googleusercontent.com/aida-public/AB6AXuDc60ECTxiNmaAX8VDJswYHr04rdwRQN6t8KE6OIngO1vXISbEE2ZXYEj3GTp61goXzPw4uSJvOekADrKjT7T-cciroIv4LjhDRU1RiB9JYVT5tF_O4XrNtq6bgrCyJdFy9iLc01ZAcJW1XkvhnyxxCbJnfHfrJU86105nXN5yuSFtJMBz_9iQgli5JfC163e03rrRqnBFdSnzrJ8eqzVyRuT_tWVMhIsPQHOCTedsEF3APZVvshijGTyCoy2OhPLAP8JrFq2xMCqnC',
] as const

export function toActiveStudentFocus(client: PTClient): PTStudentFocus {
  return {
    clientId: client.client.id,
    name: client.client.name,
    email: client.client.email,
    avatar: client.client.avatar,
    status: client.status,
    startDate: client.startDate,
    lastActive: client.lastActive,
    disciplineScore: client.disciplineScore,
    streak: client.streak,
  }
}

export function getClientAvatar(client: PTClient) {
  if (client.client.avatar) {
    return client.client.avatar
  }

  return ptClientFallbackAvatars[client.client.id % ptClientFallbackAvatars.length]
}

export function getClientWeight(client: PTClient) {
  if (typeof client.client.weight === 'number') {
    return `${client.client.weight.toFixed(1)}kg`
  }

  const derivedWeight = 58 + ((client.client.id * 7 + client.streak) % 39) + client.disciplineScore / 100
  return `${derivedWeight.toFixed(1)}kg`
}

export function getClientSyncText(client: PTClient) {
  return client.lastActive ?? '2 phút trước'
}

export function getClientStatusLabel(client: PTClient, isFocused: boolean) {
  if (isFocused) {
    return 'Trạng thái: đang tập'
  }

  if (client.disciplineScore >= 90) {
    return `Hoạt động gần nhất: ${client.lastActive ?? '2 giờ trước'}`
  }

  if (client.disciplineScore < 70) {
    return 'Trạng thái: bỏ buổi tập'
  }

  return `Hoạt động gần nhất: ${client.lastActive ?? '4 giờ trước'}`
}

export function getClientStatusTone(client: PTClient) {
  if (client.disciplineScore >= 90) {
    return 'text-emerald-300'
  }

  if (client.disciplineScore < 70) {
    return 'text-rose-300'
  }

  return 'text-[var(--text-secondary)]'
}

export function getComparisonDotClass(client: PTClient) {
  if (client.disciplineScore >= 90) {
    return 'bg-emerald-400'
  }

  if (client.disciplineScore < 70) {
    return 'bg-rose-300'
  }

  return 'bg-white/60'
}

export function getTrainingLoadWidth(client: PTClient) {
  return Math.max(22, Math.min(96, Math.round(client.disciplineScore * 0.85 + client.streak * 1.2)))
}

export function getTrainingLoadBarClass(client: PTClient) {
  if (client.disciplineScore >= 90) {
    return 'bg-cyan-300 shadow-[0_0_8px_rgba(0,219,233,0.6)]'
  }

  if (client.disciplineScore < 70) {
    return 'bg-rose-300 shadow-[0_0_8px_rgba(251,113,133,0.35)]'
  }

  return 'bg-cyan-300/50'
}

export function getProgressText(client: PTClient) {
  const progressValue = ((client.disciplineScore - 75) / 10).toFixed(1)
  return `${Number(progressValue) >= 0 ? '+' : ''}${progressValue}%`
}

export function getProgressTone(client: PTClient) {
  return client.disciplineScore < 70 ? 'text-rose-300' : 'text-emerald-300'
}
