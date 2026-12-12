import {
  architectureWidths, type ArchitectureLayout, type ArchitectureLink,
  type ArchitectureNode, type ProjectArchitectureData,
} from './architectureLayout';

import { qualityFlows } from './architectureFlows';

interface StageNode extends ArchitectureNode {
  nextLabel?: string;
}

interface ArchitectureStage {
  title: string;
  nodes: readonly StageNode[];
  wrapsOnMobile?: true;
  linkStyle?: ArchitectureLink['style'];
}

// Node summaries and link labels follow the approved Figma sample and the public revision below.
const stages: readonly ArchitectureStage[] = [
  {
    title: 'Lua 画质控制',
    wrapsOnMobile: true,
    nodes: [
      {
        id: 'entry', title: 'Lua 入口 · VisualQualityControl', service: true,
        details: '加载 Lua 模块，注册 OnGameplayStarted 和控制台命令。',
        tooltip: '脚本先注册监听。首次进入存档时初始化，再次进入存档时重新应用现有画质配置。',
        nextLabel: '进入存档',
      },
      {
        id: 'framework', title: 'KCDUtils · 依赖检查',
        details: '检查模组注册、菜单、数据库与引擎接口。依赖缺失时等待并写日志。',
        tooltip: '启动前检查 RegisterMod、DB.Factory、Menu 注册及 System 读写接口。条件满足后才执行初始化。',
        nextLabel: '首次初始化',
      },
      {
        id: 'storage', title: 'LuaDB · 配置存储',
        details: '读取已保存的设置与原值。LuaDB 不可用或读写失败时，配置保存在本次游戏会话。',
        tooltip: '设置与原值保存后会读回校验。LuaDB 失败时，本次会话仍可使用菜单配置。',
        nextLabel: '读取配置与基线',
      },
      {
        id: 'baseline', title: '画质原值 · 基线捕获',
        details: '读取引擎当前值，保存可用参数的原值，供关闭覆盖和重置时恢复。',
        tooltip: '记录的是模组捕获时的引擎实际值，用于关闭覆盖时还原已有画面设置。',
        nextLabel: '保留可恢复的原值',
      },
      {
        id: 'file-settings', title: 'mod.cfg · 外部覆盖',
        details: '在捕获原值后读取文件设置。启动与 reload 时，文件覆盖优先于已保存的菜单配置。',
        tooltip: 'mod.cfg 可以选预设，也可以指定个别参数。启动和重新读取时在原值捕获之后合并。',
        nextLabel: '合并文件设置',
      },
      {
        id: 'menu', title: 'Mod Settings 与控制台',
        details: '注册画质菜单和命令，接收预设、分类设置、应用或重置。',
        tooltip: '游戏内菜单按类别编辑参数。控制台提供 status、apply、reset 和 reload 等操作。',
        nextLabel: '生成目标参数',
      },
      {
        id: 'engine', title: 'KCDUtils.System · 引擎读写', service: true,
        details: '换算菜单单位后写入 CVar，跳过缺失项。关闭覆盖或重置时恢复原值。',
        tooltip: '只在应用或进入存档时写入。参数目标值会经过菜单单位换算，例如把锐化 30 换算为 0.30。',
        nextLabel: '写入后读回',
      },
      {
        id: 'diagnostics', title: '读回与诊断 · kcd.log',
        details: '对比目标值和读回值，写入 kcd.log。画面效果及生效时机待实机验证。',
        tooltip: '当引擎拒绝写入或把值限制在其他范围，状态记录为 unconfirmed。读回结果记录在 kcd.log。',
      },
    ],
  },
  {
    title: 'ASI 独立加载',
    nodes: [
      {
        id: 'process', title: 'KCD II 进程',
        details: '启动游戏进程，加载独立的原生模组加载器。',
        tooltip: '游戏进程负责加载原生模组加载器。Lua 画质模块从另一个入口启动。',
        nextLabel: '启动加载器',
      },
      {
        id: 'loader', title: 'KCD II ASI 加载器',
        details: '由加载器发现并加载 .asi 插件。',
        tooltip: 'ASI 加载器运行在游戏进程中，负责装载独立的原生插件。',
        nextLabel: '加载原生插件',
      },
      {
        id: 'plugin', title: 'C++ ASI 插件', service: true,
        details: '由自身入口初始化，与 Lua 画质控制各自启动。',
        tooltip: '插件有自己的原生初始化入口，不依赖画质菜单或 LuaDB 配置。',
      },
    ],
  },
  {
    title: '构建与装载',
    wrapsOnMobile: true,
    linkStyle: 'dashed-accent',
    nodes: [
      {
        id: 'sources', title: 'Lua 源码与本地化',
        details: '画质模组入口、9 个 Lua 模块，以及英语、简体和繁体中文文本。',
        tooltip: 'Lua 模块分管参数目录、菜单、引擎接口、配置存储和命令等。三种语言文本从同一份文案生成。',
        nextLabel: '生成语言包',
      },
      {
        id: 'package', title: '打包脚本 · kcd2_pak.py',
        details: '生成并校验本地化 XML，打包模组数据与语言文件，记录 SHA-256。',
        tooltip: 'package.ps1 生成并检查本地化 XML，然后调用 kcd2_pak.py 生成游戏可读取的包文件。',
        nextLabel: '输出发布目录',
      },
      {
        id: 'release', title: 'Mods 发布目录',
        details: '游戏从 Mods 读取数据包和语言包。发布目录还包含 mod.manifest 和 mod.cfg。',
        tooltip: '数据包和语言包是本地构建产物。发布目录里的 mod.cfg 提供可选的文件配置。',
      },
    ],
  },
];

const connections: ArchitectureLink[] = stages.flatMap(({ nodes, linkStyle }) =>
  nodes.flatMap((node, index) => {
    const target = nodes[index + 1];
    if (!target || !node.nextLabel) return [];
    return [{ id: `${node.id}-to-${target.id}`, from: node.id, to: target.id, label: node.nextLabel, style: linkStyle }];
  }),
);
const linksBySource = new Map(connections.map(link => [link.from, link]));

const headingSpace = 28;
const stageGap = 28;
const connectorHeight = 38;
const labelHeight = 21;
const labelWidth = 124;
const labelOffset = 12;
const singleLineNodeHeight = 68;
const wrappedNodeHeight = 86;

function stackedLayout([regular, expanded]: readonly [number, number], mobile: boolean): ArchitectureLayout {
  const atWidths = <T,>(position: (width: number) => T) => [position(regular), position(expanded)] as const;
  const nodes: ArchitectureLayout['nodes'] = {};
  const routes: ArchitectureLayout['routes'] = {};
  const groups: Array<ArchitectureLayout['groups'][number]> = [];
  let top = 0;

  for (const stage of stages) {
    groups.push({ title: stage.title, position: [[0, top]] });
    top += headingSpace;
    const height = mobile && stage.wrapsOnMobile ? wrappedNodeHeight : singleLineNodeHeight;

    for (const node of stage.nodes) {
      nodes[node.id] = atWidths(width => [0, top, width, height] as const);
      top += height;

      const link = linksBySource.get(node.id);
      if (!link) continue;
      routes[link.id] = {
        points: atWidths(width => [[width / 2, top], [width / 2, top + connectorHeight]] as const),
        label: atWidths(width => [
          width / 2 + labelOffset, top + (connectorHeight - labelHeight) / 2, labelWidth, labelHeight,
        ] as const),
      };
      top += connectorHeight;
    }
    top += stageGap;
  }

  return { height: [top - stageGap], nodes, groups, routes };
}

export const kcdArchitecture: ProjectArchitectureData = {
  title: 'KCD II 模组工作区',
  subtitle: 'Lua 画质控制与 C++ 原生插件',
  description: '进入存档后，Lua 读取配置、保留画质原值并向引擎写入参数。ASI 插件由原生加载器独立装载。',
  presentation: 'stacked',
  flows: qualityFlows,
  nodes: stages.flatMap(stage => stage.nodes),
  connections,
  desktop: stackedLayout(architectureWidths.desktop, false),
  mobile: stackedLayout(architectureWidths.mobile, true),
  note: '虚线表示构建期的打包流程。画质效果及参数的实际生效时机待游戏内验证。',
  revision: 'main · 589c204',
};
