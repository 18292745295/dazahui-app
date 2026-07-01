<!-- <script>
  import config from './config'
  import { getToken } from '@/utils/auth'

  export default {
    onLaunch: function() {
      this.initApp();
      this.wxLogin();
    },
    methods: {
      // 初始化应用
      initApp() {
        // 初始化应用配置
        this.initConfig()
        // 检查用户登录状态
        //#ifdef H5
        // this.checkLogin()
        //#endif
      },
      initConfig() {
        this.globalData.config = config
      },
      // checkLogin() {
      //   if (!getToken()) {
      //     this.$tab.reLaunch('/pages/login') 
      //   }
      // }
	  async wxLogin() {
	    try {
	      const resArr = await uni.login()
	      let code = ''
	  
	      // 循环遍历结果数组，找到存在 code 的项立即取值并跳出
	      if (Array.isArray(resArr)) {
	        for (const item of resArr) {
	          if (item && item.code) {
	            code = item.code
	            break
	          }
	        }
	      }
	  
	      // 未获取到有效 code
	      if (!code) {
	        uni.showToast({ title: '获取Code失败', icon: 'none' })
	        return
	      }
	  
	      // 请求后端登录接口
	      uni.request({
	        url: config.baseUrl + "/wx/login",
	        method: "POST",
	        data: { code: code },
	        header: { "Content-Type": "application/json" },
	        success: (result) => {
	          const data = result.data
	          if (data.code === 200 && data.token) {
	            uni.setStorageSync('token', data.token)
	            console.log('登录成功，token：', data.token)
	          } else {
	            uni.showToast({ title: data.msg || '登录失败', icon: 'none' })
	          }
	        },
	        fail: () => {
	          uni.showToast({ title: '网络请求异常', icon: 'none' })
	        }
	      })
	    } catch (e) {
	      console.error('登录异常：', e)
	      uni.showToast({ title: '登录异常', icon: 'none' })
	    }
	  }
    }
  }
</script> -->


<script>
  import config from './config'
  import constant from './utils/constant';
  // import { getToken } from '@/utils/auth'

  export default {
    globalData: {
      isRelogin: false // 防止401并发重复登录
    },
    onLaunch: function() {
      this.initApp();
      this.initRequestInterceptor(); // 初始化请求拦截器
      this.wxLogin(); // 小程序打开自动执行微信静默登录
    },
    methods: {
      // 初始化应用
      initApp() {
        this.initConfig()
      },
      initConfig() {
        this.globalData.config = config
      },

      // 全局请求拦截器：统一携带Token + 处理401过期重登
      initRequestInterceptor() {
        const _this = this
        uni.addInterceptor('request', {
          // 请求前挂载token
          request(options) {
            const token = uni.getStorageSync('token')
            if (token) {
              options.header.Authorization = 'Bearer ' + token
            }
            return options
          },
          // 响应失败捕获401
          fail(err) {
            const { statusCode } = err
            if (statusCode === 401) {
              if (_this.globalData.isRelogin) return
              _this.globalData.isRelogin = true
              uni.removeStorageSync('token')
              _this.wxLogin()
              setTimeout(() => {
                _this.globalData.isRelogin = false
              }, 2000)
            }
          }
        })
      },

      // 微信静默登录核心方法（调用后端登录接口）
      async wxLogin() {
        try {
          const resArr = await uni.login()
          let code = ''

          // 兼容两种返回格式：数组 / 普通对象
          if (Array.isArray(resArr)) {
            for (const item of resArr) {
              if (item && item.code) {
                code = item.code
                break
              }
            }
          } else if (resArr && resArr.code) {
            code = resArr.code
          }

          if (!code) {
            uni.showToast({ title: '获取Code失败', icon: 'none' })
            return
          }

          // 请求后端微信登录接口
          uni.request({
            url: config.baseUrl + "/wx/login",
            method: "POST",
            data: { code: code },
            header: { "Content-Type": "application/json" },
            success: (result) => {
              const data = result.data;
              const resData = data.data;
              const token = resData.token;
			  const userId = resData.userId;
              if (data.code === 200 && token) {
                // 存储登录凭证
                uni.setStorageSync('token', token);
				uni.setStorageSync('userId', userId);
				
				// 检查是否有邀请人ID（此时首页可能还没存，但可以读取）
				const inviteUid = uni.getStorageSync('inviteUid');
				if (inviteUid && inviteUid != userId) {
				  this.handleInvite(inviteUid, token, userId);
				}
                
              } else {
                // 仅登录失败才提示，正常无感登录不打扰
                uni.showToast({ title: data.msg || '登录失败', icon: 'none' })
              }
            },
            fail: () => {
              uni.showToast({ title: '网络请求异常', icon: 'none' })
            }
          })
        } catch (e) {
          console.error('登录异常：', e)
          uni.showToast({ title: '登录异常', icon: 'none' })
        }
      },
	  
	  handleInvite(inviteUid, token, userId) {
	    uni.request({
	      url: config.baseUrl + "/api/user/checkInvite",
	      method: "GET",
	      header: {
	        "Content-Type": "application/json",
	        Authorization: "Bearer " + token
	      },
	      data: { inviteUid, newUid: userId },
	      complete: () => {
	        uni.removeStorageSync("inviteUid"); // 处理后清除
	      }
	    });
	  }
    },
  }
</script>

<style lang="scss">
	@import "uview-ui/index.scss";
  @import '@/static/scss/index.scss'
</style>
