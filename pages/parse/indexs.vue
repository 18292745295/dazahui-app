<template>
  <view class="page-container">
    <!-- 链接输入卡片 -->
    <view class="upload-card">
      <view class="upload-box">
        <textarea
          class="link-input"
          rows="5"
          placeholder="请将需要解析的视频/图片链接粘贴到此处（支持30+平台）"
          v-model="link"
          maxlength="-1"
        ></textarea>
      </view>
      <view class="btn-row">
        <button class="paste-btn" @click="pasteLink">粘贴链接</button>
        <button class="clear-btn" @click="clearAll">清空</button>
      </view>
    </view>

    <!-- 解析按钮 -->
    <view class="btn-wrapper">
      <button class="main-btn submit-btn" :loading="loading" @click="parseVideoLink">一键解析</button>
    </view>

    <!-- 解析结果卡片 -->
    <view v-if="resData" class="result-card">
      <view v-if="resData.text" class="text-wrap">
        <view class="text-header">
          <view class="text-label">文案</view>
          <button class="copy-btn" @click="copyText">一键复制</button>
        </view>
        <view class="content-text">{{ resData.text }}</view>
      </view>

      <view class="media-box">
        <!-- 视频轮播 -->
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
              ></video>
            </swiper-item>
          </swiper>
          <view v-if="resData.video.length > 1" class="arrow left" @click="prevVideo">‹</view>
          <view v-if="resData.video.length > 1" class="arrow right" @click="nextVideo">›</view>
          <view class="media-page">{{ videoIndex + 1 }} / {{ resData.video.length }}</view>
        </view>

        <!-- 图片图集 -->
        <view
          v-else-if="resData.images && resData.images.length > 0"
          class="img-wrap"
        >
          <image
            class="media-img"
            :src="resData.images[currentImgIndex]"
            mode="aspectFill"
            :key="'img'+currentImgIndex"
            referrerpolicy="no-referrer"
            @error="imgError"
            @load="imgLoad"
          />
          <view v-if="resData.images.length > 1" class="arrow left" @click="prevImg">‹</view>
          <view v-if="resData.images.length > 1" class="arrow right" @click="nextImg">›</view>
          <view class="img-page">{{ currentImgIndex + 1 }} / {{ resData.images.length }}</view>
        </view>
      </view>

      <!-- 背景音乐播放器 -->
      <view v-if="resData.audio && resData.audio.length > 0" class="audio-box">
        <text class="audio-label">背景音乐</text>
        <view class="audio-card">
          <view class="play-circle" @click="togglePlay">
            <view v-if="!isPlay" class="play-icon-triangle"></view>
            <view v-else class="play-icon-pause">
              <view class="pause-bar"></view>
              <view class="pause-bar"></view>
            </view>
          </view>
          <view class="audio-info-wrap">
            <view class="song-text">
              <text class="song-name">{{ audioTitle }}</text>
              <text class="song-author">{{ audioAuthor }}</text>
            </view>
            <view
              class="progress-track"
              @touchstart="onProgressTouchStart"
              @touchmove="onProgressTouchMove"
              @touchend="onProgressTouchEnd"
            >
              <view class="progress-fill" :style="{width: progress + '%'}"></view>
              <view class="progress-handle" :style="{left: progress + '%'}"></view>
            </view>
          </view>
          <text class="total-time">{{ audioCurrentTime }} / {{ totalTime }}</text>
        </view>
      </view>

      <!-- 保存按钮 -->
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

      audioCtx: null,
      isPlay: false,
      progress: 0,
      totalTime: "00:00",
      audioCurrentTime: "00:00",
      audioTitle: "未知歌曲",
      audioAuthor: "未知作者",
      isDragging: false,

      durationTimer: null,
      updateTimer: null,

      // 广告配置，请替换成你自己的
      rewardAdUnitId: "adunit-d5d7eb2a7bbf8bbd",
      interstitialAdUnitId: "adunit-dd72b9ee07d9a625",
      adPopProbability: 0.25, // 解析成功弹出插屏概率 25%

      rewardAd: null,
      interstitialAd: null,
      pendingSaveType: null
    }
  },
  onLoad() {
    this.preloadRewardAd()
    this.preloadInterstitialAd()
  },
  onUnload() {
    this.pageAlive = false
    this.clearAllAudioTimer()
    if (this.audioCtx) {
      this.audioCtx.stop()
      this.audioCtx.destroy()
    }
    // 销毁广告实例
    if (this.rewardAd) this.rewardAd.destroy()
    if (this.interstitialAd) this.interstitialAd.destroy()
  },
  methods: {
    // ===================== 广告相关 =====================
    preloadRewardAd() {
      if (!this.rewardAdUnitId) return
      try {
        this.rewardAd = wx.createRewardedVideoAd({
          adUnitId: this.rewardAdUnitId
        })
        this.rewardAd.onClose(res => {
          // 看完激励，再执行保存逻辑
          if (res && res.isEnded) {
            if (this.pendingSaveType === 'video') {
              this.batchDownloadVideo()
            } else {
              this.batchSaveImg()
            }
          } else {
            uni.showToast({ title: "看完广告才可以保存", icon: "none" })
          }
          this.pendingSaveType = null
          // 重新预加载
          this.preloadRewardAd()
        })
        this.rewardAd.onError(err => {
          console.log("激励广告加载失败：", err)
          // 广告加载失败直接放行，不卡用户
          if (this.pendingSaveType === 'video') {
            this.batchDownloadVideo()
          } else if (this.pendingSaveType === 'image') {
            this.batchSaveImg()
          }
          this.pendingSaveType = null
        })
      } catch (e) {
        console.error("创建激励广告失败", e)
      }
    },
    async showRewardAd(type) {
      this.pendingSaveType = type
      if (!this.rewardAd) {
        // 实例不存在，直接放行降级
        if (type === 'video') this.batchDownloadVideo()
        else this.batchSaveImg()
        return
      }
      try {
        await this.rewardAd.show()
      } catch (err) {
        console.log("激励 show 失败，尝试加载后重试", err)
        try {
          await this.rewardAd.load()
          await this.rewardAd.show()
        } catch {
          // 加载失败，放行
          if (type === 'video') this.batchDownloadVideo()
          else this.batchSaveImg()
          this.pendingSaveType = null
        }
      }
    },

    preloadInterstitialAd() {
      if (!this.interstitialAdUnitId) return
      try {
        this.interstitialAd = wx.createInterstitialAd({
          adUnitId: this.interstitialAdUnitId
        })
        this.interstitialAd.onLoad(() => {})
        this.interstitialAd.onError(e => console.log("插屏错误：", e))
        this.interstitialAd.onClose(() => {
          this.preloadInterstitialAd()
        })
      } catch (e) {
        console.error("创建插屏失败", e)
      }
    },
    tryShowInterstitial() {
      // 概率弹出插屏
      const rand = Math.random()
      if (rand > this.adPopProbability) return
      if (!this.interstitialAd) return
      this.interstitialAd.show().catch(err => {
        console.log("插屏展示失败", err)
      })
    },

    // ===================== 新增：复制文案 =====================
    copyText() {
      if (!this.resData || !this.resData.text) return
      uni.setClipboardData({
        data: this.resData.text,
        success: () => {
          uni.showToast({ title: "复制成功", icon: "success" })
        },
        fail: () => {
          uni.showToast({ title: "复制失败", icon: "none" })
        }
      })
    },

    // ===================== 原有业务 =====================
    pasteLink() {
      uni.getClipboardData({
        success: res => {
          const text = (res.data || "").trim()
          if (text) {
            this.link = text
            uni.showToast({ title: "粘贴成功", icon: "success" })
          } else {
            uni.showToast({ title: "剪贴板是空的", icon: "none" })
          }
        },
        fail: () => {
          uni.showModal({
            title: "粘贴失败",
            content: "请手动复制链接填入输入框",
            showCancel: false
          })
        }
      })
    },
    clearAll() {
      this.link = ""
      this.resData = null
      this.currentImgIndex = 0
      this.videoIndex = 0
      this.isPlay = false
      this.progress = 0
      this.clearAllAudioTimer()
      if (this.audioCtx) {
        this.audioCtx.stop()
      }
    },
    getVideoProxy(rawUrl) {
      return `${config.baseUrl}/api/douyin/proxy/video?url=${encodeURIComponent(rawUrl)}`
    },
    getImageProxy(rawUrl) {
      return `${config.baseUrl}/api/douyin/proxy/image?url=${encodeURIComponent(rawUrl)}`
    },
    updateAudioDuration() {
      if (!this.audioCtx) return false
      const dur = this.audioCtx.duration
      if (!dur || isNaN(dur)) return false
      this.totalTime = this.formatTime(dur)
      if (!this.durationTimer) {
        this.durationTimer = setInterval(() => {
          const d = this.audioCtx.duration
          if (d) this.totalTime = this.formatTime(d)
        }, 300)
      }
      return true
    },
    initAudio(src) {
      this.clearAllAudioTimer()
      if (this.audioCtx) {
        this.audioCtx.stop()
        this.audioCtx.destroy()
      }
      if (!src) return
      this.audioCtx = wx.createInnerAudioContext()
      this.audioCtx.src = src
      this.audioCtx.obeyMuteSwitch = false
      this.audioTitle = this.resData?.title || "背景音乐"
      this.audioAuthor = this.resData?.author?.nickname || ""
      this.audioCtx.onPlay(() => {
        this.isPlay = true
        this.updateAudioDuration()
        if (!this.updateTimer) {
          this.updateTimer = setInterval(() => {
            if (this.isDragging) return
            const cur = this.audioCtx.currentTime
            const dur = this.audioCtx.duration
            if (!dur) return
            this.progress = (cur / dur) * 100
            this.audioCurrentTime = this.formatTime(cur)
          }, 200)
        }
      })
      this.audioCtx.onPause(() => {
        this.isPlay = false
      })
      this.audioCtx.onEnded(() => {
        this.isPlay = false
        this.progress = 0
        this.audioCurrentTime = "00:00"
      })
      this.audioCtx.onError(err => {
        console.error("音频错误：", err)
        uni.showToast({ title: "音频加载失败", icon: "none" })
      })
    },
    parseVideoLink() {
      if (this.clickLock) return
      this.clickLock = true
      setTimeout(() => this.clickLock = false, 1500)
      const inputText = this.link.trim()
      if (!inputText) {
        uni.showToast({ title: "请输入链接", icon: "none" })
        return
      }
      const token = uni.getStorageSync("token")
      this.loading = true
      uni.showLoading({ title: "解析中..." })
      uni.request({
        url: config.baseUrl + '/api/douyin/parse',
        method: "POST",
        header: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : ""
        },
        data: { url: inputText },
        success: res => {
          uni.hideLoading()
          this.loading = false
          const result = res.data
          if (result.code === 200) {
            let data = result.data
            if (data.images && Array.isArray(data.images)) {
              data.images = data.images.map(u => String(u).replace(/["\\\s]/g, ""))
            }
            this.resData = data
            this.currentImgIndex = 0
            this.videoIndex = 0
            if (data.audio && data.audio.length > 0) {
              this.initAudio(data.audio[0])
            }
            uni.showToast({ title: "解析成功" })
            // ✅ 解析成功后尝试概率弹出插屏
            // this.tryShowInterstitial();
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
      console.error("视频加载错误", e)
      uni.showToast({ title: "视频加载失败，请重试", icon: "none" })
    },
    imgError(e) {
      const url = this.resData?.images?.[this.currentImgIndex]
      console.error("图片加载失败：", url, e)
    },
    imgLoad() {},
    prevImg() {
      const len = this.resData.images.length
      this.currentImgIndex = (this.currentImgIndex - 1 + len) % len
    },
    nextImg() {
      const len = this.resData.images.length
      this.currentImgIndex = (this.currentImgIndex + 1) % len
    },
    onVideoChange(e) {
      this.videoIndex = e.detail.current
    },
    prevVideo() {
      const len = this.resData.video.length
      this.videoIndex = (this.videoIndex - 1 + len) % len
    },
    nextVideo() {
      const len = this.resData.video.length
      this.videoIndex = (this.videoIndex + 1) % len
    },
    togglePlay() {
      if (!this.audioCtx) return
      if (this.isPlay) {
        this.audioCtx.pause()
      } else {
        this.audioCtx.play()
      }
    },
    onProgressTouchStart() {
      this.isDragging = true
    },
    onProgressTouchMove(e) {
      if (!this.audioCtx) return
      const trackWidth = e.currentTarget.offsetWidth
      let x = e.touches[0].clientX - e.currentTarget.offsetLeft
      x = Math.max(0, Math.min(trackWidth, x))
      this.progress = (x / trackWidth) * 100
    },
    onProgressTouchEnd() {
      this.isDragging = false
      if (!this.audioCtx) return
      const dur = this.audioCtx.duration
      if (!dur) return
      const targetTime = (this.progress / 100) * dur
      this.audioCtx.seek(targetTime)
      this.audioCurrentTime = this.formatTime(targetTime)
    },
    formatTime(s) {
      if (!s || isNaN(s)) return "00:00"
      const m = Math.floor(s / 60)
      const sec = Math.floor(s % 60)
      return String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0")
    },
    clearAllAudioTimer() {
      if (this.durationTimer) {
        clearInterval(this.durationTimer)
        this.durationTimer = null
      }
      if (this.updateTimer) {
        clearInterval(this.updateTimer)
        this.updateTimer = null
      }
    },

    // ========== 保存入口：先走激励广告 ==========
    downloadAllVideo() {
      this.showRewardAd('video')
    },
    saveAllImage() {
      this.showRewardAd('image')
    },

    // ========== 真正保存逻辑（看完广告才跑） ==========
    batchDownloadVideo() {
      uni.showLoading({ title: "正在保存视频", mask: true })
      const list = this.resData.video
      let succ = 0, fail = 0
      const loop = idx => {
        if (!this.pageAlive) {
          uni.hideLoading()
          return
        }
        if (idx >= list.length) {
          uni.hideLoading()
          uni.showToast({ title: `成功${succ}，失败${fail}` })
          return
        }
        const url = this.getVideoProxy(list[idx])
        wx.downloadFile({
          url,
          header: {
            Authorization: `Bearer ${uni.getStorageSync("token")}`
          },
          success: res => {
            if (res.statusCode === 200) {
              wx.saveVideoToPhotosAlbum({
                filePath: res.tempFilePath,
                success: () => succ++,
                fail: () => fail++,
                complete: () => loop(idx + 1)
              })
            } else {
              fail++
              loop(idx + 1)
            }
          },
          fail: () => {
            fail++
            loop(idx + 1)
          }
        })
      }
      loop(0)
    },
    batchSaveImg() {
      uni.showLoading({ title: "正在保存图片", mask: true })
      const list = this.resData.images
      let succ = 0, fail = 0
      const loop = async idx => {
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
        const proxyUrl = this.getImageProxy(list[idx])
        await new Promise(resolve => {
          wx.downloadFile({
            url: proxyUrl,
            header: {
              Authorization: `Bearer ${uni.getStorageSync("token")}`
            },
            timeout: 15000,
            success: res => {
              if (res.statusCode === 200) {
                wx.saveImageToPhotosAlbum({
                  filePath: res.tempFilePath,
                  success: () => succ++,
                  fail: () => fail++,
                  complete: resolve
                })
              } else {
                fail++
                resolve()
              }
            },
            fail: () => {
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
.upload-card, .result-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 30rpx;
  margin-bottom: 30rpx;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.upload-box {
  border: 2rpx solid #e5e7eb;
  border-radius: 20rpx;
  padding: 20rpx 24rpx;
  margin-bottom: 20rpx;
}
.link-input {
  width: 100%;
  font-size: 28rpx;
  line-height: 1.6;
  color: #333;
  min-height: 80rpx;
  max-height: 220rpx;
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
}
.paste-btn {
  background: #fff;
  border: 2rpx solid #2979ff;
  color: #2979ff;
}
.clear-btn {
  background: #fff;
  border: 2rpx solid #e5e7eb;
  color: #333;
}
.paste-btn:active, .clear-btn:active {
  transform: scale(0.97);
  opacity: 0.9;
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
  line-height: 80rpx;
}
.submit-btn {
  background: #2979ff;
  color: #fff;
}
.download-btn {
  background: #00b42a;
  color: #fff;
}
.text-wrap {
  margin-bottom: 24rpx;
}
.text-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10rpx;
}
.text-label {
  font-size: 26rpx;
  color: #666;
}
.content-text {
  font-size: 28rpx;
  line-height: 1.7;
  color: #333;
}
.copy-btn {
  width: auto;
  padding: 8rpx 20rpx;
  height: 52rpx;
  line-height: 36rpx;
  font-size: 24rpx;
  background: #f0f6ff;
  color: #2979ff;
  border: 1rpx solid #2979ff;
  border-radius: 14rpx;
  margin: 0;
}
.copy-btn::after {
  border: none;
}
.media-box {
  width: 100%;
  margin-bottom: 24rpx;
}
.video-wrap, .img-wrap {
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
.media-player, .media-img {
  width: 100%;
  height: 100%;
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
.arrow.left { left: 12rpx; }
.arrow.right { right: 12rpx; }
.media-page, .img-page {
  position: absolute;
  bottom: 24rpx;
  right: 24rpx;
  background: rgba(0,0,0,0.55);
  color: #fff;
  font-size: 24rpx;
  padding: 6rpx 22rpx;
  border-radius: 30rpx;
}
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
.audio-card {
  width: 100%;
  background: #f5f5f5;
  border-radius: 12rpx;
  padding: 16rpx 24rpx;
  display: flex;
  align-items: center;
  gap: 20rpx;
}
.play-circle {
  width: 80rpx;
  height: 80rpx;
  border-radius: 50%;
  background: linear-gradient(135deg, #2979ff, #1565c0);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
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
}
.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #2979ff, #5b9aff);
  border-radius: 10rpx;
}
.progress-handle {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 20rpx;
  height: 20rpx;
  background: #2979ff;
  border-radius: 50%;
  box-shadow: 0 2rpx 8rpx rgba(41,121,255,0.4);
}
.total-time {
  font-size: 26rpx;
  color: #999;
  flex-shrink: 0;
  min-width: 120rpx;
  text-align: right;
}
</style>
