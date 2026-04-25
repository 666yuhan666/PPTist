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
import { 
  calculateMenuHeight, 
  calculateMenuPosition, 
  MENU_WIDTH, 
  VIEWPORT_MARGIN,
  type Viewport,
  type Position
} from './contextmenuUtils'

import MenuContent from './MenuContent.vue'

const props = defineProps<{
  axis: Axis
  el: HTMLElement
  menus: ContextmenuItem[]
  removeContextmenu: () => void
}>()

const contextmenuRef = ref<HTMLElement | null>(null)

const calculatedPosition = ref<Position>({ left: 0, top: 0 })

const estimatedMenuHeight = computed(() => {
  return calculateMenuHeight(props.menus)
})

const getViewport = (): Viewport => ({
  width: window.innerWidth,
  height: window.innerHeight,
})

const calculateInitialPosition = () => {
  const { x, y } = props.axis
  const viewport = getViewport()
  const estimatedHeight = estimatedMenuHeight.value

  calculatedPosition.value = calculateMenuPosition(x, y, MENU_WIDTH, estimatedHeight, viewport)
}

const adjustPositionAfterMount = () => {
  if (!contextmenuRef.value) return

  const viewport = getViewport()
  const rect = contextmenuRef.value.getBoundingClientRect()
  const actualWidth = rect.width
  const actualHeight = rect.height

  const { x, y } = props.axis
  let { left, top } = calculatedPosition.value

  if (left + actualWidth > viewport.width - VIEWPORT_MARGIN) {
    left = Math.max(VIEWPORT_MARGIN, x - actualWidth)
  }

  if (top + actualHeight > viewport.height - VIEWPORT_MARGIN) {
    top = Math.max(VIEWPORT_MARGIN, y - actualHeight)
  }

  if (left < VIEWPORT_MARGIN) left = VIEWPORT_MARGIN
  if (top < VIEWPORT_MARGIN) top = VIEWPORT_MARGIN

  calculatedPosition.value = { left, top }
}

const menuStyle = computed(() => {
  const viewport = getViewport()
  const maxHeight = viewport.height - VIEWPORT_MARGIN * 2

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
