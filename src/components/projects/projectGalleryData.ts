export interface ProjectScreenshot {
  src: string;
  title: string;
  alt: string;
  width: number;
  height: number;
}

export interface ProjectScreenshotGroup {
  label: string;
  displayLabel?: string;
  screenshots: ProjectScreenshot[];
}

type ScreenshotSpec = [filename: string, title: string, width: number, height: number];

const screenshotFiles = import.meta.glob<string>('../../../assets/project-media/gallery/*.png', {
  query: '?url',
  import: 'default',
  eager: true,
});

const gallery: Record<string, Array<Omit<ProjectScreenshotGroup, 'screenshots'> & { screenshots: ScreenshotSpec[] }>> = {
  "pawlink": [
    { label: "公开界面", screenshots: [
      ["pawlink-1-01.png", "首页", 1200, 820],
      ["pawlink-1-02.png", "领养动物", 1200, 820],
      ["pawlink-1-03.png", "动物详情", 1200, 820],
      ["pawlink-1-04.png", "领养申请表", 1200, 820],
      ["pawlink-1-05.png", "登录", 1200, 820],
      ["pawlink-1-06.png", "注册", 1200, 820],
      ["pawlink-1-07.png", "重置密码 · 链接失效", 1200, 820],
    ] },
    { label: "用户中心", screenshots: [
      ["pawlink-2-01.png", "个人仪表板", 1200, 820],
      ["pawlink-2-02.png", "我发布的动物", 1200, 820],
      ["pawlink-2-03.png", "发布动物", 1200, 820],
      ["pawlink-2-04.png", "我的领养申请", 1200, 820],
      ["pawlink-2-05.png", "我的收藏", 1200, 820],
      ["pawlink-2-06.png", "聊天", 1200, 820],
      ["pawlink-2-07.png", "收件箱", 1200, 820],
      ["pawlink-2-08.png", "个人资料", 1200, 820],
      ["pawlink-2-09.png", "会话详情", 1200, 820],
    ] },
    { label: "管理端", screenshots: [
      ["pawlink-3-01.png", "管理工作台", 1200, 820],
      ["pawlink-3-02.png", "动物管理", 1200, 820],
      ["pawlink-3-03.png", "领养审核", 1200, 820],
      ["pawlink-3-04.png", "管理收件箱", 1200, 820],
      ["pawlink-3-05.png", "组件目录", 1200, 820],
      ["pawlink-3-06.png", "用户管理", 1200, 820],
      ["pawlink-3-07.png", "组件详情", 1200, 820],
    ] },
  ],
  "sky-take-out": [
    { label: "用户端 H5", screenshots: [
      ["sky-take-out-1-01.png", "体验登录", 390, 844],
      ["sky-take-out-1-02.png", "点餐菜单", 390, 844],
      ["sky-take-out-1-03.png", "收货地址", 390, 844],
      ["sky-take-out-1-04.png", "新增地址", 390, 844],
      ["sky-take-out-1-05.png", "个人中心", 390, 844],
      ["sky-take-out-1-06.png", "离线提示", 390, 844],
      ["sky-take-out-1-07.png", "订单历史", 390, 844],
    ] },
    { label: "用户端 H5 · 模拟数据", displayLabel: "模拟数据", screenshots: [
      ["sky-take-out-2-01.png", "确认订单", 390, 844],
      ["sky-take-out-2-02.png", "历史订单 · 有记录", 390, 844],
      ["sky-take-out-2-03.png", "订单详情", 390, 844],
      ["sky-take-out-2-04.png", "付款页", 390, 844],
      ["sky-take-out-2-05.png", "下单成功", 390, 844],
      ["sky-take-out-2-06.png", "编辑地址", 390, 844],
      ["sky-take-out-2-07.png", "购物车", 390, 844],
    ] },
    { label: "管理端", screenshots: [
      ["sky-take-out-3-01.png", "管理端登录", 1280, 840],
      ["sky-take-out-3-02.png", "工作台", 1280, 840],
      ["sky-take-out-3-03.png", "营业数据统计", 1280, 840],
      ["sky-take-out-3-04.png", "订单管理", 1280, 840],
      ["sky-take-out-3-05.png", "退款审核", 1280, 840],
      ["sky-take-out-3-06.png", "套餐管理", 1280, 840],
      ["sky-take-out-3-07.png", "新增套餐", 1280, 840],
      ["sky-take-out-3-08.png", "菜品管理", 1280, 840],
      ["sky-take-out-3-09.png", "新增菜品", 1280, 840],
      ["sky-take-out-3-10.png", "分类管理", 1280, 840],
      ["sky-take-out-3-11.png", "员工管理", 1280, 840],
      ["sky-take-out-3-12.png", "新增员工", 1280, 840],
    ] },
  ],
  "lease": [
    { label: "租客端 H5", screenshots: [
      ["lease-1-01.png", "找房", 390, 844],
      ["lease-1-02.png", "圈子", 390, 844],
      ["lease-1-03.png", "我的房间", 390, 844],
      ["lease-1-04.png", "消息", 390, 844],
      ["lease-1-05.png", "租客登录", 390, 844],
      ["lease-1-06.png", "房源详情", 390, 844],
      ["lease-1-07.png", "预约看房", 390, 844],
      ["lease-1-08.png", "公寓详情", 390, 844],
      ["lease-1-09.png", "个人中心", 390, 844],
      ["lease-1-10.png", "我的预约", 390, 844],
      ["lease-1-11.png", "我的合同", 390, 844],
      ["lease-1-12.png", "浏览记录", 390, 844],
      ["lease-1-13.png", "合同详情", 390, 844],
    ] },
    { label: "管理端", screenshots: [
      ["lease-2-01.png", "管理端登录", 1280, 840],
      ["lease-2-02.png", "后台首页", 1280, 840],
      ["lease-2-03.png", "员工管理", 1280, 840],
      ["lease-2-04.png", "岗位管理", 1280, 840],
      ["lease-2-05.png", "公寓管理", 1280, 840],
      ["lease-2-06.png", "新增公寓", 1280, 840],
      ["lease-2-07.png", "房间管理", 1280, 840],
      ["lease-2-08.png", "新增房间", 1280, 840],
      ["lease-2-09.png", "房源属性", 1280, 840],
      ["lease-2-10.png", "预约管理", 1280, 840],
      ["lease-2-11.png", "租约管理", 1280, 840],
      ["lease-2-12.png", "新增租约", 1280, 840],
      ["lease-2-13.png", "租客管理", 1280, 840],
    ] },
  ],
};

export function getProjectGallery(projectId: string): ProjectScreenshotGroup[] {
  if (!Object.hasOwn(gallery, projectId)) return [];
  return gallery[projectId].map(({ label, displayLabel, screenshots }) => ({
    label,
    displayLabel,
    screenshots: screenshots.map(([filename, title, width, height]) => {
      const src = screenshotFiles[`../../../assets/project-media/gallery/${filename}`];
      if (!src) throw new Error(`Missing project screenshot: ${filename}`);
      return { src, title, alt: `${label} · ${title}`, width, height };
    }),
  }));
}
