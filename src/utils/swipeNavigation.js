export const SWIPE_DIRECTION_STORAGE_KEY = 'swipeDirection'

export function getDefaultSwipeDirection() {
  return window.matchMedia?.('(pointer: fine) and (hover: hover)').matches ? 'vertical' : 'horizontal'
}

export function getSavedSwipeDirection() {
  const saved = localStorage.getItem(SWIPE_DIRECTION_STORAGE_KEY)
  return saved === 'horizontal' || saved === 'vertical' ? saved : getDefaultSwipeDirection()
}
