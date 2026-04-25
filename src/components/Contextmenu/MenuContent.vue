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

interface SubMenuPosition {
  direction: 'left' | 'right'
  top: number
}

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

const SUB_MENU_OFFSET = 4
const VIEWPORT_MARGIN = 10
const HIDE_DELAY = 200

const calculateSubMenuPosition = (menuItem: HTMLElement, menu: ContextmenuItem): SubMenuPosition | null => {
  if (!menu.children || menu.children.length === 0) return null

  const itemRect = menuItem.getBoundingClientRect()
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight

  const estimatedSubMenuWidth = 180
  const estimatedSubMenuHeight = calculateMenuHeight(menu.children)

  let direction: 'left' | 'right' = 'right'
  
  if (itemRect.right + estimatedSubMenuWidth + SUB_MENU_OFFSET > viewportWidth - VIEWPORT_MARGIN) {
    if (itemRect.left - estimatedSubMenuWidth - SUB_MENU_OFFSET >= VIEWPORT_MARGIN) {
      direction = 'left'
    }
  }

  let top = -6
  
  const subMenuBottom = itemRect.top + top + estimatedSubMenuHeight
  if (subMenuBottom > viewportHeight - VIEWPORT_MARGIN) {
    const availableTop = viewportHeight - VIEWPORT_MARGIN - estimatedSubMenuHeight
    top = Math.max(VIEWPORT_MARGIN - itemRect.top, availableTop - itemRect.top)
  }

  if (itemRect.top + top < VIEWPORT_MARGIN) {
    top = VIEWPORT_MARGIN - itemRect.top
  }

  return { direction, top }
}

const calculateMenuHeight = (menus: ContextmenuItem[]): number => {
  const MENU_HEIGHT = 30
  const DIVIDER_HEIGHT = 11
  const PADDING = 5
  
  const menuCount = menus.filter(menu => !(menu.divider || menu.hide)).length
  const dividerCount = menus.filter(menu => menu.divider).length
  return menuCount * MENU_HEIGHT + dividerCount * DIVIDER_HEIGHT + PADDING * 2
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
  const position = calculateSubMenuPosition(menuItem, menu)
  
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
  
  const viewportHeight = window.innerHeight
  const maxHeight = viewportHeight - VIEWPORT_MARGIN * 2
  
  const style: CSSProperties = {
    top: position.top + 'px',
    maxHeight: maxHeight + 'px',
  }
  
  if (position.direction === 'left') {
    style.right = '100%'
    style.left = 'auto'
    style.marginRight = SUB_MENU_OFFSET + 'px'
    style.marginLeft = '0'
  } else {
    style.left = '100%'
    style.right = 'auto'
    style.marginLeft = SUB_MENU_OFFSET + 'px'
    style.marginRight = '0'
  }
  
  return style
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
