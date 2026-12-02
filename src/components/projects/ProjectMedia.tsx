import { lazy, Suspense, type ReactNode } from 'react';
import { getProjectArchitecture } from './projectArchitectures';
import pawlinkAnimals from '../../../assets/project-media/pawlink-animals.jpg';
import skyAdmin from '../../../assets/project-media/sky-admin.jpg';
import skyCustomer from '../../../assets/project-media/sky-customer.jpg';
import leaseAdmin from '../../../assets/project-media/lease-admin.jpg';
import leaseTenant from '../../../assets/project-media/lease-tenant.jpg';
import '../../styles/project-media.css';

const loadArchitecture = () => import('./ProjectArchitecture');

const ProjectArchitecture = lazy(async () => {
  const diagram = await loadArchitecture();
  return { default: diagram.ProjectArchitecture };
});

interface ProjectImage {
  image: ImageMetadata;
  alt: string;
  caption?: string;
}

const projectPreviews: Record<string, ProjectImage[]> = {
  pawlink: [{ image: pawlinkAnimals, alt: '带筛选与动物卡片的领养列表', caption: '领养动物列表' }],
  'sky-take-out': [
    { image: skyAdmin, alt: '苍穹外卖运营后台的账号密码表单', caption: '管理端登录页' },
    { image: skyCustomer, alt: '苍穹外卖演示店的营业状态、菜品分类、价格和结算入口', caption: '用户端 H5 · 点餐菜单' },
  ],
  lease: [
    { image: leaseAdmin, alt: '尚庭公寓运营后台的账号、密码和验证码表单', caption: '管理端登录页' },
    { image: leaseTenant, alt: '尚庭公寓租客端的筛选栏、房源卡片与月租价格', caption: '租客端房源列表' },
  ],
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

export interface ProjectMediaView {
  label: string;
  content: ReactNode;
}

export function getProjectMediaViews(projectId: string): ProjectMediaView[] {
  const views: ProjectMediaView[] = [];
  const architecture = getProjectArchitecture(projectId);
  if (architecture) {
    views.push({
      label: '系统架构',
      content: <Suspense fallback={<p role="status" data-project-view-loading>正在加载系统架构…</p>}>
        <ProjectArchitecture architecture={architecture} />
      </Suspense>,
    });
  }
  const previews = projectPreviews[projectId];
  if (previews?.length) {
    views.push({
      label: '界面预览',
      content: <div className="project-media">{previews.map(preview => <MediaFigure key={preview.image.src} {...preview} />)}</div>,
    });
  }
  return views;
}
