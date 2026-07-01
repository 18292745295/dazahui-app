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

    <!-- 离屏 Canvas（用于生成全尺寸 Mask 和导出图片） -->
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
      pointStack: [],      // 历史路径（每条路径为原图坐标数组）
      hasDraw: false,
      lastPoint: null,
      resultImg: "",
      lastAiImage: "",
      adConfig: { showAd: false, bannerId: "" },
      lineWidth: 24,
      aiOriginW: 0,
      aiOriginH: 0,
      // 新增：当前涂抹路径（原图坐标数组）
      currentPath: [],
      // 新增：当前笔触上一个点的原图坐标（用于连线）
      lastOrigin: null,
    };
  },
  onLoad() {
    this.getAdConfig();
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

    // ========== 选择图片（直接调用，无需权限预检查） ==========
    chooseImage() {
      console.log('选图按钮被点击');
      // 优先使用 chooseMedia
      if (typeof uni.chooseMedia === 'function') {
        uni.chooseMedia({
          count: 1,
          mediaType: ['image'],
          sourceType: ['album'],
          sizeType: ['original'], // 确保不压缩
          success: (res) => {
            const tempPath = res.tempFiles[0].tempFilePath;
            this.handleSelectedImage(tempPath);
          },
          fail: (err) => {
            console.error('chooseMedia 失败', err);
            // 如果用户拒绝权限，引导设置
            if (err.errMsg && (err.errMsg.includes('authorize') || err.errMsg.includes('permission'))) {
              uni.showToast({
                title: '需要相册权限，请去设置开启',
                icon: 'none',
                duration: 3000
              });
            } else if (err.errMsg && err.errMsg.includes('cancel')) {
              // 取消选择，不提示
            } else {
              // 其他错误，尝试降级到 chooseImage
              this.chooseImageFallback();
            }
          }
        });
      } else {
        this.chooseImageFallback();
      }
    },

    // 降级方案：使用 chooseImage
    chooseImageFallback() {
      try {
        uni.chooseImage({
          count: 1,
          sizeType: ['original'],
          sourceType: ['album'],
          success: (res) => {
            const tempPath = res.tempFilePaths[0];
            this.handleSelectedImage(tempPath);
          },
          fail: (err) => {
            console.error('chooseImage 失败', err);
            let msg = '选择图片失败';
            if (err.errMsg) {
              if (err.errMsg.includes('cancel')) {
                // 取消选择，不提示
                return;
              } else if (err.errMsg.includes('authorize') || err.errMsg.includes('permission')) {
                msg = '相册权限被拒绝，请去设置开启';
              } else if (err.errMsg.includes('fail')) {
                msg = '选择失败，请重试';
              }
            }
            uni.showToast({ title: msg, icon: 'none' });
          }
        });
      } catch (e) {
        console.error('chooseImage 抛出异常', e);
        uni.showToast({ title: '选择图片异常，请重试', icon: 'none' });
      }
    },

    // 处理选中的图片路径
    handleSelectedImage(tempPath) {
      this.resultImg = "";
      this.lastAiImage = "";
      this.pointStack = [];
      this.currentPath = [];
      this.lastOrigin = null;
      this.hasDraw = false;
      this.lastPoint = null;
      this.imagePath = tempPath;

      uni.getImageInfo({
        src: tempPath,
        success: (info) => {
          this.originImageInfo = info;
          this.drawOriginImage();
        },
        fail: (err) => {
          console.error('读取图片信息失败', err);
          uni.showToast({ title: "读取图片失败", icon: "none" });
        },
      });
    },

    // ========== 绘制原图（完整居中） ==========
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

    // ========== 坐标工具 ==========
    isPointInImageArea(px, py) {
      return (
        px >= this.imgX &&
        px <= this.imgX + this.imgDrawW &&
        py >= this.imgY &&
        py <= this.imgY + this.imgDrawH
      );
    },
    canvasToOrigin(px, py) {
      return {
        x: (px - this.imgX) / this.imgScale,
        y: (py - this.imgY) / this.imgScale,
      };
    },
    originToCanvas(origin) {
      return {
        x: origin.x * this.imgScale + this.imgX,
        y: origin.y * this.imgScale + this.imgY,
      };
    },

    // ========== 触摸事件（允许涂抹，不删除结果） ==========
    onTouchStart(e) {
      // 不再清除 resultImg，涂抹和结果互不干扰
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
      if (!this.lastOrigin) return;
      if (!this.isPointInImageArea(canvasP.x, canvasP.y)) return;

      const curOrigin = this.canvasToOrigin(canvasP.x, canvasP.y);
      this.currentPath.push(curOrigin);

      const ctx = this.ctx;
      const lastCanvas = this.originToCanvas(this.lastOrigin);
      const curCanvas = this.originToCanvas(curOrigin);

      ctx.save();
      ctx.setLineWidth(this.lineWidth);
      ctx.setLineCap('round');
      ctx.setLineJoin('round');
      ctx.setStrokeStyle('#ff3333');
      ctx.beginPath();
      ctx.moveTo(lastCanvas.x, lastCanvas.y);
      ctx.lineTo(curCanvas.x, curCanvas.y);
      ctx.stroke();
      ctx.restore();

      ctx.draw(true);
      this.lastOrigin = curOrigin;
    },

    onTouchend() {
      if (this.currentPath.length > 0) {
        this.pointStack.push([...this.currentPath]);
        this.currentPath = [];
        this.lastOrigin = null;
      }
    },

    drawDot(px, py) {
      const ctx = this.ctx;
      const radius = this.lineWidth / 2;
      ctx.setFillStyle("#ff3333");
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.draw(true);
    },

    // ========== 撤销（只清涂抹，保留结果） ==========
    undoDraw() {
      if (this.pointStack.length === 0) return;
      this.pointStack.pop();
      this.redrawAllPoints();
      this.hasDraw = this.pointStack.length > 0;
      this.currentPath = [];
      this.lastOrigin = null;
      // 注意：不重置 resultImg
    },

    // ========== 清除（只清涂抹，保留结果） ==========
    clearDraw() {
      this.currentPath = [];
      this.lastOrigin = null;
      this.pointStack = [];
      this.hasDraw = false;
      // 不重置 resultImg，只重绘原图（去除红色涂抹痕迹）
      this.drawOriginImage();
      // 如果希望清除后也清除结果，可取消注释下一行，但根据需求我们保留结果
      // this.resultImg = "";
      // this.lastAiImage = "";
    },

    // ========== 重绘所有涂抹点（连线方式） ==========
    redrawAllPoints() {
      this.drawOriginImage();
      const ctx = this.ctx;
      const radius = this.lineWidth / 2;

      ctx.save();
      ctx.setLineWidth(this.lineWidth);
      ctx.setLineCap('round');
      ctx.setLineJoin('round');
      ctx.setStrokeStyle('#ff3333');

      this.pointStack.forEach((path) => {
        if (path.length === 0) return;
        if (path.length === 1) {
          const origin = path[0];
          const canvasP = this.originToCanvas(origin);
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
      ctx.restore();
      ctx.draw(true);
    },

    // ========== 生成与原图同尺寸的 Mask ==========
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
          ctx.lineWidth = this.lineWidth / this.imgScale;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';

          this.pointStack.forEach((path) => {
            if (path.length === 0) return;
            if (path.length === 1) {
              const p = path[0];
              ctx.beginPath();
              ctx.arc(p.x, p.y, ctx.lineWidth / 2, 0, Math.PI * 2);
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

    // ========== 获取原图 Base64 ==========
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

    // ========== AI去除水印 ==========
    async startRemoveWatermark() {
      if (!this.hasDraw) {
        uni.showToast({ title: "请先涂抹水印区域", icon: "none" });
        return;
      }
      uni.showLoading({ title: "处理中..." });
      try {
        const maskBase64 = await this.withTimeout(this.createFullSizeMask());
        const imageBase64 = await this.withTimeout(this.getOriginImageBase64());

        const token = uni.getStorageSync("token");
        uni.request({
          url: config.baseUrl + '/ai/removeImg',
          method: "POST",
          timeout: 20000,
          header: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + token,
          },
          data: {
            image: imageBase64,
            mask: maskBase64,
          },
          success: (res) => {
            const data = res.data;
            console.log("返回数据：", data);
            if (data.code === 200 && data.data) {
              // data.data 是图片 URL
              this.resultImg = data.data;
              this.lastAiImage = data.data; // 保留备用
          
              // 获取宽高（用于后续可能的展示）
              uni.getImageInfo({
                src: this.resultImg,
                success: (info) => {
                  this.aiOriginW = info.width;
                  this.aiOriginH = info.height;
                },
                fail: () => {
                  // 获取失败不影响主功能
                  this.aiOriginW = 0;
                  this.aiOriginH = 0;
                }
              });
              uni.showToast({ title: "去除成功" });
            } else {
              uni.showToast({ title: data.msg || "处理失败", icon: "none" });
            }
          },
          fail: () => {
            uni.showToast({ title: "服务器连接失败", icon: "none" });
          },
          complete: () => {
            uni.hideLoading();
          },
        });
      } catch (err) {
        uni.hideLoading();
        uni.showToast({ title: err.message, icon: "none" });
        console.error(err);
      }
    },

    onResultImgLoad(e) {
      const { width, height } = e.detail;
      this.aiOriginW = width;
      this.aiOriginH = height;
    },

    // ========== 保存图片（无损） ==========
    saveImg() {
      if (!this.resultImg) {
        uni.showToast({ title: "暂无处理后的图片", icon: "none" });
        return;
      }
      uni.showLoading({ title: "正在加载..." });

      const getImgInfo = () => {
        return new Promise((resolve, reject) => {
          if (this.aiOriginW > 0 && this.aiOriginH > 0) {
            resolve({ width: this.aiOriginW, height: this.aiOriginH });
          } else {
            uni.getImageInfo({
              src: this.resultImg,
              success: (info) => {
                this.aiOriginW = info.width;
                this.aiOriginH = info.height;
                resolve({ width: info.width, height: info.height });
              },
              fail: reject,
            });
          }
        });
      };

      getImgInfo()
        .then(({ width, height }) => {
          const query = uni.createSelectorQuery().in(this);
          query
            .select("#tempExportCanvas")
            .fields({ node: true })
            .exec((res) => {
              if (!res?.[0]?.node) {
                uni.hideLoading();
                uni.showToast({ title: "画布初始化失败", icon: "none" });
                return;
              }
              const canvasNode = res[0].node;
              const ctx2d = canvasNode.getContext("2d");
              canvasNode.width = width;
              canvasNode.height = height;

              const img = canvasNode.createImage();
              img.src = this.resultImg;
              img.onload = () => {
                ctx2d.clearRect(0, 0, width, height);
                ctx2d.drawImage(img, 0, 0, width, height);
                uni.canvasToTempFilePath({
                  canvas: canvasNode,
                  width: width,
                  height: height,
                  quality: 1,
                  fileType: "png",
                  success: (fileRes) => {
                    uni.saveImageToPhotosAlbum({
                      filePath: fileRes.tempFilePath,
                      success: () => {
                        uni.hideLoading();
                        uni.showToast({ title: "保存成功" });
                      },
                      fail: (err) => {
                        uni.hideLoading();
                        let tip = "保存失败，请开启相册权限";
                        if (err.errMsg.includes("auth"))
                          tip = "右上角设置开启相册权限";
                        uni.showToast({ title: tip, icon: "none" });
                      },
                    });
                  },
                  fail: () => {
                    uni.hideLoading();
                    uni.showToast({ title: "导出图片失败", icon: "none" });
                  },
                });
              };
              img.onerror = () => {
                uni.hideLoading();
                uni.showToast({ title: "图片加载失败", icon: "none" });
              };
            });
        })
        .catch(() => {
          uni.hideLoading();
          uni.showToast({ title: "获取图片信息失败", icon: "none" });
        });
    },
  },
};
</script>

<style scoped>
/* 样式：按钮调大一点点（比原来60rpx稍大） */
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
  gap: 18rpx; /* 比之前16rpx稍大 */
}
.btn {
  flex: 1;
  height: 70rpx; /* 从60rpx增加到70rpx */
  border-radius: 35rpx;
  border: none;
  font-size: 26rpx; /* 从24rpx增加到26rpx */
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10rpx; /* 从8rpx增加到10rpx */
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