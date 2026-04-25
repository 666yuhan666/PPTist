<template>
  <ul class="menu-content" :class="{ 'sub-menu-content': isSubMenu }">
    <template v-for="(menu, index) in menus" :key="menu.text || index">
      <li
        v-if="!menu.hide"
        class="menu-item"
        @click.stop="handleClickMenuItem(menu)"
        @mouseenter="handleMenuEnter(menu, index, $event)"
        @mouseleave="handleMenuLeave"
        :class="{'divider': menu.divider, 'disable': menu.disable}"
      >
        <div 
          class="menu-item-content" 
          :class="{
            'has-children': menu.children,
            'has-handler': menu.handler,
          }" 
          v-if="!menu.divider"
        >
          <span class="text">{{menu.text}}</span>
          <span class="sub-text" v-if="menu.subText && !menu.children">{{menu.subText}}</span>

          <div 
            v-if="menu.children && menu.children.length"
            class="sub-menu-wrapper"
            :class="{ 'sub-menu-visible': activeSubMenuIndex === index }"
            :style="getSubMenuStyle(index)"
            @mouseenter="handleSubMenuEnter"
            @mouseleave="handleSubMenuLeave"
          >
            <menu-content 
              class="sub-menu"
              :menus="menu.children" 
              :is-sub-menu="true"
              :handleClickMenuItem="handleClickMenuItem" 
            />
          </div>
        </div>
      </li>
    </template>
  </ul>
</template>

<script lang="ts" setup>
import { ref, type CSSProperties } from 'vue'
import type { ContextmenuItem } from './types'
import { 
  calculateMenuHeight, 
  calculateSubMenuPosition as calcSubMenuPos,
  getSubMenuStyle as getSubMenuStyleUtil,
  SUB_MENU_OFFSET,
  VIEWPORT_MARGIN,
  type Rect,
  type Viewport,
  type SubMenuPosition
} from './contextmenuUtils'

const props = withDefaults(defineProps<{
  menus: ContextmenuItem[]
  isSubMenu?: boolean
  handleClickMenuItem: (item: ContextmenuItem) => void
}>(), {
  isSubMenu: false,
})

const activeSubMenuIndex = ref<number | null>(null)
const subMenuPositions = ref<Map<number, SubMenuPosition>>(new Map())
const hideTimeout = ref<number | null>(null)

const HIDE_DELAY = 200
const SUB_MENU_WIDTH = 180

const getViewport = (): Viewport => ({
  width: window.innerWidth,
  height: window.innerHeight,
})

const getElementRect = (element: HTMLElement): Rect => {
  const rect = element.getBoundingClientRect()
  return {
    left: rect.left,
    right: rect.right,
    top: rect.top,
    bottom: rect.bottom,
    width: rect.width,
    height: rect.height,
  }
}

const clearHideTimeout = () => {
  if (hideTimeout.value) {
    clearTimeout(hideTimeout.value)
    hideTimeout.value = null
  }
}

const scheduleHide = () => {
  clearHideTimeout()
  hideTimeout.value = window.setTimeout(() => {
    activeSubMenuIndex.value = null
  }, HIDE_DELAY)
}

const handleMenuEnter = (menu: ContextmenuItem, index: number, event: MouseEvent) => {
  clearHideTimeout()

  if (menu.disable) return

  if (!menu.children || menu.children.length === 0) {
    activeSubMenuIndex.value = null
    return
  }

  const menuItem = event.currentTarget as HTMLElement
  const viewport = getViewport()
  const parentRect = getElementRect(menuItem)
  const subMenuHeight = calculateMenuHeight(menu.children)

  const position = calcSubMenuPos(
    parentRect,
    SUB_MENU_WIDTH,
    subMenuHeight,
    viewport,
    SUB_MENU_OFFSET,
    VIEWPORT_MARGIN
  )

  if (position) {
    subMenuPositions.value.set(index, position)
  }

  activeSubMenuIndex.value = index
}

const handleMenuLeave = () => {
  scheduleHide()
}

const handleSubMenuEnter = () => {
  clearHideTimeout()
}

const handleSubMenuLeave = () => {
  scheduleHide()
}

const getSubMenuStyle = (index: number): CSSProperties => {
  const position = subMenuPositions.value.get(index)
  if (!position) return {}

  const style = getSubMenuStyleUtil(position, SUB_MENU_OFFSET)
  const viewport = getViewport()
  const maxHeight = viewport.height - VIEWPORT_MARGIN * 2

  return {
    ...style,
    maxHeight: maxHeight + 'px',
  }
}
</script>

<style lang="scss" scoped>
$menuWidth: 180px;
$menuHeight: 30px;
$subMenuWidth: 180px;

.menu-content {
  width: $menuWidth;
  padding: 5px 0;
  background: #fff;
  border: 1px solid $borderColor;
  box-shadow: $boxShadow;
  border-radius: $borderRadius;
  list-style: none;
  margin: 0;
}

.menu-content.sub-menu-content {
  max-height: calc(100vh - 20px);
  overflow-y: auto;
  overflow-x: hidden;

  @include overflow-overlay();

  &::-webkit-scrollbar {
    width: 6px;
  }
  &::-webkit-scrollbar-thumb {
    background-color: rgba($color: #999, $alpha: 0.5);
    border-radius: 3px;
    &:hover {
      background-color: rgba($color: #666, $alpha: 0.7);
    }
  }
  &::-webkit-scrollbar-track {
    background-color: transparent;
  }
}

.menu-item {
  padding: 0 20px;
  color: #333;
  font-size: 12px;
  transition: all $transitionDelayFast;
  white-space: nowrap;
  height: $menuHeight;
  line-height: $menuHeight;
  background-color: #fff;
  cursor: pointer;
  position: relative;

  &:hover:not(.disable) {
    background-color: rgba($color: $themeColor, $alpha: .15);
  }

  &.divider {
    height: 1px;
    overflow: hidden;
    margin: 5px;
    background-color: #e5e5e5;
    line-height: 0;
    padding: 0;
  }

  &.disable {
    color: #b1b1b1;
    cursor: no-drop;
  }
}

.menu-item-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  position: relative;

  &.has-children::before {
    content: '';
    display: inline-block;
    width: 8px;
    height: 8px;
    border-width: 1px;
    border-style: solid;
    border-color: #666 #666 transparent transparent;
    position: absolute;
    right: 0;
    top: 50%;
    transform: translateY(-50%) rotate(45deg);
  }
  
  &.has-children.has-handler::after {
    content: '';
    display: inline-block;
    width: 1px;
    height: 24px;
    background-color: rgba($color: #fff, $alpha: .3);
    position: absolute;
    right: 18px;
    top: 3px;
    transform: scale(0);
    transition: transform $transitionDelayFast;
  }

  .sub-text {
    color: #666;
    opacity: 0.6;
  }

  .sub-menu-wrapper {
    position: absolute;
    top: 0;
    z-index: 10000;
    display: none;
    
    .sub-menu {
      width: $subMenuWidth;
    }
  }
  
  .sub-menu-wrapper.sub-menu-visible {
    display: block;
  }
}
</style>
