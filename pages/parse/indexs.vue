<template>
  <view class="page-container">
    <!-- 链接输入卡片（和首页输入框完全一致） -->
    <view class="upload-card">
      <view class="upload-box">
        <textarea
          class="link-input"
          rows="5"
          placeholder="请将需要解析的视频/图片链接地址粘贴到此处进行解析（覆盖30+平台）"
          v-model="link"
          maxlength="-1"
        ></textarea>
      </view>
      <view class="btn-row">
        <button class="paste-btn" @click="pasteLink">粘贴链接</button>
        <button class="clear-btn" @click="clearAll">清空链接</button>
      </view>
    </view>
    <!-- 解析主按钮 -->
    <view class="btn-wrapper">
      <button class="main-btn submit-btn" :loading="loading" @click="parseVideoLink">一键解析</button>
    </view>
    <!-- 解析结果卡片 -->
    <view v-if="resData" class="result-card">
      <!-- 作品文案 -->
	  <view v-if="resData.text" class="text-label">文案</view>
      <view v-if="resData.text" class="content-text">{{ resData.text }}</view>
      <!-- 媒体图片/视频区域 -->
      <view class="media-box">
        <!-- 多视频轮播 -->
        <view
          v-if="resData.video && resData.video.length > 0"
          class="video-wrap"
        >
          <swiper
            class="media-swiper"
            indicator-dots
            circular
            :autoplay="false"
            :current="videoIndex"
            @change="onVideoChange"
          >
            <swiper-item v-for="(vid, idx) in resData.video" :key="'v'+idx">
              <video
                class="media-player"
                :src="getVideoProxy(vid)"
                :poster="resData.cover"
                controls
                @error="videoError"
              />
            </swiper-item>
          </swiper>
          <view v-if="resData.video.length > 1" class="arrow left" @click="prevVideo">‹</view>
          <view v-if="resData.video.length > 1" class="arrow right" @click="nextVideo">›</view>
          <view class="media-page">{{ videoIndex + 1 }} / {{ resData.video.length }}</view>
        </view>
        <!-- 图片图集【预览继续原始url，下载才走代理】 -->
        <view
          v-else-if="resData.images && resData.images.length > 0"
          class="img-wrap"
        >
          <image
            class="media-img"
            :src="resData.images[currentImgIndex]"
            mode="aspectFill"
            :key="'img_'+currentImgIndex"
            referrerpolicy="no-referrer"
            @error="imgError"
            @load="imgLoad"
          />
          <view v-if="resData.images.length > 1" class="arrow left" @click="prevImg">‹</view>
          <view v-if="resData.images.length > 1" class="arrow right" @click="nextImg">›</view>
          <view class="img-page">{{ currentImgIndex + 1 }} / {{ resData.images.length }}</view>
        </view>
      </view>
      <!-- 背景音乐播放器（可拖动进度条 + 实时倒计时） -->
      <view v-if="resData.audio && resData.audio.length > 0" class="audio-box">
        <text class="audio-label">背景音乐</text>
        <view class="audio-card">
          <!-- 圆形播放按钮 -->
          <view class="play-circle" @click="togglePlay">
            <view v-if="!isPlay" class="play-icon-triangle"></view>
            <view v-else class="play-icon-pause">
              <view class="pause-bar"></view>
              <view class="pause-bar"></view>
            </view>
          </view>
          <!-- 歌曲信息 + 可拖动进度条 -->
          <view class="audio-info-wrap">
            <view class="song-text">
              <text class="song-name">{{ audioTitle }}</text>
              <text class="song-author">{{ audioAuthor }}</text>
            </view>
            <!-- 进度条（可触摸拖动） -->
            <view
              class="progress-track"
              @touchstart="onProgressTouchStart"
              @touchmove="onProgressTouchMove"
              @touchend="onProgressTouchEnd"
            >
              <view class="progress-fill" :style="{width: progress + '%'}"></view>
              <!-- 拖动手柄（圆点） -->
              <view class="progress-handle" :style="{left: progress + '%'}"></view>
            </view>
          </view>
          <!-- 实时当前播放倒计时 / 总时长 -->
          <text class="total-time">{{ audioCurrentTime }} / {{ totalTime }}</text>
        </view>
      </view>
      <!-- 底部下载按钮 -->
      <view class="btn-wrapper">
        <button
          v-if="resData.video && resData.video.length > 0"
          class="main-btn download-btn"
          @click="downloadAllVideo"
        >批量保存全部视频</button>
        <button v-else class="main-btn download-btn" @click="saveAllImage">批量保存全部图片</button>
      </view>
    </view>
  </view>
</template>

<script>
import config from '@/config'
export default {
  data() {
    return {
      link: "",
      loading: false,
      clickLock: false,
      resData: null,
      currentImgIndex: 0,
      videoIndex: 0,
      downloadTask: null,
      pageAlive: true,
      // 音频核心状态
      audioCtx: null,
      isPlay: false,
      progress: 0,
      totalTime: "00:00",
      audioCurrentTime: "00:00",
      audioTitle: "未知歌曲",
      audioAuthor: "未知艺术家",
      // 拖动标记
      isDragging: false,
      // 定时器统一管理
      durationTimer: null,
      updateTimer: null
    }
  },
  onUnload() {
    this.pageAlive = false
    // 销毁所有音频定时器
    this.clearAllAudioTimer()
    if (this.downloadTask) this.downloadTask.abort()
    if (this.audioCtx) {
      this.audioCtx.destroy()
      this.audioCtx = null
    }
    uni.hideLoading()
  },
  methods: {
    // 统一清空所有音频定时器
    clearAllAudioTimer() {
      if (this.durationTimer) clearInterval(this.durationTimer)
      if (this.updateTimer) clearInterval(this.updateTimer)
      this.durationTimer = null
      this.updateTimer = null
    },
    // 粘贴剪贴板（和首页逻辑完全一致）
    pasteLink() {
      uni.getClipboardData({
        success: res => {
          let text = (res.data || "").trim()
          if (text) {
            this.link = text
            uni.showToast({ title: "粘贴成功", icon: "success" })
          } else {
            uni.showToast({ title: "剪贴板无内容", icon: "none" })
          }
        },
        fail: () => uni.showModal({ title: "粘贴失败", content: "请长按输入框手动粘贴链接", showCancel: false })
      })
    },
    // 清空输入（和首页clearLink合并统一命名clearAll）
    clearAll() {
      this.link = ""
      this.resData = null
      this.currentImgIndex = 0
      this.videoIndex = 0
      this.isPlay = false
      this.progress = 0
      this.totalTime = "00:00"
      this.audioCurrentTime = "00:00"
      this.clearAllAudioTimer()
      if (this.audioCtx) {
        this.audioCtx.stop()
        this.audioCtx.destroy()
        this.audioCtx = null
      }
    },
    getVideoProxy(rawUrl) {
      return `${config.baseUrl}/api/douyin/proxy/video?url=${encodeURIComponent(rawUrl)}`
    },
    // 图片代理接口【新增】
    getImageProxy(rawUrl) {
      return `${config.baseUrl}/api/douyin/proxy/image?url=${encodeURIComponent(rawUrl)}`
    },
    // 全局更新总时长
    updateAudioDuration() {
      if (!this.audioCtx) return false
      const dur = this.audioCtx.duration
      if (dur && !isNaN(dur) && dur > 0) {
        this.totalTime = this.formatTime(dur)
        if (this.durationTimer) {
          clearInterval(this.durationTimer)
          this.durationTimer = null
        }
        return true
      }
      return false
    },
    // 初始化音频（修复进度不动）
    initAudio(src) {
      this.clearAllAudioTimer()
      if (this.audioCtx) {
        this.audioCtx.destroy()
        this.audioCtx = null
      }
      if (!src) return
      this.audioCtx = uni.createInnerAudioContext()
      this.audioCtx.obeyMuteSwitch = false
      this.audioCtx.src = src
      this.isPlay = false
      this.progress = 0
      this.totalTime = "00:00"
      this.audioCurrentTime = "00:00"
      this.audioTitle = this.resData?.title || "背景音乐"
      this.audioAuthor = this.resData?.author?.nickname || "抖音"
      this.durationTimer = setInterval(() => {
        this.updateAudioDuration()
      }, 300)
      this.audioCtx.onPlay(() => {
        this.isPlay = true
        this.updateAudioDuration()
        if (!this.updateTimer) {
          this.updateTimer = setInterval(() => {
            if (!this.isPlay || this.isDragging) return
            const dur = this.audioCtx.duration
            const cur = this.audioCtx.currentTime || 0
            if (dur > 0) {
              this.progress = (cur / dur) * 100
              this.audioCurrentTime = this.formatTime(cur)
            }
          }, 200)
        }
      })
      this.audioCtx.onPause(() => {
        this.isPlay = false
        if (this.updateTimer) {
          clearInterval(this.updateTimer)
          this.updateTimer = null
        }
      })
      this.audioCtx.onEnded(() => {
        this.isPlay = false
        this.progress = 0
        this.audioCurrentTime = "00:00"
        this.updateAudioDuration()
        if (this.updateTimer) {
          clearInterval(this.updateTimer)
          this.updateTimer = null
        }
      })
      this.audioCtx.onError((err) => {
        console.error('音频加载失败', err)
        uni.showToast({ title: '音频加载失败，请检查网络', icon: 'none' })
        this.clearAllAudioTimer()
      })
    },
    parseVideoLink() {
      if (this.clickLock) return
      this.clickLock = true
      setTimeout(() => this.clickLock = false, 1500)
      let inputText = this.link.trim()
      if (!inputText) {
        uni.showToast({ title: "请输入链接", icon: "none" })
        return
      }
      let targetUrl = inputText
      let token = uni.getStorageSync("token")
      this.loading = true
      uni.showLoading({ title: "解析中..." })
      uni.request({
        url: config.baseUrl + '/api/douyin/parse',
        method: "POST",
        header: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        data: { url: targetUrl },
        success: res => {
          uni.hideLoading()
          this.loading = false
          let result = res.data
          if (result.code === 200) {
            let data = result.data
            if (data.images && data.images.length) {
              data.images = data.images.map(url => url.replace(/["\\\s]/g, ''))
            }
            this.$set(this, "resData", data)
            this.currentImgIndex = 0
            this.videoIndex = 0
            this.isPlay = false
            this.progress = 0
            this.totalTime = "00:00"
            this.audioCurrentTime = "00:00"
            if (data.audio && data.audio.length > 0) {
              this.initAudio(data.audio[0])
            } else {
              this.clearAllAudioTimer()
              if (this.audioCtx) {
                this.audioCtx.destroy()
                this.audioCtx = null
              }
            }
            uni.showToast({ title: "解析成功" })
          } else {
            uni.showToast({ title: result.msg || "解析失败", icon: "none" })
          }
        },
        fail: () => {
          uni.hideLoading()
          this.loading = false
          uni.showToast({ title: "网络请求失败", icon: "none" })
        }
      })
    },
    videoError(e) {
      console.error("视频加载失败", e)
      uni.showToast({ title: "视频加载失败，请检查代理", icon: "none" })
    },
    imgError(e) {
      let url = this.resData.images[this.currentImgIndex]
      console.error("图片预览加载失败", url, e.detail)
    },
    imgLoad() {
    },
    prevImg() {
      let len = this.resData.images.length
      this.currentImgIndex = (this.currentImgIndex - 1 + len) % len
      this.$nextTick()
    },
    nextImg() {
      let len = this.resData.images.length
      this.currentImgIndex = (this.currentImgIndex + 1) % len
      this.$nextTick()
    },
    onVideoChange(e) {
      this.videoIndex = e.target.current
    },
    prevVideo() {
      let len = this.resData.video.length
      this.videoIndex = (this.videoIndex - 1 + len) % len
    },
    nextVideo() {
      let len = this.resData.video.length
      this.videoIndex = (this.videoIndex + 1) % len
    },
    togglePlay() {
      if (!this.audioCtx) {
        uni.showToast({ title: '音频未加载', icon: 'none' })
        return
      }
      if (this.isPlay) {
        this.audioCtx.pause()
        this.isPlay = false
      } else {
        this.audioCtx.play()
        this.isPlay = true
      }
    },
    onProgressTouchStart(e) {
      if (!this.audioCtx || !this.audioCtx.duration) return
      this.isDragging = true
      const rect = e.currentTarget.getBoundingClientRect()
      const touchX = e.touches[0].clientX
      const percent = Math.min(100, Math.max(0, ((touchX - rect.left) / rect.width) * 100))
      this.progress = percent
      const time = (percent / 100) * this.audioCtx.duration
      this.audioCtx.pause()
      setTimeout(() => {
        this.audioCtx.seek(time)
        this.audioCurrentTime = this.formatTime(time)
        this.updateAudioDuration()
        if (this.isPlay) this.audioCtx.play()
      }, 100)
    },
    onProgressTouchMove(e) {
      if (!this.isDragging || !this.audioCtx || !this.audioCtx.duration) return
      const rect = e.currentTarget.getBoundingClientRect()
      const touchX = e.touches[0].clientX
      const percent = Math.min(100, Math.max(0, ((touchX - rect.left) / rect.width) * 100))
      this.progress = percent
      const time = (percent / 100) * this.audioCtx.duration
      this.audioCurrentTime = this.formatTime(time)
    },
    onProgressTouchEnd() {
      this.isDragging = false
      if (!this.audioCtx || !this.audioCtx.duration) return
      const percent = this.progress
      const time = (percent / 100) * this.audioCtx.duration
      this.audioCtx.pause()
      setTimeout(() => {
        this.audioCtx.seek(time)
        this.audioCurrentTime = this.formatTime(time)
        this.updateAudioDuration()
        if (this.isPlay) this.audioCtx.play()
      }, 100)
    },
    formatTime(s) {
      if (!s || isNaN(s) || s < 0) return "00:00"
      let m = Math.floor(s / 60)
      let sec = Math.floor(s % 60)
      m = m < 10 ? '0' + m : m
      sec = sec < 10 ? '0' + sec : sec
      return `${m}:${sec}`
    },
    downloadAllVideo() {
      uni.getSetting({
        success: res => {
          if (!res.authSetting["scope.writePhotosAlbum"]) {
            uni.authorize({
              scope: "scope.writePhotosAlbum",
              success: () => this.batchDownloadVideo(),
              fail: () => {
                uni.showModal({
                  title: "相册权限不足",
                  content: "需要相册存储权限，请前往设置开启",
                  confirmText: "去设置",
                  success: modalRes => {
                    if (modalRes.confirm) uni.openSetting()
                  }
                })
              }
            })
          } else this.batchDownloadVideo()
        }
      })
    },
    batchDownloadVideo() {
      uni.showLoading({ title: "批量下载视频", mask: true })
      let list = this.resData.video
      let succ = 0, fail = 0
      const loop = idx => {
        if (idx >= list.length) {
          uni.hideLoading()
          uni.showToast({ title: `成功${succ}个，失败${fail}个` })
          return
        }
        let url = this.getVideoProxy(list[idx])
        uni.downloadFile({
          url,
          header: { Authorization: `Bearer ${uni.getStorageSync("token")}` },
          success: r => {
            if (r.statusCode === 200) {
              uni.saveVideoToPhotosAlbum({
                filePath: r.tempFilePath,
                success: () => succ++,
                fail: () => fail++,
                complete: () => loop(idx + 1)
              })
            } else {
              fail++;
              loop(idx + 1)
            }
          },
          fail: () => {
            fail++;
            loop(idx + 1)
          }
        })
      }
      loop(0)
    },
    saveAllImage() {
      uni.getSetting({
        success: res => {
          if (!res.authSetting["scope.writePhotosAlbum"]) {
            uni.authorize({
              scope: "scope.writePhotosAlbum",
              success: () => this.batchSaveImg(),
              fail: () => {
                uni.showModal({
                  title: "相册权限不足",
                  content: "需要相册存储权限，请前往设置开启",
                  confirmText: "去设置",
                  success: modalRes => {
                    if (modalRes.confirm) uni.openSetting()
                  }
                })
              }
            })
          } else this.batchSaveImg()
        }
      })
    },
    // 【修复】批量图片下载，走后端代理，串行执行，修复计数错乱、iOS防盗链403
    batchSaveImg() {
      uni.showLoading({ title: "批量保存图片", mask: true })
      let list = this.resData.images
      let succ = 0, fail = 0

      const loop = async (idx) => {
        if (!this.pageAlive) {
          uni.hideLoading()
          return
        }
        if (idx >= list.length) {
          uni.hideLoading()
          if (fail > 0) {
            uni.showModal({
              title: "保存完成",
              content: `成功${succ}张，失败${fail}张`,
              showCancel: false
            })
          } else {
            uni.showToast({ title: `成功${succ}张` })
          }
          return
        }
        const originUrl = list[idx]
        const proxyUrl = this.getImageProxy(originUrl)

        await new Promise(resolve => {
          uni.downloadFile({
            url: proxyUrl,
            header: {
              Authorization: `Bearer ${uni.getStorageSync("token")}`
            },
            timeout: 15000,
            success: (res) => {
              if (res.statusCode !== 200) {
                console.warn("图片代理返回非200状态码", idx, res.statusCode)
                fail++
                resolve()
                return
              }
              uni.saveImageToPhotosAlbum({
                filePath: res.tempFilePath,
                success: () => {
                  succ++
                },
                fail: (err) => {
                  console.error("保存到相册失败", err)
                  fail++
                },
                complete: () => {
                  resolve()
                }
              })
            },
            fail: (err) => {
              console.error("downloadFile调用代理接口失败", err)
              fail++
              resolve()
            }
          })
        })
        loop(idx + 1)
      }
      loop(0)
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
/* 和首页完全一致卡片 */
.upload-card, .result-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 30rpx 30rpx 20rpx;
  margin-bottom: 30rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
/* 输入框外框 1:1复刻首页 */
.upload-box {
  border: 2rpx solid #e5e7eb;
  border-radius: 20rpx;
  padding: 20rpx 24rpx;
  margin-bottom: 20rpx;
}
/* 输入框尺寸、行高、最小高度完全统一 */
.link-input {
  width: 100%;
  font-size: 28rpx;
  line-height: 1.6;
  color: #333;
  min-height: 80rpx;
  max-height: 220rpx;
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
}
.btn-row {
  display: flex;
  gap: 26rpx;
}
.paste-btn, .clear-btn {
  flex: 1;
  height: 76rpx;
  font-size: 30rpx;
  border-radius: 20rpx;
  border: none;
  overflow: hidden;
  transition: all 0.2s ease;
}
.paste-btn {
  background: #ffffff;
  border: 2rpx solid #2979FF;
  color: #2979FF;
}
.clear-btn {
  background: #ffffff;
  border: 2rpx solid #e5e7eb;
  color: #333333;
}
.paste-btn:active, .clear-btn:active {
  transform: scale(0.97);
  opacity: 0.8;
}
.paste-btn::after, .clear-btn::after {
  border: none;
}
.btn-wrapper {
  width: 100%;
  margin-bottom: 30rpx;
}
.main-btn {
  width: 100%;
  height: 80rpx;
  font-size: 32rpx;
  border-radius: 24rpx;
  border: none;
  margin: 0 !important;
  padding: 0 !important;
  line-height: 84rpx;
  box-sizing: border-box;
}
.submit-btn {
  background: #2979FF;
  color: #fff;
}
.download-btn {
  background: #00b42a;
  color: #fff;
}
.content-text {
  font-size: 28rpx;
  line-height: 1.7;
  color: #333;
  margin-bottom: 24rpx;
  width: 100%;
}
.media-box {
  width: 100%;
  margin-bottom: 24rpx;
}
.video-wrap {
  position: relative;
  width: 100%;
  height: 520rpx;
  border-radius: 12rpx;
  overflow: hidden;
  background: #000;
}
.media-swiper {
  width: 100%;
  height: 100%;
}
.media-player {
  width: 100%;
  height: 100%;
}
.img-wrap {
  position: relative;
  width: 100%;
  height: 520rpx;
  background: #000;
  border-radius: 12rpx;
  overflow: hidden;
}
.media-img {
  width: 100%;
  height: 100%;
  display: block;
}
.arrow {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 64rpx;
  height: 64rpx;
  border-radius: 50%;
  background: rgba(0,0,0,0.45);
  color: #fff;
  font-size: 50rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9;
}
.left { left: 12rpx; }
.right { right: 12rpx; }
.img-page, .media-page {
  position: absolute;
  bottom: 24rpx;
  right: 24rpx;
  background: rgba(0,0,0,0.55);
  color: #fff;
  font-size: 24rpx;
  padding: 6rpx 22rpx;
  border-radius: 30rpx;
}
/* 音频模块样式不变 */
.audio-box {
  width: 100%;
  margin-bottom: 24rpx;
}
.audio-label {
  font-size: 26rpx;
  color: #666;
  display: block;
  margin-bottom: 10rpx;
}
.text-label {
  font-size: 26rpx;
  color: #666;
  display: block;
  margin-bottom: 10rpx;
}
.audio-card {
  width: 100%;
  background: #f5f5f5;
  border-radius: 12rpx;
  padding: 16rpx 24rpx;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  gap: 20rpx;
}
.play-circle {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #2979FF, #1565C0);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4rpx 16rpx rgba(41, 121, 255, 0.35);
  transition: transform 0.2s;
}
.play-circle:active {
  transform: scale(0.9);
}
.play-icon-triangle {
  width: 0;
  height: 0;
  border-top: 16rpx solid transparent;
  border-bottom: 16rpx solid transparent;
  border-left: 26rpx solid #fff;
  margin-left: 6rpx;
}
.play-icon-pause {
  display: flex;
  gap: 8rpx;
  align-items: center;
  justify-content: center;
}
.pause-bar {
  width: 6rpx;
  height: 30rpx;
  background: #fff;
  border-radius: 2rpx;
}
.audio-info-wrap {
  flex: 1;
  min-width: 0;
}
.song-text {
  margin-bottom: 10rpx;
}
.song-name {
  font-size: 28rpx;
  color: #222;
  display: block;
  font-weight: 500;
}
.song-author {
  font-size: 24rpx;
  color: #999;
}
.progress-track {
  position: relative;
  width: 100%;
  height: 8rpx;
  background: #ddd;
  border-radius: 10rpx;
  overflow: visible;
  touch-action: none;
}
.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #2979FF, #5B9AFF);
  border-radius: 10rpx;
  width: 0%;
  transition: width 0.05s linear;
}
.progress-handle {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 20rpx;
  height: 20rpx;
  background: #2979FF;
  border-radius: 50%;
  box-shadow: 0 2rpx 8rpx rgba(41, 121, 255, 0.4);
  border: 2rpx solid #fff;
  left: 0%;
  pointer-events: none;
}
.total-time {
  font-size: 26rpx;
  color: #999;
  flex-shrink: 0;
  min-width: 120rpx;
  text-align: right;
}
button::after {
  border: none;
}
</style>
