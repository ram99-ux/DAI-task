export const STATUS_LABELS = {
  todo: 'To do',
  in_progress: 'In progress',
  done: 'Done'
}

export const PRIORITY_LABELS = {
  low: 'Low',
  medium: 'Medium',
  high: 'High'
}

export function formatDate(value) {
  if (!value) return '--'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '--'

  return date.toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  })
}

export function toDateInput(value) {
  if (!value) return ''
  return String(value).slice(0, 10)
}

export function todayInput() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return now.getFullYear() + '-' + month + '-' + day
}

export function isOverdue(task) {
  if (!task.dueDate) return false
  if (task.status === 'done') return false

  return toDateInput(task.dueDate) < todayInput()
}
