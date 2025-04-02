<template>
  <a-drawer
    v-model:open="drawerStore.open"
    :closable="false"
    :root-style="{ color: 'blue' }"
    style="color: rgb(72, 124, 98)"
    :title="$t('message.modelTitle.statusSettings')"
    placement="right"
    @after-open-change="afterOpenChange"
    class="PublicDrawerClass"
  >
    <p>{{ $t('message.setting.theme') }}</p>
    <a-switch :checked="drawerStore.theme === 'dark'" checked-children="Dark" un-checked-children="Light" @change="changeTheme" />
    <p>{{ $t('message.setting.breadcrumbs') }}</p>
    <div>
      <a-switch
        :checked="drawerStore.displaybread"
        :checked-children="$t('message.setting.on')"
        :un-checked-children="$t('message.setting.off')"
        @change="changeBread"
      />
    </div>

    <p>{{ $t('message.setting.menuStyle') }}</p>
    <a-space direction="vertical">
      <a-radio-group v-model:value="drawerStore.menumode" option-type="button" :options="plainOptions" />
    </a-space>
    <p>{{ $t('message.setting.language') }}</p>
    <p>
      <a-radio-group v-model:value="navigationStore.language" name="language">
        <a-radio-button :value="'en'" @click="switchLanguage('en')"> English </a-radio-button>
        <a-radio-button :value="'zh'" @click="switchLanguage('zh')"> 中文 </a-radio-button>
      </a-radio-group>
    </p>
    <p>{{ $t('message.setting.menuWidth') }}</p>
    <a-input-number v-model:value="menuWidthValue">
      <template #addonAfter>px</template>
    </a-input-number>
  </a-drawer>
</template>
<script setup>
import { useDrawerStore, useNavigationStore } from '@/store/index.js'
import { watch } from 'vue'
import { ref, getCurrentInstance } from 'vue'

/* 状态管理对象 */
const navigationStore = useNavigationStore()
const drawerStore = useDrawerStore()

/* 语言设置 */
let { proxy } = getCurrentInstance()
const switchLanguage = (language) => {
  navigationStore.setLanguage(language)
  proxy.$i18n.locale = navigationStore.language
}

const afterOpenChange = (bool) => {
  drawerStore.setOpen(bool)
}
const changeTheme = (checked) => {
  drawerStore.setTheme(checked ? 'dark' : 'light')
}
const changeBread = (checked) => {
  drawerStore.setBread(checked ? true : false)
}

/* 菜单栏宽度 */
const menuWidthValue = ref(drawerStore.menuwidth)
watch(
  menuWidthValue,
  (newVal) => {
    drawerStore.setMenuWidth(newVal)
  },
  { immediate: false }
)

const plainOptions = ['vertical', 'horizontal', 'inline']
</script>
<style lang="scss">
.PublicDrawerClass {
  p {
    margin: 10px 0px !important;
  }
}
</style>
