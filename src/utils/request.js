import { createAxios } from './axios'

const usls = {
  IdentityServer: 'http://192.168.61.14:7006',
  Business: 'http://192.168.61.14:5001',
  // demoapi: 'http://192.168.57.139:8089',

  // IdentityServer: 'http://192.168.61.14:7006',
  // Business: 'http://192.168.61.14:5001',

  // 服务器后端地址
  // demoapi: 'http://192.168.61.14:7169', 

  // 本地后端地址
  demoapi: 'http://192.168.56.184:8899',
}

const idsUrl = usls.IdentityServer
const ptUrl = usls.Business
const demoUrl = usls.demoapi

let idsInstance = createAxios(usls.IdentityServer)
let businessInstance = createAxios(usls.Business)
let demoInstance = createAxios(usls.demoapi)

export function initAxiosInstances(userStore) {
  idsInstance = createAxios(usls.IdentityServer, userStore)
  businessInstance = createAxios(usls.Business, userStore)
  demoInstance = createAxios(usls.demoapi, userStore)
}
export { idsUrl, ptUrl, demoUrl, idsInstance, businessInstance, demoInstance }
