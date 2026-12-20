<template>
<view class="page-container">
  <view class="container">
    <!-- 上传卡片 双选择按钮，无chooseFile时隐藏本地按钮 -->
    <view class="upload-card">
      <view class="upload-title">上传 Word 文档</view>
      <view class="upload-desc">支持 .doc / .docx 格式</view>
      <view class="upload-btn-group">
        <!-- 仅微信小程序显示本地文件按钮 -->
        <view 
          v-if="isMpWeixin && hasChooseFile" 
          class="upload-btn local-btn" 
          @click="selectLocalWordFile"
        >
          <u-icon name="folder" size="40" color="#2979FF"></u-icon>
          <text>本地文件</text>
        </view>
        <view class="upload-btn chat-btn" @click="selectChatWordFile">
          <u-icon name="chat" size="40" color="#2979FF"></u-icon>
          <text>微信聊天</text>
        </view>
      </view>
      <!-- 非微信小程序/低版本提示 -->
      <view v-if="!hasChooseFile && isMpWeixin" class="tip-text">
        微信版本过低，仅可从聊天选择文件
      </view>
      <view v-if="!isMpWeixin" class="tip-text">
        当前平台仅支持微信聊天内文件
      </view>
    </view>

    <!-- 已上传文件信息 -->
    <view v-if="filePath" class="file-card">
      <view class="file-left">
        <u-icon name="file-text" size="56" color="#2979FF"></u-icon>
        <view class="file-info">
          <text class="file-name">{{ fileName }}</text>
          <text class="file-size">{{ fileSize }}</text>
        </view>
      </view>
      <view class="file-del" @click="clearFile">
        <u-icon name="trash" size="36" color="#f56c6c"></u-icon>
      </view>
    </view>

    <!-- 转换按钮 -->
    <view class="submit-wrap">
      <button 
        class="submit-btn" 
        :disabled="!filePath || converting"
        @click="startConvert"
      >
        {{ converting ? '转换中...' : '开始转换PDF' }}
      </button>
    </view>

    <!-- 转换完成预览区域 -->
    <view v-if="pdfUrl" class="result-card">
      <text class="result-title">转换完成</text>
      <view class="pdf-preview-box">
        <u-icon name="file-pdf" size="100" color="#e53e3e"></u-icon>
        <text class="pdf-name">{{ pdfFileName }}</text>
      </view>
      <view class="btn-row">
        <button class="btn-preview" @click="previewPdf">在线预览</button>
        <button class="btn-save" @click="savePdfFile">保存文件</button>
      </view>
    </view>
  </view>

  <!-- 复用全局VIP弹窗（和工具箱页面通用） -->
  <view class="custom-modal" v-if="showModal" @touchmove.stop.prevent>
    <view class="modal-mask" @click="showModal = false"></view>
    <view class="modal-box">
      <view class="modal-header-gradient">
        <view class="modal-title">{{ modalTitle }}</view>
      </view>
      <view class="modal-content">
        <view class="plan-card free-card">
          <view class="plan-icon free-icon">
            <u-icon name="checkmark" size="36" color="#fff"></u-icon>
          </view>
          <view class="plan-text">
            <text class="plan-title">{{ modalFreeTitle }}</text>
            <text class="plan-desc">{{ advancedText }}</text>
          </view>
        </view>
        <view class="plan-card vip-card">
          <view class="plan-icon vip-icon">
            <text class="vip-text">VIP</text>
          </view>
          <view class="plan-text">
            <text class="plan-title">VIP无限畅用</text>
            <text class="plan-desc">{{ vipPriceText }}</text>
          </view>
        </view>
      </view>
      <view class="modal-btns" :class="{ 'three-btns': hasRemainTimes }">
        <view v-if="hasRemainTimes" class="modal-btn btn-use" @click="handleUseNow">立即使用</view>
        <view class="modal-btn btn-cancel" @click="handleInviteFriend">邀请好友</view>
        <view class="modal-btn btn-confirm" @click="handleOpenVip">开通VIP</view>
      </view>
    </view>
  </view>
</view>
</template>

<script>
import { getToken } from '@/utils/auth'
import config from '@/config'
export default {
  data() {
    return {
      // 文件相关
      filePath: '',
      fileName: '',
      fileSize: '',
      pdfUrl: '',
      pdfFileName: '',
      converting: false,

      // VIP弹窗复用字段
      showModal: false,
      vipLevel: 0,
      advancedNum: 0,
      hasRemainTimes: false,
      advancedText: '邀请1位新用户，得5次额度',
      vipPriceText: '3.9元单日 / 12.9元月卡 / 69元年卡',

      // 环境判断
      isMpWeixin: false,
      hasChooseFile: false
    }
  },
  onLoad() {
    // 检测运行环境 & API是否存在
    // #ifdef MP-WEIXIN
    this.isMpWeixin = true
    // 判断chooseFile是否存在
    if (typeof uni.chooseFile === 'function') {
      this.hasChooseFile = true
    } else {
      this.hasChooseFile = false
    }
    // #endif
    // #ifndef MP-WEIXIN
    this.isMpWeixin = false
    this.hasChooseFile = false
    // #endif

    this.getUserVipStatus()
    this.fetchVipPrice()
  },
  onHide() {
    this.showModal = false
  },
  computed: {
    modalTitle() {
      return this.hasRemainTimes ? `剩余 ${this.advancedNum} 次免费机会` : '次数已耗尽'
    },
    modalFreeTitle() {
      return this.hasRemainTimes ? '免费剩余次数' : '免费领取次数'
    }
  },
  methods: {
    // 获取用户VIP/免费次数
    getUserVipStatus() {
      const token = getToken()
      if (!token) return
      uni.request({
        url: config.baseUrl + '/api/user/getUserInfo',
        header: { Authorization: 'Bearer ' + token },
        success: res => {
          if (res.data.code === 200) {
            this.vipLevel = res.data.data.vipLevel || 0
            this.advancedNum = res.data.data.advancedNum || 0
          }
        }
      })
    },
    fetchVipPrice() {
      const token = getToken()
      uni.request({
        url: config.baseUrl + '/api/pay/getPrice',
        header: { Authorization: 'Bearer ' + token },
        success: res => {
          if (res.data.code === 200) {
            this.advancedText = res.data.data.advancedText || '邀请1位新用户，得3次额度'
            this.vipPriceText = res.data.data.vipPriceText || '3.9元单日 / 12.9元月卡 / 69元年卡'
          }
        }
      })
    },

    // 1、读取手机本地Word文件（仅微信小程序高版本执行）
    selectLocalWordFile() {
      // 二次兜底判断，防止低版本误触发
      if (typeof uni.chooseFile !== 'function') {
        uni.showToast({ title: '微信版本过低，请升级微信', icon: 'none' })
        return
      }
      uni.chooseFile({
        count: 1,
        type: 'file',
        extension: ['doc', 'docx'],
        success: res => {
          const file = res.tempFiles[0]
          this.handleFileInfo(file)
        },
        fail: err => {
          // 仅格式错误提示，用户取消不弹窗
          if (err.errMsg && err.errMsg.includes('extension')) {
            uni.showToast({ title: '仅支持doc/docx文件', icon: 'none' })
          }
        }
      })
    },

    // 2、读取微信聊天内Word文件（全平台可用）
    selectChatWordFile() {
      uni.chooseMessageFile({
        count: 1,
        type: 'file',
        extension: ['doc', 'docx'],
        success: res => {
          const file = res.tempFiles[0]
          this.handleFileInfo(file)
        },
        fail: err => {
          if (err.errMsg && err.errMsg.includes('extension')) {
            uni.showToast({ title: '仅支持doc/docx文件', icon: 'none' })
          }
        }
      })
    },

    // 统一处理文件信息（复用逻辑）
    handleFileInfo(file) {
      this.filePath = file.path
      this.fileName = file.name
      // 转换文件大小显示
      const sizeKB = (file.size / 1024).toFixed(1)
      this.fileSize = sizeKB > 1024 ? (sizeKB / 1024).toFixed(2) + ' MB' : sizeKB + ' KB'
      // 清空上次转换结果
      this.pdfUrl = ''
    },

    // 清空已选文件
    clearFile() {
      this.filePath = ''
      this.fileName = ''
      this.fileSize = ''
      this.pdfUrl = ''
    },

    // 开始转换
    startConvert() {
      const token = getToken()
      if (!token) {
        uni.showModal({
          title: '温馨提示',
          content: '使用转换功能需要登录',
          confirmText: '去登录',
          success: res => {
            if (res.confirm) uni.reLaunch({ url: '/pages/login' })
          }
        })
        return
      }

      // 判断VIP
      if (![1,2,3].includes(this.vipLevel)) {
        this.hasRemainTimes = this.advancedNum > 0
        this.showModal = true
        return
      }

      // VIP直接转换
      this.converting = true
      uni.showLoading({ title: '文档转换中...' })
      const uploadTask = uni.uploadFile({
        url: config.baseUrl + '/api/convert/wordToPdf',
        filePath: this.filePath,
        name: 'wordFile',
        header: { Authorization: 'Bearer ' + token },
        success: res => {
          uni.hideLoading()
          this.converting = false
          const data = JSON.parse(res.data)
          if (data.code === 200) {
            this.pdfUrl = data.data.pdfUrl
            this.pdfFileName = data.data.pdfName
            uni.showToast({ title: '转换成功' })
          } else {
            uni.showToast({ title: data.msg || '转换失败', icon: 'none' })
          }
        },
        fail: () => {
          uni.hideLoading()
          this.converting = false
          uni.showToast({ title: '上传失败，请重试', icon: 'none' })
        }
      })
    },

    // 预览PDF
    previewPdf() {
      uni.navigateTo({
        url: `/pages/tool/pdf-preview?url=${encodeURIComponent(this.pdfUrl)}&name=${this.pdfFileName}`
      })
    },
    // 保存PDF到本地
    savePdfFile() {
      uni.showLoading({ title: '文件下载中' })
      uni.downloadFile({
        url: this.pdfUrl,
        success: res => {
          uni.hideLoading()
          uni.saveFile({
            tempFilePath: res.tempFilePath,
            success: () => uni.showToast({ title: 'PDF已保存到文件' })
          })
        },
        fail: () => {
          uni.hideLoading()
          uni.showToast({ title: '下载失败', icon: 'none' })
        }
      })
    },

    // 弹窗按钮事件（和工具箱统一）
    handleUseNow() {
      this.showModal = false
      setTimeout(() => this.startConvert(), 200)
    },
    handleInviteFriend() {
      this.showModal = false
      uni.navigateTo({ url: '/pages/tool/invite' })
    },
    handleOpenVip() {
      this.showModal = false
      uni.navigateTo({ url: '/pages/tool/vip' })
    }
  }
}
</script>

<style scoped>
/* 页面背景 和图片加水印完全统一 */
.page-container {
  background: linear-gradient(90deg, #F0F7FF 0%, #E1F0FF 100%);
  padding: 30rpx;
  min-height: 100vh;
  box-sizing: border-box;
}
.container {
  width: 100%;
}

/* 上传卡片 统一规范 */
.upload-card {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 40rpx 30rpx;
  margin-bottom: 30rpx;
  box-sizing: border-box;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.upload-title {
  font-size: 36rpx;
  color: #333;
  text-align: center;
  font-weight: 500;
}
.upload-desc {
  font-size: 26rpx;
  color: #999;
  text-align: center;
  margin-top: 10rpx;
  margin-bottom: 40rpx;
}
.upload-btn-group {
  display: flex;
  gap: 30rpx;
}
.upload-btn {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 36rpx 0;
  border: 2rpx solid #E8F3FF;
  border-radius: 20rpx;
}
.upload-btn text {
  font-size: 30rpx;
  color: #333;
  margin-top: 16rpx;
}
.local-btn {
  background: #F0F7FF;
}
.chat-btn {
  background: #F0F7FF;
}
.tip-text {
  margin-top: 24rpx;
  text-align: center;
  font-size: 24rpx;
  color: #f56c6c;
}

/* 已上传文件卡片 */
.file-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 40rpx 30rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 30rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
  box-sizing: border-box;
}
.file-left {
  display: flex;
  align-items: center;
}
.file-info {
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
}
.file-name {
  font-size: 30rpx;
  color: #222;
}
.file-size {
  font-size: 24rpx;
  color: #999;
  margin-top: 6rpx;
}

/* 转换按钮区域间距 统一 */
.submit-wrap {
  margin-bottom: 30rpx;
}
/* 转换结果卡片 */
.result-card {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 40rpx 30rpx;
  box-sizing: border-box;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.result-title {
  font-size: 36rpx;
  font-weight: 600;
  color: #111;
  margin-bottom: 30rpx;
}
.pdf-preview-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40rpx 0;
  background: #f7f8fa;
  border-radius: 20rpx;
  margin-bottom: 30rpx;
}
.pdf-name {
  font-size: 30rpx;
  color: #333;
  margin-top: 16rpx;
}
.btn-row {
  display: flex;
  gap: 24rpx;
}
.btn-preview, .btn-save {
  flex: 1;
  height: 76rpx;
  border-radius: 20rpx;
  font-size: 30rpx;
  border: none;
}
.btn-preview {
  background: #fff;
  border: 2rpx solid #2979FF;
  color: #2979FF;
}
.btn-save {
  background: #2979FF;
  color: #fff;
}

/* 主转换按钮 完全复用加水印submit-btn样式 */
.submit-btn {
  width: 100%;
  height: 80rpx;
  font-size: 32rpx;
  background-color: #2979FF !important;
  color: #fff !important;
  border-radius: 22rpx;
  border: none !important;
  box-shadow: 0 6rpx 16rpx rgba(41, 121, 255, 0.3), 0 2rpx 4rpx rgba(41, 121, 255, 0.15) !important;
  overflow: hidden;
}
.submit-btn::after {
  border: none !important;
  background: transparent !important;
}
.submit-btn:active {
  transform: scale(0.98);
  background-color: #2979FF !important;
}
.submit-btn:disabled,
.submit-btn[disabled] {
  background-color: #2979FF !important;
  color: #fff !important;
  opacity: 1 !important;
  box-shadow: 0 6rpx 16rpx rgba(41, 121, 255, 0.3), 0 2rpx 4rpx rgba(41, 121, 255, 0.15) !important;
}

/* 弹窗样式 完全复用工具箱 */
.custom-modal {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}
.modal-mask {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
}
.modal-box {
  position: relative;
  width: 620rpx;
  max-width: 88%;
  background: #ffffff;
  border-radius: 28rpx;
  overflow: hidden;
  box-shadow: 0 20rpx 60rpx rgba(0, 0, 0, 0.15);
}
.modal-header-gradient {
  width: 100%;
  background: linear-gradient(#d4e8ff, #ffffff);
  padding: 48rpx 40rpx 32rpx;
}
.modal-title {
  font-size: 38rpx;
  font-weight: 600;
  color: #1a1a1a;
  text-align: center;
}
.modal-content {
  padding: 0 40rpx 40rpx;
  display: flex;
  flex-direction: column;
  gap: 24rpx;
}
.plan-card {
  display: flex;
  align-items: center;
  border-radius: 20rpx;
  padding: 32rpx 28rpx;
}
.free-card {
  background: #f0fbf4;
}
.vip-card {
  background: #fffbf0;
}
.plan-icon {
  width: 72rpx;
  height: 72rpx;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 24rpx;
}
.free-icon {
  background: #36c862;
}
.vip-icon {
  background: #ffc845;
}
.vip-text {
  font-size: 28rpx;
  font-weight: bold;
  color: #995c00;
}
.plan-text .plan-title {
  font-size: 34rpx;
  font-weight: 600;
  color: #111;
  margin-bottom: 8rpx;
}
.plan-text .plan-desc {
  font-size: 26rpx;
  color: #666;
}
.modal-btns {
  display: flex;
  gap: 16rpx;
  padding: 0 40rpx 32rpx;
}
.modal-btn {
  flex: 1;
  height: 72rpx;
  border-radius: 36rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 26rpx;
}
.btn-cancel {
  border: 2rpx solid #2979FF;
  color: #2979FF;
  background: #fff;
}
.btn-confirm {
  background: #2979FF;
  color: #fff;
}
.btn-use {
  background: #07C160;
  color: #fff;
}
.modal-btns.three-btns .modal-btn {
  height: 64rpx;
  font-size: 24rpx;
}
.modal-btns.three-btns .modal-btn:first-child {
  flex: 1.1;
}
</style>