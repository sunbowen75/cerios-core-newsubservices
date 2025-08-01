<template>
  <div class="file-management">
    <!-- ================= 左侧树形结构区域 ================= -->
    <div class="sidebar">
      <!-- 侧边栏头 -->
      <div class="sidebar-header">
        <a-typography-paragraph style="overflow: auto; padding-left: 20px">
          <blockquote style="color:black; border-inline-start: 5px solid rgb(37, 97, 239)">
            <span style="font-weight: bold; color: #111111; font-size: 20px">{{ '文件管理' }}</span>
          </blockquote>
        </a-typography-paragraph>

        <a-input-search class="sidebar-search" style="overflow: auto; padding-left: 20px" v-model:value="searchValue"
          placeholder="请输入文件夹名模糊查询" enter-button @search="onSearch" @keyup.enter="onSearch(searchValue)" />
      </div>

      <!-- 树容器 -->
      <div class="tree-container">
        <a-tree style="overflow: auto; padding-left: 20px" v-model:expandedKeys="expandedKeys"
          v-model:selectedKeys="selectedKeys" :tree-data="filteredTreeData" v-if="treeData.length > 0"
          class="tree-component">
          <template #title="{ title, key, data }">
            <span @dblclick="handleTreeDblClick(key, data)"
              :class="{ 'double-clicked-node': doubleClickedKey === key }">
              <FolderOpenOutlined class="folder-icon" />
              {{ title }}
            </span>
            <Button v-if="hasMenuPermission(data.key)" class="tree-action-buttons" type="default" size="small">
              <PlusOutlined class="action-icon add-icon" @click.stop="showAddFileModal(key)" />
              <EditOutlined class="action-icon edit-icon" @click.stop="showEditFileModal(key)" />
              <DeleteOutlined class="action-icon delete-icon" @click.stop="showDeleteFileModal(key, data)" />
            </Button>
          </template>
        </a-tree>
      </div>

      <!-- ============ 新增 / 编辑 / 删除文件目录模态框 ============ -->
      <a-modal v-model:open="addfilemenuopen" class="custom-class" title="新增文件目录" @ok="addfilemenu">
        <a-form :model="addfilemenuformState">
          <a-form-item label="名称"><a-input v-model:value="addfilemenuformState.name" /></a-form-item>
          <a-form-item label="排序"><a-input v-model:value="addfilemenuformState.sort" /></a-form-item>
        </a-form>
      </a-modal>

      <a-modal v-model:open="editfilemenuopen" class="custom-class" title="编辑文件目录" @ok="editfilemenu">
        <a-form :model="editfilemenuformState">
          <a-form-item label="名称"><a-input v-model:value="editfilemenuformState.name" /></a-form-item>
          <a-form-item label="排序"><a-input v-model:value="editfilemenuformState.sort" /></a-form-item>
          <a-form-item label="上级目录">
            <a-tree-select v-model:value="editfilemenuformState.pid" :tree-data="treeSelectData"
              :field-names="{ label: 'title', value: 'key', children: 'children' }" placeholder="请选择上级目录" allow-clear
              style="width: 100%" />
          </a-form-item>

        </a-form>
      </a-modal>

      <a-modal v-model:open="deletefilemenuopen" class="custom-class" title="确认删除" @ok="deletefilemenu">
        <p>您确定要删除这条数据吗？删除后无法恢复。</p>
      </a-modal>
    </div>

    <!-- ================ 删除所有版本确认模态框 ================= -->
    <a-modal v-model:open="deleteAllVersionsVisible" title="确认删除" @ok="deleteByCodeDataModal">
      <p>是否删除当前文件的所有版本？</p>
    </a-modal>

    <!-- ======================== 右侧区域 ======================== -->
    <div class="right-container">
      <!-- 上传区（含面包屑 / 搜索 / 上传） -->
      <div class="upload-section">
        <div class="search-group">
          <!-- 面包屑 -->
          <div class="current-folder">
            <a-breadcrumb separator=">">
              <a-breadcrumb-item v-for="(item, index) in breadcrumbPath" :key="item.key">
                <folder-open-outlined v-if="index === 0" />
                <span class="breadcrumb-item">{{ item.title }}</span>
              </a-breadcrumb-item>
            </a-breadcrumb>
          </div>

          <!-- 搜索 -->
          <el-input v-model="fileName" placeholder="请输入搜索关键字" class="upload-search" style="width: 200px" clearable
            @keyup.enter.native="search" />
          <el-button type="primary" size="middle" @click="search">搜索</el-button>

          <!-- 上传 -->
          <el-button class="upload-button" type="primary" @click="openUploadDialog"
            :disabled="selectedMenuId === '1' || !canUploadCurrent">
            上传文件
          </el-button>
        </div>

        <!-- 上传文件对话框 -->
        <el-dialog v-model="dialogVisible" title="上传文件" width="50%" :before-close="handleClose">
          <el-upload class="upload-demo" drag :action="url()" multiple :auto-upload="false" :on-success="handleSuccess"
            :on-change="handleFileChange" :before-upload="beforeUpload" :data="{ menuId: selectedMenuId }"
            ref="uploadRef">
            <el-icon class="el-icon--upload"><upload-filled /></el-icon>
            <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
            <template #tip>
              <div class="el-upload__tip">支持上传 jpg/png 文件，且不超过 500KB</div>
            </template>
          </el-upload>
          <template #footer>
            <el-button @click="dialogVisible = false">取消</el-button>
            <el-button type="primary" @click="handleConfirmUpload">确定</el-button>
          </template>
        </el-dialog>

        <!-- 文件详情抽屉 -->
        <a-drawer v-model:open="fileDetailVisible" title="文件详情" width="900px" placement="right"
          class="file-detail-drawer">
          <!-- 固定高度的详情区域 -->
          <div class="compact-detail fixed-section">
            <a-descriptions bordered :column="2" size="small">
              <a-descriptions-item label="系统编码" span="1">
                {{ selectedFileRecord?.id }}
              </a-descriptions-item>
              <a-descriptions-item label="文件名称" span="1">
                {{ selectedFileRecord?.name }}
              </a-descriptions-item>
              <a-descriptions-item label="文件类型" span="1">
                {{ selectedFileRecord?.fileType }}
              </a-descriptions-item>
              <a-descriptions-item label="上级目录" span="2">
                {{ selectedFileRecord?.menuId || '/' }}
              </a-descriptions-item>
              <a-descriptions-item label="当前版本" span="1">
                {{ selectedFileRecord?.fileVersion }}
              </a-descriptions-item>
              <a-descriptions-item label="创建人" span="1">
                {{ selectedFileRecord?.modifyName }}
              </a-descriptions-item>
              <a-descriptions-item label="创建时间" span="2">
                {{ selectedFileRecord?.createTime ? dayjs(selectedFileRecord.createTime).format('YYYY-MM-DD HH:mm:ss') :
                  ''
                }}
              </a-descriptions-item>

            </a-descriptions>
          </div>

          <!-- 可滚动版本管理区域 -->
          <div class="version-management scroll-section">
            <a-divider orientation="left" :style="{ color: '#1677ff' }">
              文件版本详情
            </a-divider>

            <s-table :data-source="fileVersions" :columns="versionColumns" :pagination="false" size="small" bordered
              header-align="center" align="center" row-key="fileVersion" stripe>
              <template #bodyCell="{ column, record, index }">
                <template v-if="column.key === 'operation'">
                  <!-- 下载：文件级下载权限判断 -->
                  <a v-if="hasPermissionForFile(record.id, 'downloadAble')" @click="downloadPdfInBrowser(record)">下载</a>

                  <!-- 删除：仅第一行 && 文件级删除权限判断 -->
                  <a v-if="index === 0 && hasPermissionForFile(record.id, 'deleteAble')"
                    @click="deleteDataModal(record)">删除</a>
                </template>
              </template>
            </s-table>
          </div>

          <template #footer>
            <div style="display: flex; gap: 20px; justify-content: flex-start">
              <a-button type="primary" @click="versionUploadVisible = true" v-if="canUploadCurrent">版本上传</a-button>
              <a-button @click="fileDetailVisible = false">关闭</a-button>
            </div>
          </template>
        </a-drawer>
      </div>
      <!-- 新增版本上传模态框 -->
      <el-dialog v-model="versionUploadVisible" title="版本上传" width="50%" :before-close="handleVersionClose">
        <el-upload class="upload-demo" drag :action="versionUrl()" :auto-upload="false"
          :on-success="handleVersionSuccess" :on-change="handleFileChange"
          ::data="{ code: selectedFileRecord?.code, ...versionUploadData }" ref="versionUploadRef">
          <el-icon class="el-icon--upload">
            <upload-filled />
          </el-icon>
          <div class="el-upload__text">
            将文件拖到此处，或<em>点击上传</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">
              支持上传 jpg/png 文件，且不超过 500KB
            </div>
          </template>
        </el-upload>
        <template #footer>
          <el-button @click="versionUploadVisible = false">取消</el-button>
          <el-button type="primary" @click="handleConfirmVersionUpload">确定</el-button>
        </template>
      </el-dialog>

      <!-- 转存抽屉 -->
      <a-drawer v-model:open="transferVisible" title="选择目标文件夹" width="400px" class="transfer-drawer"
        :footer-style="{ textAlign: 'right' }">
        <a-tree :key="transferVisible" v-model:selectedKeys="transferSelectedKeys"
          :defaultExpandedKeys="getSecondLevelKeys(treeData)" :tree-data="treeData"
          :replace-fields="{ title: 'title', key: 'key' }" style="height: calc(100vh - 120px); overflow: auto">
          <template #title="{ title }">
            <span>
              <FolderOpenOutlined /> {{ title }}
            </span>
          </template>
        </a-tree>


        <template #footer>
          <div style="display: flex; gap: 20px; justify-content: flex-start">

            <a-button type="primary" @click="handleTransferConfirm">确认转存</a-button>
            <a-button @click="transferVisible = false" class="mr-2">取消</a-button>
          </div>
        </template>
      </a-drawer>

      <!-- ======================= 表格区域 ======================= -->
      <div class="table-section">
        <s-table :data-source="data" :columns="columns" :pagination="false" header-align="center" align="center"
          row-key="id" :scroll="{ y: '70vh' }" :custom-row="handleRowDblClick" stripe
          :row-class-name="(r, i) => (i % 2 === 0 ? 'even-row' : 'odd-row')">
          <template #bodyCell="{ column, record }">
            <!-- ======== 操作列 ========= -->
            <template v-if="column.key === 'operation'">
              <div style="display:flex;align-items:center;justify-content:center;gap:12px;">
                <!-- 预览：受权限控制 && 只允许 pdf / txt -->
                <a v-if="hasPermissionForFile(record.id, 'viewAble') && ['pdf', 'txt'].includes((record.fileType || '').toLowerCase())"
                  @click="openPdfInBrowser(record)">
                  预览
                </a>

                <!-- 下载 -->
                <a v-if="hasPermissionForFile(record.id, 'downloadAble')" @click="downloadPdfInBrowser(record)">
                  下载
                </a>

                <!-- 删除 -->
                <a v-if="hasPermissionForFile(record.id, 'deleteAble')" @click="showDeleteAllVersionsModal(record)">
                  删除
                </a>

                <!-- 转存 -->
                <a v-if="hasPermissionForFile(record.id, 'changeAble')" @click="showTransferModal(record)">
                  转存
                </a>
              </div>
            </template>
          </template>
        </s-table>
      </div>

      <!-- 分页 -->
      <div class="fenye-section">
        <a-pagination v-model:current="current" v-model:page-size="pageSize" :total="total" show-size-changer
          :page-size-options="['10', '20', '50']" :show-total="t => `总条数：${t}`" @showSizeChange="onShowSizeChange"
          @change="pageSizeChange" class="pagination" />

      </div>
    </div>
  </div>
</template>


<script setup lang="ts">

import { useUserStore } from '@/store/user'
import { qiankunWindow } from 'vite-plugin-qiankun/dist/helper'

import { useGlobalState } from '@/shared/useGlobalState'
import cadImg from '@/assets/fileicon/CAD.png';
import excelImg from '@/assets/fileicon/EXCEL.png';
import exeImg from '@/assets/fileicon/EXE.png';
import htmlImg from '@/assets/fileicon/HTML.png';
import iosImg from '@/assets/fileicon/IOS.png';
import musicImg from '@/assets/fileicon/MUSIC.png';
import otherImg from '@/assets/fileicon/OTHER.png';
import pdfImg from '@/assets/fileicon/PDF.png';
import pictureImg from '@/assets/fileicon/PICTURE.png';
import pptImg from '@/assets/fileicon/PPT.png';
import psdImg from '@/assets/fileicon/PSD.png';
import rarImg from '@/assets/fileicon/RAR.png';
import sqlImg from '@/assets/fileicon/SQL.png';
import txtImg from '@/assets/fileicon/TXT.png';
import videoImg from '@/assets/fileicon/VIDEO.png';
import wordImg from '@/assets/fileicon/WORD.png';
import { ref, reactive, onMounted, h, nextTick, watchEffect, watch, computed } from 'vue';
import { message, Button } from 'ant-design-vue';
import { demoUrl } from '@/utils/request'
import { PlusOutlined, EditOutlined, DeleteOutlined, FolderOpenOutlined } from '@ant-design/icons-vue';
import {
  useGetFileMenuAsync,
  useAddFileMenu,
  useUpdateFileMenu,
  useGetFileMenuById,
  useDeleteFileMenuById, useGetSysFileInfoAsync, usedownload, useDownloadMinio, usedelete, useDeleteSysFileInfoByIdAsync,
  useDeleteFileByCodeAsync, useGetSysFileInfoByCodeAsync, usedeleteAll, useAddSysFileInfoAsync, useUpdateSysFileInfo, useGetUserMessageForFile, usePreviewMinio
} from '@/api/fileupload';
import { useGetSysFilePermissionAsync, useAddSelfPermissionAsync } from '@/api/filepermission'
import { UploadFilled } from '@element-plus/icons-vue';
import dayjs from 'dayjs';
onMounted(() => {
  document.querySelectorAll('.ant-table-body').forEach((element) => {
    element.style.height = element.style.maxHeight
  })
})
/* ---------- 新增: 文件级权限联合类型 ---------- */
type PermissionFlag =
  | 'viewAble'
  | 'downloadAble'
  | 'deleteAble'
  | 'uploadAble'
  | 'menuAble'
  | 'changeAble';

/* ---------- 顶层新增文件级权限函数 ---------- */
function hasPermissionForFile(fileId: string | number, flag: PermissionFlag) {
  const perms = [
    ...userPermissions.value,
    ...rolePermissions.value,
    ...orgPermissions.value,
    ...positionPermissions.value,
    ...blacklistPermissions.value,
  ].filter(p => String(p.fileOrMenuId) === String(fileId));
  if (perms.some(p => p.setType === 'Blacklist')) return false; // 黑名单优先
  return perms.some(p => p[flag]);
}
// 1. 定义响应式数据
const userPermissions = ref<any[]>([])
const userPermissionTotal = ref(0)
const rolePermissions = ref<any[]>([])
const rolePermissionTotal = ref(0)
const orgPermissions = ref<any[]>([])
const orgPermissionTotal = ref(0)
const positionPermissions = ref<any[]>([])
const positionPermissionTotal = ref(0)
const blacklistPermissions = ref<any[]>([])
const blacklistPermissionTotal = ref(0)

// 2. 获取 Pinia 中的 userStore
const userStore = useUserStore()

// 3. 监听 userid 和 userRoles，一旦有值就触发权限拉取
watch(
  [() => userStore.userid, () => userStore.userRoles],
  ([uid, roles]) => {
    if (uid) {
      loadPermissions(uid, roles || [])
    }
  },
  { immediate: true }
)

const currentFolderPermissions = computed(() =>
  [
    ...userPermissions.value,
    ...rolePermissions.value,
    ...orgPermissions.value,
    ...positionPermissions.value,
    ...blacklistPermissions.value
  ].filter(p =>
    // 把两边都转成字符串再比
    String(p.fileOrMenuId) === String(selectedMenuId.value)
  )
)

// 按钮权限保持不变：
function hasPermission(flag: keyof Record<string, boolean>) {
  const perms = currentFolderPermissions.value
  if (perms.some(p => p.setType === 'Blacklist')) return false
  return perms.some(p => p[flag])
}

const canViewCurrent = computed(() => hasPermission('viewAble'))
const canDownloadCurrent = computed(() => hasPermission('downloadAble'))
const canDeleteCurrent = computed(() => hasPermission('deleteAble'))
const canUploadCurrent = computed(() => hasPermission('uploadAble'))
const canChangeCurrent = computed(() => hasPermission('changeAble'))
const canMenuCurrent = computed(() => hasPermission('menuAble'))


async function loadPermissions(uid: string, roles: string[]) {
  try {
    // 1. 并行拉 User / Role / Blacklist
    const userP = useGetSysFilePermissionAsync({ setType: 'User', unid: uid, pageIndex: 1, pageSize: 100 })
    const rolePs = roles.map(r =>
      useGetSysFilePermissionAsync({ setType: 'Role', unid: r, pageIndex: 1, pageSize: 100 })
    )
    const blacklistP = useGetSysFilePermissionAsync({ setType: 'Blacklist', unid: uid, pageIndex: 1, pageSize: 100 })

    const [userR, ...rest] = await Promise.all([userP, ...rolePs, blacklistP])
    const blacklistR = rest.pop()!      // 最后一个是黑名单
    const roleRs = rest                  // 中间的是角色的权限

    // 2. 存 User / Role / Blacklist
    if (userR.code === 200 && userR.success) {
      userPermissions.value = userR.data
      userPermissionTotal.value = userR.total
    }
    rolePermissions.value = roleRs
      .filter(r => r.code === 200 && r.success)
      .flatMap(r => r.data)
    if (blacklistR.code === 200 && blacklistR.success) {
      blacklistPermissions.value = blacklistR.data
      blacklistPermissionTotal.value = blacklistR.total
    }

    const msgR = await useGetUserMessageForFile({ userId: uid })

    // 先拿外层 code/success
    if (msgR.code !== 200 || !msgR.success) {
      console.warn('拿职位/组织失败', msgR.message)
      return
    }

    // 再拿真正的 DTO
    const { postsInputDtos = [], deptsDtos = [] } = msgR.data

    // 这时 deptsDtos, postsInputDtos 就是真实数组了
    console.log('deptsDtos →', deptsDtos)      // 3 条
    console.log('postsInputDtos →', postsInputDtos) // 1 条

    // 然后再生成 Promise 数组
    const orgPs = deptsDtos.map(d =>
      useGetSysFilePermissionAsync({ setType: 'Org', unid: d.deptId, pageIndex: 1, pageSize: 100 })
    )
    const posPs = postsInputDtos.map(p =>
      useGetSysFilePermissionAsync({ setType: 'Position', unid: p.postId, pageIndex: 1, pageSize: 100 })
    )

    console.log('orgPs (Promise 数组) →', orgPs) // 3 个 Promise
    console.log('posPs (Promise 数组) →', posPs) // 1 个 Promise

    // 然后并行拉
    const [orgRs, posRs] = await Promise.all([
      Promise.all(orgPs),
      Promise.all(posPs)
    ])


    // 6. 合并 Org / Position 结果
    orgPermissions.value = orgRs
      .filter(r => r.code === 200 && r.success)
      .flatMap(r => r.data)
    orgPermissionTotal.value = orgPermissions.value.length

    positionPermissions.value = posRs
      .filter(r => r.code === 200 && r.success)
      .flatMap(r => r.data)
    positionPermissionTotal.value = positionPermissions.value.length

  } catch (err) {
    console.error('权限接口异常：', err)
  } finally {
    // 7. 打印所有权限明细，方便调试
    console.log('🗂️ 权限明细 ↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓↓')
    console.table({
      User: userPermissions.value,
      Role: rolePermissions.value,
      Org: orgPermissions.value,
      Position: positionPermissions.value,
      Blacklist: blacklistPermissions.value
    })
    console.log('👆👆👆👆👆👆👆👆👆👆👆👆👆👆👆👆👆👆👆👆')
  }

}
// 1）在 <script setup> 里，添加一个基于任意 menuId 判断菜单操作权限的方法：
function hasMenuPermission(menuId: string | number) {
  // 从所有维度的权限里，筛出 fileOrMenuId === menuId 的权限项
  const perms = [
    ...userPermissions.value,
    ...rolePermissions.value,
    ...orgPermissions.value,
    ...positionPermissions.value,
    ...blacklistPermissions.value
  ].filter(p => String(p.fileOrMenuId) === String(menuId));

  // 黑名单优先
  if (perms.some(p => p.setType === 'Blacklist')) return false;
  // 再看有没有 menuAble 权限
  return perms.some(p => p.menuAble);
}


/* —— 树过滤：黑名单节点剔除；其余只要有 viewAble 就显示 */
const allViewPermissions = computed(() => [
  ...userPermissions.value,
  ...rolePermissions.value,
  ...orgPermissions.value,
  ...positionPermissions.value   // 这里也把职位/组织的可见权限考虑进去
])

const filteredTreeData = computed(() => {
  function filterNodes(nodes: any[]): any[] {
    return nodes
      .map(node => {
        if (blacklistPermissions.value.some(p => p.fileOrMenuId === node.key && p.setType === 'Blacklist'))
          return null

        const children = node.children ? filterNodes(node.children) : []
        const hasView = allViewPermissions.value.some(p => p.fileOrMenuId === node.key && p.viewAble)

        return (hasView || children.length) ? { ...node, children } : null
      })
      .filter((n): n is any => n)
  }
  return filterNodes(treeData.value)
})


// 存储树形数据和状态
const url = () => `${demoUrl}/api/SysFileInfo/UploadFile?menuId=${selectedMenuId.value}`
const treeData = ref([]);
const expandedKeys = ref([]);
const selectedKeys = ref([]);
const searchValue = ref('');
const selectedFolderName = ref('全部文件'); // 默认显示根目录名称
const doubleClickedKey = ref<string | number>('');
const breadcrumbPath = ref<Array<{ title: string, key: string }>>([]);
// 新增表单数据
const addfilemenuformState: any = reactive({
  id: '',
  code: '',
  name: '',
  menu_type: '',
  menu_level: '',
  pid: '',
  sort: 0,
  remark: '',
  userId: 0,
  version: '',
  bucketName: '',
  objectName: '',
  isInUse: 0
});

// 编辑表单数据
const editfilemenuformState = reactive({
  id: '',
  code: '',
  name: '',
  menu_type: '',
  menu_level: '',
  pid: '',
  sort: 0,
  remark: '',
  userId: 0,
  version: '',
  bucketName: '',
  objectName: '',
  isInUse: 0
});

// 控制新增、编辑、删除模态框的状态
const addfilemenuopen = ref(false);
const editfilemenuopen = ref(false);
const deletefilemenuopen = ref(false);
const deletefilemenuId = ref(null); // 用来存储当前删除的文件目录 ID
const deleteAllVersionsVisible = ref(false);
const selectedFileForDeletion = ref<any>(null);
const treeSelectData = ref([]); // 用于编辑弹窗中的上级目录选择
// 处理搜索框输入
const onSearch = (searchValue) => {
  console.log(searchValue);
  fetchData(searchValue);
};

// 打开新增 Modal 时更新 pid
const showAddFileModal = (title) => {
  addfilemenuformState.pid = title;
  addfilemenuformState.name = '';  // 清空名称
  addfilemenuformState.sort = '';  // 清空排序
  addfilemenuopen.value = true;
};

const showEditFileModal = async (key) => {
  const response = await useGetFileMenuById(key);
  if (response.code === 200 && response.success) {
    const { data } = response;

    editfilemenuformState.id = data.id;
    editfilemenuformState.code = data.code;
    editfilemenuformState.name = data.name;
    editfilemenuformState.menu_type = data.menu_Type;
    editfilemenuformState.menu_level = data.menu_Level;
    editfilemenuformState.pid = data.pid || '';
    editfilemenuformState.sort = data.sort;
    editfilemenuformState.remark = data.remark;
    editfilemenuformState.userId = data.userId;
    editfilemenuformState.version = data.version;
    editfilemenuformState.bucketName = data.bucketName;
    editfilemenuformState.objectName = data.objectName;
    editfilemenuformState.isInUse = data.isInUse;

    // ✅ 禁用当前节点和所有子孙节点
    const disabledKeys = findDescendantKeys(treeData.value, key);
    treeSelectData.value = buildDisabledTree(treeData.value, disabledKeys);

    editfilemenuopen.value = true;
  } else {
    message.error(response.message);
  }
};


// 添加查找节点路径的方法
const findNodePath = (tree: any[], key: string, path: Array<{ title: string, key: string }> = []): Array<{ title: string, key: string }> | null => {
  for (const node of tree) {
    if (node.key === key) {
      return [...path, { title: node.title, key: node.key }];
    }
    if (node.children) {
      const found = findNodePath(node.children, key, [...path, { title: node.title, key: node.key }]);
      if (found) return found;
    }
  }
  return null;
};
// 获取所有二级节点key的方法
const getSecondLevelKeys = (treeData: any[]) => {
  const keys: any[] = [];
  treeData.forEach(root => {
    if (root.children?.length) {
      root.children.forEach(child => keys.push(child.key)); // 只收集直接子节点的key
    }
  });
  return keys;
};

const showDeleteFileModal = (key, data) => {
  deletefilemenuId.value = key;
  // 根目录不能删除
  if (deletefilemenuId.value === "1") {  // 假设 "1" 是根节点 ID
    message.warning("根目录不能删除");
    return;
  }
  // 如果该节点有子节点，则不能删除
  if (data.children && data.children.length > 0) {
    message.warning("该文件夹下有子文件夹，不能删除");
    return;
  }
  deletefilemenuopen.value = true; // 打开删除确认模态框
};

const deletefilemenu = async () => {
  /* ---------- ① 先看看目录里还有没有文件 ---------- */
  const { code, success, data: list = [] } = await useGetSysFileInfoAsync({
    menuId: deletefilemenuId.value, // 只查这个目录
    pageIndex: 1,                   // 拉 1 条即可判断
    pageSize: 1
  })
  if (code === 200 && success && list.length > 0) {
    message.warning('该文件夹下还有文件，禁止删除')
    deletefilemenuopen.value = false  // 关掉弹窗
    return                            // 不再往下执行删除
  }

  /* ---------- ② 目录已空，按原逻辑删除 ---------- */
  const res = await useDeleteFileMenuById(deletefilemenuId.value)
  if (res.code === 200 && res.success) {
    message.success('删除成功')
    deletefilemenuopen.value = false
    fetchData()        // 刷新树
  } else {
    message.error(res.message)
  }
}

const addfilemenu = async () => {
  const res = await useAddFileMenu(addfilemenuformState)
  if (res.code !== 200 || !res.success) {
    return message.error(res.message)
  }


  const newMenuId = res.message

  console.log('新增目录 ID =', newMenuId)

  // ② ➜ 写权限（有 ID 才写）
  if (newMenuId) {
    await grantSelfPermission(newMenuId, 'Menu')
    await loadPermissions(userStore.userid, userStore.userRoles)
  }

  // ③ ➜ 刷新 UI
  message.success('保存成功')
  addfilemenuopen.value = false
  fetchData()
}


const editfilemenu = async () => {
  const response = await useUpdateFileMenu(editfilemenuformState);
  if (response.code === 200 && response.success) {
    message.success(response.message);
    editfilemenuopen.value = false;
    fetchData();
  } else {
    message.warning(response.message);
  }
};

// 1. 查找所有子孙节点 key（含自己）
function findDescendantKeys(tree, currentKey) {
  const keys = new Set();

  function dfs(nodes, inside = false) {
    for (const node of nodes) {
      const isCurrent = node.key === currentKey;
      const nowInside = inside || isCurrent;

      if (nowInside) {
        keys.add(node.key);
      }

      if (node.children) {
        dfs(node.children, nowInside);
      }
    }
  }

  dfs(tree);
  return keys;
}

// 2. 禁用指定 key 的节点（用于 <a-tree-select>）
function buildDisabledTree(tree, disabledKeys) {
  return tree.map(node => ({
    ...node,
    disabled: disabledKeys.has(node.key),
    children: node.children ? buildDisabledTree(node.children, disabledKeys) : []
  }));
}




async function fetchData(name?: any) {
  try {
    const apiResponse = await useGetFileMenuAsync(name);
    if (apiResponse.code === 200 && apiResponse.success) {
      treeData.value = formatTreeData(apiResponse.data);
      // 递归获取所有节点 key
      const getAllKeys = (nodes) => {
        let keys: any = [];
        nodes.forEach(node => {
          keys.push(node.key);
          if (node.children && node.children.length > 0) {
            keys = keys.concat(getAllKeys(node.children));
          }
        });
        return keys;
      };
      expandedKeys.value = getAllKeys(treeData.value);
      console.log(expandedKeys.value);
    }
  } catch (error) {
    console.error('请求失败:', error);
  }
}

const formatTreeData = (data) => {
  return data.map(item => ({
    key: item.id,
    title: item.name,
    sort: item.sort,
    code: item.code,
    menu_type: item.menu_type,
    menu_level: item.menu_level,
    remark: item.remark,
    userId: item.userId,
    version: item.version,
    bucketName: item.bucketName,
    objectName: item.objectName,
    isInUse: item.isInUse,
    children: item.children && item.children.length ? formatTreeData(item.children) : [],
  }));
}

// 默认加载树形结构数据
fetchData();

// 文件上传功能
const dialogVisible = ref(false);
const uploadRef = ref();

// 打开上传模态框
const openUploadDialog = () => {
  dialogVisible.value = true;

};

// 关闭模态框
const handleClose = () => {
  dialogVisible.value = false;
};

// 文件选择后的回调
const handleFileChange = (file: File, fileList: File[]) => {
  console.log('当前选择的文件:', file.name);
  console.log('所有已选择的文件:', fileList);
};

// // 文件上传前的校验
// const beforeUpload = (file: File) => {
//   const isLt500KB = file.size / 1024 < 500;
//   if (!isLt500KB) {
//     ElMessage.error('文件大小不能超过 500KB');
//     return false;
//   }
//   return true;
// };

// 确定上传文件
const handleConfirmUpload = () => {
  if (uploadRef.value) {
    uploadRef.value.submit();
  }
};


const handleSuccess = async (response) => {
  if (response.code === 200 && response.success) {

    /* ★★ 新增：把自己写进权限表 */
    const newId = response.message
    await grantSelfPermission(newId)
    /* ★★ 结束 */
    await loadPermissions(userStore.userid, userStore.userRoles)
    dialogVisible.value = false
    uploadRef.value?.clearFiles()
    message.success('上传成功')
    getFileList(current.value, pageSize.value, fileName.value, selectedMenuId.value)
  }
  console.log('upload resp -->', response)

}


// 显示删除确认模态框
const showDeleteAllVersionsModal = (record) => {
  selectedFileForDeletion.value = record;
  deleteAllVersionsVisible.value = true;
};

const data = ref([]);
const fileName = ref('');
const current = ref(1);
const pageSize = ref(10);
const total = ref(0);
const fileVersions = ref([]);
const fileTypeImages = {
  cad: cadImg,
  xlsx: excelImg,
  exe: exeImg,
  html: htmlImg,
  ios: iosImg,
  music: musicImg,
  other: otherImg,
  pdf: pdfImg,
  picture: pictureImg,
  ppt: pptImg,
  psd: psdImg,
  rar: rarImg,
  sql: sqlImg,
  txt: txtImg,
  video: videoImg,
  docx: wordImg,
};

const columns = [
  {
    title: ' 序号',
    width: 50,
    dataIndex: 'index',
    key: 'index',
    fixed: 'left',
    align: 'center',
  },

  {
    title: '文件名 ',
    dataIndex: 'name',
    key: 'name',
    width: 200,
  },

  {
    title: '文件类型',
    dataIndex: 'fileType',
    align: 'center',

    key: 'fileType',
    width: 80,
    customRender: ({ text }) => {
      // 将文件类型转换为小写，便于匹配映射
      const lowerType = text ? text.toLowerCase() : 'other';
      // 从映射对象中获取对应的图片路径，如果不存在则使用 other 类型的图标
      const imageUrl = fileTypeImages[lowerType] || fileTypeImages['other'];
      return h('img', {
        src: imageUrl,
        alt: text,
        style: 'width:30px;height:30px;'
      });
    }
  },


  {
    title: '文件大小（KB） ',
    dataIndex: 'fileSize',
    key: 'fileSize',
    align: 'center',

    width: 100
  },
  {
    title: '文件版本 ',
    dataIndex: 'fileVersion',
    key: 'fileVersion',
    align: 'center',

    width: 80
  },



  {
    title: '更新时间 ',
    dataIndex: 'modifyTime',
    key: 'modifyTime',
    align: 'center',

    width: 100,
    customRender: ({ text }) => {
      return text ? dayjs(text).format('YYYY-MM-DD HH:mm:ss') : '';
    }

  },
  {
    title: '操作',
    align: 'center',

    key: 'operation',
    fixed: 'right',
    width: 180,

  },
];

const versionColumns = [
  { title: '版本号', dataIndex: 'fileVersion', key: 'fileVersion', width: 50, },
  { title: '文件名', dataIndex: 'name', key: 'name', width: 200, },
  {
    title: '更新时间', dataIndex: 'modifyTime', key: 'modifyTime', width: 100,
    customRender: ({ text }) => {
      return text ? dayjs(text).format('YYYY-MM-DD HH:mm:ss') : '';
    }
  },
  {
    title: '操作',
    key: 'operation',
    width: 100,
    slots: {
      customRender: 'operation'
    }
  }
];
// 获取文件信息的异步函数（先过滤再分页）
async function getFileList(page = 1, size = 10, filename = '', menuId = '1') {
  const query: any = { name: filename, pageIndex: 1, pageSize: 9999 };
  if (menuId !== "1") query.menuId = menuId;
  const { code, success, data: list } = await useGetSysFileInfoAsync(query);
  if (code !== 200 || !success) return;
  const visible = list.filter(f => hasPermissionForFile(f.id, 'viewAble'));
  total.value = visible.length;
  const start = (page - 1) * size;
  data.value = visible.slice(start, start + size).map((f, i) => ({ ...f, index: start + i + 1 }));
}




const selectedMenuId = ref('1'); // 记录当前选中的文件夹ID
// 页码变更
function pageSizeChange(page) {
  current.value = page;
  getFileList(current.value, pageSize.value, fileName.value, selectedMenuId.value);
}

// 每页数量变更
function onShowSizeChange(current, newPageSize) {
  pageSize.value = newPageSize;
  getFileList(current, pageSize.value, fileName.value, selectedMenuId.value);
}

//查询
function search() {
  getFileList(current.value, pageSize.value, fileName.value, selectedMenuId.value);
}
search()

const handleTreeDblClick = (key, data) => {

  doubleClickedKey.value = key;
  current.value = 1;
  selectedMenuId.value = key;
  selectedFolderName.value = data.title || '未命名文件夹';
  getFileList(current.value, pageSize.value, fileName.value, key);
  const path = findNodePath(treeData.value, key) || [];
  breadcrumbPath.value = path;
};


// 预览私有桶里的 PDF/TXT
const openPdfInBrowser = async (record) => {
  const bucket = record.bucketName
  const objectName = record.objectName

  try {
    const resp = await usePreviewMinio(bucket, objectName)
    const payload = resp

    // 解构时同时处理大小写：
    const success = payload.success ?? payload.Success
    const url = payload.url ?? payload.Url
    const msg = payload.message ?? payload.Message

    if (success) {
      window.open(url, '_blank')
    } else {
      // 后端可能返回 Message，也可能返回 message
      message.error(msg || '预览失败')
    }
  } catch (err) {
    console.error('获取预览链接失败', err)
    message.error('获取预览链接失败')
  }
}



//下载
// const downloadPdfInBrowser = async (record) => {
//   let url = record.filePath;
//   let name = record.name;

//   try {
//     const response = await usedownload(url); // 确保 usedownload 设置了 responseType: 'blob'

//     // 检查 response.data 是否为 Blob 对象
//     console.log(response.data instanceof Blob); // 应该输出 true

//     // 创建一个 Blob URL
//     const blobUrl = window.URL.createObjectURL(response.data);
//     // 创建一个隐藏的 <a> 标签并模拟点击下载
//     const link = document.createElement('a');
//     link.href = blobUrl;
//     // 根据需要设置下载文件名，可从响应头中提取或使用固定名称
//     link.download = name;
//     document.body.appendChild(link);
//     link.click();
//     document.body.removeChild(link);
//     window.URL.revokeObjectURL(blobUrl);
//     message.success('下载成功');
//   } catch (error) {
//     console.error('下载出错:', error);
//     message.error('下载出错');
//   }
// };
// 在浏览器中下载 Blob 的通用方法
const downloadBlob = (blob, filename) => {
  const blobUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(blobUrl);
}

// 用于下载 PDF（或其他文件）的主函数
const downloadPdfInBrowser = async (record) => {
  // 从 record 中取出 MinIO 所需的桶名和对象名
  const { bucketName, objectName, name: filename } = record;

  try {
    // 调用新的 MinIO 下载方法
    const response = await useDownloadMinio(bucketName, objectName);

    // 确认拿到的是 Blob
    console.log(response.data instanceof Blob); // 应该输出 true

    // 下载
    downloadBlob(response.data, filename);
    message.success('下载成功');
  } catch (error) {
    console.error('下载出错:', error);
    message.error('下载出错');
  }
}

//内表删除
const deleteDataModal = async (record) => {
  let url = record.filePath;
  let id = record.id;
  const response = await usedelete(url);
  const dataresponse = await useDeleteSysFileInfoByIdAsync(id);
  if (response.code === 200 && response.success && dataresponse.code === 200 && dataresponse.success) {
    message.success('删除成功');
    getFileList(current.value, pageSize.value, fileName.value, selectedMenuId.value);
    getVersionFileList(record.code); // 新增这行

  } else {


  }
}
//外表删除
const deleteByCodeDataModal = async () => {
  if (!selectedFileForDeletion.value) return;

  const code = selectedFileForDeletion.value.code;
  const response = await usedeleteAll(code);
  const dataresponse = await useDeleteFileByCodeAsync(code);

  if (response.code === 200 && response.success && dataresponse.code === 200 && dataresponse.success) {
    message.success('删除成功');
    deleteAllVersionsVisible.value = false;
    getFileList(current.value, pageSize.value, fileName.value, selectedMenuId.value);
    getVersionFileList(selectedFileForDeletion.value.code);
  } else {
    message.error(response.message);
  }

  selectedFileForDeletion.value = null;
};

// 转存
const transferVisible = ref(false);
const transferSelectedKeys = ref<(string | number)[]>([]);
const currentTransferFile = ref<any>(null); // 存储当前要转存的文件

const showTransferModal = (record) => {
  currentTransferFile.value = {
    code: record.code,
    targetCode: record.code
  };
  transferVisible.value = true;


};


// 转存确认处理
const handleTransferConfirm = async () => {
  if (!transferSelectedKeys.value.length) {
    message.warning('请选择目标文件夹');
    return;
  }

  try {
    const targetMenuId = transferSelectedKeys.value[0];

    // 1. 获取所有版本文件
    const versionsResponse = await useGetSysFileInfoByCodeAsync(currentTransferFile.value.code);
    if (versionsResponse.code !== 200) throw new Error(versionsResponse.message);

    // 2. 批量更新目录
    const updatePromises = versionsResponse.data.map(async (file) => {
      const updateResponse = await useUpdateSysFileInfo({
        ...file,
        menuId: targetMenuId
      });
      if (updateResponse.code !== 200) throw new Error(updateResponse.message);
      return updateResponse;
    });

    // 3. 等待所有更新完成
    await Promise.all(updatePromises);

    // 4. 刷新数据
    message.success(`成功转存${versionsResponse.data.length}个文件版本`);
    transferVisible.value = false;
    getFileList(current.value, pageSize.value, fileName.value, selectedMenuId.value);

    // 如果当前在查看文件详情，刷新版本列表
    if (selectedFileRecord.value?.code === currentTransferFile.value.code) {
      getVersionFileList(currentTransferFile.value.code);
    }

  } catch (error) {
    console.error('转存失败:', error);
    message.error(`转存失败: ${error.message}`);

    // 失败时尝试回滚
    try {
      await useUpdateSysFileInfo({
        code: currentTransferFile.value.code,
        menuId: currentTransferFile.value.targetCode
      });
    } catch (rollbackError) {
      console.error('回滚失败:', rollbackError);
    }
  }
};


//?
// 新增响应式变量
const fileDetailVisible = ref(false);
const versionUploadVisible = ref(false);
const selectedFileRecord = ref<any>(null);
const versionUploadRef = ref();

// 版本上传URL

const versionUrl = () => {
  const menuId = selectedFileRecord.value?.menuId;
  // 如果你不想 fallback 到 default-bucket，可以去掉 || 后面那段
  return `${demoUrl}/api/SysFileInfo/UploadFile?menuId=${menuId}&code=${selectedFileRecord.value?.code}`;
}


// 表格行双击处理
const handleRowDblClick = (record) => {
  return {
    onDblclick: () => {
      selectedFileRecord.value = record;
      fileDetailVisible.value = true;
      getVersionFileList(record.code); // 新增这行
    }
  };
};

// 版本上传确认
const handleConfirmVersionUpload = () => {
  if (versionUploadRef.value) {
    versionUploadRef.value.submit();
  }
};

// 版本上传成功处理
const handleVersionSuccess = async (response) => {
  if (response.code === 200 && response.success) {

    /* ★★ 新增：版本文件也给自己赋权 */
    const newId = response.message
    await grantSelfPermission(newId)
    /* ★★ 结束 */
    await loadPermissions(userStore.userid, userStore.userRoles)
    versionUploadVisible.value = false
    versionUploadRef.value?.clearFiles()
    message.success('版本上传成功')

    if (selectedFileRecord.value?.code) {
      getVersionFileList(selectedFileRecord.value.code)
    }
    getFileList(current.value, pageSize.value, fileName.value, selectedMenuId.value)
  }
}


// 关闭版本上传模态框
const handleVersionClose = () => {
  versionUploadVisible.value = false;
};

async function getVersionFileList(code: string) {
  const response = await useGetSysFileInfoByCodeAsync(code);
  if (response.code === 200) {
    // 新增排序逻辑
    const sortedData = response.data.sort((a, b) => {
      // 假设版本号为数字格式（如 1.0.0），使用语义化版本比较
      const versionA = a.fileVersion.split('.').map(Number);
      const versionB = b.fileVersion.split('.').map(Number);

      // 逐级比较版本号
      for (let i = 0; i < Math.max(versionA.length, versionB.length); i++) {
        const partA = versionA[i] || 0;
        const partB = versionB[i] || 0;
        if (partB > partA) return 1;   // 降序排列
        if (partB < partA) return -1;
      }
      return 0;
    });

    fileVersions.value = sortedData.map((item, index) => ({
      ...item,
      index: index + 1
    }));
  } else {
    message.error(response.message);
  }
}


/** 上传成功后给自己写一条 User→File 权限（已存在会被后端自动忽略） */
async function grantSelfPermission(
  resourceId: string,
  resourceType: 'File' | 'Menu' = 'File'
) {
  if (!resourceId || !userStore.userid) return

  try {
    const res = await useAddSelfPermissionAsync({
      resourceId,                    // <── 后端新版字段名
      userId: userStore.userid,
      userName: userStore.userid,  // 没有独立用户名就用 uid
      resourceType                  // File / Menu
    })

    if (!(res.code === 200 && res.success)) {
      console.debug('写权限接口返回异常：', res.message)
    }
  } catch (err) {
    console.debug('写权限接口调用失败：', err)
  }
}



</script>

<style lang="scss">
.file-management {
  display: flex;
  height: 100%;
  /* 确保父级有高度 */
}

.sidebar {
  width: 23%;
  display: flex;
  flex-direction: column;
  height: 100%;
  border-right: 1px solid #ccc;
  background: #fff;
}

.sidebar-header {

  flex: 0 0 8%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  /* 垂直居中 */

}

.sidebar-title {
  margin: 0;
  /* 移除默认外边距 */
  overflow: visible;
  /* 去掉滚动 */
}

.sidebar-search {
  width: 360px;
  /* 原来写在 style 上的值 */
  margin-top: -15px;
}

.tree-container {
  height: calc(100% - 8%);
  overflow: auto;
}


// .folder-icon {
//   margin-right: 8px;
//   color: inherit;
// }

.tree-action-buttons {
  margin-left: 10px;
  font-size: 12px;
  border: none;
  background: transparent;
}

.action-icon {
  margin-right: 5px;
}

.add-icon {
  color: #52c41a;
}

.edit-icon {
  color: #1890ff;
}

.delete-icon {
  color: #f5222d;
}

// /* 分割线 */
// .divider {
//   width: 1px;
//   background-color: #e8e8e8;
//   height: 100%;
// }

/* 右侧区域 */
.right-container {
  width: 77%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.upload-section {
  height: 6%;
  background-color: rgb(255, 255, 255);
  border-bottom: 1px solid #ccc;
  display: flex;
  align-items: center;
  padding: 6px;
  /* 垂直居中 */
}

.table-section {
  height: 88%;
  background: white;
  // border: #1890ff 1px solid;
}

/* 搜索组容器，推到右侧并设置内部分布 */
.search-group {
  display: flex;
  justify-content: space-between;
  /* 左右分离 */
  align-items: center;
  /* 垂直居中 */
  width: 100%;
}

.current-folder {
  display: flex;
  align-items: center;
  margin-right: auto;
  /* 关键：将标题推向最左侧 */
  font-size: 20px;
  font-weight: 400;
}


.fenye-section {
  display: flex;
  padding-right: 5px;
  justify-content: end;
  align-items: center;
  background-color: rgb(255, 255, 255);
}




/* 上传组件 demo */
.upload-demo {
  text-align: center;
}


/* 不知道具体有什么用处的文件详情样式 */
.compact-detail .ant-descriptions-item-label {
  min-width: 80px !important;
}

.compact-detail .ant-descriptions-row>td {
  padding: 8px 12px !important;
}

.version-management {
  margin-top: 16px;
}

.table-header {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
}



/* 固定区域 */
.fixed-section {
  padding: 24px;
  border-bottom: 1px solid #f0f0f0;
  flex-shrink: 0;
}

/* 滚动区域 */
.scroll-section {
  flex: 1;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: 24px;
}



/* 隔行换色 */
:deep(.ant-table-tbody) tr.even-row td {
  background-color: rgb(241, 244, 249);
}

:deep(.ant-table-tbody) tr.odd-row td {
  background-color: white;
}



/* 添加双击节点的样式 */
:deep(.ant-tree-treenode) .double-clicked-node {
  color: #1890ff !important;
  /* Ant Design的蓝色 */
  font-weight: 500;
}
</style>
