import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui/Misc';

export default function NotFound() {
  return <div style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center' }}><EmptyState icon="map" title="Page not found" text="The page you are looking for does not exist." action={<Link className="btn btn-primary" to="/">Back to Basera</Link>} /></div>;
}
