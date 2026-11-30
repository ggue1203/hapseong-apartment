import { imageUrl } from '../data';

export function Structure({ image, alt = '구조', size = 'normal' }: { image: string; alt?: string; size?: 'normal' | 'small' }) {
  return (
    <div className={`structure structure-${size}`}>
      <img src={imageUrl(image)} alt={alt} draggable={false} />
    </div>
  );
}
