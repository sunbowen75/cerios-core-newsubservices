import { createAxios } from './axios'

const usls = {
  //IdentityServer: 'http://172.20.10.7:7006',
  IdentityServer: 'http://192.168.57.139:7006',
  Business: 'http://192.168.57.139:5001',
  // demoapi: 'http://192.168.57.139:8089',
  demoapi: 'http://localhost:5235',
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
