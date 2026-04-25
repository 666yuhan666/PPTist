import type { ContextmenuItem } from './types'

export const MENU_WIDTH = 180
export const MENU_HEIGHT = 30
export const DIVIDER_HEIGHT = 11
export const PADDING = 5
export const VIEWPORT_MARGIN = 10
export const SUB_MENU_OFFSET = 4

export interface Position {
  left: number
  top: number
}

export interface SubMenuPosition {
  direction: 'left' | 'right'
  top: number
}

export interface Rect {
  left: number
  right: number
  top: number
  bottom: number
  width: number
  height: number
}

export interface Viewport {
  width: number
  height: number
}

export const calculateMenuHeight = (
  menus: ContextmenuItem[],
  menuHeight: number = MENU_HEIGHT,
  dividerHeight: number = DIVIDER_HEIGHT,
  padding: number = PADDING
): number => {
  const menuCount = menus.filter(menu => !(menu.divider || menu.hide)).length
  const dividerCount = menus.filter(menu => menu.divider).length
  return menuCount * menuHeight + dividerCount * dividerHeight + padding * 2
}

export const calculateMenuPosition = (
  mouseX: number,
  mouseY: number,
  menuWidth: number,
  menuHeight: number,
  viewport: Viewport,
  margin: number = VIEWPORT_MARGIN
): Position => {
  let left = mouseX
  let top = mouseY

  if (mouseX + menuWidth > viewport.width - margin) {
    left = Math.max(margin, mouseX - menuWidth)
  }

  if (mouseY + menuHeight > viewport.height - margin) {
    top = Math.max(margin, mouseY - menuHeight)
  }

  if (left < margin) left = margin
  if (top < margin) top = margin

  return { left, top }
}

export const calculateSubMenuPosition = (
  parentRect: Rect,
  subMenuWidth: number,
  subMenuHeight: number,
  viewport: Viewport,
  offset: number = SUB_MENU_OFFSET,
  margin: number = VIEWPORT_MARGIN,
  defaultTop: number = -6
): SubMenuPosition | null => {
  let direction: 'left' | 'right' = 'right'

  if (parentRect.right + subMenuWidth + offset > viewport.width - margin) {
    if (parentRect.left - subMenuWidth - offset >= margin) {
      direction = 'left'
    }
  }

  let top = defaultTop

  const subMenuBottom = parentRect.top + top + subMenuHeight
  if (subMenuBottom > viewport.height - margin) {
    const availableTop = viewport.height - margin - subMenuHeight
    top = Math.max(margin - parentRect.top, availableTop - parentRect.top)
  }

  if (parentRect.top + top < margin) {
    top = margin - parentRect.top
  }

  return { direction, top }
}

export const getSubMenuStyle = (
  position: SubMenuPosition,
  offset: number = SUB_MENU_OFFSET
): Record<string, string> => {
  const style: Record<string, string> = {
    top: position.top + 'px',
  }

  if (position.direction === 'left') {
    style.right = '100%'
    style.left = 'auto'
    style.marginRight = offset + 'px'
    style.marginLeft = '0'
  } else {
    style.left = '100%'
    style.right = 'auto'
    style.marginLeft = offset + 'px'
    style.marginRight = '0'
  }

  return style
}
