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
                            <!-- 文件夹 -->
                            <template v-if="!data.isFile">
                                <span @dblclick="handleFolderDblClick(data)"
                                    :class="{ 'double-clicked-node': doubleClickedKey === data.key }">
                                    <FolderOpenOutlined class="folder-icon" /> {{ title }}
                                </span>
                            </template>
                            <!-- 文件 -->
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

        <!-- ================= 右侧表格区域 ================= -->
        <div class="right-container">
            <a-tabs v-model:activeKey="activeTabKey" @change="handleTabChange" class="permission-tabs">
                <a-tab-pane key="Role" tab="角色权限" />
                <a-tab-pane key="User" tab="用户权限" />
                <a-tab-pane key="Org" tab="组织权限" />
                <a-tab-pane key="Position" tab="职位权限" />
                <a-tab-pane key="Blacklist" tab="黑名单" />
            </a-tabs>

            <s-table :data-source="tableData" :columns="columns" :pagination="isJobPermissionTree ? false : pagination"
                :row-key="record => record.unid || record.key" :defaultExpandAllRows="isJobPermissionTree" size="middle"
                stripe :scroll="{ y: 'calc(100vh - 160px)' }" @change="onTableChange">
                <!-- 表头插槽 -->
                <template #title>
                    <div class="table-header">
                        <a-input-search v-model:value="searchName" placeholder="搜索主体名称" allow-clear style="width:200px"
                            enter-button @search="onSearchName" />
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

                <!-- 单元格插槽 -->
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
</template>

<script setup lang="ts">
/* ---------- imports ---------- */
import { ref, onMounted } from 'vue'
import { message } from 'ant-design-vue'
import {
    FolderOpenOutlined, FileOutlined, SaveOutlined
} from '@ant-design/icons-vue'

import { useGetFileMenuAsync, useGetSysFileInfoAsync } from '@/api/fileupload'
import { useGetUserPermissions, useGetOrgPermissions, useGetRolePermissions, useBatchUpdate, useGetPositionPermissions, useGetBlacklistPermissions, useGetJobAsync, useGetOrgUserAsync } from '@/api/filepermission'

/* ---------- 响应式状态 ---------- */
const treeData = ref<any[]>([])
const expandedKeys = ref<string[]>([])
const selectedKeys = ref<string[]>([])
const searchValue = ref('')
const doubleClickedKey = ref<string>('')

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
const isJobPermissionTree = ref(false); // 控制是否开启树结构展示

const searchName = ref('')
const inheritPermission = ref(false)
const saving = ref(false)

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

/* ---------- 工具函数 ---------- */
function clearTable() {
    columns.value = []
    tableData.value = []
    pagination.value.total = 0
}

/* ---------- 树字段映射 ---------- */
const fieldNames = { key: 'key', title: 'title', children: 'children' }

/* ================= 事件处理 ================= */

function handleFolderDblClick(node: any) {
    doubleClickedKey.value = node.key
    selectedNode.value = { id: node.key, isFile: false }

    if (activeTabKey.value === 'User') {
        loadUserPermissionData(false)   // 目录 => isFile=false
    } else {
        clearTable()
    }
}

function handleFileDblClick(node: any) {
    doubleClickedKey.value = node.key
    selectedNode.value = { id: node.fileId, isFile: true }
    if (activeTabKey.value === 'User') {
        loadUserPermissionData(true)   // ⬅️ 传入 isFile=true
    } else {
        clearTable()
    }
}
function onTableChange(pager: any) {
    pagination.value.current = pager.current
    pagination.value.pageSize = pager.pageSize

    if (activeTabKey.value === 'User' && selectedNode.value.id) {
        loadUserPermissionData(selectedNode.value.isFile)
    }

    if (activeTabKey.value === 'Org' && selectedNode.value.id) {
        loadOrgPermissionData(selectedNode.value.isFile)
    }
    if (activeTabKey.value === 'Role' && selectedNode.value.id) {
        loadRolePermissionData(selectedNode.value.isFile)
    }
    if (activeTabKey.value === 'Position' && selectedNode.value.id) {
        loadPositionPermissionData(selectedNode.value.isFile)
    }
    if (activeTabKey.value === 'Blacklist' && selectedNode.value.id) {
        loadBlacklistPermissionData(selectedNode.value.isFile)
    }
}


function handleTabChange(key: string) {
    activeTabKey.value = key
    clearTable()
    if (key === 'User' && selectedNode.value.id) {
        loadUserPermissionData(selectedNode.value.isFile)
    }
    if (key === 'Org' && selectedNode.value.id) {
        loadOrgPermissionData(selectedNode.value.isFile)
    }
    if (key === 'Role' && selectedNode.value.id) {
        loadRolePermissionData(selectedNode.value.isFile)
    }
    if (key === 'Position' && selectedNode.value.id) {
        loadPositionPermissionData(selectedNode.value.isFile)
    }
    if (key === 'Blacklist' && selectedNode.value.id) {
        loadBlacklistPermissionData(selectedNode.value.isFile)
    }
}

function onSearchName() {
    if (activeTabKey.value === 'User' && selectedNode.value.id) {
        pagination.value.current = 1 // 搜索后重置为第一页
        loadUserPermissionData(selectedNode.value.isFile)
    }
    if (activeTabKey.value === 'Org' && selectedNode.value.id) {
        pagination.value.current = 1
        loadOrgPermissionData(selectedNode.value.isFile)
    }
    if (activeTabKey.value === 'Role' && selectedNode.value.id) {  // ← 新增
        loadRolePermissionData(selectedNode.value.isFile)
    }
    if (activeTabKey.value === 'Position' && selectedNode.value.id) {
        pagination.value.current = 1
        loadPositionPermissionData(selectedNode.value.isFile)
    }
    if (activeTabKey.value === 'Blacklist' && selectedNode.value.id) {
        pagination.value.current = 1
        loadBlacklistPermissionData(selectedNode.value.isFile)
    }
}


/* ---------- 加载用户权限 ---------- */
async function loadUserPermissionData(isFile = false) {
    if (!selectedNode.value.id) { clearTable(); return }

    const res = await useGetUserPermissions({
        resourceId: selectedNode.value.id,
        isFile,
        pageIndex: pagination.value.current,
        pageSize: pagination.value.pageSize,
        keyword: searchName.value
    })


    if (res.code !== 200 || !res.success) {
        message.error(res.message)
        return
    }

    const raw = res.data || res.data.items || []

    tableData.value = raw.map((r: any, i: number) => ({
        ...r,
        index: (pagination.value.current - 1) * pagination.value.pageSize + i + 1
    }))
    columns.value = userColumns
    pagination.value.total = res.total
}
/* ---------- 加载组织权限 ---------- */
async function loadOrgPermissionData(isFile = false) {
    if (!selectedNode.value.id) { clearTable(); return }

    const res = await useGetOrgPermissions({
        resourceId: selectedNode.value.id,
        isFile,
        pageIndex: pagination.value.current,
        pageSize: pagination.value.pageSize,
        keyword: searchName.value
    })

    if (res.code !== 200 || !res.success) {
        message.error(res.message)
        return
    }

    const raw = res.data || res.data.items || []

    tableData.value = raw.map((r: any, i: number) => ({
        ...r,
        index: (pagination.value.current - 1) * pagination.value.pageSize + i + 1
    }))
    columns.value = userColumns
    pagination.value.total = res.total
}
/* ---------- 加载角色权限 ---------- */
async function loadRolePermissionData(isFile = false) {
    if (!selectedNode.value.id) { clearTable(); return }

    const res = await useGetRolePermissions({
        resourceId: selectedNode.value.id,
        isFile,
        pageIndex: pagination.value.current,
        pageSize: pagination.value.pageSize,
        keyword: searchName.value
    })

    if (res.code !== 200 || !res.success) {
        message.error(res.message)
        return
    }

    const raw = res.data || []
    tableData.value = raw.map((r: any, i: number) => ({
        ...r,
        index: (pagination.value.current - 1) * pagination.value.pageSize + i + 1
    }))
    columns.value = userColumns
    pagination.value.total = res.total
}

/* ---------- 加载职位权限（岗位树） ---------- */
const jobColumns = [
    { title: '岗位名称', dataIndex: 'jobName', key: 'jobName' },
    { title: '查看', dataIndex: 'viewAble', key: 'viewAble', align: 'center' },
    { title: '下载', dataIndex: 'downloadAble', key: 'downloadAble', align: 'center' },
    { title: '删除', dataIndex: 'deleteAble', key: 'deleteAble', align: 'center' },
    { title: '上传', dataIndex: 'uploadAble', key: 'uploadAble', align: 'center' },
    { title: '菜单权限', dataIndex: 'menuAble', key: 'menuAble', align: 'center' },
    { title: '转存', dataIndex: 'changeAble', key: 'changeAble', align: 'center' }
];


/* ---------- 加载岗位权限（树结构） ---------- */
async function loadPositionPermissionData(isFile = false) {
    if (!selectedNode.value.id) {
        clearTable();
        return;
    }

    try {
        const res = await useGetJobAsync({
            fileId: selectedNode.value.id,
            isFile,
            jobName: searchName.value || ''
        });

        if (res.code !== 200 || !res.success) {
            message.error(res.message || '岗位权限加载失败');
            return;
        }

        // 开启树结构展示模式
        isJobPermissionTree.value = true;

        // 递归转换岗位树结构为 <s-table> 可识别格式
        function formatJobTree(list) {
            return (list || []).map(node => ({
                key: node.unid,
                name: node.jobName,
                ...node,
                children: formatJobTree(node.childrenJobs || [])
            }));
        }

        tableData.value = formatJobTree(res.data || []);
        columns.value = jobColumns;
        pagination.value.total = tableData.value.length;
    } catch (err) {
        console.error('岗位权限加载异常', err);
        message.error('岗位权限加载异常');
    }
}



// 加载黑名单权限数据
async function loadBlacklistPermissionData(isFile = false) {
    if (!selectedNode.value.id) {
        clearTable()
        return
    }

    const res = await useGetBlacklistPermissions({
        resourceId: selectedNode.value.id,
        isFile,
        pageIndex: pagination.value.current,
        pageSize: pagination.value.pageSize,
        keyword: searchName.value
    })

    if (res.code !== 200 || !res.success) {
        message.error(res.message)
        return
    }

    const raw = res.data || []
    tableData.value = raw.map((r: any, i: number) => ({
        ...r,
        index: (pagination.value.current - 1) * pagination.value.pageSize + i + 1
    }))
    columns.value = userColumns
    pagination.value.total = res.total
}


/* ================ 树：数据准备 ================ */

/* 把文件夹原始数据 + files 转成 a-tree 节点 */
function formatTree(list: any[]): any[] {
    return list.map(item => {
        const node: any = {
            key: item.id,
            title: item.name,
            isFile: false,
            children: [],
            _filesLoaded: false,   // ← 先默认 false
            isLeaf: false
        }

        /* (1) 插入文件节点 */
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
            node._filesLoaded = true          // ★ 已有文件，标记为已加载
        }

        /* (2) 子文件夹… */
        if (Array.isArray(item.children) && item.children.length) {
            node.children.push(...formatTree(item.children))
        }

        if (node.children.length === 0) node.isLeaf = true
        return node
    })
}


/* 递归拉取每个文件夹下的 files（缓存到 item.files） */
async function fetchFilesRecursively(folders: any[]) {
    await Promise.all(
        folders.map(async f => {
            try {
                const { code, success, data } = await useGetSysFileInfoAsync({
                    menuId: f.id, pageIndex: 1, pageSize: 1000
                })
                f.files = (code === 200 && success) ? data.map((d: any) => ({ id: d.id, name: d.name })) : []
            } catch { f.files = [] }

            if (Array.isArray(f.children) && f.children.length) {
                await fetchFilesRecursively(f.children)
            }
        })
    )
}

/* 初次加载树 */
async function fetchTreeData(filterName?: string) {
    try {
        const resp = await useGetFileMenuAsync(filterName)
        if (resp.code !== 200 || !resp.success) throw new Error(resp.message || '获取文件夹失败')

        const raw = resp.data
        await fetchFilesRecursively(raw)
        treeData.value = formatTree(raw)
        expandedKeys.value = treeData.value.map((n: any) => n.key) // 默认展开根
    } catch (e: any) {
        message.error(e.message || '加载树结构出错')
    }
}

/* 树展开：懒加载文件列表 */
async function onExpand(keys: string[]) {
    expandedKeys.value = keys
    const lastKey = keys[keys.length - 1]
    if (!lastKey) return

    // 递归找到节点
    function findNode(list: any[], k: string): any | null {
        for (const n of list) {
            if (n.key === k) return n
            if (n.children) {
                const f = findNode(n.children, k); if (f) return f
            }
        }
        return null
    }
    const node = findNode(treeData.value, lastKey)
    if (!node || node.isFile || node._filesLoaded) return

    try {
        const { code, success, data } = await useGetSysFileInfoAsync({
            menuId: node.key, pageIndex: 1, pageSize: 1000
        })
        if (code === 200 && success) {
            const fileNodes = data.map((f: any) => ({
                key: `file-${node.key}-${f.id}`, fileId: f.id, title: f.name, isFile: true, isLeaf: true
            }))
            node.children = [...fileNodes, ...(node.children || [])]
            node._filesLoaded = true
            if (node.children.length === 0) node.isLeaf = true
            treeData.value = JSON.parse(JSON.stringify(treeData.value)) // 触发刷新
        }
    } catch { }
}

/* 树选中 */
function onSelect(keys: string[], info: any) {
    selectedKeys.value = keys
    if (info.selected && info.node) {
        selectedNode.value = { id: info.node.key, isFile: !!info.node.isFile }
    } else {
        selectedNode.value = {}
    }
}

/* ================ 保存权限（仅 User） ================ */
function collectDescendants(tree: any[], key: string): any[] {
    const res: any[] = []
    function dfs(node: any) {
        (node.children || []).forEach((c: any) => {
            res.push(c)
            dfs(c)
        })
    }
    function find(list: any[]): boolean {
        for (const n of list) {
            if (n.key === key) { dfs(n); return true }
            if (n.children && find(n.children)) return true
        }
        return false
    }
    find(tree); return res
}

async function handleSavePermission() {
    const validTypes = ['User', 'Org', 'Role', 'Position', 'Blacklist'];
    if (!validTypes.includes(activeTabKey.value)) {
        message.info('当前标签不支持保存');
        return;
    }

    if (!selectedNode.value.id) {
        message.warning('请先选择目录或文件');
        return;
    }

    saving.value = true;

    try {
        const setType = activeTabKey.value; // 权限主体类型

        // ✅ 岗位权限为树结构，需要展开
        let base: any[] = [];

        if (setType === 'Position' && isJobPermissionTree.value) {
            // 递归展开岗位树权限
            base = flattenPermissionTree(tableData.value).filter(r => r.Unid && r.Name);
        } else {
            // 普通用户/角色/组织权限是平的
            base = tableData.value.map((r: any) => ({
                Id: r.id,
                FileOrMenu: selectedNode.value.isFile ? 'File' : 'Menu',
                FileOrMenuId: selectedNode.value.id,
                SetType: setType,
                Name: r.name,
                Unid: r.unid,
                ViewAble: r.viewAble,
                DownloadAble: r.downloadAble,
                DeleteAble: r.deleteAble,
                UploadAble: r.uploadAble,
                MenuAble: r.menuAble,
                ChangeAble: r.changeAble
            }));
        }

        let payload = [...base];

        // ✅ 继承权限到子节点
        if (inheritPermission.value) {
            const descendants = collectDescendants(treeData.value, selectedNode.value.id!);

            descendants.forEach(n => {
                base.forEach(b => {
                    payload.push({
                        ...b,
                        Id: undefined,
                        FileOrMenu: n.isFile ? 'File' : 'Menu',
                        FileOrMenuId: n.isFile ? n.fileId : n.key
                    });
                });
            });
        }

        const res = await useBatchUpdate(payload, inheritPermission.value);

        if (res.code === 200 && res.success) {
            message.success(res.message || '保存成功');

            // ✅ 重新加载权限数据
            if (setType === 'User') {
                await loadUserPermissionData(selectedNode.value.isFile);
            } else if (setType === 'Org') {
                await loadOrgPermissionData(selectedNode.value.isFile);
            } else if (setType === 'Role') {
                await loadRolePermissionData(selectedNode.value.isFile);
            } else if (setType === 'Position') {
                await loadPositionPermissionData(selectedNode.value.isFile);
            }
        } else {
            throw new Error(res.message || '保存失败');
        }

    } catch (e: any) {
        message.error(e.message || '保存异常');
    } finally {
        saving.value = false;
    }
}

function flattenPermissionTree(tree) {
    const result: any[] = []

    function dfs(nodes) {
        nodes.forEach(r => {
            result.push({
                Id: r.id,
                FileOrMenu: selectedNode.value.isFile ? 'File' : 'Menu',
                FileOrMenuId: selectedNode.value.id,
                SetType: 'Position',
                Name: r.name || r.jobName,
                Unid: r.unid,
                ViewAble: r.viewAble,
                DownloadAble: r.downloadAble,
                DeleteAble: r.deleteAble,
                UploadAble: r.uploadAble,
                MenuAble: r.menuAble,
                ChangeAble: r.changeAble
            })

            if (r.children && r.children.length > 0) {
                dfs(r.children)
            }
        })
    }

    dfs(tree)
    return result
}




/* ================ 模糊搜索文件夹 ================ */
function onSearch(val: string) {
    fetchTreeData(val)
}

/* ================ 挂载 ================ */
onMounted(() => fetchTreeData())
</script>

<style scoped>
/* ----------- 左侧树 & 通用 ----------- */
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

/* ----------- 右侧表格 ----------- */
.right-container {
    width: 77%;
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: 20px;
    background: #fff;
    border-left: 1px solid #e8e8e8;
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
