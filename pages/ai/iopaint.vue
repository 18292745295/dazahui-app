<template>
  <view class="page-wrap">
    <view class="top-card">
      <view class="btn-group">
        <button class="btn pick-btn" @click="chooseImage">
          <u-icon name="photo" size="40rpx" color="#fff"></u-icon>
          <text>选图</text>
        </button>
        <button class="btn undo-btn" @click="undoDraw" :disabled="pointStack.length === 0">
          <u-icon name="arrow-left" size="34rpx" color="#222"></u-icon>
          <text>撤销</text>
        </button>
        <button class="btn clear-btn" @click="clearDraw" :disabled="!hasDraw">
          <u-icon name="close" size="34rpx" color="#222"></u-icon>
          <text>清除</text>
        </button>
      </view>
      <!-- 笔触大小滑块 -->
      <view class="slider-box">
        <text class="slider-label">笔触大小</text>
        <slider
          class="stroke-slider"
          :value="lineWidth"
          min="12"
          max="60"
          step="2"
          activeColor="#2979FF"
          backgroundColor="#e6efff"
          @change="onSliderChange"
        />
        <text class="size-text">{{ lineWidth }}</text>
      </view>
    </view>

    <view class="canvas-card">
      <canvas
        canvas-id="inpaintCanvas"
        class="draw-canvas"
        :width="canvasSize"
        :height="canvasSize"
        :style="'width:' + canvasSize + 'px; height:' + canvasSize + 'px;'"
        @touchstart="onTouchStart"
        @touchmove="onTouchMove"
        @touchend="onTouchend"
        disable-scroll="true"
      ></canvas>
    </view>

    <button
      class="ai-main-btn"
      type="primary"
      @click="startRemoveWatermark"
      :disabled="!hasDraw || !imagePath"
    >
      ✨ 一键去除水印
    </button>

    <view v-if="resultImg" class="result-card">
      <text class="card-title">处理完成图片</text>
      <image
        :src="resultImg"
        mode="widthFix"
        class="result-img"
        @load="onResultImgLoad"
      ></image>
      <button class="save-btn" @click="saveImg">保存图片到相册</button>
    </view>

    <!-- 离屏 Canvas -->
    <canvas
      type="2d"
      id="tempExportCanvas"
      style="position:fixed; top:-9999rpx; left:-9999rpx; width:0; height:0;"
    ></canvas>
  </view>
</template>

<script>
import config from '@/config';
export default {
  data() {
    return {
      ctx: null,
      canvasId: "inpaintCanvas",
      canvasSize: 600,
      imagePath: "",
      originImageInfo: null,
      imgX: 0,
      imgY: 0,
      imgDrawW: 0,
      imgDrawH: 0,
      imgScale: 1,
      pointStack: [], // 每个元素：{ path: [{x,y}], width: number }
      hasDraw: false,
      resultImg: "",
      lastAiImage: "",
      adConfig: { showAd: false, bannerId: "", rewardAdId: "" },
      lineWidth: 24,
      aiOriginW: 0,
      aiOriginH: 0,
      currentPath: [],
      lastOrigin: null,
      rewardAd: null,
      // 不透明红色
      drawColor: '#FF0000',
	  saveProgress: 0
    };
  },
  onLoad() {
    this.getAdConfig();
    this.initRewardAd();
    const systemInfo = uni.getSystemInfoSync();
    let size = Math.floor(systemInfo.windowWidth * 0.85);
    if (size > 600) size = 600;
    if (size < 300) size = 300;
    this.canvasSize = size;
    this.lineWidth = Math.max(12, this.canvasSize * 0.04);
  },
  onReady() {
    this.ctx = uni.createCanvasContext(this.canvasId);
  },
  onUnload() {
    this.ctx = null;
    this.pointStack = [];
    this.currentPath = [];
    this.imagePath = "";
    this.resultImg = "";
    this.lastAiImage = "";
    if (typeof gc === 'function') gc();
  },
  methods: {
    getAdConfig() {
      const globalData = getApp().globalData;
      if (globalData.adConfig) {
        this.adConfig = globalData.adConfig;
      }
    },
    initRewardAd() {
      const adId = this.adConfig.rewardAdId;
      if (!adId) return;
      const that = this;
      this.rewardAd = uni.createRewardedVideoAd({ adUnitId: adId });
      this.rewardAd.load();
      this.rewardAd.onReward(() => {
        that.realSaveImg();
      });
      this.rewardAd.onError(() => {
        setTimeout(() => that.rewardAd.load(), 3000);
      });
      this.rewardAd.onClose(() => {
        that.rewardAd.load();
      });
    },
    // ========== 修改点：增加文件大小校验（不超过2MB）==========
    chooseImage() {
      console.log('选图按钮被点击');
      if (typeof uni.chooseMedia === 'function') {
        uni.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sourceType: ['album'],
          sizeType: ['original'],
          success: (res) => {
            const tempFile = res.tempFiles[0];
            const tempPath = tempFile.tempFilePath;
            const size = tempFile.size; // 字节
            // 校验大小
            if (size > 2 * 1024 * 1024) {
              uni.showToast({ title: '图片大小不能超过2MB', icon: 'none' });
              return;
            }
            this.handleSelectedImage(tempPath);
          },
          fail: (err) => {
            if (err.errMsg && (err.errMsg.includes('authorize') || err.errMsg.includes('permission'))) {
              uni.showToast({ title: '需要相册权限，请去设置开启', icon: 'none', duration: 3000 });
            } else if (!err.errMsg.includes('cancel')) {
              this.chooseImageFallback();
            }
          }
        });
      } else {
        this.chooseImageFallback();
      }
    },
    chooseImageFallback() {
      try {
        uni.chooseImage({
          count: 1,
          sizeType: ['original'],
          sourceType: ['album'],
          success: (res) => {
            const tempPath = res.tempFilePaths[0];
            // 使用 getFileInfo 获取文件大小
            uni.getFileInfo({
              filePath: tempPath,
              success: (info) => {
                if (info.size > 2 * 1024 * 1024) {
                  uni.showToast({ title: '图片大小不能超过2MB', icon: 'none' });
                  return;
                }
                this.handleSelectedImage(tempPath);
              },
              fail: () => {
                // 如果获取大小失败，给出提示并继续（或阻止，这里选择继续并提示）
                uni.showToast({ title: '无法获取文件大小，请重试', icon: 'none' });
                // 若想严格限制，可在此 return，否则继续
                this.handleSelectedImage(tempPath);
              }
            });
          },
          fail: (err) => {
            let msg = '选择图片失败';
            if (err.errMsg.includes('cancel')) return;
            if (err.errMsg.includes('authorize') || err.errMsg.includes('permission')) msg = '相册权限被拒绝，请去设置开启';
            uni.showToast({ title: msg, icon: 'none' });
          }
        });
      } catch (e) {
        uni.showToast({ title: '选择图片异常，请重试', icon: 'none' });
      }
    },
    // ========== 其余方法保持不变 ==========
    handleSelectedImage(tempPath) {
      this.resultImg = "";
      this.lastAiImage = "";
      this.pointStack = [];
      this.currentPath = [];
      this.lastOrigin = null;
      this.hasDraw = false;
      this.imagePath = tempPath;
      uni.getImageInfo({
        src: tempPath,
        success: (info) => {
          this.originImageInfo = info;
          this.drawOriginImage();
        },
        fail: () => uni.showToast({ title: "读取图片失败", icon: "none" }),
      });
    },
    drawOriginImage() {
      const ctx = this.ctx;
      const size = this.canvasSize;
      const img = this.originImageInfo;
      if (!img) return;
      const imgW = img.width;
      const imgH = img.height;
      let scale = Math.min(size / imgW, size / imgH);
      if (scale > 1) scale = 1;
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const x = (size - drawW) / 2;
      const y = (size - drawH) / 2;
      this.imgX = x;
      this.imgY = y;
      this.imgDrawW = drawW;
      this.imgDrawH = drawH;
      this.imgScale = scale;
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(this.imagePath, x, y, drawW, drawH);
      ctx.draw(true);
    },
    isPointInImageArea(px, py) {
      return (px >= this.imgX && px <= this.imgX + this.imgDrawW && py >= this.imgY && py <= this.imgY + this.imgDrawH);
    },
    canvasToOrigin(px, py) {
      return { x: (px - this.imgX) / this.imgScale, y: (py - this.imgY) / this.imgScale };
    },
    originToCanvas(origin) {
      return { x: origin.x * this.imgScale + this.imgX, y: origin.y * this.imgScale + this.imgY };
    },
    onTouchStart(e) {
      const touch = e.touches[0];
      const canvasP = { x: touch.x, y: touch.y };
      if (!this.isPointInImageArea(canvasP.x, canvasP.y)) return;
      const origin = this.canvasToOrigin(canvasP.x, canvasP.y);
      this.currentPath = [origin];
      this.lastOrigin = origin;
      this.hasDraw = true;
      this.drawDot(canvasP.x, canvasP.y);
    },
    onTouchMove(e) {
      const touch = e.touches[0];
      const canvasP = { x: touch.x, y: touch.y };
      if (!this.lastOrigin || !this.isPointInImageArea(canvasP.x, canvasP.y)) return;
      const curOrigin = this.canvasToOrigin(canvasP.x, canvasP.y);
      this.currentPath.push(curOrigin);
      const ctx = this.ctx;
      const lastCanvas = this.originToCanvas(this.lastOrigin);
      const curCanvas = this.originToCanvas(curOrigin);

      ctx.setLineWidth(this.lineWidth);
      ctx.setLineCap('round');
      ctx.setLineJoin('round');
      ctx.setStrokeStyle(this.drawColor);   // 不透明纯色
      ctx.beginPath();
      ctx.moveTo(lastCanvas.x, lastCanvas.y);
      ctx.lineTo(curCanvas.x, curCanvas.y);
      ctx.stroke();
      ctx.draw(true);
      this.lastOrigin = curOrigin;
    },
    onTouchend() {
      if (this.currentPath.length > 0) {
        this.pointStack.push({
          path: [...this.currentPath],
          width: this.lineWidth
        });
        this.currentPath = [];
        this.lastOrigin = null;
      }
    },
    drawDot(px, py) {
      const ctx = this.ctx;
      const radius = this.lineWidth / 2;
      ctx.setFillStyle(this.drawColor);
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.draw(true);
    },
    undoDraw() {
      if (this.pointStack.length === 0) return;
      this.pointStack.pop();
      this.redrawAllPoints();
      this.hasDraw = this.pointStack.length > 0;
      this.currentPath = [];
      this.lastOrigin = null;
    },
    clearDraw() {
      this.currentPath = [];
      this.lastOrigin = null;
      this.pointStack = [];
      this.hasDraw = false;
      this.drawOriginImage();
    },
    onSliderChange(e) {
      this.lineWidth = e.detail.value;
      // 不重绘旧笔迹，只影响新绘制
    },
    redrawAllPoints() {
      if (this.currentPath.length > 0) {
        this.pointStack.push({
          path: [...this.currentPath],
          width: this.lineWidth
        });
        this.currentPath = [];
        this.lastOrigin = null;
        this.hasDraw = true;
      }
      this.drawOriginImage();
      const ctx = this.ctx;
      this.pointStack.forEach((item) => {
        const path = item.path;
        const width = item.width;
        if (path.length === 0) return;
        const radius = width / 2;
        ctx.setLineWidth(width);
        ctx.setLineCap('round');
        ctx.setLineJoin('round');
        ctx.setStrokeStyle(this.drawColor);
        if (path.length === 1) {
          const canvasP = this.originToCanvas(path[0]);
          ctx.beginPath();
          ctx.arc(canvasP.x, canvasP.y, radius, 0, Math.PI * 2);
          ctx.fill();
          return;
        }
        ctx.beginPath();
        const start = this.originToCanvas(path[0]);
        ctx.moveTo(start.x, start.y);
        for (let i = 1; i < path.length; i++) {
          const p = this.originToCanvas(path[i]);
          ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      });
      ctx.draw(true);
    },
    createFullSizeMask() {
      return new Promise((resolve, reject) => {
        const query = uni.createSelectorQuery().in(this);
        query.select('#tempExportCanvas').fields({ node: true }).exec((res) => {
          if (!res || !res[0] || !res[0].node) {
            reject(new Error('离屏canvas初始化失败'));
            return;
          }
          const canvas = res[0].node;
          const ctx = canvas.getContext('2d');
          const imgW = this.originImageInfo.width;
          const imgH = this.originImageInfo.height;
          canvas.width = imgW;
          canvas.height = imgH;
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, imgW, imgH);
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#ffffff';
          this.pointStack.forEach((item) => {
            const path = item.path;
            const width = item.width / this.imgScale;
            if (path.length === 0) return;
            ctx.lineWidth = width;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            if (path.length === 1) {
              const p = path[0];
              ctx.beginPath();
              ctx.arc(p.x, p.y, width / 2, 0, Math.PI * 2);
              ctx.fill();
              return;
            }
            ctx.beginPath();
            ctx.moveTo(path[0].x, path[0].y);
            for (let i = 1; i < path.length; i++) {
              ctx.lineTo(path[i].x, path[i].y);
            }
            ctx.stroke();
          });
          uni.canvasToTempFilePath({
            canvas: canvas,
            width: imgW,
            height: imgH,
            quality: 1,
            fileType: 'png',
            success: (res) => {
              const fs = uni.getFileSystemManager();
              const base64 = fs.readFileSync(res.tempFilePath, 'base64');
              resolve(base64);
            },
            fail: reject
          });
        });
      });
    },
    getOriginImageBase64() {
      return new Promise((resolve, reject) => {
        const fs = uni.getFileSystemManager();
        try {
          const data = fs.readFileSync(this.imagePath, "base64");
          resolve(data);
        } catch (e) {
          reject(e);
        }
      });
    },
    withTimeout(promise, timeout = 10000, msg = "图片处理超时") {
      const timeoutTask = new Promise((_, reject) => {
        setTimeout(() => reject(new Error(msg)), timeout);
      });
      return Promise.race([promise, timeoutTask]);
    },
    async startRemoveWatermark() {
      if (!this.hasDraw) {
        uni.showToast({ title: "请先涂抹水印区域", icon: "none" });
        return;
      }
      uni.showLoading({ title: "处理中...", mask: true });
      try {
        const maskBase64 = await this.withTimeout(this.createFullSizeMask());
        const imageBase64 = await this.withTimeout(this.getOriginImageBase64());
        const token = uni.getStorageSync("token");
        
        // 增加一个超时标志
        let isTimeout = false;
        const timeoutId = setTimeout(() => {
          isTimeout = true;
          uni.hideLoading();
          uni.showToast({ title: "请求超时，请稍后重试", icon: "none" });
        }, 60000); // 60 秒超时
    
        uni.request({
          url: config.baseUrl + '/ai/removeImg',
          method: "POST",
          timeout: 65000, // 略大于超时提示时间
          header: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          data: {
            image: imageBase64,
            mask: maskBase64,
          },
          success: (res) => {
            clearTimeout(timeoutId);
            if (isTimeout) return; // 已超时不处理
            uni.hideLoading();
            const data = res.data;
            if (data.code === 200 && data.data) {
              this.resultImg = data.data;
              this.lastAiImage = data.data;
              uni.getImageInfo({
                src: this.resultImg,
                success: (info) => {
                  this.aiOriginW = info.width;
                  this.aiOriginH = info.height;
                }
              });
              uni.showToast({ title: "去除成功" });
            } else {
              uni.showToast({ title: data.msg || "处理失败", icon: "none" });
            }
          },
          fail: (err) => {
            clearTimeout(timeoutId);
            if (isTimeout) return;
            uni.hideLoading();
            let msg = "服务器连接失败";
            if (err.errMsg && err.errMsg.includes('timeout')) {
              msg = "处理超时，请稍后重试";
            }
            uni.showToast({ title: msg, icon: "none" });
          },
          complete: () => {
            clearTimeout(timeoutId);
          }
        });
      } catch (err) {
        uni.hideLoading();
        uni.showToast({ title: err.message || "预处理失败", icon: "none" });
      }
    },
    onResultImgLoad(e) {
      const { width, height } = e.detail;
      this.aiOriginW = width;
      this.aiOriginH = height;
    },
    // ========== 修复后的保存方法（已包含权限处理）==========
    saveImg() {
      if (!this.resultImg) {
        uni.showToast({ title: "暂无处理后的图片", icon: "none" });
        return;
      }
      // 直接尝试保存，不再预检权限（解决荣耀等安卓13+权限状态不准问题）
      this.realSaveImg().catch(err => {
        const errMsg = (err && (err.errMsg || err.message || String(err))) || '';
        // 判断是否因权限/拒绝导致
        const isPermissionError = errMsg.includes('auth') || 
                                  errMsg.includes('permission') || 
                                  errMsg.includes('denied') || 
                                  errMsg.includes('fail') ||
                                  errMsg.includes('存储');
        if (isPermissionError) {
          uni.showModal({
            title: '需要相册权限',
            content: '保存图片需要相册存储权限，请前往系统设置开启',
            confirmText: '去设置',
            cancelText: '取消',
            success: (res) => {
              if (res.confirm) {
                // 小程序环境
                if (typeof uni.openSetting === 'function') {
                  uni.openSetting();
                } else if (typeof plus !== 'undefined' && plus.runtime) {
                  // App 环境：跳转系统设置
                  plus.runtime.openURL('app-settings:');
                }
              }
            }
          });
        } else {
          uni.showToast({ title: '保存失败: ' + errMsg, icon: 'none' });
        }
      });
    },

    async realSaveImg() {
      uni.showLoading({ title: "图片保存中...", mask: true });
      let filePath = "";
      try {
        // ---------- 处理网络图片 ----------
        if (this.resultImg.startsWith("http")) {
          const downloadRes = await new Promise((resolve, reject) => {
            uni.downloadFile({
              url: this.resultImg,
              success: resolve,
              fail: reject
            });
          });
          filePath = downloadRes.tempFilePath;
        } 
        // ---------- 处理本地临时路径 ----------
        else if (this.resultImg.startsWith("wxfile://") || this.resultImg.startsWith("/")) {
          filePath = this.resultImg;
        } 
        // ---------- 处理 Base64 图片 ----------
        else if (this.resultImg.startsWith("data:image")) {
          const base64Str = this.resultImg.split(",")[1];
          
          // 【App 专用】使用 plus.io 写入公共目录（相册可读）
          if (typeof plus !== 'undefined' && plus.io) {
            const publicDir = plus.io.PUBLIC_PICTURES; // 公共图片目录
            const fileName = `watermark_${Date.now()}.png`;
            // 获取文件系统
            const fs = await new Promise((resolve, reject) => {
              plus.io.requestFileSystem(plus.io.PUBLIC_PICTURES, (fs) => {
                resolve(fs);
              }, (e) => {
                reject(new Error('获取文件系统失败: ' + e.message));
              });
            });
            // 创建文件
            const entry = await new Promise((resolve, reject) => {
              fs.root.getFile(fileName, { create: true }, (entry) => {
                resolve(entry);
              }, (e) => {
                reject(new Error('创建文件失败: ' + e.message));
              });
            });
            // 写入数据
            await new Promise((resolve, reject) => {
              entry.createWriter((writer) => {
                writer.onwriteend = () => resolve();
                writer.onerror = (e) => reject(new Error('写入文件失败: ' + e.message));
                writer.write(base64Str);
              });
            });
            // 拼接完整路径（供 uni.saveImageToPhotosAlbum 使用）
            filePath = plus.io.convertLocalFileSystemURL(publicDir + '/' + fileName);
          } 
          // 【小程序 / H5 通用】写入临时目录
          else {
            const fs = uni.getFileSystemManager();
            const tempPath = `${uni.env.USER_DATA_PATH}/save_temp_img.png`;
            fs.writeFileSync(tempPath, base64Str, "base64");
            filePath = tempPath;
          }
        } else {
          throw new Error("不支持的图片地址格式");
        }

        // ---------- 保存到相册 ----------
        await new Promise((resolve, reject) => {
          uni.saveImageToPhotosAlbum({
            filePath: filePath,
            success: resolve,
            fail: reject
          });
        });

        uni.hideLoading();
        uni.showToast({ title: "图片保存成功" });
      } catch (err) {
        uni.hideLoading();
        console.error("保存失败：", err);
        // 将错误抛出给调用方处理
        throw err;
      }
    }
  },
};
</script>

<style scoped>
/* 样式保持不变 */
page {
  background: transparent;
}
.page-wrap {
  background: linear-gradient(180deg, #f6faff 0%, #e6f0ff 100%);
  padding: 30rpx;
  min-height: 100vh;
  box-sizing: border-box;
}
.top-card {
  background: #ffffff;
  border-radius: 24rpx;
  padding: 30rpx;
  margin-bottom: 30rpx;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.04);
}
.btn-group {
  display: flex;
  gap: 18rpx;
  margin-bottom: 24rpx;
}
.slider-box {
  display: flex;
  align-items: center;
  gap: 20rpx;
}
.slider-label {
  font-size: 28rpx;
  color: #333;
  white-space: nowrap;
}
.stroke-slider {
  flex: 1;
}
.size-text {
  font-size: 28rpx;
  color: #2979FF;
  width: 60rpx;
  text-align: right;
}
.btn {
  flex: 1;
  height: 70rpx;
  border-radius: 35rpx;
  border: none;
  font-size: 26rpx;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx;
  padding: 0 10rpx;
  color: #ffffff;
  background: #2979FF;
  box-shadow: 0 4rpx 12rpx rgba(41, 121, 255, 0.25);
  transition: all 0.2s ease;
}
.btn:disabled {
  background: #CCCCCC !important;
  color: #888888 !important;
  box-shadow: none;
  opacity: 1;
}
.btn:active:not(:disabled) {
  transform: scale(0.94);
  box-shadow: 0 2rpx 6rpx rgba(41, 121, 255, 0.3);
}
.btn u-icon {
  color: #ffffff;
}
.btn:disabled u-icon {
  color: #888888;
}
.canvas-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 30rpx 30rpx;
  margin-bottom: 30rpx;
  display: flex;
  justify-content: center;
  align-items: center;
}
.draw-canvas {
  border-radius: 12rpx;
  background: #fff;
  display: block;
  box-shadow: 0 2rpx 12rpx rgba(0,0,0,0.06);
}
.ai-main-btn {
  width: 100%;
  height: 80rpx;
  font-size: 32rpx;
  background-color: #2979ff !important;
  color: #fff !important;
  border-radius: 22rpx;
  border: none !important;
  box-shadow: 0 6rpx 16rpx rgba(41, 121, 255, 0.3), 0 2rpx 4rpx rgba(41, 121, 255, 0.15) !important;
  overflow: hidden;
  margin-bottom: 20rpx;
}
.ai-main-btn::after {
  border: none !important;
  background: transparent !important;
}
.ai-main-btn:active {
  transform: scale(0.98);
  background-color: #2979ff !important;
}
.ai-main-btn:disabled,
.ai-main-btn[disabled] {
  background-color: #2979ff !important;
  color: #fff !important;
  opacity: 1 !important;
  box-shadow: 0 6rpx 16rpx rgba(41, 121, 255, 0.3), 0 2rpx 4rpx rgba(41, 121, 255, 0.15) !important;
}
.result-card {
  background: #fff;
  border-radius: 24rpx;
  padding: 40rpx 30rpx;
  margin-bottom: 30rpx;
}
.card-title {
  font-size: 32rpx;
  color: #333;
  display: block;
  margin-bottom: 25rpx;
}
.result-img {
  width: 100%;
  border-radius: 12rpx;
  margin-bottom: 30rpx;
}
.save-btn {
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
.save-btn::after {
  border: none !important;
  background: transparent !important;
}
.save-btn:active {
  transform: scale(0.98);
  background-color: #00b42a !important;
}
.save-btn:disabled,
.save-btn[disabled] {
  background-color: #00b42a !important;
  color: #fff !important;
  opacity: 1 !important;
  box-shadow: 0 6rpx 16rpx rgba(0, 180, 42, 0.3), 0 2rpx 4rpx rgba(0, 180, 42, 0.15) !important;
}
</style>