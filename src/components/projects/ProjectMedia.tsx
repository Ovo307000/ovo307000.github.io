import { useSyncExternalStore, type ReactNode } from 'react';
import pawlinkDiagram from '../../../assets/project-media/pawlink-architecture.png';
import pawlinkDarkDiagram from '../../../assets/project-media/pawlink-architecture-dark.png';
import pawlinkAnimals from '../../../assets/project-media/pawlink-animals.jpg';
import skyDiagram from '../../../assets/project-media/sky-take-out-architecture.png';
import skyDarkDiagram from '../../../assets/project-media/sky-take-out-architecture-dark.png';
import skyAdmin from '../../../assets/project-media/sky-admin.jpg';
import skyCustomer from '../../../assets/project-media/sky-customer.jpg';
import leaseDiagram from '../../../assets/project-media/lease-architecture.png';
import leaseDarkDiagram from '../../../assets/project-media/lease-architecture-dark.png';
import leaseAdmin from '../../../assets/project-media/lease-admin.jpg';
import leaseTenant from '../../../assets/project-media/lease-tenant.jpg';
import kcdDiagram from '../../../assets/project-media/kcd2-mods-architecture.png';
import kcdDarkDiagram from '../../../assets/project-media/kcd2-mods-architecture-dark.png';
import '../../styles/project-media.css';

interface ProjectImage {
  image: ImageMetadata;
  alt: string;
  caption?: string;
}

interface ProjectMediaContent {
  architecture: ProjectImage & { darkImage: ImageMetadata };
  previews?: ProjectImage[];
}

const darkSchemeQuery = '(prefers-color-scheme: dark)';

function subscribeToColorScheme(onChange: () => void): () => void {
  const scheme = window.matchMedia(darkSchemeQuery);
  scheme.addEventListener('change', onChange);
  return () => scheme.removeEventListener('change', onChange);
}

function prefersDarkScheme(): boolean {
  return window.matchMedia(darkSchemeQuery).matches;
}

function serverPrefersDarkScheme(): boolean {
  return false;
}

const projectMedia: Record<string, ProjectMediaContent> = {
  pawlink: {
    architecture: {
      image: pawlinkDiagram,
      darkImage: pawlinkDarkDiagram,
      alt: '浏览器调用 Next.js。Prisma 读写 PostgreSQL，附件存入 MinIO 或 S3，实时消息经 Redis 和 Socket.IO 广播。',
    },
    previews: [{ image: pawlinkAnimals, alt: '带筛选与动物卡片的领养列表', caption: '领养动物列表' }],
  },
  'sky-take-out': {
    architecture: {
      image: skyDiagram,
      darkImage: skyDarkDiagram,
      alt: 'Vue 管理端与外部微信小程序调用 Spring Boot API。MyBatis 持久化至 MySQL，Redis 读写营业状态。',
    },
    previews: [
      { image: skyAdmin, alt: '苍穹外卖运营后台的账号密码表单', caption: '管理端登录页' },
      { image: skyCustomer, alt: '苍穹外卖演示店的营业状态、菜品分类、价格和结算入口', caption: '用户端 H5 · 点餐菜单' },
    ],
  },
  lease: {
    architecture: {
      image: leaseDiagram,
      darkImage: leaseDarkDiagram,
      alt: '管理端与租客端对应两套 Spring Boot API。业务数据、验证码和房源图片分别由 MySQL、Redis 和 MinIO 保存，租客客户端接入关系待核实。',
    },
    previews: [
      { image: leaseAdmin, alt: '尚庭公寓运营后台的账号、密码和验证码表单', caption: '管理端登录页' },
      { image: leaseTenant, alt: '尚庭公寓租客端的筛选栏、房源卡片与月租价格', caption: '租客端房源列表' },
    ],
  },
  'kcd2-mods': {
    architecture: {
      image: kcdDiagram,
      darkImage: kcdDarkDiagram,
      alt: '游戏事件触发 Lua 画质模组。KCDUtils 注册菜单并读写引擎变量，C++ 原生 ASI 插件由游戏独立加载。',
    },
  },
};

function MediaFigure({ image, alt, caption }: ProjectImage) {
  return (
    <figure className="project-media-figure">
      {caption && <figcaption>{caption}</figcaption>}
      <a
        className={image.height > image.width ? 'project-media-link project-media-link--portrait' : 'project-media-link'}
        href={image.src}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`查看原图（新标签页）。${alt}`}
      >
        <img src={image.src} alt={alt} width={image.width} height={image.height} loading="lazy" decoding="async" />
      </a>
    </figure>
  );
}

function ArchitectureImage({ image, darkImage, alt }: ProjectMediaContent['architecture']) {
  const prefersDark = useSyncExternalStore(subscribeToColorScheme, prefersDarkScheme, serverPrefersDarkScheme);
  return <div className="project-media"><MediaFigure image={prefersDark ? darkImage : image} alt={alt} /></div>;
}

export interface ProjectMediaView {
  label: string;
  content: ReactNode;
}

export function getProjectMediaViews(projectId: string): ProjectMediaView[] {
  const media = projectMedia[projectId];
  if (!media) return [];
  const views: ProjectMediaView[] = [{ label: '系统架构', content: <ArchitectureImage {...media.architecture} /> }];
  if (media.previews?.length) {
    views.push({
      label: '界面预览',
      content: <div className="project-media">{media.previews.map(preview => <MediaFigure key={preview.image.src} {...preview} />)}</div>,
    });
  }
  return views;
}
