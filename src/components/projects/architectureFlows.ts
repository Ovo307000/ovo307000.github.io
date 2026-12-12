import { architectureWidths, type ArchitectureDiagram, type ArchitectureLayout } from './architectureLayout';

type Step = [title: string, details: string, tooltip: string];
type Outcome = [condition: string, ...step: Step];

// Figma 4514:21149. The two outcomes share a fork, with labels centered on each branch.
function flowLayout([regular, expanded]: readonly [number, number], independentEntry = false): ArchitectureLayout {
  const pair = <T,>(at: (width: number) => T) => [at(regular), at(expanded)] as const;
  const stage = (top: number) => pair(width => [0, top, width, 86] as const);
  const down = (top: number) => ({
    points: pair(width => [[width / 2, top], [width / 2, top + 32]] as const),
  });
  const branch = (center: (width: number) => number) => ({
    points: pair(width => [
      [width / 2, 350], [width / 2, 364], [center(width), 364], [center(width), 410],
    ] as const),
    label: pair(width => [center(width) - 56, 374, 112, 21] as const),
  });
  const left = (width: number) => (width - 16) / 4;
  const right = (width: number) => width - left(width);
  const layout: ArchitectureLayout = {
    height: [520], groups: [],
    nodes: {
      entry: stage(28), check: stage(146), decision: stage(264),
      left: pair(width => [0, 410, 2 * left(width), 110] as const),
      right: pair(width => [width / 2 + 8, 410, 2 * left(width), 110] as const),
    },
    routes: { check: down(114), decision: down(232), left: branch(left), right: branch(right) },
  };
  if (independentEntry) {
    layout.nodes.reopen = pair(width => [right(width) - 56, 374, 112, 21] as const);
    layout.routes.right = {
      points: pair(width => [[right(width), 395], [right(width), 410]] as const),
    };
  }
  return layout;
}

const desktop = flowLayout(architectureWidths.desktop);
const mobile = flowLayout(architectureWidths.mobile);

function flow(title: string, entry: Step, check: Step, decision: Step,
  [first, ...left]: Outcome, [second, ...right]: Outcome, rightSource: 'decision' | 'reopen' = 'decision'): ArchitectureDiagram {
  const card = (id: string, [title, details, tooltip]: Step) => ({ id, title, details, tooltip });
  const connect = (from: string, to: string, label: string) => ({ id: to, from, to, label });
  const independent = rightSource === 'reopen';
  const entries = independent ? [{ id: rightSource, title: second, entryLabel: true as const,
    details: '', tooltip: '' }] : [];
  return {
    title, presentation: 'flow', description: [first, left[0], second, right[0]].join(' · '),
    nodes: [card('entry', entry), card('check', check), { ...card('decision', decision), service: true },
      card('left', left), ...entries, card('right', right)],
    connections: [connect('entry', 'check', check[0]), connect('check', 'decision', decision[0]),
      connect('decision', 'left', first), connect(rightSource, 'right', second)],
    desktop: independent ? flowLayout(architectureWidths.desktop, true) : desktop,
    mobile: independent ? flowLayout(architectureWidths.mobile, true) : mobile,
  };
}

export const orderFlows = [
  flow('提交订单与核价',
    ['提交订单', 'POST /user/order/submit', '下单请求带上收货地址和客户端确认的金额。'],
    ['读取购物车', '核对地址归属，购物车不能为空', '服务端按登录用户查询购物车，拒绝使用其他用户的地址。'],
    ['服务端重新计价', '按当前商品价格计算总额，与提交金额比对', '客户端提交的金额只用于比对，订单金额由服务端计算。'],
    ['金额一致', '创建订单', '同一事务写订单和明细，清空购物车', '只清空当前用户的购物车，事务失败时回滚。'],
    ['金额变化', '重新确认', '保留购物车，提示用户确认新金额', '金额校验发生在订单写入之前。']),
  flow('模拟支付与超时取消',
    ['支付请求与定时任务', 'PUT /user/order/payment · 每分钟扫描超时订单', '支付由用户发起，OrderTask 定时查找超时订单。'],
    ['读取订单状态', '支付和取消都要求订单仍待付款且未支付', '两条路径都要在更新时核对订单状态和支付状态。'],
    ['按原状态更新订单', '只有先满足条件并更新成功的一方能改变状态', '并发请求中，后一次更新无法再匹配待付款且未支付的记录。'],
    ['支付成功', '等待接单', '标记已支付，商家可以接单', '这里演示模拟支付后的订单流转。'],
    ['超过 15 分钟未付', '取消订单', '关闭超时订单，后续支付无法覆盖', '定时任务下一次扫描时处理符合条件的订单。']),
];

export const pawlinkFlows = [
  flow('领养申请与通知',
    ['提交领养申请', 'Server Action 校验登录状态和表单字段', '服务端从登录会话取得申请人身份，用 Zod 校验表单。'],
    ['查询动物与申请记录', '核对可领养状态、发布者和已有申请', '只有处于 AVAILABLE 状态的动物可以接受申请。'],
    ['判断申请资格', '排除本人发布的动物和重复的有效申请', '待处理、待补充资料或已重新提交的申请都算有效申请。'],
    ['符合条件', '提交事务', '写申请、私聊、系统消息及收件箱通知', 'Prisma 在同一事务中处理申请和双方会话，并通知发布者。'],
    ['条件不符', '拒绝申请', '返回具体原因，避免重复创建会话', '资格校验未通过时，流程在写入申请前结束。']),
  flow('聊天消息与实时推送',
    ['发送正文或附件', '正文和附件至少填写一项', '支持纯文字、仅附件或同时发送两者。'],
    ['校验发送权限', '检查发送频率和会话成员身份', '非会话成员不能向该会话写入消息。'],
    ['PostgreSQL 事务', '写入消息和附件记录，更新会话时间后提交', '事务提交后才发布聊天事件。附件文件保存在 MinIO 或 S3。'],
    ['房间内在线', '实时推送', 'Redis Pub/Sub 发布事件，Socket.IO 按房间广播', '独立的 Socket.IO 服务订阅事件，按会话定位房间。'],
    ['重新打开会话', '读取历史', '从数据库查询已保存的消息', '历史消息来自 PostgreSQL，读取时无需重放 Redis 事件。'], 'reopen'),
];

export const leaseFlows = [
  flow('验证码登录',
    ['租客 H5 登录', 'POST /app/login', '登录页通过用户状态模块向 web-app 提交手机号和验证码。'],
    ['Redis 校验验证码', 'Lua 脚本原子比对验证码并处理失败次数', '校验、计数和删除在同一次 Redis 脚本执行中完成。'],
    ['检查验证码结果', '匹配即删除，错误达上限后也删除', '已使用的验证码无法再次登录。'],
    ['匹配', '检查账号', '新用户自动注册，正常账号签发 JWT', '按手机号查询账号，已禁用的账号无法登录。'],
    ['错误或过期', '拒绝登录', '输错保留原有效期，过期需重新获取', '验证码输错时增加失败次数，原过期时间不会延长。']),
  flow('预约看房',
    ['租客 H5 提交预约', 'POST /app/appointment/saveOrUpdate', '新建和修改预约使用同一个接口。'],
    ['校验预约信息', '时间须在未来，联系方式有效且公寓已发布', '过去的时间或未发布的公寓都会导致预约被拒绝。'],
    ['按预约 ID 选择写入方式', '校验失败直接返回，成功写入后状态为待处理', '新建与修改成功后，预约均进入 WAITING 状态。'],
    ['无 ID', '新建预约', '关联当前登录用户，写入预约记录', '用户身份取自登录上下文。'],
    ['有 ID', '更新预约', '按 ID 和当前用户更新，未匹配则失败', '预约不存在或属于其他用户时，更新无法匹配记录。']),
];

export const qualityFlows = [
  flow('进入存档与配置恢复',
    ['进入存档', 'OnGameplayStarted 触发初始化', '首次进入时初始化，再次进入时重新应用当前配置。'],
    ['检查 KCDUtils', '依赖缺失时等待并记录日志', '检查菜单、数据库工厂和引擎读写接口。'],
    ['读取 LuaDB', '保存引擎原值，启动时优先使用 mod.cfg 覆盖项', '启动和 reload 时，文件中的指定项优先于已保存的菜单设置。'],
    ['读写正常', '持久保存', '保存菜单设置与原值，写入后读回', '关闭覆盖时使用已捕获的引擎原值。'],
    ['存储不可用', '会话内保存', '本次游戏仍可使用菜单设置', 'LuaDB 读写失败时在内存中保留当前设置。']),
  flow('画质参数应用与读回',
    ['应用或重置画质', '应用时换算单位，重置时取已保存的引擎原值', '可以通过菜单或控制台命令发起操作。'],
    ['写入引擎 CVar', '跳过缺失项，锐化值 30 换算为 0.30', '只写入引擎提供的可用参数。'],
    ['读回并比对', 'KCDUtils.System 读取引擎值，与目标值比较', '引擎可能拒绝写入或限制参数范围。'],
    ['数值一致', '确认读回', '记录读回值，画面效果待实机验证', '读回结果用于核对参数，实际生效时机需要在游戏内观察。'],
    ['数值不符', '记录差异', '在 kcd.log 中标记 unconfirmed', '日志可用于查看哪些参数未达到目标值。']),
];
