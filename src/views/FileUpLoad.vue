<template>
  <div class="file-management">
    <!-- 左侧树形结构区域 -->
    <div class="sidebar">

      <a-typography-paragraph style="overflow: auto; padding-left: 20px">
        <blockquote style="color: black; border-inline-start: 5px solid rgb(37, 97, 239) !important">
          <span style="font-weight: bold; color: #111111; font-size: 30px">{{ "文件管理" }}</span>
        </blockquote>
      </a-typography-paragraph>
      <!-- 搜索框 -->
      <a-input-search v-model:value="searchValue" placeholder="请输入文件夹名模糊查询" enter-button @search="onSearch"
        @keyup.enter="onSearch(searchValue)" />

      <!-- 树形结构 -->
      <a-tree v-model:expandedKeys="expandedKeys" v-model:selectedKeys="selectedKeys" :tree-data="treeData"
        v-if="treeData.length > 0" class="tree-component">
        <template #title="{ title, key, data }">
          <span @dblclick="handleTreeDblClick(key, data)" :class="{ 'double-clicked-node': doubleClickedKey === key }">

            <FolderOpenOutlined class="folder-icon" />
            {{ title }}
          </span>
          <Button class="tree-action-buttons" type="default" size="small">
            <PlusOutlined class="action-icon add-icon" @click="showAddFileModal(key)" />
            <EditOutlined class="action-icon edit-icon" @click="showEditFileModal(key)" />
            <DeleteOutlined class="action-icon delete-icon" @click="showDeleteFileModal(key, data)" />
          </Button>
        </template>
      </a-tree>

      <!-- 新增文件目录模态框 -->
      <a-modal v-model:open="addfilemenuopen" class="custom-class" title="新增文件目录" @ok="addfilemenu">
        <a-form :model="addfilemenuformState">
          <a-form-item label="名称">
            <a-input v-model:value="addfilemenuformState.name" />
          </a-form-item>
          <a-form-item label="排序">
            <a-input v-model:value="addfilemenuformState.sort" />
          </a-form-item>
        </a-form>
      </a-modal>

      <!-- 编辑文件目录模态框 -->
      <a-modal v-model:open="editfilemenuopen" class="custom-class" title="编辑文件目录" @ok="editfilemenu">
        <a-form :model="editfilemenuformState">
          <a-form-item label="名称">
            <a-input v-model:value="editfilemenuformState.name" />
          </a-form-item>
          <a-form-item label="排序">
            <a-input v-model:value="editfilemenuformState.sort" />
          </a-form-item>
        </a-form>
      </a-modal>

      <!-- 删除文件目录模态框 -->
      <a-modal v-model:open="deletefilemenuopen" class="custom-class" title="确认删除" @ok="deletefilemenu">
        <p>您确定要删除这条数据吗？删除后无法恢复。</p>
      </a-modal>
    </div>

    <!-- 新增：删除所有版本确认模态框 -->
    <a-modal v-model:open="deleteAllVersionsVisible" title="确认删除" @ok="deleteByCodeDataModal">
      <p>是否删除当前文件的所有版本？</p>
    </a-modal>
    <!-- 右侧区域 -->
    <div class="right-container">
      <!-- 当前文件夹显示 -->

      <!-- 上传区域 -->
      <div class="upload-section">

        <!-- 搜索容器，包含搜索框和搜索按钮 -->
        <div class="search-group">
          <div class="current-folder">
            <folder-open-outlined />
            {{ selectedFolderName }}
          </div>
          <el-input v-model="fileName" placeholder="请输入搜索关键字" class="upload-search" style="width: 200px;" clearable
            @keyup.enter.native="search">
          </el-input>
          <el-button type="primary" size="middle" @click="search">
            搜索
          </el-button>
          <el-button class="upload-button" type="primary" @click="openUploadDialog" :disabled="selectedMenuId === '1'">
            上传文件
          </el-button>
        </div>
        <!-- 模态框 -->
        <el-dialog v-model="dialogVisible" title="上传文件" width="50%" :before-close="handleClose">
          <!-- 文件上传组件 -->
          <el-upload class="upload-demo" drag :action=url() multiple :auto-upload="false" :on-success="handleSuccess"
            :on-change="handleFileChange" :before-upload="beforeUpload" :data="{ menuId: selectedMenuId }"
            ref="uploadRef">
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

          <!-- 模态框底部按钮 -->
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
            <a-divider orientation="left" :style="{
              color: '#1677ff',

            }">
              文件版本详情
            </a-divider>

            <a-table :columns="versionColumns" :data-source="fileVersions"
              :rowClassName="(record, index) => index % 2 === 0 ? 'even-row' : 'odd-row'" :pagination="false"
              size="small" bordered :scroll="{ y: 'calc(100vh - 420px)' }">
              <template #operation="{ record, index }">
                <!-- 下载按钮 -->
                <a @click="downloadPdfInBrowser(record)" class="mr-8">
                  下载
                </a>

                <!-- 删除按钮（仅第一行显示） -->
                <a v-if="index === 0" @click="deleteDataModal(record)">
                  删除
                </a>
              </template>
            </a-table>
          </div>

          <template #footer>
            <a-button type="primary" size="large" @click="versionUploadVisible = true" class="mr-2">
              <template #icon>
                <UploadOutlined />
              </template>
              版本上传
            </a-button>
            <a-button @click="fileDetailVisible = false" size="large"> 关闭</a-button>
          </template>
        </a-drawer>
        <!-- 新增版本上传模态框 -->
        <el-dialog v-model="versionUploadVisible" title="版本上传" width="50%" :before-close="handleVersionClose">
          <el-upload class="upload-demo" drag :action="versionUrl()" :auto-upload="false"
            :on-success="handleVersionSuccess" :on-change="handleFileChange" ::data="{
              code: selectedFileRecord?.code, ...versionUploadData
            }" ref="versionUploadRef">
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
        <!-- 转存模态框 -->
        <!-- 转存抽屉 -->
        <a-drawer v-model:open="transferVisible" title="选择目标文件夹" width="400px" class="transfer-drawer"
          :footer-style="{ textAlign: 'right' }">
          <a-tree v-model:selectedKeys="transferSelectedKeys" v-model:expandedKeys="transferExpandedKeys"
            :tree-data="treeData" :replace-fields="{ title: 'title', key: 'key' }"
            style="height: calc(100vh - 120px); overflow: auto">
            <template #title="{ title }">
              <span>
                <FolderOpenOutlined /> {{ title }}
              </span>
            </template>
          </a-tree>

          <template #footer>
            <a-button @click="transferVisible = false" class="mr-2">取消</a-button>
            <a-button type="primary" @click="handleTransferConfirm">确认转存</a-button>
          </template>
        </a-drawer>
      </div>

      <!-- 下方内容区域 -->
      <div class="content-section">

        <a-table :pagination="false" :customRow="handleRowDblClick"
          :rowClassName="(record, index) => index % 2 === 0 ? 'even-row' : 'odd-row'" :columns="columns"
          :data-source="data" :scroll="{ y: ' 66vh' }">
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'operation'">
              <a @click="openPdfInBrowser(record)"> 预览</a>
            </template>
            <template v-if="column.key === 'operation'">
              <a @click="downloadPdfInBrowser(record)"> 下载</a>
            </template>
            <template v-if="column.key === 'operation'">
              <a @click="showDeleteAllVersionsModal(record)"> 删除</a>
            </template>
            <template v-if="column.key === 'operation'">
              <a @click="showTransferModal(record)"> 转存</a>
            </template>
          </template>
        </a-table>
      </div>
      <div class="content-section">
        <a-pagination v-model:current="current" v-model:page-size="pageSize" :total="total"
          :show-total="(total) => `总条数：${total} `" class="pagination" show-size-changer
          @showSizeChange="onShowSizeChange" @change="pageSizeChange" />

      </div>

    </div>
  </div>
</template>

<script setup lang="ts">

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
import { ref, reactive, onMounted, h } from 'vue';
import { message, Button } from 'ant-design-vue';
import { demoUrl } from '@/utils/request'
import { PlusOutlined, EditOutlined, DeleteOutlined, FolderOpenOutlined } from '@ant-design/icons-vue';
import {
  useGetFileMenuAsync,
  useAddFileMenu,
  useUpdateFileMenu,
  useGetFileMenuById,
  useDeleteFileMenuById, useGetSysFileInfoAsync, usedownload, usedelete, useDeleteSysFileInfoByIdAsync,
  useDeleteFileByCodeAsync, useGetSysFileInfoByCodeAsync, usedeleteAll, useAddSysFileInfoAsync, useUpdateSysFileInfo
} from '@/api/fileupload';
import { UploadFilled } from '@element-plus/icons-vue';
import dayjs from 'dayjs';
onMounted(() => {
  document.querySelectorAll('.ant-table-body').forEach((element) => {
    element.style.height = element.style.maxHeight
  })
})

const url = () => {
  return `${demoUrl}/api/SysFileInfo/UploadFile?menuId=${selectedMenuId.value}`
}
// 存储树形数据和状态
const treeData = ref([]);
const expandedKeys = ref([]);
const selectedKeys = ref([]);
const searchValue = ref('');
const selectedFolderName = ref('全部文件'); // 默认显示根目录名称
const doubleClickedKey = ref<string | number>('');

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
    editfilemenuopen.value = true;
  } else {
    message.error(response.message);
  }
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
  const response = await useDeleteFileMenuById(deletefilemenuId.value);
  if (response.code === 200 && response.success) {
    message.success('删除成功');
    deletefilemenuopen.value = false;
    fetchData(); // 刷新树形数据
  } else {
    message.error(response.message);
  }
};

const addfilemenu = async () => {
  const response = await useAddFileMenu(addfilemenuformState);
  if (response.code === 200 && response.success) {
    message.success('保存成功');
    addfilemenuopen.value = false;
    fetchData();
  } else {
    message.error(response.message);
  }
};

const editfilemenu = async () => {
  const response = await useUpdateFileMenu(editfilemenuformState);
  if (response.code === 200 && response.success) {
    message.success('编辑成功');
    editfilemenuopen.value = false;
    fetchData();
  }
};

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


const handleSuccess = (response, file, fileList) => {

  if (response.code === 200 && response.success) {
    dialogVisible.value = false;
    // 新增：上传成功后清除文件列表
    if (uploadRef.value) {
      uploadRef.value.clearFiles();
    }
    message.success('上传成功');
    getFileList(current.value, pageSize.value, fileName.value, selectedMenuId.value);
  }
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
    width: 100,
    dataIndex: 'index',
    key: 'index',
    fixed: 'left',
  },
  // {
  //   title: '编码',
  //   width: 100,
  //   dataIndex: 'code',
  //   key: 'code',
  //   fixed: 'left',
  // },
  {
    title: '文件名 ',
    dataIndex: 'name',
    key: 'name',
    width: 150,
  },
  // {
  //   title: '目录ID ',
  //   dataIndex: 'menuId',
  //   key: 'menuId',
  //   width: 150,
  // },
  {
    title: '文件类型',
    dataIndex: 'fileType',
    key: 'fileType',
    width: 150,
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

  // {
  //   title: '失效事件 ',
  //   dataIndex: 'expireTime',
  //   key: 'expireTime',
  //   width: 150,
  // },
  // {
  //   title: '文件等级 ',
  //   dataIndex: 'fileLevel',
  //   key: 'fileLevel',
  //   width: 150,
  // },
  // {
  //   title: '文件路径 ',
  //   dataIndex: 'filePath',
  //   key: 'filePath',
  //   width: 150,
  // },
  // {
  //   title: '备注 ',
  //   dataIndex: 'remark',
  //   key: 'remark',
  //   width: 150,
  // },
  {
    title: '文件大小（KB） ',
    dataIndex: 'fileSize',
    key: 'fileSize',
    width: 150
  },
  {
    title: '文件版本 ',
    dataIndex: 'fileVersion',
    key: 'fileVersion',
    width: 150
  },
  // {
  //   title: 'mimio桶名称 ',
  //   dataIndex: 'bucketName',
  //   key: 'bucketName',
  //   width: 150,
  // },
  // {
  //   title: 'mimio文件名称 ',
  //   dataIndex: 'objectName',
  //   key: 'objectName',
  //   width: 150,
  // },


  {
    title: '更新时间 ',
    dataIndex: 'modifyTime',
    key: 'modifyTime',
    width: 150,
    customRender: ({ text }) => {
      return text ? dayjs(text).format('YYYY-MM-DD HH:mm:ss') : '';
    }

  },
  {
    title: '操作',
    key: 'operation',
    fixed: 'right',
    width: 150,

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
// 获取文件信息的异步函数
async function getFileList(page, size, filename, menuId) {
  // 构建基础查询参数
  const query = {
    name: filename,
    pageIndex: page,
    pageSize: size,
  };

  // 如果 menuId 存在并且不为 "1"（"1"代表全部文件），则加上筛选条件
  if (menuId && menuId !== "1") {
    query.menuId = menuId;
  }

  // 调用后端 API 获取数据
  const response = await useGetSysFileInfoAsync(query);

  if (response.code === 200) {
    // 添加正序序号
    data.value = response.data.map((item, index) => ({
      ...item,
      index: (page - 1) * size + index + 1,
    }));
    total.value = response.total;
  } else {
    console.error(`Request failed with status ${response.message}`);
  }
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
  // 新增：设置双击标识
  doubleClickedKey.value = key;
  // setTimeout(() => {
  //   doubleClickedKey.value = ''; // 1秒后清除高亮
  // }, 1000);

  current.value = 1;
  selectedMenuId.value = key;
  selectedFolderName.value = data.title || '未命名文件夹';
  getFileList(current.value, pageSize.value, fileName.value, key);
};


//预览
const openPdfInBrowser = (record) => {
  let url = record.filePath; // 假设后端返回的字段名是 filePath

  // 如果 filePath 为绝对路径，且包含 "wwwroot"，转换为相对路径
  const marker = 'wwwroot';
  const idx = url.indexOf(marker);
  if (idx !== -1) {
    // 截取 wwwroot 之后的部分
    url = url.slice(idx + marker.length).replace(/\\/g, '/');
    if (!url.startsWith('/')) {
      url = '/' + url;

    }
  }
  console.log('预览文件的 URL:', url); // 在控制台打印 URL
  window.open('http://localhost:5235' + url, '_blank');
};


//下载
const downloadPdfInBrowser = async (record) => {
  let url = record.filePath;
  let name = record.name;

  try {
    const response = await usedownload(url); // 确保 usedownload 设置了 responseType: 'blob'

    // 检查 response.data 是否为 Blob 对象
    console.log(response.data instanceof Blob); // 应该输出 true

    // 创建一个 Blob URL
    const blobUrl = window.URL.createObjectURL(response.data);
    // 创建一个隐藏的 <a> 标签并模拟点击下载
    const link = document.createElement('a');
    link.href = blobUrl;
    // 根据需要设置下载文件名，可从响应头中提取或使用固定名称
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
    message.success('下载成功');
  } catch (error) {
    console.error('下载出错:', error);
    message.error('下载出错');
  }
};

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
    message.error(response.message);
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

// 显示转存对话框
const showTransferModal = (record) => {
  currentTransferFile.value = {
    code: record.code,  // 记录文件编码
    targetCode: record.code  // 保留原始编码用于回滚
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
// 新代码（使用code代替menuId）
const versionUrl = () => {
  console.log(selectedFileRecord.value?.code);
  return `${demoUrl}/api/SysFileInfo/UploadFile?menuId=null&code=${selectedFileRecord.value?.code}`;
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
const handleVersionSuccess = (response) => {
  if (response.code === 200 && response.success) {
    versionUploadVisible.value = false;
    if (versionUploadRef.value) {
      versionUploadRef.value.clearFiles();
    }
    message.success('版本上传成功');
    // 新增：重新加载版本列表
    if (selectedFileRecord.value?.code) {
      getVersionFileList(selectedFileRecord.value.code);
    } else {
      console.warn('未找到当前文件的code');
    }
    getFileList(current.value, pageSize.value, fileName.value, selectedMenuId.value);


  }
};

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

</script>

<style scoped>
.file-management {
  width: 100%;
  height: 100%;
  display: flex;
}

/* 左侧树形区域 */
.sidebar {
  width: 23%;
  height: 100%;
  padding: 10px;
  background-color: rgb(255, 255, 255);
}

.sidebar-header {
  font-size: 30px;
  font-weight: bold;
  margin-bottom: 16px;
}

.tree-component {
  height: 500px;
  overflow: auto;
  margin-top: 20px;
}

.folder-icon {
  margin-right: 8px;
  color: inherit;
}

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

/* 分割线 */
.divider {
  width: 1px;
  background-color: #e8e8e8;
  height: 100%;
}

/* 右侧区域 */
.right-container {
  width: 77%;
  height: 100%;
  display: flex;
  flex-direction: column;
}

.upload-section {
  height: 8%;
  background-color: rgb(255, 255, 255);
  border-bottom: 1px solid #ccc;
  display: flex;
  align-items: center;
  padding: 6px;
  /* 垂直居中 */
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

.controls-container {
  display: flex;
  gap: 8px;
  /* 控件间距 */
  align-items: center;
}

.upload-button {
  /* 取消绝对定位，改为常规的 margin 设置 */
  margin-left: 20px;


}

.content-section {
  display: flex;
  justify-content: flex-end;
  /* 水平靠右 */
  padding: 16px 24px;
  /* 添加适当的内边距 */
  background-color: white;
  border-top: 1px solid #f0f0f0;
  /* 可选顶部边框 */
}

.fenye-section {
  height: 2%;
  background-color: rgb(116, 42, 42);
  position: relative;
  display: flex;
  /* 使用 flex 布局 */
  flex-direction: column;
  /* 垂直排列 */
}

.full-height-table {
  flex: 1;
  /* 让表格占满剩余空间 */
  height: 100%;
  /* 确保表格高度为 100% */
  overflow: auto;
  /* 允许表格内容滚动 */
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

/* 表格紧凑样式 */
.version-management .ant-table-thead>tr>th {
  padding: 8px !important;
}

.version-management .ant-table-tbody>tr>td {
  padding: 8px !important;
}

/* 新增抽屉样式 */
.file-detail-drawer {
  display: flex;
  flex-direction: column;
}

.file-detail-drawer :deep(.ant-drawer-body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 0;
  overflow: hidden;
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

.version-management {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.version-management :deep(.ant-table) {
  flex: 1;
  overflow: auto;
}

/* 调整表格容器高度 */
.version-management :deep(.ant-table-container) {
  height: 100%;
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

/* 如果需要添加过渡效果
:deep(.ant-tree-node-content-wrapper) span {
  transition: color 0.3s ease;
} */
</style>
