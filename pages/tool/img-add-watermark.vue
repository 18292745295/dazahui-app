<template>
  <view class="page-container">
    <!-- 上传预览卡片 -->
    <view class="upload-card">
      <view class="img-wrapper" v-if="imgPath || resultImg">
        <!-- 点击唤起全屏预览，双指缩放 -->
        <image
          :src="resultImg || imgPath"
          mode="aspectFit"
          class="preview-img"
          @click="openPreview"
        ></image>
        <view class="reselect-btn" @click="openSelect">重新选择图片</view>
      </view>

      <view class="upload-box" @click="openSelect" v-if="!imgPath">
        <view class="upload-placeholder">
          <u-icon name="camera" size="100" color="#2979FF"></u-icon>
          <text class="upload-desc">点击上传需要添加水印的图片</text>
        </view>
      </view>
    </view>

    <!-- 水印参数设置卡片 -->
    <view class="setting-card">
      <view class="form-item">
        <text class="label">水印文字</text>
        <input
          class="input"
          placeholder="输入自定义水印文字（4-10字最佳）"
          v-model="waterText"
        />
      </view>

      <!-- 水印位置选择 -->
      <view class="form-item">
        <text class="label">水印布局位置</text>
        <view class="pos-list">
          <view
            class="pos-item"
            :class="{ active: waterPos === 'full' }"
            @click="waterPos = 'full'"
          >全屏铺满</view>
          <view
            class="pos-item"
            :class="{ active: waterPos === 'topLeft' }"
            @click="waterPos = 'topLeft'"
          >左上角</view>
          <view
            class="pos-item"
            :class="{ active: waterPos === 'center' }"
            @click="waterPos = 'center'"
          >居中</view>
          <view
            class="pos-item"
            :class="{ active: waterPos === 'bottomRight' }"
            @click="waterPos = 'bottomRight'"
          >右下角</view>
        </view>
      </view>

      <view class="form-item">
        <view class="label-row">
          <text class="label">水印字号</text>
          <text class="label-val">{{ fontSize }}px</text>
        </view>
        <u-slider v-model="fontSize" min="14" max="50" step="2" activeColor="#2979FF"/>
      </view>

      <view class="form-item">
        <view class="label-row">
          <text class="label">水印透明度</text>
          <text class="label-val">{{ opacity }}%</text>
        </view>
        <u-slider v-model="opacity" min="10" max="100" step="5" activeColor="#2979FF"/>
      </view>

      <!-- 灰度滑动条：0纯白 ~ 100纯黑 -->
      <view class="form-item">
        <view class="label-row">
          <text class="label">水印灰度（白→黑）</text>
          <text class="label-val">{{ grayLevel }}（{{ getGrayDesc }}）</text>
        </view>
        <u-slider v-model="grayLevel" min="0" max="100" step="2" activeColor="#2979FF"/>
      </view>
    </view>

    <!-- 生成按钮 -->
    <view class="submit-wrap">
      <button
        class="submit-btn"
        :disabled="submitLoading"
        @click="startHandle"
      >
        一键生成水印图
      </button>
    </view>

    <!-- 下载按钮（生成后展示） -->
    <view class="download-wrap" v-if="resultImg">
      <button
        class="download-btn"
        :disabled="downloadLoading"
        @click="downloadImage"
      >
        下载图片到相册
      </button>
    </view>

    <!-- 动态尺寸画布，适配原图分辨率，解决裁切放大 -->
    <canvas
      canvas-id="waterCanvas"
      :style="{ width: canvasWidth + 'px', height: canvasHeight + 'px', position:'fixed',left:'-9999rpx',top:'-9999rpx' }"
    ></canvas>
  </view>
</template>

<script>
export default {
  data() {
    return {
      imgPath: "",
      resultImg: "",
      submitLoading: false,
      downloadLoading: false,
      selecting: false,
      // 水印基础配置
      waterText: "",
      fontSize: 26,
      opacity: 35,
      // 水印位置 full全屏 / topLeft左上 / center居中 / bottomRight右下
      waterPos: "full",
      // 灰度滑块 0纯白 ~ 100纯黑，默认0纯白
      grayLevel: 0,
      // Canvas动态宽高（原图真实像素，修复裁切）
      canvasWidth: 0,
      canvasHeight: 0
    };
  },
  computed: {
    // 灰度文字描述
    getGrayDesc() {
      if (this.grayLevel <= 10) return "纯白";
      if (this.grayLevel <= 30) return "浅灰";
      if (this.grayLevel <= 60) return "中灰";
      if (this.grayLevel <= 90) return "深灰";
      return "纯黑";
    }
  },
  methods: {
    // 全屏预览图片，支持双指缩放
    openPreview() {
      const previewUrl = this.resultImg || this.imgPath;
      uni.previewImage({
        urls: [previewUrl],
        current: previewUrl
      });
    },

    // 选择图片，重置所有参数
    openSelect() {
      if (this.selecting) return;
      this.selecting = true;
      uni.chooseImage({
        count: 1,
        success: (res) => {
          this.imgPath = res.tempFilePaths[0];
          this.resultImg = "";
          this.canvasWidth = 0;
          this.canvasHeight = 0;
          this.grayLevel = 0;
          this.waterPos = "full";
        },
        complete: () => {
          this.selecting = false;
        }
      });
    },

    // 生成水印核心逻辑
    // 生成水印核心逻辑
    startHandle() {
      if (!this.imgPath) {
        uni.showToast({ title: "请先上传图片", icon: "none" });
        return;
      }
      if (!this.waterText.trim()) {
        uni.showToast({ title: "请输入水印文字", icon: "none" });
        return;
      }
      if (this.submitLoading) return;
    
      const token = uni.getStorageSync("token");
      if (!token) {
        uni.showToast({ title: "请先登录", icon: "none" });
        return;
      }
    
      this.submitLoading = true;
      uni.showLoading({ title: "水印生成中..." });
    
      uni.getImageInfo({
        src: this.imgPath,
        success: (info) => {
          this.canvasWidth = info.width;
          this.canvasHeight = info.height;
          this.$nextTick(() => {
            const ctx = uni.createCanvasContext("waterCanvas");
            ctx.drawImage(info.path, 0, 0, info.width, info.height);
    
            // 灰度转rgba颜色
            const grayVal = 255 - Math.round(this.grayLevel * 2.55);
            const r = grayVal;
            const g = grayVal;
            const b = grayVal;
            ctx.setFillStyle(`rgba(${r}, ${g}, ${b}, ${this.opacity / 100})`);
            ctx.setFontSize(this.fontSize);
    
            const padding = this.fontSize * 1.2;
            const gap = this.fontSize * 4.9;
            const horizontalGap = gap * 1.85 * 0.7;
            // 提前测量文字宽度，用于补偿左右截断
            const textWidth = ctx.measureText(this.waterText).width;
            // 左右扩展1.8倍横向间距，消除左侧截断、右侧空白
            const extendX = horizontalGap * 1.8;
    
            if (this.waterPos === "full") {
              // 修复：左右大幅延伸循环区间，首尾完整铺满无留白
              for (let x = -extendX; x < info.width + extendX; x += horizontalGap) {
                for (let y = -gap; y < info.height + gap; y += gap) {
                  ctx.save();
                  ctx.translate(x, y);
                  ctx.rotate(-18 * Math.PI / 180);
                  ctx.fillText(this.waterText, 0, 0);
                  ctx.restore();
                }
              }
            } else if (this.waterPos === "topLeft") {
              ctx.fillText(this.waterText, padding, padding + this.fontSize);
            } else if (this.waterPos === "center") {
              const w = ctx.measureText(this.waterText).width;
              const x = (info.width - w) / 2;
              const y = info.height / 2 + this.fontSize / 2;
              ctx.fillText(this.waterText, x, y);
            } else if (this.waterPos === "bottomRight") {
              const w = ctx.measureText(this.waterText).width;
              const x = info.width - w - padding;
              const y = info.height - padding;
              ctx.fillText(this.waterText, x, y);
            }
    
            ctx.draw(false, () => {
              uni.canvasToTempFilePath({
                canvasId: "waterCanvas",
                width: this.canvasWidth,
                height: this.canvasHeight,
                destWidth: this.canvasWidth,
                destHeight: this.canvasHeight,
                success: (res) => {
                  this.resultImg = res.tempFilePath;
                  uni.hideLoading();
                  uni.showToast({ title: "生成成功" });
                  this.submitLoading = false;
                },
                fail: () => {
                  uni.hideLoading();
                  uni.showToast({ title: "图片生成失败", icon: "none" });
                  this.submitLoading = false;
                }
              })
            })
          })
        },
        fail: () => {
          uni.hideLoading();
          uni.showToast({ title: "读取图片失败", icon: "none" });
          this.submitLoading = false;
        }
      })
    },

    // 下载图片，区分H5/小程序，本地临时图不走代理
    downloadImage() {
      if (!this.resultImg || this.downloadLoading) return;
      this.downloadLoading = true;

      // #ifdef H5
      const a = document.createElement('a');
      a.href = this.resultImg;
      a.download = "加水印图片";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      this.downloadLoading = false;
      return;
      // #endif

      uni.getSetting({
        success: (res) => {
          if (!res.authSetting['scope.writePhotosAlbum']) {
            uni.authorize({
              scope: 'scope.writePhotosAlbum',
              success: () => this.fallbackSave(this.resultImg),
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
            this.fallbackSave(this.resultImg);
          }
        },
        fail: () => {
          uni.showToast({ title: "获取权限失败", icon: "none" });
          this.downloadLoading = false;
        }
      })
    },

    // 本地图片直接保存相册，修复格式报错
    fallbackSave(filePath) {
      uni.showLoading({ title: "正在保存..." });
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
/* 页面背景 和去水印页面完全统一 */
.page-container {
  background: linear-gradient(90deg, #F0F7FF 0%, #E1F0FF 100%);
  padding: 30rpx;
  min-height: 100vh;
  box-sizing: border-box;
}

/* 上传卡片 1:1 复用原样式 */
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
  cursor: pointer;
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

/* 参数设置卡片，统一白色圆角卡片规范 */
.setting-card {
  background-color: #fff;
  border-radius: 24rpx;
  padding: 40rpx 30rpx;
  margin-bottom: 30rpx;
  box-sizing: border-box;
}

.form-item {
  margin-bottom: 40rpx !important;
}
.form-item:last-child {
  margin-bottom: 0 !important;
}

.label {
  font-size: 30rpx;
  color: #333;
  margin-bottom: 16rpx;
  display: block;
  font-weight: 500;
}
.label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.label-val {
  font-size: 26rpx;
  color: #666;
}
.input {
  width: 100%;
  box-sizing: border-box;
  background: #f7f8fa;
  border: none;
  border-radius: 12rpx;
  font-size: 28rpx;
  height: 80rpx;
  padding: 0 24rpx;
}
input::placeholder {
  color: #999;
  opacity: 1;
}

/* 水印位置选择按钮组 */
.pos-list {
  display: flex;
  gap: 20rpx;
  flex-wrap: wrap;
}
.pos-item {
  padding: 14rpx 28rpx;
  border: 1rpx solid #ddd;
  border-radius: 12rpx;
  font-size: 26rpx;
  color: #333;
}
.pos-item.active {
  background-color: #2979FF;
  color: #fff;
  border-color: #2979FF;
}

/* 按钮区域间距 */
.submit-wrap {
  margin-bottom: 20rpx;
}
.download-wrap {
  margin-top: 10rpx;
  margin-bottom: 30rpx;
}

/* 蓝色生成按钮 完全复用去水印按钮样式 */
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

/* 绿色下载按钮 完全复用 */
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