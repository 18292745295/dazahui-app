<template>
  <view class="page-container">
    <!-- 输入区域 -->
    <view class="upload-card">
      <view class="upload-box">
        <textarea 
          class="link-input" 
          placeholder="请将需要解析的视频链接地址粘贴到此处进行水印解析"
          v-model="link"
        ></textarea>
      </view>
    </view>

    <!-- 解析按钮 -->
    <view class="submit-wrap">
      <button 
        class="submit-btn" 
        :loading="loading"
        @click="getParseVideo"
      >
        一键解析
      </button>
    </view>

    <!-- 视频预览 + 保存按钮 -->
    <view v-if="videoUrl">
      <view class="upload-card">
        <view class="upload-box">
          <video 
            class="video" 
            :src="videoUrl" 
            :poster="coverUrl"
            controls
          ></video>
        </view>
      </view>

      <view class="download-wrap">
        <button class="download-btn" @click="saveVideo">保存视频到相册</button>
      </view>
    </view>
  </view>
</template>

<script>
import config from '@/config'
export default {
  data() {
    return {
      link: '',
      shareUrl: '',
      videoUrl: '',
      coverUrl: '',
      loading: false,
      clickLock: false,
      downloadTask: null,
      isPageActive: true
    }
  },
  onUnload() {
    this.isPageActive = false;
    if (this.downloadTask) {
      this.downloadTask.abort();
      this.downloadTask = null;
    }
    uni.hideLoading();
  },
  methods: {
    getPureLink(str) {
      const reg = /https?:\/\/v\.douyin\.com\/[^\s]+|https?:\/\/www\.douyin\.com\/video\/\d+/i
      const res = str.match(reg)
      return res ? res[0] : str
    },

    getParseVideo() {
      if (this.clickLock) return
      this.clickLock = true
      setTimeout(() => this.clickLock = false, 1500)

      const rawText = this.link.trim()
      if (!rawText) {
        uni.showToast({ title: '请粘贴链接', icon: 'none' })
        return
      }

      this.loading = true
      uni.showLoading({ title: '解析中...' })
      const pureLink = this.getPureLink(rawText)
      const token = uni.getStorageSync("token");

      uni.request({
        url: config.baseUrl + '/api/douyin/parse',
        method: 'POST',
        header: { 
          'content-type': 'application/json',
          Authorization: "Bearer " + token,
        },
        data: { url: pureLink },
        success: (res) => {
          uni.hideLoading()
          this.loading = false
          const { code, msg, data } = res.data
          if (code === 200) {
            this.shareUrl = pureLink
            // 视频直链和封面（可能为 HTTP，下载会走代理）
            this.videoUrl = data.videoUrl || ''
            this.coverUrl = data.coverUrl || ''
            uni.showToast({ title: '解析成功' })
          } else {
            uni.showToast({ title: msg || '解析失败', icon: 'none' })
          }
        },
        fail: () => {
          uni.hideLoading()
          this.loading = false
          uni.showToast({ title: '网络请求失败', icon: 'none' })
        }
      })
    },

    saveVideo() {
      if (!this.videoUrl) {
        uni.showToast({ title: '请先解析视频', icon: 'none' })
        return
      }
      uni.getNetworkType({
        success: (res) => {
          const networkType = res.networkType
          if (networkType === 'wifi') {
            this.authorizeAndDownload()
          } else if (networkType === 'none') {
            uni.showToast({ title: '网络未连接，请检查网络', icon: 'none' })
          } else {
            uni.showModal({
              title: '流量提醒',
              content: '当前使用移动网络，下载视频将消耗较多流量，是否继续？',
              success: (modalRes) => {
                if (modalRes.confirm) {
                  this.authorizeAndDownload()
                }
              }
            })
          }
        },
        fail: () => {
          this.authorizeAndDownload()
        }
      })
    },

    authorizeAndDownload() {
      uni.authorize({
        scope: 'scope.writePhotosAlbum',
        success: () => this.downloadAndSaveVideo(),
        fail: () => {
          uni.showModal({
            title: '权限提示',
            content: '需要相册权限才能保存视频，请前往设置开启',
            success: (res) => {
              if (res.confirm) uni.openSetting()
            }
          })
        }
      })
    },

    // ★★★ 修改点：使用后端代理下载 ★★★
    downloadAndSaveVideo() {
      this.isPageActive = true;
      if (this.downloadTask) {
        this.downloadTask.abort();
        this.downloadTask = null;
      }

      const videoUrl = this.videoUrl;
      if (!videoUrl) {
        uni.showToast({ title: '视频地址为空，请重新解析', icon: 'none' });
        return;
      }

      // 构建代理下载地址（您的后端接口 /proxy/video）
      const token = uni.getStorageSync('token');
      const proxyUrl = config.baseUrl + '/api/douyin/proxy/video?url=' + encodeURIComponent(videoUrl);
      console.log('代理下载地址：', proxyUrl);

      uni.showLoading({ title: '下载中 0%', mask: true });

      this.downloadTask = uni.downloadFile({
        url: proxyUrl,
        header: {
          Authorization: 'Bearer ' + token, // 如需鉴权
        },
        timeout: 60000, // 视频较大，延长超时
        success: (res) => {
          if (!this.isPageActive) return;
          console.log('下载响应状态码：', res.statusCode);
          if (res.statusCode !== 200) {
            this.handleDownloadError(`下载失败（状态码 ${res.statusCode}）`);
            return;
          }
          this.saveToAlbum(res.tempFilePath);
        },
        fail: (err) => {
          uni.hideLoading();
          if (err.errMsg && err.errMsg.includes('abort')) {
            console.log('下载已取消');
            return;
          }
          if (!this.isPageActive) return;
          console.error('下载请求失败：', err);
          uni.showToast({ title: '网络异常，请检查网络后重试', icon: 'none' });
        },
        complete: () => {
          this.downloadTask = null;
        }
      });

      this.downloadTask.onProgressUpdate((res) => {
        if (!this.isPageActive) return;
        const progress = res.progress;
        const total = res.totalBytesExpectedToWrite;
        let title = total === 0 ? '下载中...' : `下载中 ${progress}%`;
        uni.showLoading({ title, mask: true });
      });
    },

    handleDownloadError(defaultMsg) {
      uni.hideLoading()
      uni.showToast({ title: defaultMsg, icon: 'none' })
    },

    saveToAlbum(filePath) {
      if (!this.isPageActive) {
        console.log('页面已卸载，放弃保存到相册')
        return
      }
      uni.saveVideoToPhotosAlbum({
        filePath: filePath,
        success: () => {
          uni.hideLoading()
          uni.showToast({ title: '视频已保存到相册' })
        },
        fail: (err) => {
          uni.hideLoading()
          console.error('保存到相册失败：', err)
          let msg = '保存失败，请重试'
          if (err.errMsg) {
            if (err.errMsg.includes('fail file not found')) msg = '视频文件不存在'
            else if (err.errMsg.includes('fail video decode error')) msg = '视频格式不支持，请确认视频有效'
            else msg = err.errMsg
          }
          uni.showToast({ title: msg, icon: 'none' })
        }
      })
    }
  }
}
</script>

<style scoped>
.page-container {
  background: linear-gradient(90deg, #F0F7FF 0%, #E1F0FF 100%);
  padding: 30rpx;
  min-height: 100vh;
  box-sizing: border-box;
}

.upload-card {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 40rpx 30rpx;
  margin-bottom: 30rpx;
}
.upload-box {
  border: 2rpx dashed #cccccc;
  border-radius: 20rpx;
  padding: 30rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.link-input {
  width: 100%;
  min-height: 180rpx;
  font-size: 28rpx;
  line-height: 1.6;
  color: #333;
}

.submit-wrap {
  padding: 0 10rpx;
  margin-bottom: 20rpx;
}
.submit-btn {
  width: calc(100% - 20rpx);
  height: 80rpx;
  font-size: 32rpx;
  background-color: #2979FF;
  color: #fff;
  border-radius: 22rpx;
  border: none;
  box-shadow: 0 6rpx 16rpx rgba(41, 121, 255, 0.3), 0 2rpx 4rpx rgba(41, 121, 255, 0.15);
  transition: all 0.2s ease;
  margin: 0 10rpx;
  overflow: hidden;
}
.submit-btn::after {
  border: none;
}
.submit-btn:active {
  transform: scale(0.98);
  box-shadow: 0 3rpx 8rpx rgba(41, 121, 255, 0.25), 0 1rpx 2rpx rgba(41, 121, 255, 0.1);
}

.video {
  width: 100%;
  border-radius: 12rpx;
}

.download-wrap {
  padding: 0 10rpx;
  margin-bottom: 30rpx;
}
.download-btn {
  width: calc(100% - 20rpx);
  height: 80rpx;
  font-size: 32rpx;
  background-color: #00b42a;
  color: #fff;
  border-radius: 22rpx;
  border: none;
  box-shadow: 0 6rpx 16rpx rgba(0, 180, 42, 0.3), 0 2rpx 4rpx rgba(0, 180, 42, 0.15);
  transition: all 0.2s ease;
  margin: 0 10rpx;
  overflow: hidden;
}
.download-btn::after {
  border: none;
}
.download-btn:active {
  transform: scale(0.98);
  box-shadow: 0 3rpx 8rpx rgba(0, 180, 42, 0.25), 0 1rpx 2rpx rgba(0, 180, 42, 0.1);
}
</style>