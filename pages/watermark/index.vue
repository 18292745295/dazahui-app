<template>
  <view class="page-container">
    <view class="upload-card">
      <view class="img-wrapper" v-if="imgPath || resultImg">
        <image
          :src="resultImg || imgPath"
          mode="aspectFit"
          class="preview-img"
        ></image>
        <view class="reselect-btn" @click="openSelect">重新选择图片</view>
      </view>

      <view class="upload-box" @click="openSelect" v-if="!imgPath">
        <view class="upload-placeholder">
          <u-icon name="camera" size="100" color="#2979FF"></u-icon>
          <text class="upload-desc">点击上传需要去水印的图片</text>
        </view>
      </view>
    </view>

    <view class="submit-wrap">
      <button 
        class="submit-btn"
        :disabled="submitLoading"
        @click="startHandle"
      >
        一键AI处理
      </button>
    </view>

    <view class="download-wrap" v-if="resultImg">
      <button 
        class="download-btn"
        :disabled="downloadLoading"
        @click="downloadImage"
      >
        下载图片到相册
      </button>
    </view>
  </view>
</template>

<script>
import config from '@/config'
export default {
  data() {
    return {
      imgPath: "",
      resultImg: "",
      submitLoading: false,
      downloadLoading: false,
      selecting: false,

      // 用户信息
      vipLevel: 0,
      advancedNum: 0,

      // 广告
      rewardAdUnitId: "adunit-d5d7eb2a7bbf8bbd",
      rewardAd: null,
      pendingDownload: false
    };
  },
  onLoad() {
    this.fetchUserInfo()
    this.preloadRewardAd()
  },
  onUnload() {
    if (this.rewardAd) {
      this.rewardAd.destroy()
      this.rewardAd = null
    }
  },
  methods: {
    // ========== 获取用户信息接口（你提供的逻辑） ==========
    fetchUserInfo() {
      const token = uni.getStorageSync("token");
      if (!token) {
        uni.showToast({ title: "请先登录", icon: "none" });
        return;
      }
      uni.request({
        url: config.baseUrl + '/api/user/getUserInfo',
        method: 'GET',
        header: { Authorization: 'Bearer ' + token },
        success: (res) => {
          if (res.data.code !== 200) {
            uni.showToast({ title: res.data.msg || '获取信息失败', icon: 'none' });
            return;
          }
          const userInfo = res.data.data;
          const advancedNum = userInfo.advancedNum || 0;
          const vipLevel = userInfo.vipLevel || 0;
          this.vipLevel = vipLevel;
          this.advancedNum = advancedNum;
        },
        fail: () => {
          uni.showToast({ title: '网络异常，请重试', icon: 'none' });
          // 接口失败默认按非VIP走
          this.vipLevel = 0;
        }
      });
    },

    // ========== 广告模块 ==========
    preloadRewardAd() {
      if (!this.rewardAdUnitId) return
      try {
        this.rewardAd = wx.createRewardedVideoAd({
          adUnitId: this.rewardAdUnitId
        })
        this.rewardAd.onClose(res => {
          if (res && res.isEnded) {
            this.realDownload()
          } else {
            uni.showToast({ title: "看完广告才可下载", icon: "none" })
            this.downloadLoading = false
          }
          this.pendingDownload = false
          this.preloadRewardAd()
        })
        this.rewardAd.onError(err => {
          console.log("激励广告错误：", err)
          uni.showToast({ title: "广告暂不可用，直接下载", icon: "none" })
          this.realDownload()
          this.pendingDownload = false
        })
      } catch (e) {
        console.error("创建激励广告失败", e)
      }
    },

    // ========== 业务上传 & 处理 ==========
    openSelect() {
      if (this.selecting) return;
      this.selecting = true;
      uni.chooseImage({
        count: 1,
        success: (res) => {
          this.imgPath = res.tempFilePaths[0];
          this.resultImg = "";
        },
        complete: () => {
          this.selecting = false;
        }
      });
    },

    startHandle() {
      if (!this.imgPath) {
        uni.showToast({ title: "请先上传图片", icon: "none" });
        return;
      }
      if (this.submitLoading) return;

      const token = uni.getStorageSync("token");
      if (!token) {
        uni.showToast({ title: "请先登录", icon: "none" });
        return;
      }

      this.submitLoading = true;
      uni.showLoading({ title: "AI识别处理中..." });

      uni.uploadFile({
        url: config.baseUrl + "/api/photo/removeWatermark",
        filePath: this.imgPath,
        name: "file",
        header: {
          "Authorization": "Bearer " + token
        },
        success: (res) => {
          try {
            const data = JSON.parse(res.data);
            if (data.code === 200 && data.data) {
              this.resultImg = data.data;
              uni.showToast({ title: "处理成功" });
            } else {
              uni.showToast({ title: data.msg || '处理失败，请重试', icon: 'none' });
              console.warn('业务处理失败:', data);
              if (data.msg?.includes('次数')) {
                setTimeout(() => {
                  uni.switchTab({
                    url: '/pages/tool/index'
                  });
                }, 1500);
              }
            }
          } catch (e) {
            uni.showToast({ title: "返回数据格式错误", icon: "none" });
          }
        },
        fail: () => {
          uni.showToast({ title: "网络异常，请重试", icon: "none" });
        },
        complete: () => {
          uni.hideLoading();
          this.submitLoading = false;
        }
      });
    },

    // ========== 下载入口：判断 VIP ==========
    downloadImage() {
      if (!this.resultImg || this.downloadLoading) return;
      this.downloadLoading = true

      // vipLevel 为 1,2,3 → VIP，跳过广告
      const isVip = [1, 2, 3].includes(this.vipLevel)
      if (isVip) {
        this.realDownload()
      } else {
        if (!this.rewardAd) {
          uni.showToast({ title: "广告加载失败，请稍后再试", icon: "none" })
          this.downloadLoading = false
          return
        }
        this.pendingDownload = true
        this.rewardAd.show().catch(() => {
          uni.showToast({ title: "广告暂不可用，直接下载", icon: "none" })
          this.realDownload()
          this.pendingDownload = false
        })
      }
    },

    // ========== 真正下载逻辑 ==========
    realDownload() {
      // #ifdef H5
      const a = document.createElement('a');
      a.href = this.resultImg;
      a.download = '去水印图片';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      this.downloadLoading = false;
      return;
      // #endif

      const token = uni.getStorageSync('token');
      const proxyUrl = config.baseUrl + '/api/photo/proxy/download?url=' + encodeURIComponent(this.resultImg);

      uni.getSetting({
        success: (res) => {
          if (!res.authSetting['scope.writePhotosAlbum']) {
            uni.authorize({
              scope: 'scope.writePhotosAlbum',
              header: {
                Authorization: 'Bearer ' + token,
              },
              success: () => this.saveImageFile(proxyUrl, token),
              fail: () => {
                uni.showModal({
                  title: '权限提示',
                  content: '保存图片需要相册权限，请前往设置开启',
                  confirmText: '去设置',
                  success: m => {
                    if (m.confirm) uni.openSetting();
                    this.downloadLoading = false;
                  }
                });
              }
            })
          } else {
            this.saveImageFile(proxyUrl, token);
          }
        },
        fail: () => {
          uni.showToast({ title: "获取权限失败", icon: "none" });
          this.downloadLoading = false;
        }
      })
    },

    saveImageFile(proxyUrl, token) {
      uni.showLoading({ title: "正在下载..." });
      uni.downloadFile({
        url: proxyUrl,
        header: { Authorization: 'Bearer ' + token },
        success: (res) => {
          uni.getImageInfo({
            src: res.tempFilePath,
            success: () => {
              const fs = uni.getFileSystemManager();
              const savedPath = `${uni.env.USER_DATA_PATH}/img_${Date.now()}.png`;
              fs.saveFile({
                tempFilePath: res.tempFilePath,
                filePath: savedPath,
                success: (saveRes) => {
                  uni.saveImageToPhotosAlbum({
                    filePath: saveRes.savedFilePath,
                    success: () => {
                      uni.hideLoading();
                      this.downloadLoading = false;
                      uni.showToast({ title: "图片保存成功" });
                    },
                    fail: () => {
                      this.fallbackSave(res.tempFilePath);
                    }
                  });
                },
                fail: () => {
                  this.fallbackSave(res.tempFilePath);
                }
              });
            },
            fail: () => {
              uni.hideLoading();
              this.downloadLoading = false;
              uni.showToast({ title: "下载的图片格式无效", icon: "none" });
            }
          });
        },
        fail: () => {
          uni.hideLoading();
          this.downloadLoading = false;
          uni.showToast({ title: "图片下载失败", icon: "none" });
        }
      });
    },
    
    fallbackSave(filePath) {
      uni.saveImageToPhotosAlbum({
        filePath: filePath,
        success: () => {
          uni.hideLoading();
          this.downloadLoading = false;
          uni.showToast({ title: "图片保存成功" });
        },
        fail: (err) => {
          uni.hideLoading();
          this.downloadLoading = false;
          console.error('保存失败：', err);
          uni.showToast({ title: "保存失败，请重试", icon: "none" });
        }
      });
    }
  }
};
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
  position: relative;
  min-height: 420rpx;
  box-sizing: border-box;
}

.img-wrapper {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  min-height: 340rpx;
}

.preview-img {
  max-width: 100%;
  max-height: 340rpx;
  display: block;
}

.reselect-btn {
  position: absolute;
  bottom: -15rpx;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.55);
  color: #ffffff;
  font-size: 26rpx;
  padding: 8rpx 24rpx;
  border-radius: 30rpx;
}

.upload-box {
  border: 2rpx dashed #cccccc;
  border-radius: 20rpx;
  padding: 60rpx 30rpx;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 340rpx;
  box-sizing: border-box;
}

.upload-placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.upload-desc {
  margin-top: 30rpx;
  font-size: 28rpx;
  color: #333;
}

.submit-wrap {
  margin-bottom: 20rpx;
}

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

.download-wrap {
  margin-top: 10rpx;
  margin-bottom: 30rpx;
}

.download-btn {
  width: 100%;
  height: 80rpx;
  font-size: 32rpx;
  background-color: #00b42a !important;
  color: #fff !important;
  border-radius: 22rpx;
  border: none !important;
  box-shadow: 0 6rpx 16rpx rgba(0, 180, 42, 0.3), 0 2rpx 4rpx rgba(0, 180, 42, 0.15) !important;
  overflow: hidden;
}
.download-btn::after {
  border: none !important;
  background: transparent !important;
}
.download-btn:active {
  transform: scale(0.98);
  background-color: #00b42a !important;
}
.download-btn:disabled,
.download-btn[disabled] {
  background-color: #00b42a !important;
  color: #fff !important;
  opacity: 1 !important;
  box-shadow: 0 6rpx 16rpx rgba(0, 180, 42, 0.3), 0 2rpx 4rpx rgba(0, 180, 42, 0.15) !important;
}
</style>
