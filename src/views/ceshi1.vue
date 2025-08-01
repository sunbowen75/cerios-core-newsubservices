<template>
    <div class="file-tree">
        <!-- ================= 左侧树形区域 ================= -->
        <div class="sidebar">
            <div class="sidebar-header">
                <a-typography-paragraph style="overflow:auto;padding-left:20px">
                    <blockquote style="color:black;border-inline-start:5px solid rgb(37,97,239)">
                        <span style="font-weight:bold;font-size:20px">文件权限管理</span>
                        <div class="title-underline"></div>
                    </blockquote>
                </a-typography-paragraph>
                <a-input-search class="sidebar-search" v-model:value="searchValue" placeholder="请输入文件夹名模糊查询"
                    enter-button @search="onSearch" />
            </div>
            <div class="tree-container">
                <a-tree v-model:expandedKeys="expandedKeys" v-model:selectedKeys="selectedKeys" :tree-data="treeData"
                    :field-names="fieldNames" show-icon="false" @expand="onExpand" @select="onSelect">
                    <template #title="{ title, data }">
                        <div class="node-title">
                            <template v-if="!data.isFile">
                                <span @dblclick="handleFolderDblClick(data)"
                                    :class="{ 'double-clicked-node': doubleClickedKey === data.key }">
                                    <FolderOpenOutlined class="folder-icon" /> {{ title }}
                                </span>
                            </template>
                            <template v-else>
                                <span class="file-item" @dblclick="handleFileDblClick(data)">
                                    <FileOutlined class="file-icon" /> {{ title }}
                                </span>
                            </template>
                        </div>
                    </template>
                </a-tree>
            </div>
        </div>

        <!-- ================= 右侧区域 ================= -->
        <div class="right-container">
            <a-tabs v-model:activeKey="activeTabKey" @change="handleTabChange" class="permission-tabs">
                <a-tab-pane key="Role" tab="角色权限" />
                <a-tab-pane key="User" tab="用户权限" />
                <a-tab-pane key="Org" tab="组织权限" />
                <a-tab-pane key="Position" tab="职位权限" />
                <a-tab-pane key="Blacklist" tab="黑名单" />
            </a-tabs>

            <!-- 用户权限：树形展示 -->
            <div v-if="activeTabKey === 'User'" class="user-tree-container">
                <a-tree :tree-data="orgUserTreeData" :field-names="orgUserFieldNames" node-key="unid" show-line
                    show-checkbox default-expand-all check-strictly @check="onUserTreeCheck">
                    <template #title="{ title, data }">
                        <span>{{ title }}</span>
                        <template v-if="!data.isOrg">
                            <a-space size="small" class="perm-boxes">
                                <a-checkbox v-model:checked="data.viewAble">查看</a-checkbox>
                                <a-checkbox v-model:checked="data.downloadAble">下载</a-checkbox>
                                <a-checkbox v-model:checked="data.uploadAble">上传</a-checkbox>
                                <a-checkbox v-model:checked="data.deleteAble">删除</a-checkbox>
                                <a-checkbox v-model:checked="data.changeAble">转移</a-checkbox>
                                <a-checkbox v-model:checked="data.menuAble">菜单</a-checkbox>
                            </a-space>
                        </template>
                    </template>
                </a-tree>
                <div class="tree-save-btn">
                    <a-button type="primary" @click="handleSaveUserTree" :loading="saving">
                        <SaveOutlined /> 保存用户权限
                    </a-button>
                </div>
            </div>

            <!-- 其他权限：保留原有表格展示 -->
            <div v-else>
                <s-table :data-source="tableData" :columns="columns"
                    :pagination="isJobPermissionTree ? false : pagination"
                    :row-key="record => record.unid || record.key" :defaultExpandAllRows="isJobPermissionTree"
                    size="middle" stripe :scroll="{ y: 'calc(100vh - 160px)' }" @change="onTableChange">
                    <template #title>
                        <div class="table-header">
                            <a-input-search v-model:value="searchName" placeholder="搜索主体名称" allow-clear
                                style="width:200px" enter-button @search="onSearchName" />
                            <div class="right-actions">
                                <a-button type="primary" @click="handleSavePermission" :loading="saving">
                                    <SaveOutlined /> 保存文档权限
                                </a-button>
                                <a-checkbox v-model:checked="inheritPermission" :disabled="!selectedNode.id">
                                    下级目录继承权限
                                </a-checkbox>
                            </div>
                        </div>
                    </template>
                    <template #bodyCell="{ column, record, index }">
                        <template v-if="column.key === 'index'">
                            {{ index + 1 }}
                        </template>
                        <template v-else-if="[
                            'viewAble',
                            'downloadAble',
                            'deleteAble',
                            'uploadAble',
                            'menuAble',
                            'changeAble'
                        ].includes(column.key)">
                            <a-checkbox v-model:checked="record[column.key]" />
                        </template>
                    </template>
                </s-table>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { message, Modal, Space } from 'ant-design-vue'
import {
    FolderOpenOutlined,
    FileOutlined,
    SaveOutlined
} from '@ant-design/icons-vue'
import axios from 'axios'

import { useGetFileMenuAsync, useGetSysFileInfoAsync } from '@/api/fileupload'
import {
    useGetOrgPermissions,
    useGetRolePermissions,
    useBatchUpdate,
    useGetPositionPermissions,
    useGetBlacklistPermissions
} from '@/api/filepermission'

/* ---------- 左侧树状态 ---------- */
const treeData = ref<any[]>([])
const expandedKeys = ref<string[]>([])
const selectedKeys = ref<string[]>([])
const searchValue = ref('')
const doubleClickedKey = ref<string>('')

/* ---------- 右侧通用状态 ---------- */
const selectedNode = ref<{ id?: string; isFile?: boolean }>({})
const activeTabKey = ref('Role')
const tableData = ref<any[]>([])
const columns = ref<any[]>([])
const pagination = ref({
    current: 1,
    pageSize: 10,
    total: 0,
    showTotal: (total: number) => `共 ${total} 条`,
    showSizeChanger: true,
    pageSizeOptions: ['10', '20', '30', '50']
})
const isJobPermissionTree = ref(false)
const searchName = ref('')
const inheritPermission = ref(false)
const saving = ref(false)

/* ---------- 用户权限树状态 ---------- */
const orgUserTreeData = ref<any[]>([])
const orgUserFieldNames = {
    key: 'unid',
    title: 'label',
    children: 'children'
}

/* ---------- 列定义 ---------- */
const userColumns = [
    { title: '序号', dataIndex: 'index', key: 'index', width: 80, align: 'center' },
    { title: '用户姓名', dataIndex: 'name', key: 'name', width: 120, align: 'center' },
    { title: '查看', dataIndex: 'viewAble', key: 'viewAble', width: 100, align: 'center' },
    { title: '下载', dataIndex: 'downloadAble', key: 'downloadAble', width: 100, align: 'center' },
    { title: '删除', dataIndex: 'deleteAble', key: 'deleteAble', width: 100, align: 'center' },
    { title: '上传', dataIndex: 'uploadAble', key: 'uploadAble', width: 100, align: 'center' },
    { title: '目录维护', dataIndex: 'menuAble', key: 'menuAble', width: 100, align: 'center' },
    { title: '文件转移', dataIndex: 'changeAble', key: 'changeAble', width: 100, align: 'center' }
]
const jobColumns = [
    { title: '岗位名称', dataIndex: 'jobName', key: 'jobName' },
    { title: '查看', dataIndex: 'viewAble', key: 'viewAble', align: 'center' },
    { title: '下载', dataIndex: 'downloadAble', key: 'downloadAble', align: 'center' },
    { title: '删除', dataIndex: 'deleteAble', key: 'deleteAble', align: 'center' },
    { title: '上传', dataIndex: 'uploadAble', key: 'uploadAble', align: 'center' },
    { title: '菜单权限', dataIndex: 'menuAble', key: 'menuAble', align: 'center' },
    { title: '转存', dataIndex: 'changeAble', key: 'changeAble', align: 'center' }
]

/* ---------- 公共工具 ---------- */
function clearTable() {
    columns.value = []
    tableData.value = []
    pagination.value.total = 0
}

/* ================ 树：数据准备 ================ */
const fieldNames = { key: 'key', title: 'title', children: 'children' }

function formatTree(list: any[]): any[] {
    return list.map(item => {
        const node: any = {
            key: item.id,
            title: item.name,
            isFile: false,
            children: [],
            _filesLoaded: false,
            isLeaf: false
        }
        if (Array.isArray(item.files) && item.files.length) {
            node.children.push(
                ...item.files.map((f: any) => ({
                    key: `file-${item.id}-${f.id}`,
                    fileId: f.id,
                    title: f.name,
                    isFile: true,
                    isLeaf: true
                }))
            )
            node._filesLoaded = true
        }
        if (Array.isArray(item.children) && item.children.length) {
            node.children.push(...formatTree(item.children))
        }
        if (node.children.length === 0) node.isLeaf = true
        return node
    })
}

async function fetchFilesRecursively(folders: any[]) {
    await Promise.all(
        folders.map(async f => {
            try {
                const { code, success, data } = await useGetSysFileInfoAsync({
                    menuId: f.id,
                    pageIndex: 1,
                    pageSize: 1000
                })
                f.files = code === 200 && success ? data.map((d: any) => ({ id: d.id, name: d.name })) : []
            } catch {
                f.files = []
            }
            if (Array.isArray(f.children) && f.children.length) {
                await fetchFilesRecursively(f.children)
            }
        })
    )
}

async function fetchTreeData(filterName?: string) {
    try {
        const resp = await useGetFileMenuAsync(filterName)
        if (resp.code !== 200 || !resp.success) {
            throw new Error(resp.message || '获取文件夹失败')
        }
        const raw = resp.data
        await fetchFilesRecursively(raw)
        treeData.value = formatTree(raw)
        expandedKeys.value = treeData.value.map(n => n.key)
    } catch (e: any) {
        message.error(e.message || '加载树结构出错')
    }
}

async function onExpand(keys: string[]) {
    expandedKeys.value = keys
    const lastKey = keys[keys.length - 1]
    if (!lastKey) return
    function findNode(list: any[], k: string): any | null {
        for (const n of list) {
            if (n.key === k) return n
            if (n.children) {
                const f = findNode(n.children, k)
                if (f) return f
            }
        }
        return null
    }
    const node = findNode(treeData.value, lastKey)
    if (!node || node.isFile || node._filesLoaded) return
    try {
        const { code, success, data } = await useGetSysFileInfoAsync({
            menuId: node.key,
            pageIndex: 1,
            pageSize: 1000
        })
        if (code === 200 && success) {
            const fileNodes = data.map((f: any) => ({
                key: `file-${node.key}-${f.id}`,
                fileId: f.id,
                title: f.name,
                isFile: true,
                isLeaf: true
            }))
            node.children = [...fileNodes, ...(node.children || [])]
            node._filesLoaded = true
            if (node.children.length === 0) node.isLeaf = true
            treeData.value = JSON.parse(JSON.stringify(treeData.value))
        }
    } catch { }
}

function onSelect(keys: string[], info: any) {
    selectedKeys.value = keys
    if (info.selected && info.node) {
        selectedNode.value = { id: info.node.key, isFile: !!info.node.isFile }
    } else {
        selectedNode.value = {}
    }
}

/* ================ 双击选择 ================ */
function handleFolderDblClick(node: any) {
    doubleClickedKey.value = node.key
    selectedNode.value = { id: node.key, isFile: false }
    if (activeTabKey.value === 'User') {
        loadOrgUserTree(false)
    } else {
        clearTable()
    }
}

function handleFileDblClick(node: any) {
    doubleClickedKey.value = node.key
    selectedNode.value = { id: node.fileId, isFile: true }
    if (activeTabKey.value === 'User') {
        loadOrgUserTree(true)
    } else {
        clearTable()
    }
}

/* ================ 切换标签/分页/搜索 ================ */
function handleTabChange(key: string) {
    activeTabKey.value = key
    clearTable()
    if (key === 'User' && selectedNode.value.id) {
        loadOrgUserTree(selectedNode.value.isFile!)
    }
    if (key === 'Org' && selectedNode.value.id) {
        loadOrgPermissionData(selectedNode.value.isFile!)
    }
    if (key === 'Role' && selectedNode.value.id) {
        loadRolePermissionData(selectedNode.value.isFile!)
    }
    if (key === 'Position' && selectedNode.value.id) {
        loadPositionPermissionData(selectedNode.value.isFile!)
    }
    if (key === 'Blacklist' && selectedNode.value.id) {
        loadBlacklistPermissionData(selectedNode.value.isFile!)
    }
}

function onTableChange(pager: any) {
    pagination.value.current = pager.current
    pagination.value.pageSize = pager.pageSize
    if (activeTabKey.value === 'User') return
    if (activeTabKey.value === 'Org') loadOrgPermissionData(selectedNode.value.isFile!)
    if (activeTabKey.value === 'Role') loadRolePermissionData(selectedNode.value.isFile!)
    if (activeTabKey.value === 'Position') loadPositionPermissionData(selectedNode.value.isFile!)
    if (activeTabKey.value === 'Blacklist') loadBlacklistPermissionData(selectedNode.value.isFile!)
}

function onSearchName() {
    pagination.value.current = 1
    if (activeTabKey.value === 'User' && selectedNode.value.id) return
    if (activeTabKey.value === 'Org') loadOrgPermissionData(selectedNode.value.isFile!)
    if (activeTabKey.value === 'Role') loadRolePermissionData(selectedNode.value.isFile!)
    if (activeTabKey.value === 'Position') loadPositionPermissionData(selectedNode.value.isFile!)
    if (activeTabKey.value === 'Blacklist') loadBlacklistPermissionData(selectedNode.value.isFile!)
}

function onSearch(val: string) {
    fetchTreeData(val)
}

/* ================ 加载标准表格权限 ================ */
async function loadUserPermissionData(isFile = false) { /* 已弃用 */ }
async function loadOrgPermissionData(isFile = false) { /* 保留 */ }
async function loadRolePermissionData(isFile = false) { /* 保留 */ }
async function loadPositionPermissionData(isFile = false) { /* 保留 */ }
async function loadBlacklistPermissionData(isFile = false) { /* 保留 */ }

/* ================ 新：加载用户-组织树 ================ */
async function loadOrgUserTree(isFile: boolean) {
    if (!selectedNode.value.id) {
        orgUserTreeData.value = []
        return
    }
    try {
        const res = await axios.get(
            '/api/SysFilePermission/GetOrgUserAsync',
            {
                baseURL: 'http://192.168.56.184:8899',
                params: {
                    fileId: selectedNode.value.id,
                    isFile
                }
            }
        )
        if (res.status === 200 && Array.isArray(res.data)) {
            orgUserTreeData.value = res.data.map(mapOrgNode)
        } else {
            message.error('用户-组织树加载失败')
        }
    } catch (e) {
        console.error(e)
        message.error('用户-组织树加载异常')
    }
}

/** 递归映射接口返回为 a-tree 能识别的节点 */
function mapOrgNode(node: any): any {
    const children: any[] = []
        ; (node.childrenOrgs || []).forEach((org: any) => {
            children.push(mapOrgNode({ ...org, isOrg: true }))
        })
        ; (node.childrenUsers || []).forEach((user: any) => {
            children.push({
                unid: user.unid,
                label: user.userName,
                isOrg: false,
                viewAble: user.viewAble,
                downloadAble: user.downloadAble,
                uploadAble: user.uploadAble,
                deleteAble: user.deleteAble,
                changeAble: user.changeAble,
                menuAble: user.menuAble,
                children: []
            })
        })
    return {
        unid: node.unid,
        label: node.orgName,
        isOrg: true,
        children
    }
}

/* ================ 用户树：勾选回调 & 保存 ================ */
function onUserTreeCheck(checkedKeys: any, e: any) {
    // e.node.data 权限状态已双向绑定到 data.*
}

async function handleSaveUserTree() {
    if (!selectedNode.value.id) {
        message.warning('请先选择目录或文件')
        return
    }
    saving.value = true
    try {
        // 将 orgUserTreeData 扁平化为批量更新 payload
        const payload: any[] = []
        function dfs(nodes: any[]) {
            nodes.forEach(n => {
                if (!n.isOrg) {
                    payload.push({
                        Unid: n.unid,
                        ResourceId: selectedNode.value.id,
                        FileOrMenu: selectedNode.value.isFile! ? 'File' : 'Menu',
                        ViewAble: n.viewAble,
                        DownloadAble: n.downloadAble,
                        UploadAble: n.uploadAble,
                        DeleteAble: n.deleteAble,
                        ChangeAble: n.changeAble,
                        MenuAble: n.menuAble,
                        SetType: 'User'
                    })
                }
                if (n.children) dfs(n.children)
            })
        }
        dfs(orgUserTreeData.value)
        const res = await useBatchUpdate(payload, false)
        if (res.code === 200 && res.success) {
            message.success('用户权限保存成功')
            loadOrgUserTree(selectedNode.value.isFile!)
        } else {
            throw new Error(res.message || '保存失败')
        }
    } catch (e: any) {
        message.error(e.message || '用户权限保存异常')
    } finally {
        saving.value = false
    }
}

onMounted(() => {
    fetchTreeData()
})
</script>

<style scoped>
.file-tree {
    display: flex;
    height: 100%;
}

.sidebar {
    width: 23%;
    background: #fff;
}

.sidebar-header {
    flex: 0 0 8%;
    display: flex;
    flex-direction: column;
    justify-content: center;
}

.sidebar-search {
    width: 360px;
    margin-top: -15px;
}

.tree-container {
    width: 100%;
    height: calc(100% - 100px);
    overflow: auto;
    padding-left: 20px;
}

.double-clicked-node {
    color: #1890ff;
    font-weight: 500;
}

.folder-icon {
    margin-right: 6px;
    color: #faad14;
}

.file-icon {
    margin-right: 6px;
    color: #1890ff;
}

.node-title {
    display: inline-flex;
    align-items: center;
}

.file-item {
    display: inline-flex;
    align-items: center;
    cursor: pointer;
}

.file-item:hover {
    color: #1890ff;
}

.right-container {
    width: 77%;
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: 20px;
    background: #fff;
    border-left: 1px solid #e8e8e8;
}

.permission-tabs {
    margin-bottom: 16px;
}

.user-tree-container {
    flex: 1;
    overflow: auto;
    padding: 0 16px;
}

.perm-boxes {
    margin-left: 12px;
}

.tree-save-btn {
    margin: 16px 0;
    text-align: right;
}

.table-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    width: 100%;
}

.right-actions {
    display: flex;
    align-items: center;
    gap: 16px;
}

:deep(.ant-checkbox-inner) {
    width: 21px;
    height: 21px;
}

:deep(.ant-pagination) {
    position: fixed;
    right: 24px;
    bottom: 24px;
    width: calc(77% - 48px);
}
</style>
