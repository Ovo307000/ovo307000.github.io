import './GalleryCaptionMotion.css';

interface GalleryCaptionMotionProps {
  title: string;
  subtitle?: string;
  index: number;
  total: number;
}

const digits = Array.from('0123456789');
const formatCount = (value: number) => String(value).padStart(2, '0');

export function GalleryCaptionMotion({ title, subtitle, index, total }: GalleryCaptionMotionProps) {
  const current = formatCount(index + 1);
  const count = formatCount(total);
  return (
    <>
      <span className="gallery-caption-motion__title" key={index}>
        {title}
        {subtitle && <span className="gallery-caption-motion__subtitle">{subtitle}</span>}
      </span>
      <span className="gallery-caption-motion__count">
        <span className="gallery-caption-motion__count-text">{current} / {count}</span>
        <span className="gallery-caption-motion__count-display" aria-hidden="true">
          <span className="gallery-caption-motion__digits">
            {Array.from(current, (digit, position) => (
              <span className="gallery-caption-motion__digit" key={position}>
                <span className="gallery-caption-motion__reel" style={{ transform: `translateY(${-Number(digit) * 10}%)` }}>
                  {digits.map(value => <span key={value}>{value}</span>)}
                </span>
              </span>
            ))}
          </span>
          <span className="gallery-caption-motion__slash">/</span>
          <span>{count}</span>
        </span>
      </span>
    </>
  );
}
