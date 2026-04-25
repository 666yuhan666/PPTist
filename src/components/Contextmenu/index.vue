<template>
  <div 
    class="contextmenu-mask"
    @contextmenu.prevent="removeContextmenu()"
    @mousedown.left="removeContextmenu()"
  ></div>

  <div 
    ref="contextmenuRef"
    class="contextmenu"
    :style="menuStyle"
    @contextmenu.prevent
  >
    <MenuContent 
      :menus="menus"
      :handleClickMenuItem="handleClickMenuItem" 
    />
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, nextTick } from 'vue'
import type { ContextmenuItem, Axis } from './types'

import MenuContent from './MenuContent.vue'

const props = defineProps<{
  axis: Axis
  el: HTMLElement
  menus: ContextmenuItem[]
  removeContextmenu: () => void
}>()

const contextmenuRef = ref<HTMLElement | null>(null)

const MENU_WIDTH = 180
const MENU_HEIGHT = 30
const DIVIDER_HEIGHT = 11
const PADDING = 5
const VIEWPORT_MARGIN = 10

const calculatedPosition = ref({ left: 0, top: 0 })

const estimatedMenuHeight = computed(() => {
  const menuCount = props.menus.filter(menu => !(menu.divider || menu.hide)).length
  const dividerCount = props.menus.filter(menu => menu.divider).length
  return menuCount * MENU_HEIGHT + dividerCount * DIVIDER_HEIGHT + PADDING * 2
})

const calculateInitialPosition = () => {
  const { x, y } = props.axis
  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  const estimatedHeight = estimatedMenuHeight.value

  let left = x
  let top = y

  if (x + MENU_WIDTH > viewportWidth - VIEWPORT_MARGIN) {
    left = Math.max(VIEWPORT_MARGIN, x - MENU_WIDTH)
  }

  if (y + estimatedHeight > viewportHeight - VIEWPORT_MARGIN) {
    top = Math.max(VIEWPORT_MARGIN, y - estimatedHeight)
  }

  if (left < VIEWPORT_MARGIN) left = VIEWPORT_MARGIN
  if (top < VIEWPORT_MARGIN) top = VIEWPORT_MARGIN

  calculatedPosition.value = { left, top }
}

const adjustPositionAfterMount = () => {
  if (!contextmenuRef.value) return

  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight
  
  const rect = contextmenuRef.value.getBoundingClientRect()
  const actualWidth = rect.width
  const actualHeight = rect.height

  let { left, top } = calculatedPosition.value

  if (left + actualWidth > viewportWidth - VIEWPORT_MARGIN) {
    left = Math.max(VIEWPORT_MARGIN, props.axis.x - actualWidth)
  }

  if (top + actualHeight > viewportHeight - VIEWPORT_MARGIN) {
    top = Math.max(VIEWPORT_MARGIN, props.axis.y - actualHeight)
  }

  if (left < VIEWPORT_MARGIN) left = VIEWPORT_MARGIN
  if (top < VIEWPORT_MARGIN) top = VIEWPORT_MARGIN

  calculatedPosition.value = { left, top }
}

const menuStyle = computed(() => {
  const viewportHeight = window.innerHeight
  const maxHeight = viewportHeight - VIEWPORT_MARGIN * 2

  return {
    left: calculatedPosition.value.left + 'px',
    top: calculatedPosition.value.top + 'px',
    maxHeight: maxHeight + 'px',
  }
})

const handleClickMenuItem = (item: ContextmenuItem) => {
  if (item.disable) return
  if (item.children && !item.handler) return
  if (item.handler) item.handler(props.el)
  props.removeContextmenu()
}

calculateInitialPosition()

onMounted(() => {
  nextTick(() => {
    adjustPositionAfterMount()
  })
})
</script>

<style lang="scss">
.contextmenu-mask {
  position: fixed;
  left: 0;
  top: 0;
  width: 100vw;
  height: 100vh;
  z-index: 9998;
}
.contextmenu {
  position: fixed;
  z-index: 9999;
  user-select: none;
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
</style>
