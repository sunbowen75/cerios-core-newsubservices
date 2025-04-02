import { createI18n } from 'vue-i18n'
// import messages from './index'

export async function setupI18n(languageEx) {
  const { default: messages } = await import('./index') // 动态导入模块
  console.log('P_Message', messages)
  const i18n = createI18n({
    legacy: false, //处理报错Uncaught (in promise) SyntaxError: Not available in legacy mode (at message-compiler.esm-bundler.js:54:19)
    locale: languageEx, // 注意locale属性！  'zh'
    messages
  })
  return i18n
}
