import Vue from 'vue'
import App from './App'
import store from './store'
import plugins from './plugins'
import './permission'
import { getDicts } from "@/api/system/dict/data"

// uView
// 不要全局 
import uView from 'uview-ui'
// 页面内按需引入用到的组件
// import { uButton, uModal, uIcon } from 'uview-ui'
Vue.use(uView)
import 'uview-ui/index.scss'

Vue.use(plugins)

Vue.config.productionTip = false
Vue.prototype.$store = store
Vue.prototype.getDicts = getDicts

// -------------------------
// 登录工具（正确、不报错写法）
// -------------------------
import login from '@/common/login.js'
Vue.prototype.$login = login  

App.mpType = 'app'

const app = new Vue({
  ...App
})
app.$mount()
