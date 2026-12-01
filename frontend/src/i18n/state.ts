import { useSyncExternalStore } from 'react'
import { zh } from './zh'

export type Language = 'en' | 'zh'
const KEY = 'student-simulator-language'
function initialLanguage(): Language {
  try {
    return localStorage.getItem(KEY) === 'zh' ? 'zh' : 'en'
  } catch {
    return 'en'
  }
}
let language: Language = initialLanguage()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export function useLanguage() {
  return useSyncExternalStore(
    subscribe,
    () => language,
    () => 'en' as Language,
  )
}
export function setLanguage(next: Language) {
  language = next
  try {
    localStorage.setItem(KEY, next)
  } catch {
    /* Language still works without storage. */
  }
  document.documentElement.lang = next === 'zh' ? 'zh-CN' : 'en'
  document.title = next === 'zh' ? '留学生模拟器' : 'International Student Simulator'
  listeners.forEach((listener) => listener())
}

// Translate only at render boundaries, never in saved results, API payloads, or game rules.
export function translate<T>(value: T): T {
  if (language !== 'zh' || typeof value !== 'string') return value
  const key = value.trim().replace(/\s+/g, ' ')
  let result = Object.prototype.hasOwnProperty.call(zh, value)
    ? zh[value]
    : Object.prototype.hasOwnProperty.call(zh, key)
      ? zh[key]
      : undefined
  if (result === undefined) {
    if (/^Quarter \d+$/.test(key)) result = key.replace(/^Quarter (\d+)$/, '第 $1 季度')
    else if (/^Graduation in \d+ quarters?$/.test(key))
      result = key.replace(/^Graduation in (\d+) quarters?$/, '距离毕业还有 $1 个季度')
    else if (key.startsWith('Remove ')) result = '移除：' + translate(key.slice(7))
    else if (key.startsWith('Select ')) result = '选择' + translate(key.slice(7))
    else if (key.endsWith(' Achievements')) result = translate(key.slice(0, -13)) + '成就'
    else if (/^Your living allowance for this quarter: Wealth \+\d+$/.test(key))
      result = key.replace(
        /^Your living allowance for this quarter: Wealth \+/,
        '本季度生活费：财富 +',
      )
  }
  if (result === undefined) return value
  return (value.match(/^\s*/)?.[0] + result + value.match(/\s*$/)?.[0]) as T
}
