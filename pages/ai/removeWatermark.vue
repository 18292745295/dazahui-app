<template>
  <view class="container">
    <button type="primary" @click="chooseImage">选择图片</button>

    <canvas 
      canvas-id="inpaintCanvas"
      class="canvas"
      @touchstart="onTouchStart"
      @touchmove="onTouchMove"
      disable-scroll="true"
    ></canvas>

    <button 
      type="primary" 
      @click="startRemoveWatermark" 
      :disabled="!hasDraw"
      style="margin-top:15px"
    >
      去水印
    </button>

    <image v-if="resultImg" :src="resultImg" mode="widthFix" class="result"></image>
	
	<!-- ====================== 这里是 Banner 广告 ====================== -->
	<!-- ====================== 广告区域（后端控制） ====================== -->
	<view v-if="adConfig.showAd" class="ad-banner-box">
	  <ad :unit-id="adConfig.bannerId" style="width:100%"></ad>
	</view>
	<view v-else class="ad-empty-placeholder">
	  <text class="ad-tips">广告功能即将上线，后续看广告领取去水印次数。</text>
	</view>
	
  </view>
</template>

<script>
import config from '@/config';
export default {
  data() {
    return {
      ctx: null,
      imagePath: "",
      points: [],
      hasDraw: false,
      resultImg: "",
      canvasWidth: 300,
      canvasHeight: 300,
	  // 广告配置（后端赋值）
	  adConfig: {
	    showAd: false,
	    bannerId: ""
	  }
    };
  },

  onReady() {
    this.ctx = uni.createCanvasContext("inpaintCanvas");
  },

  methods: {
    chooseImage() {
      uni.chooseImage({
        count: 1,
        success: (res) => {
          this.imagePath = res.tempFilePaths[0];
          this.resultImg = "";
          this.points = [];
          this.hasDraw = false;

          this.ctx.drawImage(this.imagePath, 0, 0, this.canvasWidth, this.canvasHeight);
          this.ctx.draw();
        },
      });
    },
	
	// ================== 从后端获取广告配置 ==================
	getAdConfig() {
		
	  // 先看全局有没有，有就直接用，不重复请求
	  const globalData = getApp().globalData
	  if (globalData.adConfig) {
	    this.adConfig = globalData.adConfig
	    return
	  }
	},

    onTouchStart(e) {
      this.points = [];
    },

    onTouchMove(e) {
      let x = e.touches[0].x;
      let y = e.touches[0].y;

      this.points.push({ x, y });
      this.ctx.setFillStyle("red");
      this.ctx.fillRect(x - 6, y - 6, 12, 12);
      this.ctx.draw(true);
      this.hasDraw = true;
    },

    // ========== 去水印（修复版） ==========
    async startRemoveWatermark() {
      if (!this.hasDraw) return;

      uni.showLoading({ title: "处理中..." });

      // 1. 获取原图 base64
      let imageBase64 = await this.canvasToBase64();

      // 2. 生成蒙版（黑底+白色涂抹区）
      await this.createMaskCanvas();
      let maskBase64 = await this.canvasToBase64();

      // 3. 恢复原图
      this.ctx.drawImage(this.imagePath, 0, 0, this.canvasWidth, this.canvasHeight);
      this.ctx.draw();

      // 4. 请求后端
      uni.request({
        url: config.baseUrl + '/ai/remove',
        method: "POST",
        data: {
          image: imageBase64,
          mask: maskBase64,
        },
        success: (res) => {
          if (res.data.code == 200) {
            this.resultImg = "data:image/png;base64," + res.data.data;
          }
        },
        complete: () => {
          uni.hideLoading();
        },
      });
    },

    createMaskCanvas() {
      return new Promise((resolve) => {
        let ctx = uni.createCanvasContext("inpaintCanvas");
        ctx.setFillStyle("black");
        ctx.fillRect(0, 0, this.canvasWidth, this.canvasHeight);
        ctx.setFillStyle("white");

        this.points.forEach((p) => {
          ctx.fillRect(p.x - 6, p.y - 6, 12, 12);
        });
        ctx.draw(true, resolve);
      });
    },

    canvasToBase64() {
      return new Promise((resolve) => {
        uni.canvasToTempFilePath({
          canvasId: "inpaintCanvas",
          success: (res) => {
            let fs = uni.getFileSystemManager();
            let base64 = fs.readFileSync(res.tempFilePath, "base64");
            resolve(base64);
          },
        });
      });
    },
  },
};
</script>

<style scoped>
.container {
  padding: 20rpx;
}
.canvas {
  width: 300px;
  height: 300px;
  border: 1px solid #eee;
  margin: 15px 0;
}
.result {
  width: 100%;
  margin-top: 20rpx;
}

/* ====================== 广告样式（不遮挡、不报错） ====================== */
/* Banner广告容器 */
.ad-banner-box {
  width: 100%;
  margin-top: 30rpx;
}

/* 未开通广告占位框 */
.ad-empty-placeholder {
  width: 100%;
  height: 110rpx;
  margin-top: 30rpx;
  background-color: #f5f9ff;
  border-radius: 16rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}
.ad-tips {
  font-size: 26rpx;
  color: #729fff;
}
</style>