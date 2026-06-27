import axios from 'axios'

export function getApiErrorMessage(error: unknown) {
  if (axios.isAxiosError<{ message?: string[] }>(error)) {
    const apiMessage = error.response?.data?.message

    if (Array.isArray(apiMessage) && apiMessage.length > 0) {
      return apiMessage[0]
    }
  }

  return error instanceof Error ? error.message : 'Da co loi xay ra. Vui long thu lai.'
}
