import { demoInstance } from '@/utils/request'
//查询
export const useGetSysFilePermissionAsync = (obj) => {
    return demoInstance.get('api/SysFilePermission/GetSysFilePermissionAsync', {
        params: obj
    })
}
//修改
export const useBatchUpdate = (list, inherit) => {
    return demoInstance.post('/api/SysFilePermission/BatchUpdate', {
        list,
        inherit
    })
}

// ★ 上传者写权限
export const useAddSelfPermissionAsync = (payload) => {
    // 注意：POST JSON
    return demoInstance.post('/api/SysFilePermission/AddSelfPermission', payload)
}

export const useGetUserPermissions = (params) => {
    return demoInstance.get('/api/SysFilePermission/GetUserPermissions', {
        params
    })
}
export const useGetOrgPermissions = (params) => {
    return demoInstance.get('/api/SysFilePermission/GetOrgPermissions', { params })
}
export const useGetRolePermissions = (params) => {
    return demoInstance.get('/api/SysFilePermission/GetRolePermissions', {
        params
    })
}
export const useGetPositionPermissions = (params) =>
    demoInstance.get('/api/SysFilePermission/GetPositionPermissions', { params })
export const useGetBlacklistPermissions = (params) =>
    demoInstance.get('/api/SysFilePermission/GetBlacklistPermissions', { params })
export const useGetJobAsync = (params) =>
    demoInstance.get('/api/SysFilePermission/GetJobAsync', {
        params
    });
export const useGetOrgUserAsync = (params) =>
    demoInstance.get('/api/SysFilePermission/GetOrgUserAsync', {
        params
    });