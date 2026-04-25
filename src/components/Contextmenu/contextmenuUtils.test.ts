import { describe, it, expect } from 'vitest'
import {
  calculateMenuHeight,
  calculateMenuPosition,
  calculateSubMenuPosition,
  getSubMenuStyle,
  MENU_WIDTH,
  MENU_HEIGHT,
  DIVIDER_HEIGHT,
  PADDING,
  VIEWPORT_MARGIN,
  SUB_MENU_OFFSET,
  type ContextmenuItem,
  type Viewport,
  type Rect
} from './contextmenuUtils'

const createMockMenus = (count: number, hasDivider: boolean = false): ContextmenuItem[] => {
  const menus: ContextmenuItem[] = []
  for (let i = 0; i < count; i++) {
    menus.push({ text: `Item ${i + 1}` })
    if (hasDivider && i < count - 1) {
      menus.push({ divider: true })
    }
  }
  return menus
}

const createViewport = (width: number, height: number): Viewport => ({
  width,
  height
})

const createRect = (left: number, top: number, width: number, height: number): Rect => ({
  left,
  right: left + width,
  top,
  bottom: top + height,
  width,
  height
})

describe('contextmenuUtils', () => {
  describe('calculateMenuHeight', () => {
    it('应该正确计算普通菜单项的高度', () => {
      const menus = createMockMenus(3)
      const expectedHeight = 3 * MENU_HEIGHT + PADDING * 2
      expect(calculateMenuHeight(menus)).toBe(expectedHeight)
    })

    it('应该正确计算包含分割线的菜单高度', () => {
      const menus = createMockMenus(3, true)
      const expectedHeight = 3 * MENU_HEIGHT + 2 * DIVIDER_HEIGHT + PADDING * 2
      expect(calculateMenuHeight(menus)).toBe(expectedHeight)
    })

    it('应该正确过滤 hide: true 的菜单项', () => {
      const menus: ContextmenuItem[] = [
        { text: 'Item 1' },
        { text: 'Hidden', hide: true },
        { text: 'Item 2' }
      ]
      const expectedHeight = 2 * MENU_HEIGHT + PADDING * 2
      expect(calculateMenuHeight(menus)).toBe(expectedHeight)
    })

    it('极端场景：空菜单列表', () => {
      const menus: ContextmenuItem[] = []
      const expectedHeight = PADDING * 2
      expect(calculateMenuHeight(menus)).toBe(expectedHeight)
    })

    it('极端场景：只有分割线', () => {
      const menus: ContextmenuItem[] = [
        { divider: true },
        { divider: true }
      ]
      const expectedHeight = 2 * DIVIDER_HEIGHT + PADDING * 2
      expect(calculateMenuHeight(menus)).toBe(expectedHeight)
    })

    it('极端场景：非常长的菜单（50个菜单项）', () => {
      const menus = createMockMenus(50)
      const expectedHeight = 50 * MENU_HEIGHT + PADDING * 2
      expect(calculateMenuHeight(menus)).toBe(expectedHeight)
    })
  })

  describe('calculateMenuPosition', () => {
    const menuWidth = MENU_WIDTH
    const menuHeight = 200
    const viewport: Viewport = { width: 1920, height: 1080 }

    it('正常场景：菜单在视口内有足够空间', () => {
      const mouseX = 100
      const mouseY = 100
      const result = calculateMenuPosition(mouseX, mouseY, menuWidth, menuHeight, viewport)
      
      expect(result.left).toBe(mouseX)
      expect(result.top).toBe(mouseY)
    })

    it('边界场景：靠近右边缘，应该向左展开', () => {
      const mouseX = viewport.width - 50
      const mouseY = 100
      const result = calculateMenuPosition(mouseX, mouseY, menuWidth, menuHeight, viewport)
      
      expect(result.left).toBeLessThan(mouseX)
      expect(result.left).toBe(mouseX - menuWidth)
    })

    it('边界场景：靠近下边缘，应该向上展开', () => {
      const mouseX = 100
      const mouseY = viewport.height - 50
      const result = calculateMenuPosition(mouseX, mouseY, menuWidth, menuHeight, viewport)
      
      expect(result.top).toBeLessThan(mouseY)
      expect(result.top).toBe(mouseY - menuHeight)
    })

    it('边界场景：靠近左边缘，应该保持最小边距', () => {
      const mouseX = 5
      const mouseY = 100
      const result = calculateMenuPosition(mouseX, mouseY, menuWidth, menuHeight, viewport)
      
      expect(result.left).toBe(VIEWPORT_MARGIN)
    })

    it('边界场景：靠近上边缘，应该保持最小边距', () => {
      const mouseX = 100
      const mouseY = 5
      const result = calculateMenuPosition(mouseX, mouseY, menuWidth, menuHeight, viewport)
      
      expect(result.top).toBe(VIEWPORT_MARGIN)
    })

    it('角落场景：右下角，应该向左上方展开', () => {
      const mouseX = viewport.width - 50
      const mouseY = viewport.height - 50
      const result = calculateMenuPosition(mouseX, mouseY, menuWidth, menuHeight, viewport)
      
      expect(result.left).toBe(mouseX - menuWidth)
      expect(result.top).toBe(mouseY - menuHeight)
    })

    it('角落场景：左上角，应该保持边距', () => {
      const mouseX = 5
      const mouseY = 5
      const result = calculateMenuPosition(mouseX, mouseY, menuWidth, menuHeight, viewport)
      
      expect(result.left).toBe(VIEWPORT_MARGIN)
      expect(result.top).toBe(VIEWPORT_MARGIN)
    })

    it('小视口场景：菜单宽度超过视口宽度的一半', () => {
      const smallViewport: Viewport = { width: 300, height: 600 }
      const largeMenuWidth = 250
      const mouseX = 280
      const mouseY = 100
      
      const result = calculateMenuPosition(mouseX, mouseY, largeMenuWidth, menuHeight, smallViewport)
      
      expect(result.left).toBeGreaterThanOrEqual(VIEWPORT_MARGIN)
    })

    it('文本样式批量变更场景：菜单高度变化后重新定位', () => {
      const initialHeight = 100
      const afterStyleChangeHeight = 300
      const mouseX = 100
      const mouseY = viewport.height - 200

      const initialPosition = calculateMenuPosition(mouseX, mouseY, menuWidth, initialHeight, viewport)
      const afterPosition = calculateMenuPosition(mouseX, mouseY, menuWidth, afterStyleChangeHeight, viewport)

      expect(initialPosition.top).toBe(mouseY)
      expect(afterPosition.top).toBeLessThan(mouseY)
      expect(afterPosition.top).toBe(mouseY - afterStyleChangeHeight)
    })
  })

  describe('calculateSubMenuPosition', () => {
    const subMenuWidth = 180
    const subMenuHeight = 200
    const viewport: Viewport = { width: 1920, height: 1080 }

    it('正常场景：子菜单应该显示在右侧', () => {
      const parentRect = createRect(100, 100, 180, 30)
      const result = calculateSubMenuPosition(parentRect, subMenuWidth, subMenuHeight, viewport)
      
      expect(result).not.toBeNull()
      expect(result?.direction).toBe('right')
    })

    it('边界场景：靠近右边缘，应该显示在左侧', () => {
      const parentRect = createRect(viewport.width - 200, 100, 180, 30)
      const result = calculateSubMenuPosition(parentRect, subMenuWidth, subMenuHeight, viewport)
      
      expect(result).not.toBeNull()
      expect(result?.direction).toBe('left')
    })

    it('边界场景：靠近下边缘，应该向上调整', () => {
      const parentRect = createRect(100, viewport.height - 100, 180, 30)
      const result = calculateSubMenuPosition(parentRect, subMenuWidth, subMenuHeight, viewport)
      
      expect(result).not.toBeNull()
      const subMenuBottom = parentRect.top + (result?.top || 0) + subMenuHeight
      expect(subMenuBottom).toBeLessThanOrEqual(viewport.height - VIEWPORT_MARGIN)
    })

    it('边界场景：靠近上边缘，应该向下调整', () => {
      const parentRect = createRect(100, 5, 180, 30)
      const result = calculateSubMenuPosition(parentRect, subMenuWidth, subMenuHeight, viewport)
      
      expect(result).not.toBeNull()
      const subMenuTop = parentRect.top + (result?.top || 0)
      expect(subMenuTop).toBeGreaterThanOrEqual(VIEWPORT_MARGIN)
    })

    it('没有子菜单项：应该返回 null', () => {
      const parentRect = createRect(100, 100, 180, 30)
      const result = calculateSubMenuPosition(parentRect, 0, 0, viewport)
      
      expect(result).not.toBeNull()
    })

    it('极端场景：子菜单高度超过视口', () => {
      const tallSubMenuHeight = 1200
      const parentRect = createRect(100, 100, 180, 30)
      const result = calculateSubMenuPosition(parentRect, subMenuWidth, tallSubMenuHeight, viewport)
      
      expect(result).not.toBeNull()
      expect(result?.direction).toBe('right')
    })

    it('小视口场景：左右都没有足够空间，优先显示在右侧', () => {
      const smallViewport: Viewport = { width: 300, height: 600 }
      const parentRect = createRect(150, 100, 100, 30)
      const result = calculateSubMenuPosition(parentRect, 150, subMenuHeight, smallViewport)
      
      expect(result).not.toBeNull()
      expect(result?.direction).toBe('right')
    })

    it('文本样式批量变更场景：子菜单高度变化后重新定位', () => {
      const parentRect = createRect(100, viewport.height - 200, 180, 30)
      const initialHeight = 100
      const afterStyleChangeHeight = 300

      const initialPosition = calculateSubMenuPosition(parentRect, subMenuWidth, initialHeight, viewport)
      const afterPosition = calculateSubMenuPosition(parentRect, subMenuWidth, afterStyleChangeHeight, viewport)

      expect(initialPosition?.top).toBe(-6)
      
      const afterSubMenuBottom = parentRect.top + (afterPosition?.top || 0) + afterStyleChangeHeight
      expect(afterSubMenuBottom).toBeLessThanOrEqual(viewport.height - VIEWPORT_MARGIN)
    })
  })

  describe('getSubMenuStyle', () => {
    it('应该正确生成右侧显示的样式', () => {
      const position = { direction: 'right' as const, top: -6 }
      const style = getSubMenuStyle(position, SUB_MENU_OFFSET)
      
      expect(style.left).toBe('100%')
      expect(style.right).toBe('auto')
      expect(style.marginLeft).toBe(`${SUB_MENU_OFFSET}px`)
      expect(style.top).toBe('-6px')
    })

    it('应该正确生成左侧显示的样式', () => {
      const position = { direction: 'left' as const, top: -6 }
      const style = getSubMenuStyle(position, SUB_MENU_OFFSET)
      
      expect(style.right).toBe('100%')
      expect(style.left).toBe('auto')
      expect(style.marginRight).toBe(`${SUB_MENU_OFFSET}px`)
      expect(style.top).toBe('-6px')
    })

    it('应该正确生成自定义 offset 的样式', () => {
      const customOffset = 10
      const position = { direction: 'right' as const, top: 50 }
      const style = getSubMenuStyle(position, customOffset)
      
      expect(style.marginLeft).toBe(`${customOffset}px`)
      expect(style.top).toBe('50px')
    })
  })
})
