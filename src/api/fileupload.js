import { demoInstance } from '@/utils/request'

//查询
export const useGetSysFileInfoAsync = (obj) => {
    return demoInstance.get('/api/SysFileInfo/GetSysFileInfoAsync', {
        params: obj
    })
}
//添加
export const useAddSysFileInfoAsync = (obj) => {
    return demoInstance.post('/api/SysFileInfo/AddSysFileInfo', obj)
}
//修改
export const useUpdateSysFileInfo = (obj) => {
    return demoInstance.post('/api/SysFileInfo/UpdateSysFileInfo', obj)
}

export const useGetFileMenuAsync = (name) => {
    return demoInstance.get('/api/FileMenu/GetFileMenuAsync', {
        params: { name }
    })
}
export const useAddFileMenu = (obj) => {
    return demoInstance.post('/api/FileMenu/AddFileMenu', obj)

}
export const useUpdateFileMenu = (obj) => {
    return demoInstance.post('/api/FileMenu/UpdateFileMenu', obj)
}
export const useGetFileMenuById = (id) => {
    return demoInstance.get('/api/FileMenu/GetFileMenuById', {
        params: { id }
    })
}
export const useGetSysFileInfoByCodeAsync = (code) => {
    return demoInstance.get('/api/SysFileInfo/GetSysFileInfoByCodeAsync', {
        params: { code }
    })
}
export const useDeleteFileMenuById = (id) => {
    return demoInstance.delete(`/api/FileMenu/DeleteFileMenuById`, {
        params: { id: id }
    })
}
export const usedownload = (filePath) => {
    return demoInstance.get(`/api/SysFileInfo/download`, {
        params: { filePath: filePath },
        responseType: 'blob'
    })
}
export const usedelete = (filePath) => {

    return demoInstance.delete(`/api/SysFileInfo/delete`, {
        params: { filePath: filePath },

    })

}
export const usedeleteAll = (code) => {

    return demoInstance.delete(`/api/SysFileInfo/deleteAll`, {
        params: { code: code },

    })

}
export const useDeleteSysFileInfoByIdAsync = (id) => {

    return demoInstance.get(`/api/SysFileInfo/DeleteSysFileInfoByIdAsync`, {
        params: { id: id },

    })

}
export const useDeleteFileByCodeAsync = (code) => {

    return demoInstance.get(`/api/SysFileInfo/DeleteFileByCodeAsync`, {
        params: { code: code },

    })

}
// 获取已上传分块接口
export const useGetUploadedChunks = (fileHash) => {
    return demoInstance.get('/api/SysFileInfo/GetUploadedChunks', {
        params: { fileHash }
    })
}

// 分块上传接口，注意上传文件需要使用 multipart/form-data 格式
export const useUploadChunk = (formData) => {
    return demoInstance.post('/api/SysFileInfo/UploadChunk', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    })
}

// 合并分块接口
export const useCompleteUpload = (payload) => {
    return demoInstance.post('/api/SysFileInfo/CompleteUpload', payload)
}
